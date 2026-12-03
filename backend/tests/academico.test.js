import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { PGlite } from '@electric-sql/pglite';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';

const secret = 'segredo-exclusivo-dos-testes-locais-123456';
const db = new PGlite();
let server, base, cookie;
const token = (sub, options = {}) => jwt.sign({ sub }, secret, { expiresIn: '1h', ...options });
const request = async (path, credentials = cookie) => {
  const response = await fetch(base + '/api/' + path, { headers: credentials ? { Cookie: credentials } : {} });
  return { response, body: await response.json() };
};

before(async () => {
  // O DDL real é executado em PostgreSQL embutido, sem conexão ao Neon.
  await db.exec(await readFile(new URL('../../database/schema.sql', import.meta.url), 'utf8'));
  const hash = await bcrypt.hash('senha-apenas-do-teste', 4);
  await db.exec(`
    INSERT INTO cursos (nome) VALUES ('Curso de teste');
    INSERT INTO periodos_letivos (codigo,ativo,matricula_inicio,matricula_fim) VALUES
      ('2025.2',false,now(),now()), ('2026.1',true,now(),now());
    INSERT INTO disciplinas (codigo,nome,creditos,carga_horaria,curso_id) VALUES
      ('TEST001','Programação',4,60,1), ('TEST002','Banco de Dados',4,60,1),
      ('TEST003','Disciplina do outro aluno',4,60,1), ('TEST004','Cálculo',4,60,1);
    INSERT INTO turmas (disciplina_id,periodo_id,codigo_turma,professor_nome,horario,vagas) VALUES
      (1,1,'A','Professor teste','24M12',30), (2,2,'B','Professor teste','35M34',30),
      (3,2,'C','Professor teste','6M12',30), (4,1,'D','Professor teste','2T12',30);
  `);
  for (const [id, ativo] of [[1,true],[2,true],[3,true],[4,false]]) {
    await db.query(`INSERT INTO usuarios (nome,matricula,email,senha_hash,curso_id,ativo)
      VALUES ($1,$2,$3,$4,1,$5)`, ['Aluno ' + id,'TEST' + id,`aluno${id}@example.invalid`,hash,ativo]);
  }
  await db.exec(`INSERT INTO matriculas (usuario_id,turma_id,status,nota_final,frequencia) VALUES
    (1,1,'aprovada',8.5,90), (1,2,'ativa',NULL,NULL), (2,3,'ativa',9.75,100),
    (1,4,'reprovada',0,0);
    UPDATE turmas SET vagas_ocupadas=1 WHERE id IN (2,3);`);
  server = createApp({ db, jwtSecret: secret, frontendOrigin:'http://localhost:4173' }).listen(0,'127.0.0.1');
  await once(server,'listening');
  base = 'http://127.0.0.1:' + server.address().port;
  const login = await fetch(base + '/api/login', { method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({login:'TEST1',senha:'senha-apenas-do-teste'}) });
  assert.equal(login.status,200);
  assert.match(login.headers.get('set-cookie'),/HttpOnly/);
  assert.match(login.headers.get('set-cookie'),/SameSite=Strict/);
  cookie = login.headers.get('set-cookie').split(';')[0];
  assert.ok(cookie.startsWith('academey_token='));
});

after(async () => { if (server) await new Promise(resolve => server.close(resolve)); await db.close(); });

test('health continua público', async () => {
  assert.deepEqual((await request('health',null)).body,{ok:true});
});
test('senha incorreta continua negando login sem emitir cookie', async () => {
  const response = await fetch(base + '/api/login',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({login:'TEST1',senha:'errada'})});
  assert.equal(response.status,401);
  assert.equal(response.headers.get('set-cookie'),null);
  assert.ok(!('token' in await response.json()));
});
test('login + cookie HttpOnly autoriza perfil sem expor hash', async () => {
  const { response, body } = await request('me');
  assert.equal(response.status,200);
  assert.deepEqual(body,{usuario:{nome:'Aluno 1',matricula:'TEST1',curso:'Curso de teste'}});
  assert.match(response.headers.get('cache-control'),/no-store/);
});
test('rotas privadas negam ausência de credenciais', async () => {
  for (const path of ['me','disciplinas','notas']) assert.equal((await request(path,null)).response.status,401);
});
test('JWT inválido, expirado, algoritmo incorreto e sub inválido são rejeitados', async () => {
  const invalid = ['invalido','%ZZ',token('1',{expiresIn:-1}),token('1',{algorithm:'HS384'}),
    token('0'),token('1 OR 1=1'),token('9999999999999999999')];
  for (const value of invalid) assert.equal((await request('notas','academey_token=' + value)).response.status,401);
});
test('aluno inexistente ou desativado não acessa dados', async () => {
  for (const id of ['4','999']) assert.equal((await request('disciplinas','academey_token=' + token(id))).response.status,401);
});
test('Bearer válido funciona e Authorization inválido não usa cookie de reserva', async () => {
  const valid = await fetch(base + '/api/me',{headers:{Authorization:'Bearer ' + token('1')}});
  assert.equal(valid.status,200);
  const invalid = await fetch(base + '/api/notas',{headers:{Authorization:'Basic errado',Cookie:cookie}});
  assert.equal(invalid.status,401);
});
test('disciplinas consulta SQL real e retorna apenas matrículas do aluno', async () => {
  const { response, body } = await request('disciplinas');
  assert.equal(response.status,200);
  assert.equal(body.disciplinas.length,3);
  assert.deepEqual(body.disciplinas.map(x=>x.codigo),['TEST002','TEST004','TEST001']);
  assert.equal(body.disciplinas[0].carga_horaria,60);
  assert.equal(body.disciplinas[0].turma_id,'2');
  assert.ok(body.disciplinas.every(x=>!('nota_final' in x) && !('senha_hash' in x)));
});
test('notas preserva diferença entre NULL, zero e valor decimal', async () => {
  const { body } = await request('notas');
  assert.equal(body.notas.length,3);
  assert.equal(body.notas.find(x=>x.codigo==='TEST001').nota_final,8.5);
  assert.equal(body.notas.find(x=>x.codigo==='TEST002').nota_final,null);
  assert.equal(body.notas.find(x=>x.codigo==='TEST002').frequencia,null);
  assert.equal(body.notas.find(x=>x.codigo==='TEST004').nota_final,0);
  assert.equal(body.notas.find(x=>x.codigo==='TEST004').frequencia,0);
});
test('outro aluno recebe exclusivamente seus próprios resultados', async () => {
  const { body } = await request('notas','academey_token=' + token('2'));
  assert.deepEqual(body.notas.map(x=>x.codigo),['TEST003']);
});
test('aluno sem matrículas recebe lista vazia', async () => {
  for (const path of ['disciplinas','notas']) {
    const { response, body } = await request(path,'academey_token=' + token('3'));
    assert.equal(response.status,200); assert.deepEqual(body,{[path]:[]});
  }
});
test('filtros por período e situação são combinados', async () => {
  const { body } = await request('notas?periodo=2025.2&status=aprovada');
  assert.deepEqual(body.notas.map(x=>x.codigo),['TEST001']);
  assert.deepEqual((await request('disciplinas?periodo=2099.1')).body,{disciplinas:[]});
});
test('matrícula cancelada mantém sua situação sem parecer ativa', async () => {
  await db.exec("INSERT INTO matriculas(usuario_id,turma_id,status) VALUES (3,1,'cancelada')");
  try {
    const { body } = await request('disciplinas?status=cancelada','academey_token=' + token('3'));
    assert.equal(body.disciplinas.length,1);
    assert.equal(body.disciplinas[0].status,'cancelada');
  } finally { await db.exec('DELETE FROM matriculas WHERE usuario_id=3'); }
});
test('filtros inválidos, arrays e tentativa de escolher outro usuário são rejeitados', async () => {
  for (const query of ['status=admin','periodo=','status=ativa&status=aprovada','usuario_id=2',"status='OR%201=1--"]) {
    assert.equal((await request('notas?' + query)).response.status,400);
  }
  assert.deepEqual((await request('notas?periodo=' + encodeURIComponent("' OR 1=1 --"))).body,{notas:[]});
});
test('consultas acadêmicas não alteram notas, matrículas ou vagas', async () => {
  const before = await db.query('SELECT * FROM matriculas ORDER BY id');
  const slots = await db.query('SELECT id,vagas_ocupadas FROM turmas ORDER BY id');
  await request('disciplinas'); await request('notas'); await request('me');
  assert.deepEqual(await db.query('SELECT * FROM matriculas ORDER BY id'),before);
  assert.deepEqual(await db.query('SELECT id,vagas_ocupadas FROM turmas ORDER BY id'),slots);
});
test('logout remove cookie; cookie removido não acessa perfil', async () => {
  const response = await fetch(base + '/api/logout',{method:'POST',headers:{Cookie:cookie}});
  assert.equal(response.status,204);
  assert.match(response.headers.get('set-cookie'),/academey_token=;/);
  assert.equal((await request('me','academey_token=')).response.status,401);
});
test('falha de banco retorna 500 genérico sem vazar SQL', async () => {
  const failing = createApp({ db:{query:async()=>{throw new Error('SQL privado');}}, jwtSecret:secret,
    frontendOrigin:'http://localhost:4173',logger:{error(){}} }).listen(0,'127.0.0.1');
  await once(failing,'listening');
  try {
    const response = await fetch('http://127.0.0.1:' + failing.address().port + '/api/notas',{headers:{Cookie:cookie}});
    assert.equal(response.status,500); assert.doesNotMatch(await response.text(),/SQL privado/);
  } finally { await new Promise(resolve=>failing.close(resolve)); }
});
test('falha na consulta acadêmica após autenticar também retorna erro genérico', async () => {
  const failing = createApp({db:{query:async(sql,args)=>{
    if (sql.includes('FROM matriculas')) throw new Error('SQL acadêmico privado');
    return db.query(sql,args);
  }},jwtSecret:secret,frontendOrigin:'http://localhost:4173',logger:{error(){}}}).listen(0,'127.0.0.1');
  await once(failing,'listening');
  try {
    const response = await fetch('http://127.0.0.1:' + failing.address().port + '/api/notas',{headers:{Cookie:cookie}});
    assert.equal(response.status,500); assert.doesNotMatch(await response.text(),/SQL acadêmico/);
  } finally { await new Promise(resolve=>failing.close(resolve)); }
});

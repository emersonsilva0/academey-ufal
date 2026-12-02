'use strict';
const $ = id => document.getElementById(id);
let demoMode = false;
let busy = false;
let liveSubjects = [];
let liveNotes = [];
let academicRequest = 0;
const statusLabels = { ativa:'Em curso', aprovada:'Aprovada', reprovada:'Reprovada', cancelada:'Cancelada' };

// Exemplos visuais. Nao representam registros consultados no Neon.
const exampleSubjects = [
  {codigo:'COMP204',nome:'Estruturas de Dados',professor:'Profa. Marina Costa',horario:'Ter e qui · 10h–12h',periodo:'2026.2',status:'ativa',nota:null,frequencia:94},
  {codigo:'COMP205',nome:'Banco de Dados I',professor:'Prof. Rafael Lima',horario:'Seg e qua · 8h–10h',periodo:'2026.2',status:'ativa',nota:null,frequencia:100},
  {codigo:'COMP206',nome:'Engenharia de Software I',professor:'Profa. Camila Rocha',horario:'Seg e qua · 10h–12h',periodo:'2026.2',status:'ativa',nota:null,frequencia:89},
  {codigo:'MAT201',nome:'Álgebra Linear',professor:'Prof. Paulo Almeida',horario:'Ter e qui · 8h–10h',periodo:'2026.2',status:'ativa',nota:null,frequencia:78},
  {codigo:'COMP101',nome:'Programação I',professor:'Professor demonstrativo',horario:'Semestre encerrado',periodo:'2025.2',status:'aprovada',nota:8.5,frequencia:90},
];


function renderAccount(user, demo) {
  academicRequest++;
  liveSubjects = []; liveNotes = [];
  const name = typeof user.nome === 'string' && user.nome.trim() ? user.nome.trim() : 'Estudante';
  const number = typeof user.matricula === 'string' ? user.matricula : String(user.matricula ?? 'Não informado');
  const course = typeof user.curso === 'string' && user.curso.trim() ? user.curso : 'Curso não informado';
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  const fill = (selector, value) => document.querySelectorAll(selector).forEach(node => { node.textContent = value; });
  fill('[data-fullname]', name); fill('[data-firstname]', name.split(/\s+/)[0]);
  fill('[data-student-number]', number); fill('[data-course]', course); fill('[data-initials]', initials);
  demoMode = demo;
  $('demo-banner').hidden = !demo;
  $('demo-disciplines').hidden = !demo;
  $('live-empty').hidden = demo;
  $('discipline-tag').textContent = demo ? 'Dados fictícios' : 'Dados da API';
  $('environment-label').textContent = demo ? 'Demonstração visual' : 'Ambiente de desenvolvimento';
  $('access-value').textContent = demo ? 'Demonstração' : 'Autenticado';
  $('access-description').textContent = demo ? 'Sem acesso ao banco' : 'Login validado pelo servidor';
  $('course-description').textContent = demo ? 'Dado fictício para demonstração' : 'Vínculo informado pela API';
  $('logout-label').textContent = demo ? 'Voltar ao login' : 'Sair da conta';
  $('session-note').textContent = demo
    ? 'Esta conta e as disciplinas são fictícias e existem apenas para apresentar o layout.'
    : 'Sua sessão é verificada pelo servidor. Disciplinas e notas exibem os registros vinculados à sua conta.';
  $('subject-notice-title').textContent = demo ? 'Catálogo demonstrativo' : 'Suas disciplinas';
  $('subject-notice-description').textContent = demo ? 'Estas disciplinas são fictícias, sem consulta ao banco.' : 'Somente disciplinas em que sua conta possui matrícula, incluindo o histórico.';
  $('notes-notice-title').textContent = demo ? 'Notas de exemplo' : 'Notas registradas';
  $('notes-notice-description').textContent = demo ? 'Valores fictícios. Nota não lançada é diferente de zero.' : 'Nota final e frequência consultadas no banco. Nota não lançada é diferente de zero.';
  $('notes-tag').textContent = demo ? 'Demonstração' : 'Dados da API';
  $('notes-caption').textContent = demo ? 'Exemplos de notas finais e frequência' : 'Notas finais e frequência das suas matrículas';
  $('academic-status').textContent = ''; $('academic-retry').hidden = true;
  $('home-academic-title').textContent = 'Consulte suas disciplinas';
  $('home-academic-description').textContent = 'Acesse Disciplinas ou Notas no menu para acompanhar seus registros acadêmicos.';
  renderSubjects(); renderNotes();
  $('today').textContent = new Intl.DateTimeFormat('pt-BR', {dateStyle:'full',timeZone:'America/Fortaleza'}).format(new Date());
  $('login-view').hidden = true; $('portal-view').hidden = false;
  document.querySelector('.skip-link').href = '#portal-main';
  $('portal-status').textContent = '';
  navigatePage('inicio', false);
  window.scrollTo(0, 0);
  $('portal-main').focus({preventScroll:true});
  if (!demo) loadAcademic();
}

async function api(path, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 180000);
  try {
    const response = await fetch('/api/' + path, {
      method:body === undefined ? 'GET' : 'POST', credentials:'include',
      headers:body === undefined ? {} : {'Content-Type':'application/json'},
      body:body === undefined ? undefined : JSON.stringify(body), signal:controller.signal, cache:'no-store',
    });
    if (response.status === 204) return null;
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401 && body === undefined) {
        const error = new Error('Sua sessão expirou. Entre novamente.'); error.status = 401; throw error;
      }
      if (response.status === 429) throw new Error('Muitas tentativas. Aguarde 15 minutos antes de tentar novamente.');
      if (response.status === 404) throw new Error('A API ainda não está conectada a este endereço. Confira a configuração de publicação.');
      throw new Error(typeof data?.erro === 'string' ? data.erro : 'Não foi possível concluir a solicitação. Tente novamente.');
    }
    return data;
  } finally { clearTimeout(timeout); }
}

async function loadAcademic() {
  const request = ++academicRequest;
  $('academic-status').textContent = 'Carregando disciplinas e notas…';
  $('academic-retry').hidden = true;
  try {
    const [subjects, notes] = await Promise.all([api('disciplinas'), api('notas')]);
    if (request !== academicRequest) return;
    if (!Array.isArray(subjects?.disciplinas) || !Array.isArray(notes?.notas)) throw new Error('Resposta acadêmica inválida. Tente novamente.');
    liveSubjects = subjects.disciplinas;
    liveNotes = notes.notas;
    renderSubjects(); renderNotes();
    $('academic-status').textContent = liveSubjects.length ? 'Disciplinas e notas atualizadas.' : 'Sua conta ainda não possui matrículas registradas.';
  } catch (error) {
    if (request !== academicRequest) return;
    if (error.status === 401) { showLogin(error.message); return; }
    $('academic-status').textContent = 'Não foi possível carregar os dados acadêmicos. Tente novamente.';
    $('academic-retry').hidden = false;
  }
}
$('academic-retry').addEventListener('click', loadAcademic);

$('password-toggle').addEventListener('click', () => {
  const showing = $('password').type === 'password';
  $('password').type = showing ? 'text' : 'password';
  $('password-toggle').textContent = showing ? 'Ocultar' : 'Mostrar';
  $('password-toggle').setAttribute('aria-label', showing ? 'Ocultar senha' : 'Mostrar senha');
  $('password-toggle').setAttribute('aria-pressed', String(showing));
});

$('login-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  const login = $('identifier').value.trim();
  const senha = $('password').value;
  if (!login || !senha) { $('login-status').textContent = 'Preencha sua matrícula ou e-mail e sua senha.'; return; }
  busy = true; $('login-submit').disabled = true; $('open-demo').disabled = true;
  $('login-submit').textContent = 'Entrando…';
  $('login-status').textContent = 'Conectando ao portal. O primeiro acesso pode levar alguns instantes.';
  try {
    const result = await api('login', {login, senha, lembrar:false});
    if (!result?.usuario || typeof result.usuario !== 'object') throw new Error('A resposta do servidor não trouxe os dados da conta.');
    $('password').value = ''; $('login-status').textContent = '';
    // O JWT retornado nao e armazenado nem exibido. A sessao usa o cookie HttpOnly.
    renderAccount(result.usuario, false);
  } catch (error) {
    $('login-status').textContent = error.name === 'AbortError'
      ? 'O servidor demorou a responder. Aguarde um pouco e tente novamente.'
      : error instanceof TypeError ? 'Não foi possível conectar à API. Confira sua conexão e tente novamente.' : error.message;
  } finally {
    busy = false; $('login-submit').disabled = false; $('open-demo').disabled = false;
    $('login-submit').textContent = 'Entrar no portal';
  }
});

function showLogin(message) {
  academicRequest++; liveSubjects = []; liveNotes = [];
  $('portal-view').hidden = true; $('login-view').hidden = false;
  $('login-form').reset(); $('password').type = 'password';
  $('password-toggle').textContent = 'Mostrar';
  $('password-toggle').setAttribute('aria-label','Mostrar senha');
  $('password-toggle').setAttribute('aria-pressed','false');
  $('login-status').textContent = message;
  document.querySelectorAll('[data-fullname],[data-firstname],[data-student-number],[data-course],[data-initials]').forEach(node => {node.textContent = '';});
  document.querySelector('.skip-link').href = '#main';
  demoMode = false;
  $('subject-search').value = ''; $('subject-filter').value = 'todas'; renderSubjects(); renderNotes();
  history.replaceState(null, '', location.pathname);
  document.title = 'Academey UFAL · Portal do estudante';
  window.scrollTo(0, 0); $('identifier').focus();
}

async function logout() {
  if (busy) return;
  busy = true;
  const buttons = [$('logout-desktop'),$('logout-main'),$('logout-mobile')];
  buttons.forEach(button => {button.disabled = true;});
  try {
    if (!demoMode) await api('logout', {});
    showLogin(demoMode ? 'Você saiu da demonstração.' : 'Sessão encerrada.');
  } catch {
    $('portal-status').textContent = 'Não foi possível encerrar a sessão no servidor. Verifique sua conexão e tente novamente.';
    $('portal-status').scrollIntoView({block:'center'});
  } finally { busy = false; buttons.forEach(button => {button.disabled = false;}); }
}
['logout-desktop','logout-main','logout-mobile'].forEach(id => $(id).addEventListener('click', logout));
$('open-demo').addEventListener('click', () => {
  history.replaceState(null, '', '?demo=1');
  renderAccount({nome:'Ana Beatriz Santos',matricula:'2025100248',curso:'Ciência da Computação'}, true);
});

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}
function normalize(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
function renderSubjects() {
  const query = normalize($('subject-search').value.trim());
  const filter = $('subject-filter').value;
  const subjects = (demoMode ? exampleSubjects : liveSubjects).filter(item =>
    (filter === 'todas' || item.status === filter) && normalize(item.codigo + ' ' + item.nome).includes(query));
  const list = $('subject-list'); list.replaceChildren();
  for (const item of subjects) {
    const card = node('article','card discipline-card');
    const top = node('div','subject-card-top');
    top.append(node('span','discipline-code',item.codigo),node('span',item.status === 'aprovada' ? 'tag approved-tag' : 'tag',statusLabels[item.status] ?? item.status));
    card.append(top,node('h2','subject-title',item.nome),node('p','',item.professor));
    const details = node('div','subject-details');
    details.append(node('span','',item.horario),node('span','',item.periodo + ' · ' + (item.carga_horaria ?? 60) + ' h' + (demoMode ? ' · Exemplo' : ' · Turma ' + item.codigo_turma)));
    card.append(details); list.append(card);
  }
  $('subject-count').textContent = subjects.length + (subjects.length === 1 ? ' disciplina' : ' disciplinas') + (demoMode ? ' demonstrativas' : '');
  $('subject-empty').hidden = subjects.length !== 0;
}
function renderNotes() {
  const body = $('notes-body'); body.replaceChildren();
  const notes = demoMode ? exampleSubjects.map(item => ({...item,nota_final:item.nota})) : liveNotes;
  $('notes-empty').hidden = notes.length !== 0;
  for (const item of notes) {
    const row = node('tr');
    const heading = node('th',''); heading.scope = 'row';
    heading.append(node('strong','',item.nome),node('span','note-code',item.codigo)); row.append(heading);
    row.append(node('td','',item.periodo));
    row.append(node('td',item.nota_final === null ? 'not-released' : 'numeric-note',item.nota_final === null ? 'Não lançada' : item.nota_final.toLocaleString('pt-BR',{minimumFractionDigits:1})));
    row.append(node('td','',item.frequencia === null ? 'Não registrada' : item.frequencia.toLocaleString('pt-BR') + '%'));
    const status = node('td',''); status.append(node('span',item.status === 'aprovada' ? 'tag approved-tag' : 'tag',statusLabels[item.status] ?? item.status)); row.append(status);
    body.append(row);
  }
}
function navigatePage(page, updateHash = true) {
  const account = page === 'conta';
  const current = ['disciplinas','notas'].includes(page) ? page : 'inicio';
  $('home-panel').hidden = current !== 'inicio';
  $('disciplines-panel').hidden = current !== 'disciplinas';
  $('notes-panel').hidden = current !== 'notas';
  $('demo-banner').hidden = !demoMode || current !== 'inicio';
  $('home-greeting').hidden = current !== 'inicio';
  $('page-title').hidden = current === 'inicio';
  const title = current === 'disciplinas' ? 'Minhas disciplinas' : current === 'notas' ? 'Notas e frequência' : 'Início';
  $('page-title').textContent = title; $('breadcrumb-current').textContent = title;
  $('page-description').textContent = current === 'disciplinas'
    ? (demoMode ? 'Catálogo demonstrativo.' : 'Disciplinas vinculadas às suas matrículas.')
    : current === 'notas' ? (demoMode ? 'Exemplos de resultados e frequência.' : 'Seus resultados e frequência por disciplina.') : 'Sua vida acadêmica em um só lugar.';
  document.querySelectorAll('[data-page]').forEach(link => {
    const active = account ? link.dataset.page === 'conta' : link.dataset.page === current;
    link.classList.toggle('active',active);
    if (active) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  });
  document.title = title + ' · Academey UFAL';
  if (updateHash) history.replaceState(null,'','#' + (account ? 'conta' : current));
  if (account) $('conta').scrollIntoView({block:'start'}); else window.scrollTo(0,0);
}
document.querySelectorAll('[data-page]').forEach(link => link.addEventListener('click',event => {
  event.preventDefault(); navigatePage(link.dataset.page);
}));
$('subject-search').addEventListener('input',renderSubjects);
$('subject-filter').addEventListener('change',renderSubjects);
$('reset-subject-filters').addEventListener('click',()=>{
  $('subject-search').value=''; $('subject-filter').value='todas'; renderSubjects(); $('subject-search').focus();
});
renderSubjects(); renderNotes();
if (new URLSearchParams(location.search).get('demo') === '1') {
  renderAccount({nome:'Ana Beatriz Santos',matricula:'2025100248',curso:'Ciência da Computação'}, true);
} else {
  restoreSession();
}

async function restoreSession() {
  busy = true; $('login-submit').disabled = true; $('open-demo').disabled = true;
  try {
    const result = await api('me');
    if (!result?.usuario) throw new Error('Resposta de sessão inválida.');
    renderAccount(result.usuario, false);
  } catch (error) {
    if (error.status !== 401) $('login-status').textContent = 'Não foi possível recuperar a sessão. Você pode tentar entrar novamente.';
  } finally { busy = false; $('login-submit').disabled = false; $('open-demo').disabled = false; }
}

'use strict';
const $ = id => document.getElementById(id);
let demoMode = false;
let busy = false;

// Exemplos visuais. Nao representam registros consultados no Neon.
const exampleSubjects = [
  {codigo:'COMP204',nome:'Estruturas de Dados',professor:'Profa. Marina Costa',horario:'Ter e qui · 10h–12h',periodo:'2026.2',status:'ativa',nota:null,frequencia:94},
  {codigo:'COMP205',nome:'Banco de Dados I',professor:'Prof. Rafael Lima',horario:'Seg e qua · 8h–10h',periodo:'2026.2',status:'ativa',nota:null,frequencia:100},
  {codigo:'COMP206',nome:'Engenharia de Software I',professor:'Profa. Camila Rocha',horario:'Seg e qua · 10h–12h',periodo:'2026.2',status:'ativa',nota:null,frequencia:89},
  {codigo:'MAT201',nome:'Álgebra Linear',professor:'Prof. Paulo Almeida',horario:'Ter e qui · 8h–10h',periodo:'2026.2',status:'ativa',nota:null,frequencia:78},
  {codigo:'COMP101',nome:'Programação I',professor:'Professor demonstrativo',horario:'Semestre encerrado',periodo:'2025.2',status:'aprovada',nota:8.5,frequencia:90},
];


function renderAccount(user, demo) {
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
  $('discipline-tag').textContent = demo ? 'Dados fictícios' : 'Em preparação';
  $('environment-label').textContent = demo ? 'Demonstração visual' : 'Ambiente de desenvolvimento';
  $('access-value').textContent = demo ? 'Demonstração' : 'Autenticado';
  $('access-description').textContent = demo ? 'Sem acesso ao banco' : 'Login validado pelo servidor';
  $('course-description').textContent = demo ? 'Dado fictício para demonstração' : 'Vínculo informado pela API';
  $('logout-label').textContent = demo ? 'Voltar ao login' : 'Sair da conta';
  $('session-note').textContent = demo
    ? 'Esta conta e as disciplinas são fictícias e existem apenas para apresentar o layout.'
    : 'Ao atualizar a página, entre novamente. A recuperação da sessão ainda depende da rota de perfil na API.';
  $('today').textContent = new Intl.DateTimeFormat('pt-BR', {dateStyle:'full',timeZone:'America/Fortaleza'}).format(new Date());
  $('login-view').hidden = true; $('portal-view').hidden = false;
  document.querySelector('.skip-link').href = '#portal-main';
  $('portal-status').textContent = '';
  navigatePage('inicio', false);
  window.scrollTo(0, 0);
  $('portal-main').focus({preventScroll:true});
}

async function api(path, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 180000);
  try {
    const response = await fetch('/api/' + path, {
      method:'POST', credentials:'include', headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body), signal:controller.signal, cache:'no-store',
    });
    if (response.status === 204) return null;
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 429) throw new Error('Muitas tentativas. Aguarde 15 minutos antes de tentar novamente.');
      if (response.status === 404) throw new Error('A API ainda não está conectada a este endereço. Confira a configuração de publicação.');
      throw new Error(typeof data?.erro === 'string' ? data.erro : 'Não foi possível concluir a solicitação. Tente novamente.');
    }
    return data;
  } finally { clearTimeout(timeout); }
}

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
  $('portal-view').hidden = true; $('login-view').hidden = false;
  $('login-form').reset(); $('password').type = 'password';
  $('password-toggle').textContent = 'Mostrar';
  $('password-toggle').setAttribute('aria-label','Mostrar senha');
  $('password-toggle').setAttribute('aria-pressed','false');
  $('login-status').textContent = message;
  document.querySelectorAll('[data-fullname],[data-firstname],[data-student-number],[data-course],[data-initials]').forEach(node => {node.textContent = '';});
  document.querySelector('.skip-link').href = '#main';
  demoMode = false;
  $('subject-search').value = ''; $('subject-filter').value = 'todas'; renderSubjects();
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
  const subjects = exampleSubjects.filter(item =>
    (filter === 'todas' || item.status === filter) && normalize(item.codigo + ' ' + item.nome).includes(query));
  const list = $('subject-list'); list.replaceChildren();
  for (const item of subjects) {
    const card = node('article','card discipline-card');
    const top = node('div','subject-card-top');
    top.append(node('span','discipline-code',item.codigo),node('span',item.status === 'aprovada' ? 'tag approved-tag' : 'tag',item.status === 'aprovada' ? 'Concluída' : 'Em curso'));
    card.append(top,node('h2','subject-title',item.nome),node('p','',item.professor));
    const details = node('div','subject-details');
    details.append(node('span','',item.horario),node('span','',item.periodo + ' · 60 h · Exemplo'));
    card.append(details); list.append(card);
  }
  $('subject-count').textContent = subjects.length + (subjects.length === 1 ? ' disciplina demonstrativa' : ' disciplinas demonstrativas');
  $('subject-empty').hidden = subjects.length !== 0;
}
function renderNotes() {
  const body = $('notes-body'); body.replaceChildren();
  for (const item of exampleSubjects) {
    const row = node('tr');
    const heading = node('th',''); heading.scope = 'row';
    heading.append(node('strong','',item.nome),node('span','note-code',item.codigo)); row.append(heading);
    row.append(node('td','',item.periodo));
    row.append(node('td',item.nota === null ? 'not-released' : 'numeric-note',item.nota === null ? 'Não lançada' : item.nota.toLocaleString('pt-BR',{minimumFractionDigits:1})));
    row.append(node('td','',item.frequencia + '%'));
    const status = node('td',''); status.append(node('span',item.status === 'aprovada' ? 'tag approved-tag' : 'tag',item.status === 'aprovada' ? 'Aprovada' : 'Em curso')); row.append(status);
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
    ? 'Um catálogo demonstrativo para conhecer seu espaço acadêmico.'
    : current === 'notas' ? 'Exemplos de resultados e frequência por disciplina.' : 'Sua vida acadêmica em um só lugar.';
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
}

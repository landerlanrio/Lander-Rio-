/* Preferências locais da central. Somente identificadores fixos, nunca dados do diário. */
(() => {
  'use strict';
  const slot = document.querySelector('#lr-tools-shortcuts');
  if (!slot) return;
  const key = 'lr.tools.shortcuts.v1';
  const names = new Map([
    ['/meu-treino/', 'Meu diário'],
    ['/treino/', 'Ficha de treino'],
    ['/dieta/', 'Alimentação'],
    ['/meu-treino/#movimentos', 'Exercícios em 3D'],
    ['/meu-treino/#stats', 'Evolução'],
    ['/ferramentas/custo-da-proteina/', 'Custo da proteína'],
    ['/conteudos/planejar-compras-refeicoes-semana/', 'Lista de compras']
  ]);
  const original = [...document.querySelectorAll('#hub .hub-feature, #ferramentas .hub-links > a')]
    .filter(a => names.has(a.getAttribute('href')));
  const links = new Map(original.map(a => [a.getAttribute('href'), a]));
  if (!links.size) return;
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const settings = node('details');
  const title = node('summary', 'Favoritos e recentes');
  const hint = node('p', 'Marque seus favoritos. As escolhas ficam só neste navegador.');
  const controls = node('div', '', 'ls-choices');
  const auto = node('label', '', 'ls-toggle');
  const checkbox = node('input');
  checkbox.type = 'checkbox';
  auto.append(checkbox, 'Lembrar os 3 últimos atalhos usados aqui');
  const info = node('p', 'Os favoritos não se repetem nos recentes. Desmarque para apagar o histórico. Os resultados ficam fora da lista.');
  const clear = node('button', 'Limpar recentes', 'ls-clear');
  clear.type = 'button';
  const status = node('p', '', 'ls-status');
  status.setAttribute('role','status');
  const bar = node('div', '', 'ls-bar');
  const buttons = new Map();
  const empty = () => ({favorites:[], remember:false, recent:[]});
  const list = v => Array.isArray(v) ? [...new Set(v.filter(id => links.has(id)))] : [];
  let data = empty();
  function sync() {
    try {
      const parsed = JSON.parse(localStorage.getItem(key));
      data = {favorites:list(parsed?.favorites), remember:parsed?.remember === true,
        recent:parsed?.remember === true ? list(parsed.recent).slice(0,3) : []};
      status.textContent = '';
    } catch {
      data = empty();
      status.textContent = 'Preferências indisponíveis. As ferramentas continuam acessíveis abaixo.';
    }
    render();
  }
  function set(next, msg, redraw = true) {
    try {
      if (!next.remember && !next.favorites.length) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(next));
      data = next;
      status.textContent = msg;
    } catch {
      status.textContent = 'Não foi possível salvar. Confira as permissões do navegador.';
    }
    if (redraw) render();
  }
  function addGroup(label, group) {
    if (!group.length) return;
    const nav = node('nav');
    nav.setAttribute('aria-label', label);
    nav.append(node('span',label));
    for (const id of group) {
      const a = node('a', names.get(id));
      a.setAttribute('href', id);
      nav.append(a);
    }
    bar.append(nav);
  }
  function render() {
    buttons.forEach((btn,id) => btn.setAttribute('aria-pressed', String(data.favorites.includes(id))));
    checkbox.checked = data.remember;
    clear.hidden = !data.remember || !data.recent.length;
    bar.replaceChildren();
    addGroup('Favoritos', data.favorites);
    addGroup('Recentes', data.recent.filter(id => !data.favorites.includes(id)));
  }
  for (const id of links.keys()) {
    const btn = node('button',names.get(id));
    btn.type = 'button';
    btn.onclick = () => {
      const has = data.favorites.includes(id);
      const favorites = has ? data.favorites.filter(x => x !== id) : [...data.favorites,id];
      set({...data,favorites}, has ? 'Removido dos favoritos.' : 'Adicionado aos favoritos.');
    };
    buttons.set(id,btn);
    controls.append(btn);
  }
  checkbox.onchange = () => set({...data, remember:checkbox.checked, recent:[]},
    checkbox.checked ? 'Histórico local ativado.' : 'Histórico desativado e apagado.');
  clear.onclick = () => {
    set({...data, recent:[]}, 'Histórico apagado.');
    checkbox.focus({preventScroll:true});
  };
  function remember(e) {
    if (!data.remember || e.defaultPrevented || (e.type === 'auxclick' && e.button !== 1)) return;
    const id = e.target.closest('a')?.getAttribute('href');
    if (!links.has(id)) return;
    set({...data, recent:[id, ...data.recent.filter(x => x !== id)].slice(0,3)}, '', false);
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.type === 'auxclick') setTimeout(render, 0);
  }
  for (const el of [...original,bar]) {
    el.addEventListener('click',remember);
    el.addEventListener('auxclick',remember);
  }
  settings.append(title,hint,controls,auto,info,clear,status);
  slot.append(settings,bar);
  window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) sync(); });
  sync();
  slot.hidden = false;
})();

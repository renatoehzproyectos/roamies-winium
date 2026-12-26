// Pantalla de inicio: flotante, claves (arrastrar para ordenar), voz y registro de fallos.
(() => {
  const invoke = window.__TAURI__?.core?.invoke; if (!invoke) return;
  const send = (msg) => invoke('sidecar_send', { msg }).catch(() => {});
  const LINKS = { anthropic: 'https://platform.claude.com/settings/keys', openai: 'https://platform.openai.com/api-keys', gemini: 'https://aistudio.google.com/apikey',
    xai: 'https://console.x.ai/team/default/api-keys', moonshot: 'https://platform.kimi.ai/console/api-keys', 'kimi-code': 'https://www.kimi.com/code/console',
    glm: 'https://z.ai/manage-apikey/apikey-list', minimax: 'https://platform.minimax.io/console/keys', xiaomi: 'https://platform.xiaomimimo.com/', deepseek: 'https://platform.deepseek.com/api_keys',
    sakana: 'https://console.sakana.ai/', openrouter: 'https://openrouter.ai/settings/keys', huggingface: 'https://huggingface.co/settings/tokens', opencode: 'https://opencode.ai/console', 'opencode-go': 'https://opencode.ai/console' };
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const css = el('style', { textContent: `#frame{margin:0 auto}body{background:#0a1919}#nav-listening,#nav-shortcuts,#nav-appearance{display:none!important}
#ini{position:fixed;inset:0;z-index:50;box-sizing:border-box;padding:24px 32px;background:#0a1919;color:#e8fffa;font:14px 'Segoe UI',system-ui;display:grid;grid-template:auto minmax(0,1fr) minmax(0,1fr)/minmax(0,1.6fr) minmax(0,1fr);gap:16px}#ini[hidden]{display:none}
#ini header{grid-column:1/-1;display:flex;align-items:center;gap:20px}#ini h1{margin:0 auto 0 0;color:#78ffe2;font-size:28px}#ini h2{font-size:15px;margin:0 0 8px;color:#78ffe2}
#ini section{background:#112426;border-radius:14px;padding:16px;overflow:auto}#ini section:first-of-type{grid-row:2/4}
#ini .f{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;gap:4px 8px;align-items:center;padding:10px 0;border-top:1px solid #1e3a3a}
#ini .f a{grid-column:1/-1;font-size:12px;color:#8fc9bd;word-break:break-all}#ini b{font-weight:600}#ini b.ok::before{content:'● ';color:#78ffe2}#ini [draggable]{cursor:grab}
#ini input,#ini select{background:#071212;color:inherit;border:1px solid #2b5552;border-radius:8px;padding:7px;min-width:0}
#ini button{background:#78ffe2;color:#062220;border:0;border-radius:8px;padding:8px 14px;cursor:pointer}#ini header button{background:#1e3a3a;color:#e8fffa}
#ini [role=switch]{appearance:none;width:48px;height:26px;border-radius:13px;padding:0;position:relative;vertical-align:middle;cursor:pointer}
#ini [role=switch]::after{content:'';position:absolute;top:3px;left:4px;width:18px;height:18px;border-radius:9px;background:#e8fffa}#ini [role=switch]:checked{background:#2f8f7d}#ini [role=switch]:checked::after{left:25px}
#note{z-index:60}#ini pre{white-space:pre-wrap}` });
  const root = el('div', { id: 'ini' }), back = el('button', { textContent: 'Inicio', onclick: () => { root.hidden = false; } });
  back.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:40';
  document.head.append(css); document.body.append(back, root);
  let aviso = '', state, drag, floating = false;
  const keyRow = (ph, save, kinds) => {
    const input = el('input', { type: 'password', placeholder: ph });
    const sel = kinds ? el('select', {}, ...kinds.map((k) => el('option', { value: k.id, textContent: k.label }))) : '';
    return [sel || el('span'), input, el('button', { textContent: 'Guardar', onclick: () => { if (input.value.trim()) { save(input.value.trim(), sel.value); input.value = ''; } } })];
  };
  const link = (url) => el('a', { href: url, textContent: url, onclick: (e) => { e.preventDefault(); send({ type: 'open_link', url }); } });
  function draw() {
    const order = state.order ?? [], rank = (p) => (order.includes(p.id) ? order.indexOf(p.id) : 99);
    const list = (state.providers ?? []).filter((p) => p.key).sort((a, b) => rank(a) - rank(b));
    const ids = list.map((p) => p.id);
    const rows = list.map((p) => el('div', { className: 'f', draggable: true,
      ondragstart: () => { drag = p.id; }, ondragover: (e) => e.preventDefault(),
      ondrop: () => { if (!drag || drag === p.id) return; const to = ids.indexOf(p.id); ids.splice(ids.indexOf(drag), 1); ids.splice(to, 0, drag); send({ type: 'panel_order', order: ids }); } },
      el('b', { textContent: p.label, className: p.keySaved || p.on ? 'ok' : '', title: p.keySaved || p.on ? 'Conectado' : 'Sin conectar' }),
      ...keyRow('Clave API', (key, kind) => send({ type: 'panel_key', provider: p.id, key, kind: kind || p.id }), p.kinds), LINKS[p.id] ? link(LINKS[p.id]) : ''));
    const log = (state.failLog ?? []).join('\n');
    root.replaceChildren(
      el('header', {}, el('h1', { textContent: 'Jarvis' }), el('span', { role: 'status', textContent: aviso }), el('label', {}, el('input', { type: 'checkbox', role: 'switch', checked: floating, onchange: (e) => { floating = e.target.checked; send({ type: 'burbuja', on: floating }); if (floating) invoke('panel_hide'); } }), ' Jarvis flotante'),
        el('button', { textContent: 'Exportar', onclick: () => send({ type: 'panel_exportar' }) }), el('button', { textContent: 'Importar', onclick: () => send({ type: 'panel_importar' }) }), el('button', { textContent: 'Interfaz', onclick: () => { send({ type: 'lienzo', on: true }); invoke('panel_hide'); } }), el('button', { textContent: 'Cerrar', onclick: () => invoke('panel_hide') }), el('button', { textContent: 'Lo demás', onclick: () => { root.hidden = true; } })),
      el('section', {}, el('h2', { textContent: 'Inteligencias (arrastra: de mejor a peor)' }), el('button', { textContent: 'Verificar claves guardadas', onclick: () => { aviso = 'Verificando…'; draw(); send({ type: 'panel_verificar' }); } }), ...rows),
      el('section', {}, el('h2', { textContent: `Voz de Jarvis (Fish Audio) · ${state.fishKey ? 'conectada' : 'sin clave'}` }),
        el('div', { className: 'f' }, el('span', { textContent: 'Clave' }), ...keyRow('Clave de Fish Audio', (key) => send({ type: 'panel_fishkey', key })), link('https://fish.audio/app/api-keys'))),
      el('section', {}, el('h2', { textContent: 'Registro de fallos' }), el('pre', { textContent: log || 'Sin fallos.' }),
        el('button', { textContent: 'Copiar', onclick: () => navigator.clipboard.writeText(log) })));
  }
  window.__burbujaOff = () => { floating = false; if (state) draw(); };
  const marco = el('iframe', { src: 'interfaz/index.html', title: 'Interfaz' });
  const tema = el('input', { placeholder: 'Escribe un tema y pulsa Enter', onkeydown: (e) => { if (e.key === 'Enter' && tema.value.trim()) { marco.contentWindow.postMessage({ tema: tema.value.trim() }, '*'); tema.value = ''; } } });
  const orden = (o) => () => marco.contentWindow.postMessage({ orden: o }, '*');
  const barra = el('div', {}, tema, el('button', { textContent: 'Atrás', onclick: orden('atras') }), el('button', { textContent: 'Limpiar', onclick: orden('limpiar') }), el('button', { textContent: 'Volver', onclick: () => { lienzo.hidden = true; } }));
  const lienzo = el('div', { hidden: true }, marco, barra);
  lienzo.style.cssText = 'position:fixed;inset:0;z-index:55;background:#000';
  marco.style.cssText = 'width:100%;height:100%;border:0';
  barra.style.cssText = 'position:absolute;left:50%;bottom:20px;transform:translateX(-50%);display:flex;gap:8px';
  tema.style.cssText = 'width:360px;padding:10px;border-radius:10px;border:1px solid #2b5552;background:#0a1919;color:#e8fffa';
  document.body.append(lienzo);
  addEventListener('message', (e) => { if (e.source === marco.contentWindow && e.data?.diagrama) send({ type: 'panel_diagrama', id: e.data.id, body: e.data.diagrama }); });
  const prev = window.__panel;
  window.__panel = (m) => {
    if (m.kind === 'diagrama') { marco.contentWindow.postMessage({ id: m.id, res: m.res }, '*'); return; }
    prev?.(m);
    if (m.kind === 'note' && m.text) { aviso = m.text; if (state) draw(); }
    if (m.kind === 'state') { state = m.state; if (!root.contains(document.activeElement) || document.activeElement.tagName === 'BUTTON') draw(); }

  };
})();

// Lo demás: español, categorías y el mismo estilo que Inicio. También funciona en la vista previa.
(() => {
  const pages = [['Jarvis', [['home', 'Conversar'], ['memory', 'Memoria'], ['abilities', 'Habilidades']]],
    ['Ajustes', [['model', 'Modelos'], ['speaking', 'Voz'], ['general', 'General'], ['about', 'Acerca de']]]];
  const nav = document.querySelector('.nav'); if (!nav) return;
  for (const [title, items] of pages) {
    nav.append(Object.assign(document.createElement('li'), { className: 'cat', textContent: title }));
    for (const [id, name] of items) { const b = document.getElementById(`nav-${id}`); if (!b) continue; const text = [...b.childNodes].find((n) => n.nodeType === 3 && n.nodeValue.trim()); if (text) text.nodeValue = name; b.parentElement.className = ''; nav.append(b.parentElement); }
  }
  const quit = document.querySelector('#head-quit .no'), yes = document.querySelector('#head-quit .yes');
  if (quit) quit.textContent = 'Salir'; if (yes) yes.textContent = 'Confirmar';
  document.head.append(Object.assign(document.createElement('style'), { textContent: `#nav-listening,#nav-shortcuts,#nav-appearance,#nav-whatsnew,.nav li:has(#nav-listening,#nav-shortcuts,#nav-appearance,#nav-whatsnew),.navi kbd,[class*=kbd],[class*=keys]{display:none!important}.nav{justify-content:flex-start}
.nav .cat{list-style:none;color:#78ffe2;font:600 13px 'Segoe UI',system-ui;padding:14px 10px 4px}.navi{border-radius:8px;white-space:nowrap;font-size:13px}.navi[aria-current=page]{background:#1e3a3a;color:#78ffe2}` }));
})();

// Textos fijos del panel anterior, en español.
(() => {
  const es = { Ready: 'Listo', 'Ask about an area': 'Preguntar sobre una zona', 'Show list': 'Ver lista', 'New chat': 'Nuevo chat', 'Recent activity': 'Actividad reciente',
    'Saved to memory': 'Guardado en memoria', 'Searched the web': 'Búsqueda en la web', 'Looked at your screen': 'Miró tu pantalla', now: 'ahora' };
  const run = () => {
    const walk = document.createTreeWalker(document.getElementById('frame') ?? document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) { if (/^(⌥⌘|Ctrl\+Shift)$/.test(n.nodeValue.trim())) n.nodeValue = ''; const t = es[n.nodeValue.trim()]; if (t) n.nodeValue = t; }
    for (const i of document.querySelectorAll('[placeholder="Ask Roamie…"]')) i.placeholder = 'Pregúntale a Jarvis…';
  };
  new MutationObserver(run).observe(document.body, { subtree: true, childList: true, characterData: true }); run();
})();

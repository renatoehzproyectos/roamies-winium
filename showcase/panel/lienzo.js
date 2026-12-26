const invoke = window.__TAURI__?.core?.invoke ?? (async () => {}), m = document.getElementById('m'), t = document.getElementById('t');
const send = (msg) => invoke('sidecar_send', { msg });
const marco = (data) => m.contentWindow.postMessage(data, '*');
t.onkeydown = (e) => { if (e.key === 'Enter' && t.value.trim()) { marco({ tema: t.value.trim() }); t.value = ''; } };
document.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => marco({ orden: b.dataset.o }); });
document.getElementById('x').onclick = () => send({ type: 'lienzo', on: false });
addEventListener('message', (e) => { if (e.source === m.contentWindow && e.data?.diagrama) send({ type: 'panel_diagrama', id: e.data.id, body: e.data.diagrama }); });
window.__lienzo = (msg) => { if (msg.kind === 'tema') marco({ tema: msg.tema }); if (msg.kind === 'diagrama') marco({ id: msg.id, res: msg.res }); };

// Solo los paneles y la barra capturan el ratón; el resto del escritorio sigue usable.
let pulsado = false;
setInterval(() => {
  const d = m.contentDocument; if (!d) return;
  const els = [document.querySelector('nav'), ...d.querySelectorAll('#glass > .pane:not(.ghost):not(.portal), #glass > .crumb')];
  const rects = els.map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height).map((r) => [r.x - 8, r.y - 8, r.width + 16, r.height + 16]);
  send({ type: 'zonas', rects: pulsado ? [[0, 0, innerWidth, innerHeight]] : rects });
}, 60);
m.onload = () => { const d = m.contentDocument; d.addEventListener('mousedown', () => { pulsado = true; }); d.addEventListener('mouseup', () => { pulsado = false; });
  const tema = window.__tema || localStorage.getItem('tema'); window.__tema = null; if (tema) { localStorage.removeItem('tema'); setTimeout(() => marco({ tema }), 600); } };
addEventListener('storage', (e) => { if (e.key === 'tema' && e.newValue) { localStorage.removeItem('tema'); marco({ tema: e.newValue }); } });

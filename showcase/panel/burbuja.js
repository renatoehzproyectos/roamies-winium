(() => {
const $=(i)=>document.getElementById(i), REDUCED=matchMedia('(prefers-reduced-motion: reduce)');
  const LED = [[4, 16, 18], [14, 92, 96], [40, 196, 184], [120, 255, 226], [230, 255, 250]];
const live=new Set(); let pointer=null;
  const ACT_SECS = { hype: 2.8, upset: 3.4, wave: 3.1, remind: 3.1, motivate: 3.1 };
  const POSES = {
    think: (t) => ({ arms: 1, tl: [-0.08, 0.5 + Math.sin(t * 2) * 0.03], tr: [0.98, 0.34], mouth: Math.sin(t * 0.9) > 0.6 ? 'o' : 'flat', brow: 'raised' }),
    concerned: () => ({ arms: 0.7, tl: [-0.45, 0.95], tr: [0.45, 0.95], mouth: 'frown', brow: 'raised' }),
  };
  // A Roamie on a canvas of w×h CSS px: the one on screen at half scale (the app's unit, every dot half size), so
  // each size shows its own art (the full face, the small one, the pointer) at its real size next to the others.
  const ZOOM = 0.85, UNIT = 340;
  function liveRoamie(canvas, w, h, { look = 'classic', y = 0.56, form = 'default' } = {}) {
    if (!window.Roamie?.ditherKit) return null;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    const z = ZOOM, unit = UNIT;
    w /= z; h /= z;
    const env = {
      w, h, dpr, t: 0, unit, transparent: true, spawn: { x: w / 2, y: h * y },
      safe: { left: 0, right: 0, top: 0, bottom: 0 }, mouse: { x: w / 2, y: h * y, inside: false, active: false }, sleepy: 0, reduced: REDUCED.matches,
    };
    let K = null, clock = 0, actUntil = 0;
    const me = {
      pose: null, look, form,
      kit: Roamie.ditherKit({
        id: 'panel', label: 'Panel', compactReactions: true, matrix: true, pixel: 1.3, glow: 0.55, speed: 80, pal: LED,
        // busy: no acts of its own; pose: whatever's going on, except while it's acting something out.
        plugin: (kit) => { K = kit; return { busy: () => true, pose: () => (clock < actUntil ? null : POSES[me.pose]?.(clock) ?? null) }; },
      }).create(env),
      act(name) { if (!K || REDUCED.matches) return; K.startAct(name); actUntil = clock + (ACT_SECS[name] ?? 3); },
      setLook(l) { if (l === me.look) return; me.look = l; me.kit.setLook(l); },
      setForm(f) { if (f === me.form) return; me.form = f; me.kit.setForm(f); },
      appear(v = 'materialize') { me.kit.appear(REDUCED.matches ? 'crt' : v, w / 2, h * y); },
      step(dt) {
        clock += dt; env.t += dt; env.reduced = REDUCED.matches;
        // Eyes on the cursor, wherever it is in the panel; looking ahead when it's away.
        const r = canvas.getBoundingClientRect();
        if (pointer) Object.assign(env.mouse, { x: (pointer[0] - r.left) / z, y: (pointer[1] - r.top) / z, inside: true, active: true });
        else Object.assign(env.mouse, { x: w * 1.6, y: h * y, inside: true, active: true });
        me.kit.update(dt, env);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(dpr * z, 0, 0, dpr * z, 0, 0);
        ctx.save(); me.kit.draw(ctx, env); ctx.restore();
      },
    };
    me.kit.setLook(look); me.kit.setForm(form); me.kit.resize(env);
    me.kit.mover.anchor = { x: w / 2, y: h * y, r: 1.5 };
    me.kit.vanish(null, true);
    live.add({ me, canvas });
    return me;
  }

const invoke = window.__TAURI__?.core?.invoke ?? (async () => {});
const av = liveRoamie($('av'), 180, 150, { look: 'jarvis' }); av?.appear();
let last = 0, id = 0;
const loop = (now) => { requestAnimationFrame(loop); av?.step(Math.min(1/30, (now - (last || now)) / 1000)); last = now; };
requestAnimationFrame(loop);
addEventListener('pointermove', (e) => { pointer = [e.clientX, e.clientY]; });
$('mover').onmousedown = (e) => { if (e.button === 0 && !e.target.closest('button')) invoke('drag_window'); };
$('d').onclick = () => invoke('sidecar_send', { msg: { type: 'lienzo', on: true } });
$('x').onclick = () => invoke('sidecar_send', { msg: { type: 'burbuja', on: false } });
const say = (text) => { $('r').hidden = !text; $('r').textContent = text; };
$('t').onkeydown = (e) => { const v = $('t').value.trim(); if (e.key !== 'Enter' || !v) return; say('Pensando…'); if (av) av.pose = 'think'; invoke('sidecar_send', { msg: { type: 'panel_ask', id: ++id, text: v } }); $('t').value = ''; };
window.__burbuja = (m) => {
  const text = m.kind === 'asked' ? m.error : m.text;
  if (typeof text !== 'string' || !text) return;
  say(text); if (av) { av.pose = null; if (m.kind === 'say') av.act('wave'); }
};
})();

(() => {
  const $ = (i) => document.getElementById(i), inv = window.__TAURI__?.core?.invoke ?? (async () => {}), t = $('t'), r = $('r');
  const leer = () => JSON.parse(localStorage.getItem('historial') || '[]');
  const anotar = (s) => localStorage.setItem('historial', JSON.stringify([...leer(), s].slice(-60)));
  const enter = t.onkeydown;
  t.onkeydown = (e) => {
    const v = t.value.trim();
    if (e.key !== 'Enter' || !v) return;
    anotar('Tú: ' + v);
    if (/^(dibuja|diagrama|esquema)\b/i.test(v)) { localStorage.setItem('tema', v.replace(/^\S+\s*/, '') || v); inv('sidecar_send', { msg: { type: 'lienzo', on: true } }); t.value = ''; return; }
    enter(e);
  };
  const recibir = window.__burbuja;
  window.__burbuja = (m) => { recibir(m); if (m.kind === 'say' && m.text) anotar('Jarvis: ' + m.text); };
  document.querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => { t.value = b.dataset.q; t.focus(); if (b.dataset.q.endsWith('.')) t.onkeydown({ key: 'Enter' }); }; });
  $('h').onclick = () => { r.hidden = false; r.textContent = leer().join('\n\n') || 'Sin conversaciones todavía.'; r.scrollTop = r.scrollHeight; };
  $('min').onclick = () => document.body.classList.toggle('min');
  addEventListener('dragover', (e) => e.preventDefault());
  addEventListener('drop', async (e) => {
    e.preventDefault(); const f = e.dataTransfer.files[0]; if (!f) return;
    r.hidden = false;
    if (!/\.(txt|md|csv|json|js|py|html|log)$/i.test(f.name)) { r.textContent = 'Por ahora solo acepto archivos de texto.'; return; }
    t.value = `Sobre ${f.name}: ${(await f.text()).slice(0, 1500).replace(/\s+/g, ' ')}`; t.focus();
  });
  const pos = JSON.parse(localStorage.getItem('pos') || 'null');
  if (pos) inv('sidecar_send', { msg: { type: 'burbuja_pos', ...pos } });
  let antes = '';
  setTimeout(() => setInterval(() => { const p = JSON.stringify({ x: screenX, y: screenY }); if (p !== antes) { antes = p; localStorage.setItem('pos', p); } }, 1000), 3000);
})();

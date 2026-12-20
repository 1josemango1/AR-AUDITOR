'use strict';
/* AR Auditor — prototipo de app de campo (Air Rail). Todo funciona en el móvil, sin servidor. */

const $ = (s, r = document) => r.querySelector(s);
const V = document.getElementById('view');
let CAT = null, AUD = null;
const DOCS = new Map();
let SET = { name: '', email: '', airport: '', lang: 'es', stamp: true };

/* ---------- utilidades ---------- */
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  let val;
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'value') val = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  if (val !== undefined) el.value = val;
  return el;
}
const ICONS = {
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  acta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/><path d="M14.5 16.5l1.5 1.5 3-3"/></svg>',
  photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/></svg>',
  people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><path d="M3 20c.8-3.5 3.2-5 6-5s5.2 1.5 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5c2.5 0 4.3 1.3 5 4"/></svg>',
  shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l9-6 9 6v10H3z"/><path d="M9 20v-6h6v6"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>',
  files: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/></svg>',
  pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a5 5 0 1 1 .8-9.9A6 6 0 0 1 19 9.5a4.3 4.3 0 0 1-1 8.5z"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 20h14"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};
const icon = n => { const s = h('span', { 'aria-hidden': 'true', style: 'display:inline-flex' }); s.innerHTML = ICONS[n]; return s; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
const nowStr = (t = Date.now()) => { const d = new Date(t); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const ymd = s => { const m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(String(s || '').trim()); const d = new Date(); if (m) { let y = m[3]; if (y.length === 2) y = '20' + y; return y + pad(m[2]) + pad(m[1]); } return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); };
const safeName = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ñ/gi, 'n').replace(/[^\p{L}\p{N} ._-]+/gu, '-').replace(/\s+/g, '-').replace(/-{2,}/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 60);
const typeById = id => CAT.types.find(t => t.id === id);
const typeName = id => typeById(id)?.name || id || '';
const LANGS = [{ v: 'es', t: 'Español' }, { v: 'en', t: 'English' }, { v: 'it', t: 'Italiano' }, { v: 'fr', t: 'Français' }];
const langName = l => (LANGS.find(x => x.v === l) || {}).t || l;

function toast(msg, ms = 2800) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), ms); }
function ask(msg, yes = 'Aceptar') {
  return new Promise(res => {
    const d = $('#dlg'); $('#dlgText').textContent = msg; $('#dlgYes').textContent = yes; d.classList.add('on');
    const done = v => { d.classList.remove('on'); $('#dlgYes').onclick = $('#dlgNo').onclick = null; res(v); };
    $('#dlgYes').onclick = () => done(true); $('#dlgNo').onclick = () => done(false);
  });
}

/* ---------- almacenamiento (IndexedDB en el propio móvil) ---------- */
const DB = { db: null, ok: false };
async function dbOpen() {
  try {
    DB.db = await new Promise((res, rej) => {
      const r = indexedDB.open('ar-auditor', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('docs', { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    DB.ok = true;
  } catch (e) { DB.ok = false; }
}
function dbAll() {
  if (!DB.ok) return Promise.resolve([]);
  return new Promise(res => {
    try { const r = DB.db.transaction('docs').objectStore('docs').getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); }
    catch (e) { res([]); }
  });
}
function dbPut(doc) { if (!DB.ok) return; try { DB.db.transaction('docs', 'readwrite').objectStore('docs').put(doc); } catch (e) { console.warn('save', e); } }
function dbDel(id) { if (!DB.ok) return; try { DB.db.transaction('docs', 'readwrite').objectStore('docs').delete(id); } catch (e) { } }
const dirty = new Set(); let saveT = null;
function touch(doc) { doc.updated = Date.now(); DOCS.set(doc.id, doc); dirty.add(doc); clearTimeout(saveT); saveT = setTimeout(flush, 400); queueCloud(doc); }
function flush() { clearTimeout(saveT); for (const d of dirty) dbPut(d); dirty.clear(); }
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
function loadSettings() { try { const s = JSON.parse(localStorage.getItem('ar-settings') || 'null'); if (s) SET = Object.assign(SET, s); } catch (e) { } SET.mail = Object.assign({ actas: '', fotos: '', formacion: '', taller: '' }, SET.mail || {}); }
function saveSettingsLocal() { try { localStorage.setItem('ar-settings', JSON.stringify(SET)); } catch (e) { } }
function saveSettings() { SET.updated = Date.now(); saveSettingsLocal(); queueSettings(); }
async function removeDoc(doc) {
  if (!await ask('¿Eliminar este documento, sus fotos y firmas? También se borra de tu cuenta.', 'Eliminar')) return;
  DOCS.delete(doc.id); dirty.delete(doc); dbDel(doc.id); cloudDelete(doc); go('home', null, { reset: true });
}
async function saveDraft(doc) {
  flush();
  const ok = await cloudSaveNow(doc);
  toast(ok === true ? 'Borrador guardado. Puedes seguir en el móvil o en el PC.' : ok === 'local' ? 'Borrador guardado en este aparato.' : 'Guardado en este aparato. Se subirá a tu cuenta en cuanto haya conexión.', 3800);
  goHome();
}

/* ---------- descargas ---------- */
let DL;
const DLP = (async () => {
  try { DL = (window.claude && typeof window.claude.use === 'function') ? await window.claude.use('downloads') : 'anchor'; }
  catch (e) { DL = null; }
  return DL;
})();
async function saveFile(name, blob) {
  let dl = DL;
  if (dl === undefined) { toast('Preparando descarga…'); dl = await Promise.race([DLP, new Promise(r => setTimeout(() => r(undefined), 10000))]); }
  if (dl === 'anchor') {
    const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000); return true;
  }
  if (!dl) { toast('Aquí no se pueden descargar archivos. Abre la app en el navegador del móvil.', 4500); return false; }
  try { await dl.save({ filename: name, data: blob }); toast('Guardado: ' + name, 3500); return true; }
  catch (e) {
    const c = e && e.code;
    toast(c === 'declined' ? 'Descarga cancelada' : c === 'rate_limited' ? 'Espera un momento y vuelve a intentarlo' : c === 'host_unavailable' ? 'Esta app no puede guardar archivos: abre el enlace en el navegador o en un ordenador' : 'No se pudo guardar el archivo', 4500);
    return false;
  }
}

/* ---------- fotos ---------- */
const isrc = o => (o && (o.d || o.img || (o.aid ? '/_blob/' + o.aid : ''))) || 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function compress(file, stamp) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImg(url);
    const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k), hh = Math.round(img.naturalHeight * k);
    const c = document.createElement('canvas'); c.width = w; c.height = hh;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, hh);
    if (stamp) {
      const fs = Math.max(13, Math.round(w / 48)), bh = fs * 1.9, sq = fs * 1.05;
      x.font = `700 ${fs}px Inter, system-ui, sans-serif`; const mark = 'AR Auditor'; const mw = x.measureText(mark).width;
      x.font = `500 ${fs}px Inter, system-ui, sans-serif`; const tw = x.measureText(stamp).width;
      x.fillStyle = 'rgba(15,22,48,.72)'; x.fillRect(0, hh - bh, fs * 2.2 + mw + fs * 1.1 + tw + fs * .8, bh);
      x.fillStyle = '#e55e5b'; x.fillRect(fs * .6, hh - bh / 2 - sq / 2, sq, sq);
      x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = `700 ${fs}px Inter, system-ui, sans-serif`; x.fillText(mark, fs * 2, hh - bh / 2);
      x.font = `500 ${fs}px Inter, system-ui, sans-serif`; x.fillStyle = '#dfe4f3'; x.fillText(stamp, fs * 2.4 + mw + fs * .4, hh - bh / 2);
    }
    return { id: uid(), ty: 'p', d: c.toDataURL('image/jpeg', 0.72), w, h: hh, t: Date.now() };
  } finally { URL.revokeObjectURL(url); }
}
/* Botón de foto: un <label> con su propio <input type=file> dentro, para que el toque abra el selector
   de forma nativa (sin clics por script, que algunos móviles ignoran). */
const APP_LINK = (window.AR_CONFIG && AR_CONFIG.appLink) || '';
let CAM_TIP = false;
async function takeFiles(files, cb, stamp, fromCamera) {
  if (!files.length) return;
  if (fromCamera && !CAM_TIP && inClaude() && files.every(f => f.lastModified && Date.now() - f.lastModified > 3 * 60 * 1000)) { CAM_TIP = true; setTimeout(() => camHelp('galeria'), 600); }
  for (const f of files) {
    try { const st = SET.stamp ? (typeof stamp === 'function' ? stamp() : stamp) : null; cb(await compress(f, st)); }
    catch (err) { toast('No se pudo leer la foto'); }
  }
}
function camInput(cb, { gallery = false, stamp = null } = {}) {
  const inp = h('input', { type: 'file', accept: 'image/*', class: 'vh', tabindex: '-1', 'aria-hidden': 'true' });
  if (gallery) inp.multiple = true; else inp.setAttribute('capture', 'environment');
  inp.addEventListener('click', e => e.stopPropagation());
  inp.addEventListener('change', () => { const files = [...(inp.files || [])]; inp.value = ''; takeFiles(files, cb, stamp, !gallery); });
  if (!gallery) inp.addEventListener('cancel', () => { if (!CAM_TIP && inClaude()) { CAM_TIP = true; camHelp('cancel'); } });
  return inp;
}
function camLabel(cls, kids, cb, opts = {}) {
  const inp = camInput(cb, opts);
  const lab = h('label', { class: cls, role: 'button', tabindex: '0', 'aria-label': opts.aria || null }, kids, inp);
  const own = () => !opts.gallery && typeof CAMX !== 'undefined' && CAMX.ok() && !CAMX.denied;
  const openOwn = () => { const title = opts.title || (opts.aria || '').replace(/^Foto( de|:)?\s*/i, '') || 'Foto'; cameraOr(inp, opts.burst ? { burst: { title, onShot: cb }, stamp: opts.stamp } : { steps: [{ title, onShot: cb }], stamp: opts.stamp }); };
  lab.addEventListener('click', e => { if (e.target === inp) return; if (own()) { e.preventDefault(); openOwn(); } });
  lab.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); own() ? openOwn() : inp.click(); } };
  return lab;
}
function cameraTour(steps, stamp, after) {
  if (!steps.length) { toast('Ya tienes todas las fotos guiadas'); return; }
  openCamera({ steps, stamp }).then(after, () => { toast(CAMX.denied ? 'Sin permiso para la cámara: actívalo en los ajustes del sitio en Chrome.' : 'No se pudo abrir la cámara', 5000); });
}
function camHelp(reason) {
  const ov = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Ayuda con la cámara' });
  const copy = btn('Copiar enlace', 'dark', async () => { try { await navigator.clipboard.writeText(APP_LINK); toast('Enlace copiado: pégalo en Chrome'); } catch (e) { toast('No se pudo copiar: escríbelo a mano'); } });
  ov.append(h('div', { class: 'box' },
    h('h3', null, reason === 'galeria' ? 'Se ha abierto la galería en vez de la cámara' : '¿No se ha abierto la cámara?'),
    h('p', null, 'Dentro de la app de Claude para Android, los botones de foto abren la galería en lugar de la cámara: la app solo deja elegir fotos ya hechas.'),
    h('p', null, h('b', null, 'Solución: '), 'copia este enlace y pégalo en la barra de direcciones de Chrome (con tu sesión de claude.ai). Allí el botón "Cámara" abre la cámara al momento, y tus borradores también aparecen.'),
    APP_LINK ? h('div', { class: 'linkbox' }, APP_LINK) : null,
    h('p', { class: 'note' }, 'En Chrome: menú ⋮ → "Añadir a pantalla de inicio" para tenerla como una app.'),
    h('p', { class: 'note' }, 'Mientras tanto: haz las fotos con la cámara del móvil y súbelas con "Galería" o "Subir varias".'),
    h('div', { class: 'acts' }, btn('Cerrar', 'ghost', () => ov.remove()), APP_LINK ? copy : null)));
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.append(ov);
}
function viewPhoto(p) {
  const ov = h('div', { style: 'position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px;gap:10px', role: 'dialog', 'aria-label': 'Foto' },
    h('img', { src: isrc(p), alt: p.tag || 'Foto', style: 'max-width:100%;max-height:80vh;border-radius:8px' }),
    h('div', { style: 'color:#fff;font-size:14px' }, [p.tag, nowStr(p.t)].filter(Boolean).join(' · ')),
    h('button', { class: 'btn', type: 'button' }, 'Cerrar'));
  ov.onclick = () => ov.remove(); document.body.append(ov);
}
function strip(arr, onChange, cap) {
  const w = h('div', { class: 'thumbs' });
  const paint = () => {
    w.replaceChildren(...arr.map((p, i) => {
      const im = h('img', { src: isrc(p), alt: p.tag || 'Foto', loading: 'lazy' }); im.onclick = () => viewPhoto(p);
      const del = h('button', { type: 'button', 'aria-label': 'Eliminar foto' }, '×');
      del.onclick = async () => { if (await ask('¿Eliminar esta foto?', 'Eliminar')) { const [gone] = arr.splice(i, 1); dropAsset(gone); onChange(); paint(); } };
      return h('figure', null, im, del, cap ? h('figcaption', null, cap(p)) : null);
    }));
  };
  paint(); w.repaint = paint; return w;
}
function photoBlock(doc, arr, stamp, tag) {
  const s = strip(arr, () => touch(doc), p => p.tag || '');
  const add = ph => { if (tag) ph.tag = typeof tag === 'function' ? tag() : tag; arr.push(ph); touch(doc); s.repaint(); };
  const b1 = camLabel('btn sm', [icon('cam'), 'Cámara'], add, { stamp });
  const b2 = camLabel('btn sm ghost', [icon('photo'), 'Galería'], add, { gallery: true, stamp });
  return h('div', { class: 'more' }, h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, b1, b2), s);
}
function slot(label, get, set, stamp) {
  const inner = h('span', { class: 'sin' });
  const b = camLabel('slot', inner, ph => { ph.tag = label; set(ph); paint(); }, { stamp, aria: 'Foto: ' + label, title: label });
  b.repaint = () => paint();
  const paint = () => { const p = get(); b.classList.toggle('has', !!p); inner.replaceChildren(...(p ? [h('img', { src: isrc(p), alt: label }), h('span', null, label)] : [icon('cam'), h('span', null, label)])); };
  paint(); return b;
}

/* ---------- firma ---------- */
function signPad(title, who) {
  return new Promise(res => {
    const m = $('#sigModal'), c = $('#sigCanvas');
    $('#sigTitle').textContent = title; $('#sigWho').textContent = who || ''; m.classList.add('on');
    const r = c.getBoundingClientRect(); const dpr = Math.max(1, window.devicePixelRatio || 1);
    c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    const x = c.getContext('2d'); const clear = () => { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); };
    clear(); x.lineWidth = 2.4 * dpr; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0b1a4a';
    let drawing = false, any = false, last = null;
    const pos = e => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) * dpr, (e.clientY - b.top) * dpr]; };
    c.onpointerdown = e => { e.preventDefault(); drawing = true; any = true; try { c.setPointerCapture(e.pointerId); } catch (_) { } last = pos(e); x.beginPath(); x.arc(last[0], last[1], x.lineWidth / 2, 0, 7); x.fillStyle = '#0b1a4a'; x.fill(); };
    c.onpointermove = e => { if (!drawing) return; const p = pos(e); x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(p[0], p[1]); x.stroke(); last = p; };
    c.onpointerup = c.onpointercancel = () => { drawing = false; };
    const close = v => { m.classList.remove('on'); $('#sigOk').onclick = $('#sigCancel').onclick = $('#sigClear').onclick = null; res(v); };
    $('#sigClear').onclick = () => { clear(); any = false; };
    $('#sigCancel').onclick = () => close(null);
    $('#sigOk').onclick = () => {
      if (!any) { toast('Firma vacía'); return; }
      const o = document.createElement('canvas'); const W = 600, H = Math.round(600 * c.height / c.width);
      o.width = W; o.height = H; o.getContext('2d').drawImage(c, 0, 0, W, H);
      close({ id: uid(), ty: 's', img: o.toDataURL('image/png'), w: W, h: H, at: Date.now() });
    };
  });
}
function sigBox(holder, key, title, who, onChange) {
  const box = h('div', { class: 'sig', role: 'button', tabindex: '0' }); const meta = h('div', { class: 'signed' });
  const paint = () => { const s = holder[key]; box.replaceChildren(s ? h('img', { src: isrc(s), alt: 'Firma' }) : 'Toca aquí para firmar'); meta.textContent = s ? `Firmado ${nowStr(s.at)}` : ''; };
  const go_ = async () => { const s = await signPad(title, typeof who === 'function' ? who() : who); if (s) { dropAsset(holder[key]); holder[key] = s; onChange && onChange(); paint(); } };
  box.onclick = go_; box.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go_(); } };
  paint(); return h('div', null, box, meta);
}

/* ---------- controles ---------- */
function mkF(doc) {
  return (label, obj, key, o = {}) => {
    const inp = o.type === 'textarea' ? h('textarea', { placeholder: o.ph || '', rows: o.rows || 3 }) : h('input', { type: o.type || 'text', placeholder: o.ph || '', inputmode: o.inputmode, autocomplete: 'off', autocapitalize: o.caps });
    inp.value = obj[key] ?? '';
    inp.addEventListener('input', () => { obj[key] = inp.value; touch(doc); o.after && o.after(inp.value); });
    return h('label', { class: 'f' }, label, inp);
  };
}
function chips(opts, cur, onPick, { disabled = () => false, toggle = false } = {}) {
  const w = h('div', { class: 'chips' });
  const btns = opts.map(o => {
    const b = h('button', { class: 'chip' + (o.v === cur ? ' on' : ''), type: 'button', disabled: disabled(o.v) || null, 'aria-pressed': String(o.v === cur) }, o.t);
    b.onclick = () => {
      const was = b.classList.contains('on');
      for (const x of btns) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); }
      if (toggle && was) { onPick(null); return; }
      b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); onPick(o.v);
    };
    return b;
  });
  w.append(...btns); return w;
}
function card(title, ...kids) { return h('div', { class: 'card' }, title ? h('h3', null, title) : null, ...kids); }
function tabsBar(tabs, cur, onTab) {
  const nav = h('div', { class: 'steps', role: 'tablist' }, tabs.map(([k, n]) => { const b = h('button', { type: 'button', class: k === cur ? 'on' : '', role: 'tab', 'aria-selected': String(k === cur) }, n); b.onclick = () => onTab(k); return b; }));
  requestAnimationFrame(() => { const on = nav.querySelector('.on'); if (on) nav.scrollLeft = on.offsetLeft - 20; });
  return nav;
}
function footer(...btns) { return h('div', { class: 'foot' }, ...btns.filter(Boolean)); }
function draftBtn(doc) { const b = h('button', { class: 'btn ghost', type: 'button', title: 'Guardar borrador y volver al inicio' }, icon('save'), h('span', null, 'Borrador')); b.onclick = () => saveDraft(doc); return b; }
function finalFooter(doc) {
  const p = h('button', { class: 'btn', type: 'button' }, icon('pdf'), h('span', null, 'PDF')); p.onclick = () => doPdf(doc);
  const m = h('button', { class: 'btn pri', type: 'button' }, icon('mail'), h('span', null, 'Enviar')); m.onclick = () => doSend(doc);
  return footer(draftBtn(doc), p, m);
}
function stepFooter(doc, prev, next, nextLabel) {
  return footer(draftBtn(doc), prev ? btn('Anterior', '', prev) : null, btn(nextLabel || 'Siguiente', 'dark', next));
}
function btn(txt, cls, fn) { const b = h('button', { class: 'btn ' + (cls || ''), type: 'button' }, txt); b.onclick = fn; return b; }

/* ---------- navegación ---------- */
const NAV = []; let CUR = null; const SCREENS = {};
function go(name, arg, { reset = false } = {}) { if (reset) NAV.length = 0; else if (CUR) NAV.push(CUR); CUR = { name, arg }; draw(); }
function back() { CUR = NAV.pop() || { name: 'home' }; draw(); }
function redraw(arg) { if (arg) CUR.arg = Object.assign({}, CUR.arg, arg); draw(); }
const NAV_SCREENS = ['home', 'docs', 'settings'];
function draw() {
  flush(); V.replaceChildren(); window.scrollTo(0, 0);
  const nav = NAV_SCREENS.includes(CUR.name);
  document.body.classList.toggle('withnav', nav); document.body.classList.toggle('ishome', CUR.name === 'home');
  (SCREENS[CUR.name] || SCREENS.home)(CUR.arg || {});
  paintNav();
}
function setTop(title, isHome) {
  const t = $('#topTitle'); t.replaceChildren();
  if (isHome) t.append(h('span', { class: 'mark' }, h('i'), 'AR Auditor')); else t.textContent = title;
  const nav = NAV_SCREENS.includes(CUR.name);
  $('#backBtn').classList.toggle('on', !nav); $('#homeBtn').classList.toggle('on', !nav);
}
$('#backBtn').onclick = () => back();
$('#homeBtn').onclick = () => goHome();
function goHome() { flush(); cloudKick(); go('home', null, { reset: true }); }
function paintNav() {
  const nb = $('#nav'); if (!nb) return;
  for (const b of nb.querySelectorAll('button[data-k]')) { const on = b.dataset.k === CUR.name; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); }
}
function buildNav() {
  const nb = $('#nav'); if (!nb) return;
  const it = (k, ic, t) => { const b = h('button', { type: 'button', 'data-k': k }, icon(ic), h('span', null, t)); b.onclick = () => go(k, null, { reset: true }); return b; };
  nb.replaceChildren(h('div', { class: 'railbrand' }, h('img', { src: 'banner.jpg', alt: 'Air Rail' }), h('span', null, 'AR Auditor')), it('home', 'home', 'Inicio'), it('docs', 'files', 'Documentos'), it('settings', 'gear', 'Ajustes'));
}

/* ---------- etiquetas por idioma (para el PDF del cliente) ---------- */
const LBL = {
  es: { estado: 'Estado', yes: 'SÍ', no: 'NO', na: 'N/A', obs: 'OBSERVACIONES', surveyTitle: 'ENCUESTA SATISFACCIÓN', surveyCols: ['SÍ / NO', 'COMENTARIOS'], ratingLabel: 'Valoración:', ratingText: 'Por favor, valora del 1 al 10 la calidad del servicio prestado, siendo 1 malo y 10 excelente. En caso de valorar por debajo de 7, indíquenos los motivos.', why: 'Motivo', signLeft: 'RESPONSABLE DE REVISIÓN / COMPAÑÍA', signRight: 'CLIENTE / COMPAÑÍA', name: 'Nombre', company: 'Compañía', dateSign: 'Fecha y firma', pending: 'PENDIENTE DE FIRMA', damages: 'DAÑOS EN CARROCERÍA', damage: 'Daño', photos: 'ANEXO FOTOGRÁFICO', photoRef: 'Foto', client: 'Cliente', elem: 'Elemento', unit: 'Unidad', h: { marca: 'MARCA', modelo: 'MODELO', ns: 'Nº SERIE', ot: 'Nº OT', horas: 'HORAS', lugar: 'LUGAR', fecha: 'FECHA', unidades: 'Nº UNIDADES' }, slots: { front: 'Frontal', back: 'Trasera', left: 'Lateral izquierdo', right: 'Lateral derecho', placa: 'Placa de características', horas: 'Horómetro' }, cond: { B: 'Bien', R: 'Regular', M: 'Mal' }, sn: { S: 'S', N: 'N' } },
  en: { estado: 'Status', yes: 'YES', no: 'NO', na: 'N/A', obs: 'OBSERVATIONS', surveyTitle: 'SATISFACTION SURVEY', surveyCols: ['YES / NO', 'COMMENTS'], ratingLabel: 'Rating:', ratingText: 'Please rate the quality of the service from 1 to 10, 1 being poor and 10 excellent. If below 7, please tell us why.', why: 'Reason', signLeft: 'INSPECTION MANAGER / COMPANY', signRight: 'CUSTOMER / COMPANY', name: 'Name', company: 'Company', dateSign: 'Date and signature', pending: 'SIGNATURE PENDING', damages: 'BODYWORK DAMAGE', damage: 'Damage', photos: 'PHOTO ANNEX', photoRef: 'Photo', client: 'Customer', elem: 'Item', unit: 'Unit', h: { marca: 'MAKE', modelo: 'MODEL', ns: 'SERIAL No.', ot: 'WO No.', horas: 'HOURS', lugar: 'PLACE', fecha: 'DATE', unidades: 'No. OF UNITS' }, slots: { front: 'Front', back: 'Rear', left: 'Left side', right: 'Right side', placa: 'Data plate', horas: 'Hour meter' }, cond: { B: 'Good', R: 'Fair', M: 'Poor' }, sn: { S: 'Y', N: 'N' } },
  it: { estado: 'Stato', yes: 'SÌ', no: 'NO', na: 'N/A', obs: 'OSSERVAZIONI', surveyTitle: 'SONDAGGIO SODDISFAZIONE', surveyCols: ['SÌ / NO', 'COMMENTI'], ratingLabel: 'Valutazione:', ratingText: 'Valuti da 1 a 10 la qualità del servizio prestato, dove 1 è scarso e 10 eccellente. Se la valutazione è inferiore a 7, ci indichi i motivi.', why: 'Motivo', signLeft: 'RESPONSABILE REVISIONE / SOCIETÀ', signRight: 'CLIENTE / SOCIETÀ', name: 'Nome', company: 'Società', dateSign: 'Data e firma', pending: 'FIRMA IN SOSPESO', damages: 'DANNI CARROZZERIA', damage: 'Danno', photos: 'ALLEGATO FOTOGRAFICO', photoRef: 'Foto', client: 'Cliente', elem: 'Componente', unit: 'Unità', h: { marca: 'MARCA', modelo: 'MODELLO', ns: 'Nº SERIE', ot: 'Nº OT', horas: 'ORE', lugar: 'LUOGO', fecha: 'DATA', unidades: 'Nº UNITÀ' }, slots: { front: 'Anteriore', back: 'Posteriore', left: 'Lato sinistro', right: 'Lato destro', placa: 'Targa dati', horas: 'Contaore' }, cond: { B: 'Buono', R: 'Discreto', M: 'Scarso' }, sn: { S: 'S', N: 'N' } },
  fr: { estado: 'État', yes: 'OUI', no: 'NON', na: 'N/A', obs: 'OBSERVATIONS', surveyTitle: 'ENQUÊTE DE SATISFACTION', surveyCols: ['OUI / NON', 'COMMENTAIRES'], ratingLabel: 'Évaluation :', ratingText: 'Merci d\'évaluer de 1 à 10 la qualité du service, 1 étant mauvais et 10 excellent. En dessous de 7, merci de nous en indiquer les raisons.', why: 'Raison', signLeft: 'RESPONSABLE DE LA RÉVISION / SOCIÉTÉ', signRight: 'CLIENT / SOCIÉTÉ', name: 'Nom', company: 'Société', dateSign: 'Date et signature', pending: 'SIGNATURE EN ATTENTE', damages: 'DOMMAGES CARROSSERIE', damage: 'Dommage', photos: 'ANNEXE PHOTOGRAPHIQUE', photoRef: 'Photo', client: 'Client', elem: 'Élément', unit: 'Unité', h: { marca: 'MARQUE', modelo: 'MODÈLE', ns: 'Nº SÉRIE', ot: 'Nº OT', horas: 'HEURES', lugar: 'LIEU', fecha: 'DATE', unidades: 'Nº UNITÉS' }, slots: { front: 'Avant', back: 'Arrière', left: 'Côté gauche', right: 'Côté droit', placa: 'Plaque signalétique', horas: 'Compteur horaire' }, cond: { B: 'Bon', R: 'Moyen', M: 'Mauvais' }, sn: { S: 'O', N: 'N' } },
};
const FAM = {
  en: { familTitle: 'Machine familiarisation process', familWarn: 'WARNING: This familiarisation does not replace the mandatory reading and understanding of the manual by the operators', famil: ['Pre-start inspections', 'Safe operation of the unit', 'Safety systems and warnings', 'Emergency operation', 'Equipment supply (electricity, fuel, AdBlue, etc.)', 'Operator maintenance (daily/weekly)', 'Maintainer maintenance (rental without maintenance)', 'Other:'], familPeopleLabel: 'Staff who received the machine familiarisation', familCols: ['Name and surname', 'ID', 'SIGNATURE'], familAccepted: 'The familiarisation has been accepted and completed' },
  it: { familTitle: 'Processo di familiarizzazione della macchina', familWarn: 'AVVERTENZA: La presente familiarizzazione non sostituisce l\'obbligatoria lettura e comprensione del manuale da parte degli operatori', famil: ['Ispezioni prima dell\'avviamento', 'Utilizzo sicuro dell\'unità', 'Sistemi di sicurezza e avvertenze', 'Funzionamento di emergenza', 'Alimentazione dell\'attrezzatura (elettricità, carburante, AdBlue, ecc.)', 'Manutenzione a cura dell\'operatore (giornaliera/settimanale)', 'Manutenzione a cura del manutentore (noleggio senza manutenzione)', 'Altro:'], familPeopleLabel: 'Personale che ha ricevuto la familiarizzazione', familCols: ['Nome e cognome', 'Documento', 'FIRMA'], familAccepted: 'La familiarizzazione è stata accettata e svolta' },
  fr: { familTitle: 'Processus de familiarisation avec la machine', familWarn: 'AVERTISSEMENT : Cette familiarisation ne remplace pas la lecture et la compréhension obligatoires du manuel par les opérateurs', famil: ['Inspections avant démarrage', 'Utilisation sûre de l\'unité', 'Systèmes de sécurité et avertissements', 'Fonctionnement d\'urgence', 'Alimentation de l\'équipement (électricité, carburant, AdBlue, etc.)', 'Maintenance par l\'opérateur (quotidienne/hebdomadaire)', 'Maintenance par le mainteneur (location sans maintenance)', 'Autres :'], familPeopleLabel: 'Personnel ayant reçu la familiarisation', familCols: ['Nom et prénom', 'Pièce d\'identité', 'SIGNATURE'], familAccepted: 'La familiarisation a été acceptée et réalisée' },
};
const famOf = l => (l === 'es' ? CAT.famil_es : FAM[l]) || CAT.famil_es;
const lab = l => LBL[l] || LBL.es;

/* ---------- actas de máquina ---------- */
const VAR = {
  PRE: { n: 'Inicio de alquiler', s: 'Entrega al cliente', short: 'Inicio alquiler', file: 'Inicio-alquiler' },
  POST: { n: 'Fin de alquiler', s: 'Recogida / devolución', short: 'Fin alquiler', file: 'Fin-alquiler' },
  ENTRADA: { n: 'Entrada en aeropuerto', s: 'Llega la máquina', short: 'Entrada', file: 'Entrada-aeropuerto' },
  SALIDA: { n: 'Salida de aeropuerto', s: 'Sale la máquina', short: 'Salida', file: 'Salida-aeropuerto' },
};
const FAMILY = { GPU_ELECTRICO: 'GPU', GPU_STAGE_V: 'GPU', ESCALERA_REMOLCABLE: 'ESCALERA', CUBA_REMOLCABLE: 'CUBA', ESCALERA_ELECTRICA: 'ESCALERA', CINTA_ELECTRICA: 'CINTA_DIESEL', TOWBARLESS_ELECTRICO: 'TOWBARLESS', JARDINERA: 'AUTOBUS', DEICER: 'CUBA' };
const SLOTS = ['front', 'back', 'left', 'right', 'placa', 'horas'];
const avail = (type, variant) => Object.keys(CAT.tpl[type]?.[variant] || {});
function resolveTpl(type, variant, lang) {
  const notes = []; let t = type;
  if (!CAT.tpl[t]?.[variant]) {
    const f = FAMILY[t];
    if (f && CAT.tpl[f]?.[variant]) { notes.push(`No hay plantilla de ${VAR[variant].n.toLowerCase()} para ${typeName(type)}: se usa la de ${typeName(f)}.`); t = f; }
    else return null;
  }
  const byLang = CAT.tpl[t][variant]; let l = lang;
  if (!byLang[l]) { l = byLang.es ? 'es' : Object.keys(byLang)[0]; notes.push(`Esta acta no existe en ${langName(lang)}: se usa ${langName(l)}.`); }
  return { type: t, variant, lang: l, notes };
}
const tplOf = doc => CAT.tpl[doc.tk.type][doc.tk.variant][doc.tk.lang];
function newActa({ variant, type, lang, hd = {}, batch = null }) {
  const r = resolveTpl(type, variant, lang); if (!r) return null;
  const doc = {
    id: uid(), kind: 'acta', created: Date.now(), status: 'draft', type, variant, tk: { type: r.type, variant: r.variant, lang: r.lang }, notes: r.notes,
    h: Object.assign({ marca: '', modelo: '', ns: '', ot: '', horas: '', lugar: SET.airport || '', fecha: today(), cliente: '' }, hd),
    sl: {}, it: {}, units: [], docu: '', dmg: [], obs: '', fam: { on: false, topics: {}, otros: '', people: [] },
    sv: {}, rating: null, why: '', sig: { ar: null, cl: null }, sn: { ar: SET.name || '', cl: '', clco: hd.cliente || '' }, later: false, ph: [], batch,
  };
  touch(doc); return doc;
}
const stampOf = doc => () => [nowStr(), doc.h.lugar, doc.h.ns || doc.h.ot].filter(Boolean).join(' · ');
function actaCounts(doc) {
  const t = tplOf(doc);
  if (t.kind === 'multi') return { total: doc.units.length, done: doc.units.length, nok: doc.units.filter(u => u.fun === 'N' || u.gol === 'S').length, na: 0 };
  let total = 0, done = 0, nok = 0, na = 0;
  t.sections.forEach((s, si) => s.items.forEach((_, ii) => { total++; const c = doc.it[si + '.' + ii]; if (c && c.s) { done++; if (c.s === 'nok') nok++; if (c.s === 'na') na++; } }));
  return { total, done, nok, na };
}
function statusOf(doc) {
  if (doc.kind === 'acta') return doc.sig.ar && doc.sig.cl ? 'done' : (doc.later || doc.sig.ar || doc.sig.cl) ? 'pending' : 'draft';
  if (doc.kind === 'taller') return doc.sig.ar && doc.sig.sub ? 'done' : (doc.sig.ar || doc.sig.sub) ? 'pending' : 'draft';
  if (doc.kind === 'formacion') return doc.sigF && doc.att.length ? 'done' : 'draft';
  if (doc.kind === 'fotos') return doc.exported ? 'done' : 'draft';
  return 'draft';
}
function actaTabs(doc) {
  const t = tplOf(doc); const tabs = [['datos', 'Datos']];
  if (t.kind === 'multi') tabs.push(['unidades', 'Unidades']); else { tabs.push(['check', 'Checklist'], ['danos', 'Daños']); }
  if (doc.variant === 'PRE' || doc.variant === 'ENTRADA') tabs.push(['fam', 'Familiarización']);
  if (t.survey && t.survey.length) tabs.push(['enc', 'Encuesta']);
  tabs.push(['firmas', 'Firmas y PDF']);
  return tabs;
}

SCREENS.actaNew = (arg) => {
  setTop('Nueva acta de máquina');
  const st = Object.assign({ variant: 'PRE', type: null, lang: SET.lang || 'es', q: '' }, arg || {});
  const save = () => { CUR.arg = st; };
  const typesWrap = h('div', { class: 'types' });
  const langWrap = h('div'); const varWrap = h('div'); const info = h('div', { class: 'note', style: 'margin-top:8px' });
  const startB = btn('Empezar acta', 'pri', () => {
    if (!st.type) { toast('Elige el tipo de máquina'); return; }
    const d = newActa({ variant: st.variant, type: st.type, lang: st.lang }); if (!d) { toast('No hay plantilla para esa combinación'); return; }
    go('acta', { id: d.id, tab: 'datos' });
  });
  const paintVar = () => varWrap.replaceChildren(chips(Object.keys(VAR).map(v => ({ v, t: VAR[v].n })), st.variant, v => { st.variant = v; save(); paintTypes(); paintLang(); }, { disabled: v => st.type ? !resolveTpl(st.type, v, 'es') : false }));
  const paintLang = () => {
    const r = st.type ? resolveTpl(st.type, st.variant, st.lang) : null;
    const av = st.type ? avail(r ? r.type : st.type, st.variant) : ['es', 'en', 'it', 'fr'];
    langWrap.replaceChildren(chips(LANGS, st.lang, v => { st.lang = v; save(); paintLang(); }, { disabled: v => !av.includes(v) }));
    info.textContent = st.type ? (r ? (r.notes.join(' ') || `Plantilla: ${CAT.tpl[r.type][r.variant][r.lang].title}`) : 'No hay plantilla para esta combinación.') : '';
  };
  const paintTypes = () => {
    const q = st.q.trim().toLowerCase();
    typesWrap.replaceChildren(...CAT.types.filter(t => !q || (t.name + ' ' + t.codes.join(' ')).toLowerCase().includes(q)).map(t => {
      const ok = !!resolveTpl(t.id, st.variant, 'es');
      const b = h('button', { type: 'button', class: 'type' + (st.type === t.id ? ' on' : ''), disabled: !ok || null, style: ok ? null : 'opacity:.35', 'aria-pressed': String(st.type === t.id) },
        t.img ? h('img', { src: t.img, alt: '', loading: 'lazy' }) : h('div', { style: 'height:58px;display:grid;place-items:center;background:#fff;border-radius:6px;color:#5d6680;margin-bottom:4px' }, icon('list')),
        h('b', { style: 'display:block;line-height:1.2' }, t.name), h('small', { style: 'color:var(--mute)' }, t.codes.join(' · ')));
      b.onclick = () => { st.type = t.id; save(); paintTypes(); paintVar(); paintLang(); };
      return b;
    }));
  };
  const search = h('input', { type: 'search', placeholder: 'Buscar: GPU, tractor, PBS, loader…', value: st.q, style: 'margin-bottom:10px' });
  search.oninput = () => { st.q = search.value; save(); paintTypes(); };
  paintVar(); paintTypes(); paintLang();
  V.append(
    card('1. ¿Qué acta?', varWrap),
    card('2. Tipo de máquina', search, typesWrap),
    card('3. Idioma del acta', h('div', { class: 'note', style: 'margin-bottom:8px' }, 'El idioma en que la lee y firma el cliente. Solo se activan los que existen para esa máquina.'), langWrap, info),
    card(null, h('div', { class: 'note' }, '¿Tienes la lista de máquinas a entregar? Impórtala y se crean todas las actas rellenas.'), h('div', { style: 'margin-top:8px' }, btn('Importar lista de entregas', 'ghost', () => go('batch')))),
    footer(startB));
};

SCREENS.acta = ({ id, tab = 'datos' }) => {
  const doc = DOCS.get(id); if (!doc) { go('home', null, { reset: true }); return; }
  const t = tplOf(doc); const tabs = actaTabs(doc); if (!tabs.find(x => x[0] === tab)) tab = 'datos';
  setTop(`${VAR[doc.variant].short} · ${typeName(doc.type)}`);
  V.append(tabsBar(tabs, tab, k => redraw({ tab: k })));
  const body = h('div'); V.append(body);
  ACTA[tab](doc, t, body);
  const i = tabs.findIndex(x => x[0] === tab);
  V.append(i < tabs.length - 1 ? stepFooter(doc, i > 0 ? () => redraw({ tab: tabs[i - 1][0] }) : null, () => redraw({ tab: tabs[i + 1][0] }), 'Siguiente') : finalFooter(doc));
};

const ACTA = {
  datos(doc, t, el) {
    const F = mkF(doc); const hd = doc.h; const L = lab(doc.tk.lang);
    for (const n of doc.notes || []) el.append(h('div', { class: 'warn' }, n));
    if (t.warn) el.append(h('div', { class: 'warn' }, 'Plantilla original: ' + t.warn));
    const av = avail(doc.tk.type, doc.tk.variant);
    const langSel = h('select', { 'aria-label': 'Idioma del acta' }, av.map(l => h('option', { value: l }, langName(l)))); langSel.value = doc.tk.lang;
    langSel.onchange = async () => {
      const c = actaCounts(doc);
      if (c.done && !await ask('Cambiar el idioma mantiene las respuestas por posición. Revisa después el checklist. ¿Cambiar?', 'Cambiar')) { langSel.value = doc.tk.lang; return; }
      doc.tk.lang = langSel.value; doc.notes = []; touch(doc); draw();
    };
    el.append(card('Plantilla', h('div', { style: 'font-weight:600;font-size:14px' }, t.title), h('div', { class: 'note', style: 'margin-bottom:8px' }, t.edition || ''), h('label', { class: 'f' }, 'Idioma del acta (lo que lee y firma el cliente)', langSel)));
    const multi = t.kind === 'multi'; const stamp = stampOf(doc);
    const m = card('Máquina',
      h('div', { class: 'grid2' }, F('Marca', hd, 'marca'), F('Modelo', hd, 'modelo')),
      multi ? null : F('Nº de serie', hd, 'ns', { caps: 'characters' }),
      h('div', { class: 'grid2' }, F('Nº OT / AROT', hd, 'ot', { caps: 'characters' }), multi ? h('div') : F('Horas (horómetro)', hd, 'horas', { inputmode: 'decimal' })));
    el.append(m);
    if (!multi) {
      el.append(card('Fotos de la máquina', h('div', { class: 'note', style: 'margin-bottom:8px' }, 'Las 4 esquinas, la placa (nº de serie) y el horómetro. Llevan sello de fecha, lugar y nº de serie.'),
        (() => {
          const name = k => LBL.es.slots[k].replace(' de características', '').replace('Lateral izquierdo', 'Lateral izq.').replace('Lateral derecho', 'Lateral dcho.');
          const els = SLOTS.map(k => slot(name(k), () => doc.sl[k], p => { dropAsset(doc.sl[k]); doc.sl[k] = p; touch(doc); }, stamp));
          const tour = (typeof CAMX !== 'undefined' && CAMX.ok()) ? h('div', { style: 'margin-bottom:10px' }, btn([icon('cam'), 'Hacer todas seguidas'], 'pri full', () => cameraTour(SLOTS.map((k, i) => doc.sl[k] ? null : { title: name(k), onShot: p => { doc.sl[k] = p; touch(doc); els[i].repaint(); } }).filter(Boolean), stamp, () => { }))) : null;
          return [tour, h('div', { class: 'slots' }, els)];
        })()));
    }
    el.append(card('Dónde y para quién',
      h('div', { class: 'grid2' }, F('Lugar / aeropuerto', hd, 'lugar', { caps: 'characters' }), F('Fecha', hd, 'fecha')),
      F('Cliente (compañía)', doc.sn, 'clco', { after: v => { hd.cliente = v; } })));
    el.append(card('Otras fotos', h('div', { class: 'note' }, 'Cualquier otra evidencia que quieras adjuntar al acta.'), photoBlock(doc, doc.ph, stamp, 'General')));
    el.append(h('div', { style: 'text-align:center;margin:18px 0' }, btn('Eliminar esta acta', 'ghost sm', () => removeDoc(doc))));
  },

  check(doc, t, el) {
    const total = t.sections.reduce((a, s) => a + s.items.length, 0);
    const prog = h('div', { style: 'font-size:14px;font-weight:600' }); const bar = h('div', { class: 'bar' }, h('i'));
    const upd = () => { const c = actaCounts(doc); prog.textContent = `${c.done} de ${total} revisados` + (c.nok ? ` · ${c.nok} No OK` : ''); bar.firstChild.style.width = (100 * c.done / Math.max(1, total)) + '%'; };
    el.append(h('div', { style: 'position:sticky;top:56px;z-index:6;background:var(--bg);padding:6px 0 2px;margin-top:-6px' }, prog, bar));
    const stamp = stampOf(doc);
    t.sections.forEach((s, si) => {
      const rows = []; const c = h('div', { class: 'card' });
      const allOk = btn('Todo OK', 'sm ghost', () => { rows.forEach(r => r.fill('ok')); touch(doc); upd(); toast('Marcados como OK los pendientes de esta sección'); });
      c.append(h('div', { class: 'sh' }, h('span', { style: 'flex:1' }, s.t), allOk));
      let prev = null;
      s.items.forEach(([elx, d], ii) => {
        if (elx && d && elx !== prev) c.append(h('div', { style: 'font-size:12px;font-weight:700;color:var(--mute);text-transform:uppercase;letter-spacing:.03em;margin-top:8px' }, elx));
        prev = elx;
        const r = itemRow(doc, si + '.' + ii, (elx && d) ? d : (elx || d), upd, stamp); rows.push(r); c.append(r.el);
      });
      el.append(c);
    });
    const F = mkF(doc);
    el.append(card(t.obsLabel ? cap1(t.obsLabel) : 'Observaciones', F('Observaciones generales del acta', doc, 'obs', { type: 'textarea', rows: 4 })));
    upd();
  },

  unidades(doc, t, el) {
    const L = lab(doc.tk.lang); const list = h('div'); const stamp = stampOf(doc);
    const paint = () => {
      doc.h.unidades = String(doc.units.length);
      list.replaceChildren(...doc.units.map((u, i) => {
        const F = mkF(doc);
        const del = btn('Quitar', 'sm ghost', async () => { if (await ask(`¿Quitar la unidad ${i + 1}?`, 'Quitar')) { doc.units.splice(i, 1); touch(doc); paint(); } });
        const row = (label, key, opts) => h('div', { style: 'margin-bottom:8px' }, h('div', { class: 'note' }, label), chips(opts, u[key], v => { u[key] = v; touch(doc); }, { toggle: true }));
        return h('div', { class: 'unit' }, h('h4', null, `${L.unit} ${i + 1}`, del),
          h('div', { class: 'grid2' }, F('Nº de serie', u, 'ns', { caps: 'characters' }), F('Nº cliente / flota', u, 'nc')),
          row('Tipo', 'tipo', ['CDT', 'PDT', 'BCT', 'DLY'].map(v => ({ v, t: v }))),
          row('Funcional', 'fun', [{ v: 'S', t: 'Sí' }, { v: 'N', t: 'No' }]),
          row('Pintura (1 = repintar · 5 = impecable)', 'pint', [1, 2, 3, 4, 5].map(v => ({ v: String(v), t: String(v) }))),
          row('Golpes', 'gol', [{ v: 'S', t: 'Sí' }, { v: 'N', t: 'No' }]),
          row('Estado de ruedas', 'rue', [{ v: 'B', t: 'Bien' }, { v: 'R', t: 'Regular' }, { v: 'M', t: 'Mal' }]),
          row('Estado de lanza', 'lan', [{ v: 'B', t: 'Bien' }, { v: 'R', t: 'Regular' }, { v: 'M', t: 'Mal' }]),
          F('Observaciones', u, 'obs'),
          photoBlock(doc, u.ph, stamp, () => `${L.unit} ${i + 1} ${u.ns || ''}`.trim()));
      }));
    };
    const add = btn('+ Añadir unidad', 'dark full', () => { const last = doc.units[doc.units.length - 1]; doc.units.push({ ns: '', nc: '', tipo: last ? last.tipo : null, fun: null, pint: null, gol: null, rue: null, lan: null, obs: '', ph: [] }); touch(doc); paint(); list.lastChild?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    el.append(h('div', { class: 'note', style: 'margin-bottom:10px' }, 'Un bloque por carro. El tipo se copia del anterior para ir más rápido.'), list, add);
    const F = mkF(doc);
    el.append(h('div', { style: 'height:12px' }), card(cap1(t.docLabel || 'Documentación'), F(t.docHint || 'Manuales, documentación o equipos auxiliares entregados', doc, 'docu', { type: 'textarea' })));
    el.append(card('Observaciones', F('Observaciones generales', doc, 'obs', { type: 'textarea' })));
    paint();
  },

  danos(doc, t, el) {
    const ty = typeById(doc.type) || typeById(doc.tk.type); const L = lab(doc.tk.lang); const stamp = stampOf(doc);
    const lst = h('div');
    let pins = () => { };
    if (ty && ty.img) {
      const map = h('div', { class: 'map', role: 'img', 'aria-label': 'Dibujo de la máquina para marcar daños' }); const img = h('img', { src: ty.img, alt: '' }); map.append(img);
      pins = () => { map.querySelectorAll('.pin').forEach(p => p.remove()); doc.dmg.forEach((d, i) => { if (d.x == null) return; map.append(h('div', { class: 'pin', style: `left:${d.x * 100}%;top:${d.y * 100}%` }, String(i + 1))); }); };
      map.onclick = e => {
        if (e.target.classList.contains('pin')) { const n = +e.target.textContent; lst.children[n - 1]?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
        const r = img.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        if (x < 0 || x > 1 || y < 0 || y > 1) return;
        doc.dmg.push({ x, y, o: '', ph: [] }); touch(doc); pins(); paint(); lst.lastChild?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      el.append(card('Marca los golpes en el dibujo', h('div', { class: 'note', style: 'margin-bottom:8px' }, 'Toca el punto exacto. Se numera y abajo le añades foto y nota. Es el dibujo de la plantilla original.'), map));
    }
    const paint = () => {
      lst.replaceChildren(...doc.dmg.map((d, i) => {
        const F = mkF(doc);
        return h('div', { class: 'card dmg' }, h('b', null, h('i', null, String(i + 1)), `${L.damage} ${i + 1}`, h('span', { style: 'flex:1' }), btn('Quitar', 'sm ghost', async () => { if (await ask(`¿Quitar el daño ${i + 1}?`, 'Quitar')) { doc.dmg.splice(i, 1); touch(doc); pins(); paint(); } })),
          F('Descripción', d, 'o', { ph: 'Ej.: abolladura en lateral derecho, 10 cm' }), photoBlock(doc, d.ph, stamp, `${L.damage} ${i + 1}`));
      }));
      if (!doc.dmg.length) lst.append(h('p', { class: 'empty' }, 'Sin daños marcados. Si no hay golpes, déjalo vacío: el PDF indicará que no se registraron daños.'));
    };
    el.append(lst, btn('+ Añadir daño sin marcar en el dibujo', 'ghost full', () => { doc.dmg.push({ x: null, y: null, o: '', ph: [] }); touch(doc); paint(); }));
    pins(); paint();
  },

  fam(doc, t, el) {
    const f = famOf(doc.tk.lang); const fam = doc.fam; const F = mkF(doc);
    const body = h('div');
    const tog = h('input', { type: 'checkbox', style: 'width:24px;height:24px;margin:0' }); tog.checked = !!fam.on;
    tog.onchange = () => { fam.on = tog.checked; touch(doc); paint(); };
    el.append(card(null, h('label', { style: 'display:flex;gap:12px;align-items:center;min-height:44px;font-weight:600' }, tog, 'He dado familiarización a operadores del cliente'),
      h('div', { class: 'note' }, 'Equivale a las actas "con formación". Si no la has dado, deja esto sin marcar y no saldrá en el PDF.')), body);
    const paint = () => {
      body.replaceChildren();
      if (!fam.on) return;
      body.append(h('div', { class: 'warn' }, f.familWarn));
      body.append(card(f.familContentLabel || 'Contenido', ...f.famil.map((tp, i) => {
        const cb = h('input', { type: 'checkbox', style: 'width:22px;height:22px;margin:0;flex:none' }); cb.checked = !!fam.topics[i];
        cb.onchange = () => { fam.topics[i] = cb.checked; touch(doc); };
        return h('label', { style: 'display:flex;gap:12px;align-items:center;min-height:44px;border-top:1px solid var(--line)' }, cb, tp);
      }), F('Otros (detalle)', fam, 'otros')));
      const ppl = h('div');
      const paintP = () => ppl.replaceChildren(...fam.people.map((p, i) => h('div', { class: 'unit' },
        h('h4', null, `${i + 1}. ${p.n || 'Persona'}`, btn('Quitar', 'sm ghost', async () => { if (await ask('¿Quitar a esta persona?', 'Quitar')) { fam.people.splice(i, 1); touch(doc); paintP(); } })),
        h('div', { class: 'grid2' }, F(f.familCols?.[0] || 'Nombre y apellidos', p, 'n'), F(f.familCols?.[1] || 'DNI', p, 'dni')),
        sigBox(p, 'sig', 'Firma del asistente', () => p.n, () => touch(doc)))));
      body.append(card(f.familPeopleLabel, ppl, btn('+ Añadir persona', 'dark full', () => { fam.people.push({ n: '', dni: '', sig: null }); touch(doc); paintP(); })));
      paintP();
    };
    paint();
  },

  enc(doc, t, el) {
    const L = lab(doc.tk.lang); const F = mkF(doc);
    el.append(h('div', { class: 'warn' }, 'Pasa el móvil al cliente para que responda. Las preguntas están en el idioma del acta.'));
    el.append(card(t.surveyTitle || L.surveyTitle, ...t.survey.map((q, i) => {
      const a = doc.sv[i] || (doc.sv[i] = { v: null, c: '' });
      return h('div', { class: 'it' }, h('div', { class: 'itx' }, q),
        chips([{ v: 'S', t: L.yes }, { v: 'N', t: L.no }, { v: 'NA', t: L.na }], a.v, v => { a.v = v; touch(doc); }, { toggle: true }),
        h('div', { style: 'margin-top:8px' }, F((t.surveyCols && t.surveyCols[1] && t.surveyCols[1] !== t.surveyCols[0]) ? cap1(t.surveyCols[1]) : cap1(L.surveyCols[1]), a, 'c')));
    })));
    const why = h('div');
    const paintWhy = () => { why.replaceChildren(); if (doc.rating != null && doc.rating < 7) why.append(F(L.why + ' (obligatorio por debajo de 7)', doc, 'why', { type: 'textarea' })); };
    const vals = h('div', { class: 'vals', style: 'grid-template-columns:repeat(5,minmax(0,1fr))' });
    const paintV = () => vals.replaceChildren(...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => { const b = h('button', { type: 'button', class: doc.rating === n ? 'on' : '', 'aria-pressed': String(doc.rating === n) }, String(n)); b.onclick = () => { doc.rating = doc.rating === n ? null : n; touch(doc); paintV(); paintWhy(); }; return b; }));
    paintV(); paintWhy();
    el.append(card(cap1(t.ratingLabel || L.ratingLabel).replace(/\s*:\s*$/, ''), h('div', { class: 'note', style: 'margin-bottom:8px' }, t.ratingText || L.ratingText), vals, why));
  },

  firmas(doc, t, el) {
    const L = lab(doc.tk.lang); const F = mkF(doc); const c = actaCounts(doc);
    const sum = h('div');
    const paintSum = () => { const issues = actaIssues(doc, t); sum.replaceChildren(card('Resumen',
      t.kind === 'multi' ? h('div', null, `${doc.units.length} unidades registradas`) : h('div', null, `${c.done}/${c.total} revisados · `, h('b', { style: 'color:var(--ok)' }, `${c.done - c.nok - c.na} OK`), ' · ', h('b', { style: 'color:var(--bad)' }, `${c.nok} No OK`), ` · ${c.na} N/A`),
      h('div', { class: 'note' }, `${doc.dmg.length} daños marcados · ${allPhotos(doc).length} fotos`),
      issues.length ? h('ul', { style: 'margin:10px 0 0;padding-left:18px;color:var(--bad);font-size:14px' }, issues.map(x => h('li', null, x))) : h('div', { style: 'color:var(--ok);font-size:14px;margin-top:8px' }, 'Todo completo.'))); };
    paintSum(); el.append(sum);
    el.append(card('Air Rail (quien hace el acta)', F('Nombre', doc.sn, 'ar'), sigBox(doc.sig, 'ar', 'Firma Air Rail', () => doc.sn.ar, () => { touch(doc); paintSum(); })));
    const clBody = h('div');
    const later = h('input', { type: 'checkbox', style: 'width:24px;height:24px;margin:0;flex:none' }); later.checked = !!doc.later;
    later.onchange = () => { doc.later = later.checked; touch(doc); paintCl(); paintSum(); };
    const paintCl = () => {
      clBody.replaceChildren(F('Nombre de quien firma', doc.sn, 'cl'), F('Compañía', doc.sn, 'clco', { after: v => { doc.h.cliente = v; } }));
      if (doc.later && !doc.sig.cl) clBody.append(h('div', { class: 'warn' }, 'El acta queda en "Pendientes de firma". Puedes recoger la firma más tarde desde aquí. En la versión final se enviará un enlace al cliente por email.'));
      else clBody.append(sigBox(doc.sig, 'cl', 'Firma del cliente', () => [doc.sn.cl, doc.sn.clco].filter(Boolean).join(' · '), () => { touch(doc); paintSum(); }));
    };
    paintCl();
    el.append(card('Cliente', clBody, h('label', { style: 'display:flex;gap:12px;align-items:center;min-height:44px;margin-top:8px' }, later, 'El cliente firmará más tarde')));
    el.append(card('Entregables',
      h('div', { class: 'note', style: 'margin-bottom:10px' }, '"Enviar" guarda el PDF y las fotos en tu OneDrive y manda el correo a los emails de Ajustes. "PDF" lo descarga en este aparato. Nombre: AROT_NºSerie_Tipo_Fecha.pdf'),
      doc.sent ? h('div', { class: 'warn', style: 'background:light-dark(#e3f6ec,#12392a);color:var(--ok)' }, `Enviada el ${nowStr(doc.sent.at)} a ${doc.sent.to.join(', ')}`) : null,
      allPhotos(doc).length ? btn(`Descargar fotos en ZIP (${allPhotos(doc).length})`, 'full ghost', () => exportZip(doc)) : null));
  },
};
const cap1 = s => { s = String(s || '').trim().replace(/\s*:\s*$/, ''); return s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s; };

function itemRow(doc, k, text, upd, stamp) {
  let open = false;
  const c = doc.it[k] || (doc.it[k] = { s: null, o: '', ph: [] });
  const bOk = h('button', { type: 'button' }, 'OK'), bNok = h('button', { type: 'button' }, 'No OK'), bNa = h('button', { type: 'button' }, 'N/A');
  const cam = camLabel('cam', icon('cam'), ph => { ph.tag = text; c.ph.push(ph); touch(doc); thumbs.repaint(); paint(); }, { stamp, aria: 'Foto de ' + text });
  const obs = h('input', { type: 'text', placeholder: 'Observación', value: c.o || '' });
  const thumbs = strip(c.ph, () => { touch(doc); paint(); });
  const more = h('div', { class: 'more' }, obs, thumbs);
  const tx = h('div', { class: 'itx', style: 'cursor:pointer' }, text);
  const el = h('div', { class: 'it' }, tx, h('div', { class: 'seg' }, bOk, bNok, bNa, cam), more);
  function paint() {
    const s = c.s;
    bOk.className = s === 'ok' ? 'ok' : ''; bNok.className = s === 'nok' ? 'nok' : ''; bNa.className = s === 'na' ? 'na' : '';
    for (const b of [bOk, bNok, bNa]) b.setAttribute('aria-pressed', String(!!b.className));
    more.hidden = !(open || s === 'nok' || c.o || c.ph.length);
    obs.placeholder = s === 'nok' ? 'Describe el defecto (o añade foto)' : 'Observación';
  }
  const set = v => { c.s = c.s === v ? null : v; touch(doc); paint(); upd(); };
  bOk.onclick = () => set('ok'); bNok.onclick = () => set('nok'); bNa.onclick = () => set('na');
  tx.onclick = () => { open = !open; paint(); if (open) obs.focus(); };
  obs.oninput = () => { c.o = obs.value; touch(doc); };
  paint();
  return { el, fill: v => { if (!c.s) { c.s = v; paint(); } } };
}

function actaIssues(doc, t) {
  const out = []; const L = lab(doc.tk.lang);
  if (t.kind === 'multi') { if (!doc.units.length) out.push('No hay unidades registradas'); doc.units.forEach((u, i) => { if (!u.ns) out.push(`Unidad ${i + 1}: falta nº de serie`); }); }
  else {
    if (!doc.h.ns) out.push('Falta el nº de serie');
    if (!doc.h.horas) out.push('Faltan las horas del horómetro');
    const c = actaCounts(doc); if (c.done < c.total) out.push(`${c.total - c.done} puntos del checklist sin revisar`);
    t.sections.forEach((s, si) => s.items.forEach((it, ii) => { const x = doc.it[si + '.' + ii]; if (x && x.s === 'nok' && !x.o && !x.ph.length) out.push(`No OK sin explicación: ${[it[0], it[1]].filter(Boolean).join(' · ')}`); }));
  }
  if (doc.rating != null && doc.rating < 7 && !doc.why) out.push('Valoración por debajo de 7 sin motivo');
  if (!doc.sig.ar) out.push('Falta la firma de Air Rail');
  if (!doc.sig.cl && !doc.later) out.push('Falta la firma del cliente');
  return out;
}
function allPhotos(doc) {
  const L = lab(doc.tk ? doc.tk.lang : 'es'); const out = [];
  if (doc.kind === 'acta') {
    const t = tplOf(doc);
    for (const k of SLOTS) if (doc.sl[k]) out.push(Object.assign({}, doc.sl[k], { cap: L.slots[k], tag: LBL.es.slots[k] }));
    if (t.kind !== 'multi') t.sections.forEach((s, si) => s.items.forEach((it, ii) => { const c = doc.it[si + '.' + ii]; if (c) c.ph.forEach(p => out.push(Object.assign({}, p, { cap: `${s.t.split(/\s/)[0]} ${[it[0], it[1]].filter(Boolean).join(' · ')}${c.s ? ' · ' + (c.s === 'ok' ? 'OK' : c.s === 'nok' ? 'NO OK' : 'N/A') : ''}${c.o ? ' · ' + c.o : ''}`, ref: si + '.' + ii }))); }));
    doc.dmg.forEach((d, i) => d.ph.forEach(p => out.push(Object.assign({}, p, { cap: `${L.damage} ${i + 1}${d.o ? ': ' + d.o : ''}`, ref: 'd' + i }))));
    doc.units.forEach((u, i) => (u.ph || []).forEach(p => out.push(Object.assign({}, p, { cap: `${L.unit} ${i + 1}${u.ns ? ' · ' + u.ns : ''}${u.obs ? ' · ' + u.obs : ''}`, ref: 'u' + i }))));
    doc.ph.forEach(p => out.push(Object.assign({}, p, { cap: p.tag || '' })));
  } else if (doc.kind === 'fotos') {
    if (doc.plate) out.push(Object.assign({}, doc.plate, { cap: 'Placa / nº de serie', tag: 'Placa' }));
    if (doc.sl && doc.sl.placa) out.push(Object.assign({}, doc.sl.placa, { cap: 'Placa', tag: 'Placa' }));
    for (const [k, t] of FSLOTS) if (doc.sl && doc.sl[k]) out.push(Object.assign({}, doc.sl[k], { cap: t, tag: t }));
    (doc.ph || []).forEach(p => out.push(Object.assign({}, p, { cap: [p.tag, p.note].filter(Boolean).join(' · ') })));
  } else if (doc.kind === 'taller') {
    for (const [k, v] of Object.entries(doc.it)) (v.ph || []).forEach(p => out.push(Object.assign({}, p, { cap: `${k} ${(itemById(k) || {}).t || ''}`, ref: k })));
    doc.svc.forEach((s, i) => s.ph.forEach(p => out.push(Object.assign({}, p, { cap: `Servicio ${i + 1}${s.f[4] ? ' · ' + s.f[4] : ''}`, ref: 's' + i }))));
    doc.ph.forEach(p => out.push(Object.assign({}, p, { cap: p.tag || 'General' })));
  }
  return out;
}
function actaName(doc, t) { return [doc.h.ot || 'SIN-OT', t.kind === 'multi' ? `${doc.units.length}uds` : (doc.h.ns || 'SIN-NS'), VAR[doc.variant].file, typeName(doc.type), ymd(doc.h.fecha)].map(safeName).filter(Boolean).join('_') + '.pdf'; }
function fotosName(doc) { const hd = doc.h; return ['Fotos', safeName(hd.lugar || 'XXX'), safeName(hd.nsNo ? 'NS-no-legible' : (hd.ns || hd.nc || 'SIN-NS')), ymd(hd.fecha)].join('_') + '.pdf'; }
function formName(doc) { const hd = doc.h; return ['Formacion', safeName(hd.curso), safeName(hd.lugar || ''), ymd(hd.fecha)].filter(Boolean).join('_') + '.pdf'; }
function tallerName(doc) { return ['Auditoria-taller', safeName(doc.h.sub), safeName(doc.h.lugar || ''), ymd(doc.h.fecha)].filter(Boolean).join('_') + '.pdf'; }
function photoFiles(doc) {
  const H = doc.h || {}; const ns = doc.kind === 'taller' ? H.sub : (H.ns || H.ot || 'SIN-NS');
  const base = [ymd(H.fecha), safeName(H.lugar || 'XXX'), safeName(ns)].join('_');
  return allPhotos(doc).filter(p => p.d).map((p, i) => ({ d: p.d, name: `${base}_${pad(i + 1)}_${safeName(p.tag || p.cap || 'foto').slice(0, 40) || 'foto'}.jpg` }));
}
async function precheck(doc) {
  if (doc.kind === 'acta') { const iss = actaIssues(doc, tplOf(doc)).filter(x => !/firma/i.test(x)); return !iss.length || await ask(`Hay ${iss.length} cosa(s) sin completar (ver "Firmas y PDF"). ¿Seguir igualmente?`, 'Seguir'); }
  if (doc.kind === 'fotos') { const iss = fotosIssues(doc); if (iss.length) { await ask('Antes de terminar: ' + iss.join(' · '), 'Entendido'); return false; } return true; }
  if (doc.kind === 'formacion') { if (!doc.h.curso) { toast('Falta el nombre del curso'); return false; } if (!doc.att.length) return ask('No hay asistentes. ¿Seguir igualmente?', 'Seguir'); return true; }
  if (doc.kind === 'taller') { if (!doc.h.sub) { toast('Falta el nombre de la subcontrata'); return false; } const left = tallerScore(doc).secs.slice(0, 5).reduce((x, s) => x + (s.total - s.done), 0); if (left) return ask(`Hay ${left} puntos sin valorar: el resultado no será definitivo. ¿Seguir igualmente?`, 'Seguir'); return true; }
  return true;
}
async function doPdf(doc) {
  if (!await precheck(doc)) return;
  if (doc.kind === 'acta') return exportActa(doc, true);
  toast('Generando PDF…', 1800);
  try {
    let b, name;
    if (doc.kind === 'fotos') { b = await PDFX.fotos(doc); name = fotosName(doc); doc.exported = Date.now(); }
    else if (doc.kind === 'formacion') { b = await PDFX.formacion(doc); name = formName(doc); }
    else { b = await PDFX.taller(doc); name = tallerName(doc); }
    doc.pdfAt = Date.now(); touch(doc); flush(); await saveFile(name, b);
  } catch (e) { console.error(e); toast('Error al generar el PDF: ' + (e.message || e), 5000); }
}
async function doSend(doc) {
  if (!await precheck(doc)) return;
  const H = doc.h || {}; let pack;
  if (doc.kind === 'acta') {
    const t = tplOf(doc); const c = actaCounts(doc); const ns = t.kind === 'multi' ? `${doc.units.length} uds` : (H.ns || 'sin NS');
    const noks = []; if (t.kind !== 'multi') t.sections.forEach((s, si) => s.items.forEach((it, ii) => { const x = doc.it[si + '.' + ii]; if (x && x.s === 'nok') noks.push(`No OK · ${[it[0], it[1]].filter(Boolean).join(' · ')}${x.o ? ': ' + x.o : ''}`); }));
    doc.dmg.forEach((d, i) => noks.push(`Daño ${i + 1}${d.o ? ': ' + d.o : ''}`));
    pack = { cat: 'acta', intro: `Te envío el acta de ${VAR[doc.variant].n.toLowerCase()} de la máquina.`, subject: `Acta ${VAR[doc.variant].short} · ${typeName(doc.type)} · ${ns} · ${H.ot || ''} · ${H.lugar || ''} ${H.fecha || ''}`,
      folderName: [ymd(H.fecha), safeName(H.lugar || 'XXX'), safeName(t.kind === 'multi' ? (H.ot || 'carros') : (H.ns || 'SIN-NS')), VAR[doc.variant].file].join('_'),
      pdf: { name: actaName(doc, t), make: lvl => PDFX.acta(doc, t, { annex: lvl }) }, photos: () => photoFiles(doc), count: allPhotos(doc).length,
      rows: [['Acta', VAR[doc.variant].n], ['Máquina', typeName(doc.type)], ['Marca / modelo', [H.marca, H.modelo].filter(Boolean).join(' ')], ['Nº de serie', ns], ['OT / AROT', H.ot], ['Horas', H.horas], ['Lugar', H.lugar], ['Fecha', H.fecha], ['Cliente', doc.sn.clco || H.cliente], ['Resultado', t.kind === 'multi' ? `${doc.units.length} unidades` : `${c.done - c.nok - c.na} OK · ${c.nok} No OK · ${c.na} N/A`], ['Firma del cliente', doc.sig.cl ? 'Firmada' : 'Pendiente']],
      notes: noks.slice(0, 25) };
  } else if (doc.kind === 'fotos') {
    pack = { cat: 'fotos', intro: 'Te envío el registro fotográfico de la máquina.', subject: `Fotos · ${typeName(H.type) || [H.marca, H.modelo].filter(Boolean).join(' ') || 'máquina'} · NS ${H.nsNo ? 'no legible' : (H.ns || '—')} · ${H.lugar || ''} ${H.fecha || ''}`,
      folderName: [ymd(H.fecha), safeName(H.lugar || 'XXX'), safeName(H.nsNo ? 'NS-no-legible' : (H.ns || H.nc || 'SIN-NS'))].join('_'),
      pdf: { name: fotosName(doc), make: lvl => PDFX.fotos(doc, { annex: lvl }) }, photos: () => photoFiles(doc), count: allPhotos(doc).length,
      rows: [['Máquina', typeName(H.type)], ['Marca / modelo', [H.marca, H.modelo].filter(Boolean).join(' ')], ['Nº de serie', H.nsNo ? 'No legible (ver foto de la placa)' : H.ns], ['Nº cliente / matrícula', H.nc], ['Aeropuerto', H.lugar], ['Cliente', H.cliente], ['Horas', H.horas], ['Fecha', H.fecha], ['Fotos', String(allPhotos(doc).length)], ['Notas', H.notas]] };
  } else if (doc.kind === 'formacion') {
    pack = { cat: 'formacion', intro: 'Te envío la hoja de asistencia de la formación.', subject: `Formación · ${H.curso} · ${H.cliente || ''} · ${H.lugar || ''} ${H.fecha || ''}`,
      folderName: [ymd(H.fecha), safeName(H.lugar || 'XXX'), safeName(H.curso).slice(0, 40)].join('_'),
      pdf: { name: formName(doc), make: () => PDFX.formacion(doc) }, photos: () => [], count: 0,
      rows: [['Curso', H.curso], ['Cliente / proveedor', H.cliente], ['Fecha', H.fecha], ['Lugar', H.lugar], ['Máquina / modelo', H.maquina], ['Formador', H.formador], ['Asistentes', String(doc.att.length)]] };
  } else {
    const sc = tallerScore(doc); const vd = verdict(sc);
    pack = { cat: 'taller', intro: 'Te envío el informe de auditoría del taller subcontratado.', subject: `Auditoría taller · ${H.sub} · ${H.lugar || ''} ${H.fecha || ''} · ${vd.t}`,
      folderName: [ymd(H.fecha), safeName(H.lugar || 'XXX'), safeName(H.sub).slice(0, 40)].join('_'),
      pdf: { name: tallerName(doc), make: lvl => PDFX.taller(doc, { annex: lvl }) }, photos: () => photoFiles(doc), count: allPhotos(doc).length,
      rows: [['Subcontrata', H.sub], ['Ubicación', H.lugar], ['Fecha', H.fecha], ['Auditor', H.auditor], ['Responsable subcontrata', H.resp], ['Puntuación', `${sc.p} de ${sc.m} (${Math.round(sc.pct * 100)}%)`], ['Resultado', vd.t]],
      notes: doc.acts.filter(a => a.a).map(a => `${a.a}${a.f ? ' · antes de ' + a.f : ''}${a.r ? ' · ' + a.r : ''}`) };
  }
  const ok = inClaude() ? await sendPack(doc, pack) : await sendPackGraph(doc, pack);
  if (ok) goHome();
}
async function exportActa(doc, checked) {
  const t = tplOf(doc);
  if (!checked) { const iss = actaIssues(doc, t).filter(x => !/firma/i.test(x)); if (iss.length && !await ask(`Hay ${iss.length} cosa(s) sin completar (ver "Firmas y PDF"). ¿Generar el PDF igualmente?`, 'Generar')) return; }
  toast('Generando PDF…', 1800);
  try {
    const blob = await PDFX.acta(doc, t);
    const name = actaName(doc, t);
    doc.status = statusOf(doc); doc.pdfAt = Date.now(); touch(doc); flush();
    await saveFile(name, blob);
  } catch (e) { console.error(e); toast('Error al generar el PDF: ' + (e.message || e), 5000); }
}
async function exportZip(doc) {
  if (!allPhotos(doc).length) { toast('No hay fotos'); return; }
  toast('Preparando ZIP…', 1500); await hydrate(doc); const list = allPhotos(doc).filter(p => p.d);
  const zip = new JSZip(); const H = doc.h || {};
  const ns = doc.kind === 'taller' ? H.sub : (H.ns || H.ot || 'SIN-NS');
  const base = [ymd(H.fecha), safeName(H.lugar || 'XXX'), safeName(ns)].join('_');
  list.forEach((p, i) => zip.file(`${base}_${pad(i + 1)}_${safeName(p.tag || p.cap || 'foto').slice(0, 40) || 'foto'}.jpg`, p.d.split(',')[1], { base64: true }));
  const blob = await zip.generateAsync({ type: 'blob' });
  if (doc.kind === 'fotos') { doc.exported = Date.now(); touch(doc); }
  await saveFile(`Fotos_${base}.zip`, blob);
}

/* ---------- importar lista de entregas ---------- */
const COLRX = [
  ['op', /^(operaci|tipo de operaci|movimiento|acci[oó]n|entrega\s*\/\s*recogida|operation|alta\s*\/\s*baja)/i],
  ['nc', /^(n[ºo°.]*\s*cliente|matr[ií]cula|flota|fleet|n[ºo°.]*\s*interno|c[oó]d(igo)?\.?\s*cliente|n[ºo°.]*\s*flota)/i],
  ['ns', /^(ns$|n\.?\s*s\.?$|n[ºo°.]*\s*(de\s*)?serie|serie|serial|s\/n|sn$|bastidor|vin$)/i],
  ['ot', /^(arot|ot$|n[ºo°.]*\s*ot|orden|pedido|order|wo$)/i],
  ['fecha', /^(fecha|date|d[ií]a$)/i],
  ['engine', /^(engine|motor|combustible|propulsi|energ|fuel|tracci[oó]n)/i],
  ['marca', /^(fabricante|marca|make|manufacturer|brand)/i],
  ['modelo', /^(modelo|model)/i],
  ['cliente', /^(cliente|customer|client|handling|compa[ñn][ií]a)/i],
  ['lugar', /^(destino|aeropuerto|airport|base$|lugar|ubicaci|location|iata|escala)/i],
  ['tipo', /^(tipo|gse|equipo|type|m[aá]quina|equipment|descripci)/i],
];
const colOf = c => { const s = String(c || '').trim(); if (!s || s.length > 40) return null; for (const [k, rx] of COLRX) if (rx.test(s)) return k; return null; };
const KW = [[/towbarless|\btbl\b|sin barra/i, 'TOWBARLESS'], [/push ?back|\bpbk\b|\batc\b/i, 'PUSHBACK'], [/\bgpu\b|grupo electr|ground power/i, 'GPU'], [/\bacu\b|\bpca\b|aire acond|air ?con/i, 'ACU'], [/\basu\b|arranque|air start/i, 'ASU'], [/tractor|\bbtu\b|\btug\b/i, 'TRACTOR'], [/cinta|belt|\bcbl\b/i, 'CINTA'], [/escalera|stair|\bpbs\b/i, 'ESCALERA'], [/\bbarra|tow ?bar|\btbr\b/i, 'BARRA'], [/loader|\bctl\b|\bldl\b|\bmdl\b|\bhdl\b|elevador|plataforma/i, 'LOADER'], [/transfer|\bpct\b|\btrf\b/i, 'TRANSFER'], [/carro|dolly|\bcdt\b|\bpdt\b|\bbct\b|\bdly\b/i, 'CARROS'], [/jardinera|apron bus/i, 'JARDINERA'], [/autob|\bbus\b|\bapb\b/i, 'AUTOBUS'], [/ambulift|\bamb\b|\bprm\b/i, 'AMBULIFT'], [/deicer|deshiel|\bdic\b|\bdei\b/i, 'DEICER'], [/cuba|agua|lavabo|\bwsu\b|\blsu\b|\btsu\b|\bpws\b|\blav\b/i, 'CUBA'], [/furgoneta|\bvan\b/i, 'FURGONETA'], [/\bmula\b|\bhtb\b|\bhyd\b/i, 'MULA']];
function guessType(o) {
  const txt = [o.tipo, o.modelo, o.marca].filter(Boolean).join(' ') || o.raw;
  let base = null; for (const [rx, t] of KW) if (rx.test(txt)) { base = t; break; }
  if (!base) for (const [rx, t] of KW) if (rx.test(o.raw)) { base = t; break; }
  if (!base) return null;
  const et = o.engine || ''; const elec = /el[eé]ctr|electric|^e$|\bev\b|litio|lithium|bater/i.test(et) || /el[eé]ctric|electric|e-?gpu|\bev\b/i.test(txt);
  switch (base) {
    case 'GPU': return /stage ?v/i.test(o.raw) ? 'GPU_STAGE_V' : elec ? 'GPU_ELECTRICO' : 'GPU';
    case 'TRACTOR': return elec ? 'TRACTOR_ELECTRICO' : 'TRACTOR_TERMICO';
    case 'CINTA': return elec ? 'CINTA_ELECTRICA' : 'CINTA_DIESEL';
    case 'ESCALERA': return /remolc|towable|trainata/i.test(o.raw) ? 'ESCALERA_REMOLCABLE' : elec ? 'ESCALERA_ELECTRICA' : 'ESCALERA';
    case 'TOWBARLESS': return elec ? 'TOWBARLESS_ELECTRICO' : 'TOWBARLESS';
    case 'LOADER': return /3[.,]5|\bctl\b/i.test(o.raw) ? 'LOADER_3_5' : 'LOADER_7_15';
    case 'CUBA': return /remolc|towable|trainata/i.test(o.raw) ? 'CUBA_REMOLCABLE' : 'CUBA';
    default: return base;
  }
}
const guessVariant = op => /entreg|alta|inicio|delivery|deliver|on.?hire|start/i.test(op || '') ? 'PRE' : /recog|baja|\bfin\b|devoluc|retir|return|off.?hire|collect|end/i.test(op || '') ? 'POST' : /entrada|llegada|arrival/i.test(op || '') ? 'ENTRADA' : /salida|departure/i.test(op || '') ? 'SALIDA' : null;
function parseList(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map(s => s.replace(/\u00a0/g, ' ').trim()).filter(Boolean);
  if (!lines.length) return [];
  let rows;
  if (lines.some(l => l.includes('\t'))) rows = lines.map(l => l.split('\t').map(s => s.trim()));
  else if (lines.filter(l => l.includes(';')).length >= lines.length * .6) rows = lines.map(l => l.split(';').map(s => s.trim()));
  else if (lines.filter(l => l.includes('|')).length >= lines.length * .6) rows = lines.map(l => l.split('|').map(s => s.trim()).filter((s, i, a) => !(s === '' && (i === 0 || i === a.length - 1))));
  else {
    let s = lines.findIndex(l => colOf(l)); let k = 0;
    if (s >= 0) while (s + k < lines.length && colOf(lines[s + k])) k++;
    if (k >= 3) { rows = [lines.slice(s, s + k)]; for (let i = s + k; i < lines.length; i += k) rows.push(lines.slice(i, i + k)); }
    else rows = lines.map(l => l.split(/\s{2,}/).map(s => s.trim()));
  }
  const hi = rows.findIndex(r => r.filter(c => colOf(c)).length >= 2);
  let map = null; if (hi >= 0) { map = rows[hi].map(colOf); rows = rows.slice(hi + 1); }
  const out = [];
  for (const r of rows) {
    if (r.every(c => !c)) continue;
    if (map && r.filter(c => colOf(c)).length >= 2) continue;
    const o = { raw: r.filter(Boolean).join(' · ') };
    if (map) r.forEach((c, i) => { const k = map[i]; if (k && c && !o[k]) o[k] = c; });
    o.type = guessType(o); o.variant = guessVariant(o.op); o.on = !!o.type;
    out.push(o);
  }
  return out;
}
const SAMPLE = 'Tipo\tFabricante\tModelo\tNS\tCliente\tDestino\tOperación\tEngine\tAROT\tFecha\nGPU\tITW\tAXA 90 kVA\tDEMO-GPU-01\tCliente A\tMAD\tEntrega\tD\tAROT-DEMO-101\t' + today() + '\nBTU\tTLD\tJET-16\tDEMO-BTU-07\tCliente A\tMAD\tEntrega\tE\tAROT-DEMO-102\t' + today() + '\nCBL\tTLD\tNBL-E\tDEMO-CBL-03\tCliente A\tMAD\tEntrega\tE\tAROT-DEMO-103\t' + today() + '\nPBS\tTLD\tABS-580\tDEMO-PBS-11\tCliente B\tBCN\tRecogida\tD\tAROT-DEMO-104\t' + today() + '\nCDT\tAircraft Trailers\tLCT 2000\t-\tCliente A\tMAD\tEntrega\t\tAROT-DEMO-105\t' + today();

SCREENS.batch = (arg) => {
  setTop('Importar lista de entregas');
  const st = Object.assign({ text: '', rows: null, variant: 'PRE', lang: SET.lang || 'es' }, arg || {});
  const ta = h('textarea', { rows: 7, placeholder: 'Pega aquí la tabla del email (copiar desde Outlook o Excel). Vale con columnas en cualquier orden: Tipo, Fabricante, Modelo, NS, Cliente, Destino, Operación, Engine, AROT, Fecha…', style: 'font-size:14px' });
  ta.value = st.text; ta.oninput = () => { st.text = ta.value; CUR.arg = st; };
  const res = h('div');
  const analyze = () => { st.rows = parseList(st.text); CUR.arg = st; paint(); if (!st.rows.length) toast('No he encontrado filas. Copia la tabla con su fila de cabecera.'); };
  V.append(card('1. Pega la lista', h('div', { class: 'note', style: 'margin-bottom:8px' }, 'La lista de entregas tal cual venga, en cualquier formato.  La app detecta las columnas y el tipo de máquina por el código GSE (GPU, BTU, CBL, PBS…) y el motor.'), ta,
    h('div', { style: 'display:flex;gap:8px;margin-top:10px;flex-wrap:wrap' }, btn('Analizar', 'dark', analyze), btn('Probar con ejemplo', 'ghost', () => { ta.value = st.text = SAMPLE; analyze(); }))), res);
  const create = btn('Crear actas', 'pri', () => {
    const rows = (st.rows || []).filter(r => r.on && r.type); if (!rows.length) { toast('No hay filas seleccionadas con tipo'); return; }
    const batch = { id: uid(), at: Date.now(), n: rows.length };
    let n = 0;
    for (const r of rows) {
      const d = newActa({ variant: r.variant || st.variant, type: r.type, lang: st.lang, batch, hd: { marca: r.marca || '', modelo: r.modelo || '', ns: (r.ns && r.ns !== '-') ? r.ns : '', ot: r.ot || '', lugar: (r.lugar || SET.airport || '').toUpperCase(), fecha: r.fecha || today(), cliente: r.cliente || '' } });
      if (d) { n++; if (r.type === 'CARROS' && r.nc) d.units.push({ ns: r.ns || '', nc: r.nc, tipo: null, fun: null, pint: null, gol: null, rue: null, lan: null, obs: '', ph: [] }); }
    }
    flush(); toast(`${n} actas creadas. Las tienes en "En curso".`, 3500); go('home', null, { reset: true });
  });
  function paint() {
    res.replaceChildren();
    if (!st.rows) return;
    if (!st.rows.length) { res.append(h('p', { class: 'empty' }, 'Sin filas reconocidas.')); return; }
    res.append(card('2. Por defecto', h('div', { class: 'note' }, 'Si la lista no dice si es entrega o recogida:'), chips([{ v: 'PRE', t: 'Inicio alquiler' }, { v: 'POST', t: 'Fin alquiler' }, { v: 'ENTRADA', t: 'Entrada' }, { v: 'SALIDA', t: 'Salida' }], st.variant, v => { st.variant = v; paint(); }),
      h('div', { class: 'note', style: 'margin:10px 0 6px' }, 'Idioma de las actas:'), chips(LANGS, st.lang, v => { st.lang = v; paint(); })));
    const list = h('div', { class: 'list' });
    st.rows.forEach(r => {
      const cb = h('input', { type: 'checkbox', style: 'width:22px;height:22px;margin:0;flex:none', 'aria-label': 'Incluir' }); cb.checked = r.on; cb.onchange = () => { r.on = cb.checked; count(); };
      const sel = h('select', { 'aria-label': 'Tipo de máquina' }, h('option', { value: '' }, '— Elegir tipo —'), CAT.types.map(t => h('option', { value: t.id }, t.name))); sel.value = r.type || '';
      const vs = h('select', { 'aria-label': 'Tipo de acta' }, h('option', { value: '' }, 'Por defecto'), Object.keys(VAR).map(v => h('option', { value: v }, VAR[v].short))); vs.value = r.variant || '';
      const warnL = h('div', { class: 'note', style: 'color:var(--bad)' });
      const chk = () => { const v = r.variant || st.variant; const rr = r.type ? resolveTpl(r.type, v, st.lang) : null; warnL.textContent = !r.type ? 'No reconozco el tipo: elígelo.' : !rr ? `No hay plantilla de ${VAR[v].n.toLowerCase()} para este tipo.` : rr.notes.join(' '); warnL.style.color = (!r.type || !rr) ? 'var(--bad)' : 'var(--mute)'; if (!rr && r.on) { } };
      sel.onchange = () => { r.type = sel.value || null; if (r.type) { r.on = true; cb.checked = true; } chk(); count(); };
      vs.onchange = () => { r.variant = vs.value || null; chk(); };
      chk();
      list.append(h('div', { class: 'card', style: 'margin:0' },
        h('div', { style: 'display:flex;gap:10px;align-items:flex-start' }, cb, h('div', { style: 'flex:1' },
          h('div', { style: 'font-weight:600' }, [r.marca, r.modelo].filter(Boolean).join(' ') || r.tipo || r.raw),
          h('div', { class: 'note' }, [r.ns && 'NS ' + r.ns, r.ot, r.cliente, r.lugar, r.op].filter(Boolean).join(' · ')))),
        h('div', { class: 'grid2', style: 'margin-top:8px' }, sel, vs), warnL));
    });
    const cnt = h('div', { class: 'note', style: 'margin:10px 2px' });
    const count = () => { const n = st.rows.filter(r => r.on && r.type).length; cnt.textContent = `${n} de ${st.rows.length} filas listas para crear acta`; create.textContent = `Crear ${n} actas`; };
    res.append(h('div', { class: 'sec' }, '3. Revisa las máquinas detectadas'), list, cnt);
    count();
  }
  paint();
  V.append(footer(create));
};

/* ---------- fotos de máquina ---------- */
const PH_TAGS = ['General', 'Daño', 'Neumáticos', 'Motor', 'Cabina', 'Batería', 'Fugas', 'Documentación'];
const FSLOTS = [['front', 'Frontal'], ['back', 'Trasera'], ['left', 'Lateral izq.'], ['right', 'Lateral dcho.'], ['under', 'Bajos / chasis'], ['cab', 'Cabina / puesto'], ['horas', 'Horómetro'], ['detail', 'Detalle / daños']];
const MIN_FOTOS = 6;
function fotosCount(doc) { return Object.keys(doc.sl || {}).filter(k => doc.sl[k]).length + (doc.ph || []).length; }
function fotosIssues(doc) {
  const out = [];
  if (!doc.h.ns && !doc.h.nsNo) out.push('falta el nº de serie (o marca "No se lee")');
  if (!doc.plate) out.push('falta la foto de la placa / nº de serie');
  const n = fotosCount(doc); if (n < MIN_FOTOS) out.push(`faltan fotos: ${n} de ${MIN_FOTOS} como mínimo`);
  return out;
}
function fotosNew() { const d = { id: uid(), kind: 'fotos', created: Date.now(), h: { lugar: SET.airport || '', cliente: '', type: '', marca: '', modelo: '', ns: '', nsNo: false, nc: '', horas: '', notas: '', fecha: today() }, plate: null, mode: 'guiadas', sl: {}, ph: [], tag: 'General' }; touch(d); return d; }
SCREENS.fotos = ({ id }) => {
  let doc = id && DOCS.get(id);
  if (!doc) { doc = fotosNew(); CUR.arg = { id: doc.id }; }
  if (doc.sl && doc.sl.placa && !doc.plate) { doc.plate = doc.sl.placa; delete doc.sl.placa; }
  doc.mode = doc.mode || 'guiadas'; doc.sl = doc.sl || {}; doc.ph = doc.ph || [];
  setTop('Fotos de máquina');
  const F = mkF(doc); const hd = doc.h; const stamp = () => [nowStr(), hd.lugar, hd.nsNo ? 'NS no legible' : (hd.ns || hd.nc)].filter(Boolean).join(' · ');
  const status = h('div', { class: 'checks' });
  const paintStatus = () => {
    const n = fotosCount(doc);
    const it = (ok, t) => h('div', { class: 'ck' + (ok ? ' ok' : '') }, h('i', null, ok ? '✓' : '·'), t);
    status.replaceChildren(it(!!(hd.ns || hd.nsNo), 'Nº de serie'), it(!!doc.plate, 'Foto de la placa'), it(n >= MIN_FOTOS, `${n} / ${MIN_FOTOS} fotos`));
  };
  // Nº de serie con cámara al lado (obligatorio)
  const nsInp = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', placeholder: 'Obligatorio', 'aria-label': 'Nº de serie', value: hd.ns || '' });
  nsInp.oninput = () => { hd.ns = nsInp.value; touch(doc); paintStatus(); };
  const plateIn = h('span', { class: 'sin' });
  const plateBox = camLabel('nscam', plateIn, p => { p.tag = 'Placa / nº de serie'; dropAsset(doc.plate); doc.plate = p; touch(doc); paintPlate(); paintStatus(); }, { stamp, aria: 'Foto de la placa con el nº de serie' });
  const paintPlate = () => plateIn.replaceChildren(doc.plate ? h('img', { src: isrc(doc.plate), alt: 'Placa' }) : icon('cam'));
  paintPlate();
  const noLee = h('input', { type: 'checkbox', style: 'width:22px;height:22px;margin:0;flex:none' }); noLee.checked = !!hd.nsNo;
  noLee.onchange = () => { hd.nsNo = noLee.checked; nsInp.placeholder = hd.nsNo ? 'No se lee (opcional)' : 'Obligatorio'; touch(doc); paintStatus(); };
  if (hd.nsNo) nsInp.placeholder = 'No se lee (opcional)';
  const tsel = h('select', { 'aria-label': 'Tipo de máquina' }, h('option', { value: '' }, '— Tipo (opcional) —'), CAT.types.map(t => h('option', { value: t.id }, t.name))); tsel.value = hd.type || '';
  tsel.onchange = () => { hd.type = tsel.value; touch(doc); };
  V.append(card('Máquina',
    h('div', { class: 'f' }, h('span', null, 'Nº de serie * ', h('small', { style: 'color:var(--mute)' }, '— y foto de la placa')), h('div', { class: 'nsrow' }, nsInp, plateBox)),
    h('label', { style: 'display:flex;gap:10px;align-items:center;min-height:44px;margin:-4px 0 8px;font-size:15px' }, noLee, 'No se lee el nº de serie (la foto de la placa sigue siendo obligatoria)'),
    h('label', { class: 'f' }, 'Tipo', tsel),
    h('div', { class: 'grid2' }, F('Marca', hd, 'marca'), F('Modelo', hd, 'modelo'), F('Nº cliente / matrícula', hd, 'nc'), F('Horas', hd, 'horas', { inputmode: 'decimal' }), F('Aeropuerto (IATA)', hd, 'lugar', { caps: 'characters' }), F('Cliente', hd, 'cliente'), F('Fecha', hd, 'fecha'))));
  // modo
  const body = h('div');
  const seg = h('div', { class: 'modeseg', role: 'tablist' }, [['guiadas', 'Fotos guiadas'], ['libres', 'Fotos libres']].map(([k, t]) => { const b = h('button', { type: 'button', role: 'tab', class: doc.mode === k ? 'on' : '', 'aria-selected': String(doc.mode === k) }, t); b.onclick = () => { doc.mode = k; touch(doc); for (const x of seg.children) { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', String(on)); } paintBody(); }; return b; }));
  const paintBody = () => {
    body.replaceChildren();
    if (doc.mode === 'guiadas') {
      const slotEls = FSLOTS.map(([k, t]) => slot(t, () => doc.sl[k], p => { dropAsset(doc.sl[k]); doc.sl[k] = p; touch(doc); paintStatus(); }, stamp));
      const tour = (typeof CAMX !== 'undefined' && CAMX.ok()) ? btn([icon('cam'), 'Hacer todas seguidas'], 'pri full', () => {
        const steps = [];
        if (!doc.plate) steps.push({ title: 'Placa / nº de serie', onShot: p => { doc.plate = p; touch(doc); paintPlate(); paintStatus(); } });
        FSLOTS.forEach(([k, t], i) => { if (!doc.sl[k]) steps.push({ title: t, onShot: p => { doc.sl[k] = p; touch(doc); slotEls[i].repaint(); paintStatus(); } }); });
        cameraTour(steps, stamp, () => paintStatus());
      }) : null;
      body.append(h('div', { class: 'note', style: 'margin-bottom:8px' }, `Recomendado: una por cada lado, bajos, cabina y horómetro. Mínimo ${MIN_FOTOS}. Toca cada hueco.`),
        tour ? h('div', { style: 'margin-bottom:10px' }, tour) : null,
        h('div', { class: 'slots' }, slotEls));
      const s = strip(doc.ph, () => { touch(doc); paintStatus(); }, p => p.tag || '');
      body.append(h('div', { class: 'sh' }, 'Otras fotos'), h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px' },
        camLabel('btn sm', [icon('cam'), 'Cámara'], p => { p.tag = 'Otra'; doc.ph.push(p); touch(doc); s.repaint(); paintStatus(); }, { stamp }),
        camLabel('btn sm ghost', [icon('photo'), 'Galería'], p => { p.tag = 'Otra'; doc.ph.push(p); touch(doc); s.repaint(); paintStatus(); }, { gallery: true, stamp })), s);
    } else {
      const s = strip(doc.ph, () => { touch(doc); paintStatus(); cnt.textContent = doc.ph.length + ' fotos'; }, p => p.tag || '');
      const cnt = h('b', null, doc.ph.length + ' fotos');
      const add = p => { p.tag = doc.tag || 'General'; doc.ph.push(p); touch(doc); s.repaint(); paintStatus(); cnt.textContent = doc.ph.length + ' fotos'; };
      body.append(h('div', { class: 'note', style: 'margin-bottom:8px' }, `Dispara todas las que quieras, una tras otra, o súbelas de golpe desde la galería. Mínimo ${MIN_FOTOS}.`),
        h('div', { class: 'burst' }, camLabel('btn pri', [icon('cam'), 'Hacer fotos'], add, { stamp, burst: true, title: 'Fotos libres' }), camLabel('btn dark', [icon('upload'), 'Subir varias'], add, { gallery: true, stamp })),
        h('div', { class: 'note', style: 'margin:10px 0 6px' }, 'Etiqueta para las siguientes:'), chips(PH_TAGS.map(t => ({ v: t, t })), doc.tag || 'General', v => { doc.tag = v; touch(doc); }),
        h('div', { style: 'margin:12px 0 6px' }, cnt), s);
    }
  };
  paintBody(); paintStatus();
  V.append(h('div', { class: 'card' }, h('h3', null, 'Fotos'), seg, body));
  V.append(h('div', { class: 'card' }, h('h3', null, 'Para terminar'), status));
  V.append(card('Notas', F('Observaciones', hd, 'notas', { type: 'textarea' })));
  V.append(h('div', { style: 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:18px 0' }, btn('Descargar fotos (ZIP)', 'ghost sm', () => exportZip(doc)), btn('Eliminar este registro', 'ghost sm', () => removeDoc(doc))));
  V.append(finalFooter(doc));
};

/* ---------- formación ---------- */
SCREENS.formacion = ({ id }) => {
  let doc = id && DOCS.get(id);
  if (!doc) { doc = { id: uid(), kind: 'formacion', created: Date.now(), h: { curso: '', cliente: '', fecha: today(), lugar: SET.airport || '', maquina: '', formador: SET.name || '', contenido: '' }, sigF: null, att: [], draft: { n: '', a: '', dni: '', mail: '' } }; touch(doc); CUR.arg = { id: doc.id }; }
  setTop('Formación');
  const F = mkF(doc); const hd = doc.h;
  const cont = F('Contenido / temario', hd, 'contenido', { type: 'textarea', rows: 4 });
  const quick = h('div', { class: 'chips', style: 'margin-top:-2px' }, ['Familiarización y uso básico de la unidad', ...CAT.famil_es.famil.slice(0, 7)].map(tp => { const b = h('button', { type: 'button', class: 'chip', style: 'font-size:13px;min-height:40px;padding:6px 10px' }, '+ ' + tp); b.onclick = () => { hd.contenido = (hd.contenido ? hd.contenido.replace(/\s*$/, '') + '\n' : '') + '- ' + tp; cont.querySelector('textarea').value = hd.contenido; touch(doc); }; return b; }));
  V.append(card('Curso', F('Nombre del curso', hd, 'curso', { ph: 'Ej.: Familiarización GPU AXA 90 kVA' }),
    h('div', { class: 'grid2' }, F('Cliente / proveedor', hd, 'cliente'), F('Fecha', hd, 'fecha')), F('Lugar / aeropuerto', hd, 'lugar', { caps: 'characters' }),
    F('Máquina / modelo (opcional)', hd, 'maquina'), cont, quick));
  // asistentes
  const list = h('div', { class: 'list' }); const cnt = h('span');
  const paintL = () => {
    cnt.textContent = ` (${doc.att.length})`;
    list.replaceChildren(...(doc.att.length ? doc.att.map((p, i) => h('div', { class: 'row', style: 'cursor:default' },
      h('div', { class: 'k', style: 'font-weight:700' }, String(i + 1)),
      h('div', { class: 't' }, h('b', null, `${p.n} ${p.a}`.trim() || 'Sin nombre'), h('small', null, [p.dni, p.mail].filter(Boolean).join(' · '))),
      p.sig ? h('img', { src: isrc(p.sig), alt: 'Firma', style: 'height:34px;max-width:80px;background:#fff;border-radius:6px' }) : h('span', { class: 'pill p-pend' }, 'Sin firma'),
      btn('×', 'sm ghost', async () => { if (await ask(`¿Quitar a ${p.n || 'este asistente'}?`, 'Quitar')) { doc.att.splice(i, 1); touch(doc); paintL(); } }))) : [h('p', { class: 'empty' }, 'Nadie todavía. Pasa el móvil: cada asistente rellena sus datos y firma.')]));
  };
  const dr = doc.draft || (doc.draft = { n: '', a: '', dni: '', mail: '' });
  const formWrap = h('div');
  const paintForm = () => {
    const G = mkF(doc);
    formWrap.replaceChildren(h('div', { class: 'grid2' }, G('Nombre', dr, 'n'), G('Apellidos', dr, 'a'), G('DNI / documento', dr, 'dni', { caps: 'characters' }), G('E-mail', dr, 'mail', { type: 'email', inputmode: 'email', caps: 'none' })),
      btn('Firmar y añadir', 'pri full', async () => {
        if (!dr.n.trim()) { toast('Falta el nombre'); return; }
        const s = await signPad('Firma del asistente', `${dr.n} ${dr.a}`.trim()); if (!s) return;
        doc.att.push({ n: dr.n.trim(), a: dr.a.trim(), dni: dr.dni.trim(), mail: dr.mail.trim(), sig: s, at: Date.now() });
        dr.n = dr.a = dr.dni = dr.mail = ''; touch(doc); paintL(); paintForm(); toast('Añadido. Pasa el móvil al siguiente.');
      }));
  };
  paintForm(); paintL();
  V.append(card(null, h('h3', null, 'Nuevo asistente'), h('div', { class: 'note', style: 'margin-bottom:8px' }, 'Cada persona rellena y firma. Al guardar, el formulario queda vacío para el siguiente.'), formWrap));
  V.append(card(null, h('h3', null, 'Asistentes', cnt), list));
  V.append(card('Formador', F('Nombre del formador', hd, 'formador'), sigBox(doc, 'sigF', 'Firma del formador', () => hd.formador, () => touch(doc))));
  V.append(h('div', { style: 'text-align:center;margin:18px 0' }, btn('Eliminar esta formación', 'ghost sm', () => removeDoc(doc))));
  V.append(finalFooter(doc));
};

/* ---------- auditoría de taller ---------- */
const itemById = id => { for (const s of AUD.sections) for (const i of s.items) if (i.id === id) return i; return null; };
function newTaller() {
  const doc = { id: uid(), kind: 'taller', created: Date.now(), h: { sub: '', lugar: SET.airport || '', fecha: today(), auditor: SET.name || '', resp: '' }, it: {}, rec: {}, svc: [], concl: '', acts: [], ph: [], sig: { ar: null, sub: null } };
  touch(doc); return doc;
}
const newSvc = () => ({ f: ['', today(), '', '', '', '', '', ''], ck: [null, null, null, null], eq: [], v: null, o: '', ph: [] });
function tallerScore(doc) {
  const secs = AUD.sections.map(s => {
    let p = 0, m = 0, done = 0;
    for (const i of s.items) { const v = doc.it[i.id]?.v; if (v === 'na') { done++; continue; } m += 5 * i.w; if (typeof v === 'number') { p += v * i.w; done++; } }
    return { n: s.n, t: s.t, p, m, done, total: s.items.length };
  });
  let sp = 0, sm = 0; doc.svc.forEach(s => { sm += 5 * AUD.service_weight; if (typeof s.v === 'number') sp += s.v * AUD.service_weight; });
  secs.push({ n: 6, t: 'Auditoría de servicios', p: sp, m: sm, done: doc.svc.filter(s => typeof s.v === 'number').length, total: doc.svc.length });
  const p = secs.reduce((a, s) => a + s.p, 0), m = secs.reduce((a, s) => a + s.m, 0);
  return { secs, p, m, adm: m / 2, des: m * .75, pct: m ? p / m : 0 };
}
const verdict = sc => sc.p >= sc.des ? { t: 'Deseable', c: 'var(--ok)' } : sc.p >= sc.adm ? { t: 'Admisible', c: '#f0a020' } : { t: 'No admisible', c: 'var(--bad)' };

SCREENS.taller = ({ id, tab = 'datos' }) => {
  let doc = id && DOCS.get(id); if (!doc) { doc = newTaller(); CUR.arg = { id: doc.id, tab }; }
  setTop('Auditoría de taller');
  const tabs = [['datos', 'Datos'], ...AUD.sections.map(s => ['s' + s.n, `${s.n}. ${s.t}`]), ['svc', '6. Servicios'], ['cierre', 'Cierre y firmas']];
  // marcador
  const scoreEl = h('div', { class: 'score', 'aria-live': 'polite' });
  const paintScore = () => {
    const sc = tallerScore(doc); const W = x => (sc.m ? Math.min(100, 100 * x / sc.m) : 0) + '%';
    const left = sc.secs.slice(0, 5).reduce((a, s) => a + (s.total - s.done), 0);
    const vd = left ? { t: `${left} sin valorar`, c: 'rgba(255,255,255,.22)' } : verdict(sc);
    scoreEl.replaceChildren(h('div', { class: 'n' }, h('b', null, String(sc.p)), h('span', null, `de ${sc.m} puntos`), h('span', { style: `margin-left:auto;font-weight:700;color:#fff;background:${vd.c};border-radius:999px;padding:2px 10px;font-size:13px` }, vd.t)),
      h('div', { class: 'sbar' }, h('i', { style: `width:${W(sc.p)}` }), h('u', { style: `left:${W(sc.adm)}` }), h('u', { style: `left:${W(sc.des)}` })),
      h('small', null, `Mínimo admisible ${Math.ceil(sc.adm)} (50%) · deseable ${Math.ceil(sc.des)} (75%) · los N/A no cuentan`));
  };
  paintScore();
  V.append(scoreEl, tabsBar(tabs, tab, k => redraw({ tab: k })));
  const body = h('div'); V.append(body); const F = mkF(doc);
  const stamp = () => [nowStr(), doc.h.lugar, doc.h.sub].filter(Boolean).join(' · ');
  if (tab === 'datos') {
    body.append(card('Subcontrata', F('Subcontrata (taller)', doc.h, 'sub'), h('div', { class: 'grid2' }, F('Ubicación / aeropuerto', doc.h, 'lugar', { caps: 'characters' }), F('Fecha', doc.h, 'fecha')),
      h('div', { class: 'grid2' }, F('Auditor Air Rail', doc.h, 'auditor'), F('Responsable de la subcontrata', doc.h, 'resp'))),
      card('Cómo puntuar', h('div', { class: 'note' }, 'Cada punto se valora de 0 a 5 y se multiplica por su peso. N/A lo saca del cálculo. El total incluye las 5 secciones y los servicios auditados. ' + AUD.revision)),
      h('div', { style: 'text-align:center;margin:18px 0' }, btn('Eliminar esta auditoría', 'ghost sm', () => removeDoc(doc))));
  } else if (tab[0] === 's' && tab !== 'svc') {
    const s = AUD.sections.find(x => 's' + x.n === tab);
    const sub = h('div', { class: 'note', style: 'font-weight:600' });
    const paintSub = () => { const r = tallerScore(doc).secs.find(x => x.n === s.n); sub.textContent = `Sección: ${r.p} de ${r.m} puntos · ${r.done}/${r.total} valorados`; };
    body.append(sub);
    for (const it of s.items) {
      const a = doc.it[it.id] || (doc.it[it.id] = { v: null, o: '', ph: [] });
      const pts = h('div', { class: 'pt' });
      const paintPts = () => { pts.textContent = a.v === 'na' ? 'No aplica' : typeof a.v === 'number' ? `${a.v} × peso ${it.w} = ${a.v * it.w} de ${5 * it.w}` : `Peso ${it.w} · máx. ${5 * it.w}`; };
      const vals = h('div', { class: 'vals' }, ['na', 0, 1, 2, 3, 4, 5].map(v => { const b = h('button', { type: 'button', class: a.v === v ? 'on' : '', 'aria-pressed': String(a.v === v) }, v === 'na' ? 'N/A' : String(v)); b.onclick = () => { a.v = a.v === v ? null : v; touch(doc); [...vals.children].forEach((x, j) => { const on = ['na', 0, 1, 2, 3, 4, 5][j] === a.v; x.className = on ? 'on' : ''; x.setAttribute('aria-pressed', String(on)); }); paintPts(); paintSub(); paintScore(); }; return b; }));
      paintPts();
      body.append(h('div', { class: 'card' }, h('div', { class: 'itx' }, h('b', null, it.id + ' '), it.t, it.w > 1 ? h('em', null, `Peso ×${it.w}`) : null), vals, pts,
        h('div', { style: 'margin-top:8px' }, F('Observaciones', a, 'o')), photoBlock(doc, a.ph, stamp, it.id)));
    }
    const rec = doc.rec; if (rec[s.n] == null) rec[s.n] = '';
    body.append(card('Acciones recomendadas', F('Para esta sección', rec, s.n, { type: 'textarea' })));
    paintSub();
  } else if (tab === 'svc') {
    body.append(h('div', { class: 'note', style: 'margin-bottom:10px' }, `Hasta ${AUD.max_services} servicios (OT) revisados en el taller. Cada uno puntúa de 0 a 5 × ${AUD.service_weight}.`));
    doc.svc.forEach((s, i) => {
      const vals = h('div', { class: 'vals' }, [0, 1, 2, 3, 4, 5].map(v => { const b = h('button', { type: 'button', class: s.v === v ? 'on' : '' }, String(v)); b.onclick = () => { s.v = s.v === v ? null : v; touch(doc); [...vals.children].forEach((x, j) => x.className = j === s.v ? 'on' : ''); paintScore(); }; return b; }));
      vals.style.gridTemplateColumns = 'repeat(6,minmax(0,1fr))';
      const eqL = h('div');
      const paintEq = () => eqL.replaceChildren(...s.eq.map((e, j) => h('div', { class: 'unit' }, h('h4', null, `Equipo ${j + 1}`, btn('Quitar', 'sm ghost', () => { s.eq.splice(j, 1); touch(doc); paintEq(); })),
        h('div', { class: 'grid2' }, F('Código equipo', e, 'cod'), F('Próx. verificación/calibración', e, 'fecha')), F('Descripción', e, 'desc'))));
      paintEq();
      body.append(h('div', { class: 'card' }, h('h3', { style: 'display:flex;justify-content:space-between;align-items:center' }, `Servicio ${i + 1}`, btn('Quitar', 'sm ghost', async () => { if (await ask(`¿Quitar el servicio ${i + 1}?`, 'Quitar')) { doc.svc.splice(i, 1); touch(doc); draw(); } })),
        h('div', { class: 'grid2' }, AUD.service_fields.slice(0, 6).map((lb, j) => F(lb, s.f, j))),
        AUD.service_fields.slice(6).map((lb, j) => F(lb, s.f, j + 6, { type: 'textarea', rows: 2 })),
        AUD.service_checks.map((q, j) => h('div', { class: 'it' }, h('div', { class: 'itx' }, q), chips([{ v: 'S', t: 'Sí' }, { v: 'N', t: 'No' }, { v: 'NA', t: 'N/A' }], s.ck[j], v => { s.ck[j] = v; touch(doc); }, { toggle: true }))),
        h('div', { class: 'sh' }, 'Equipos de medida utilizados'), eqL, btn('+ Añadir equipo de medida', 'ghost full', () => { s.eq.push({ cod: '', fecha: '', desc: '' }); touch(doc); paintEq(); }),
        h('div', { class: 'sh' }, `Valoración del servicio (×${AUD.service_weight})`), vals, h('div', { style: 'margin-top:8px' }, F('Observaciones', s, 'o')), photoBlock(doc, s.ph, stamp, `Servicio ${i + 1}`)));
    });
    if (doc.svc.length < AUD.max_services) body.append(btn('+ Añadir servicio auditado', 'dark full', () => { doc.svc.push(newSvc()); touch(doc); draw(); }));
  } else if (tab === 'cierre') {
    const sc = tallerScore(doc); const vd = verdict(sc);
    body.append(card('Resultado', h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', null, 'Sección'), h('th', null, 'Puntos'), h('th', null, 'Máx.'))),
      h('tbody', null, sc.secs.map(s => h('tr', null, h('td', null, `${s.n}. ${s.t}`), h('td', null, String(s.p)), h('td', null, String(s.m)))),
        h('tr', null, h('th', null, 'TOTAL'), h('th', null, String(sc.p)), h('th', null, String(sc.m))))),
      h('div', { style: `margin-top:10px;font-weight:700;color:${vd.c}` }, `${vd.t} · ${Math.round(sc.pct * 100)}%`)));
    const actL = h('div');
    const paintA = () => actL.replaceChildren(...doc.acts.map((a, j) => h('div', { class: 'unit' }, h('h4', null, `Acción ${j + 1}`, btn('Quitar', 'sm ghost', () => { doc.acts.splice(j, 1); touch(doc); paintA(); })), F('Acción', a, 'a', { type: 'textarea', rows: 2 }), h('div', { class: 'grid2' }, F('Fecha límite', a, 'f'), F('Responsable', a, 'r')))));
    paintA();
    body.append(card('Conclusiones', F('Conclusiones de la auditoría', doc, 'concl', { type: 'textarea', rows: 4 }), h('div', { class: 'sh' }, 'Acciones'), actL, btn('+ Añadir acción', 'ghost full', () => { doc.acts.push({ a: '', f: '', r: '' }); touch(doc); paintA(); })));
    body.append(card('Fotos asociadas al informe', photoBlock(doc, doc.ph, stamp, 'General')));
    body.append(card('Firmas', h('div', { class: 'note' }, 'Air Rail'), F('Nombre', doc.h, 'auditor'), sigBox(doc.sig, 'ar', 'Firma Air Rail', () => doc.h.auditor, () => touch(doc)),
      h('div', { class: 'note', style: 'margin-top:14px' }, 'Subcontrata'), F('Nombre', doc.h, 'resp'), sigBox(doc.sig, 'sub', 'Firma de la subcontrata', () => [doc.h.resp, doc.h.sub].filter(Boolean).join(' · '), () => touch(doc))));
  }
  const i = tabs.findIndex(x => x[0] === tab);
  V.append(i < tabs.length - 1 ? stepFooter(doc, i > 0 ? () => redraw({ tab: tabs[i - 1][0] }) : null, () => redraw({ tab: tabs[i + 1][0] })) : finalFooter(doc));
};

/* ---------- inicio, documentos y ajustes ---------- */
const KINDS = {
  acta: { t: 'Actas de máquina', s: 'Acta', ic: 'acta', c: '#e55e5b' },
  fotos: { t: 'Fotos de máquina', s: 'Fotos', ic: 'photo', c: '#14a3a3' },
  formacion: { t: 'Formaciones', s: 'Formación', ic: 'people', c: '#7c5cff' },
  taller: { t: 'Auditorías de taller', s: 'Auditoría', ic: 'shop', c: '#e8a317' },
};
const STATUS = { pending: ['Falta firma', 'p-pend'], draft: ['Borrador', 'p-draft'], done: ['Completo', 'p-done'], sent: ['Enviado', 'p-sent'] };
const stOf = d => d.sent ? 'sent' : statusOf(d);
function progressOf(d) {
  if (d.kind === 'acta') { const c = actaCounts(d); return c.total ? c.done / c.total : 0; }
  if (d.kind === 'fotos') return Math.min(1, fotosCount(d) / MIN_FOTOS);
  if (d.kind === 'formacion') return d.att.length ? (d.sigF ? 1 : .7) : .1;
  if (d.kind === 'taller') { const sc = tallerScore(d); const tot = sc.secs.slice(0, 5).reduce((a, s) => a + s.total, 0); const dn = sc.secs.slice(0, 5).reduce((a, s) => a + s.done, 0); return tot ? dn / tot : 0; }
  return 0;
}
function docLine(d) {
  if (d.kind === 'acta') { const t = d.units?.length && tplOf(d).kind === 'multi' ? `${d.units.length} uds` : (d.h.ns || 'sin nº serie'); return { t: `${VAR[d.variant].short} · ${typeName(d.type)}`, s: [t, d.h.ot, d.h.lugar, d.h.fecha].filter(Boolean).join(' · '), open: () => go('acta', { id: d.id, tab: 'datos' }) }; }
  if (d.kind === 'fotos') return { t: `${[d.h.marca, d.h.modelo].filter(Boolean).join(' ') || typeName(d.h.type) || 'Máquina'}`, s: [d.h.nsNo ? 'NS no legible' : d.h.ns, d.h.lugar, `${allPhotos(d).length} fotos`].filter(Boolean).join(' · '), open: () => go('fotos', { id: d.id }) };
  if (d.kind === 'formacion') return { t: d.h.curso || 'Formación sin nombre', s: [d.h.cliente, d.h.lugar, `${d.att.length} asistentes`].filter(Boolean).join(' · '), open: () => go('formacion', { id: d.id }) };
  if (d.kind === 'taller') { const sc = tallerScore(d); return { t: d.h.sub || 'Taller sin nombre', s: [d.h.lugar, d.h.fecha, `${sc.p}/${sc.m} pts`].filter(Boolean).join(' · '), open: () => go('taller', { id: d.id, tab: 'datos' }) }; }
  return { t: d.kind, s: '', open: () => { } };
}
function badge(kind, size = 40) { const k = KINDS[kind] || KINDS.acta; const b = h('div', { class: 'kb', style: `--kc:${k.c};width:${size}px;height:${size}px` }, icon(k.ic)); return b; }
function docRow(d) {
  const L = docLine(d); const st = stOf(d); const k = KINDS[d.kind] || KINDS.acta;
  const r = h('div', { class: 'row', role: 'button', tabindex: '0' }, badge(d.kind),
    h('div', { class: 't' }, h('small', { class: 'kt', style: `color:${k.c}` }, k.s), h('b', null, L.t), h('small', null, L.s)),
    h('span', { class: 'pill ' + STATUS[st][1] }, STATUS[st][0]));
  r.onclick = L.open; r.onkeydown = e => { if (e.key === 'Enter') L.open(); }; return r;
}
function isEmptyDoc(d) {
  if (Date.now() - (d.created || 0) < 30000) return false;
  if (d.kind === 'fotos') return !allPhotos(d).length && !d.h.ns && !d.h.marca && !d.h.modelo && !d.h.notas;
  if (d.kind === 'formacion') return !d.att.length && !d.h.curso && !d.sigF;
  if (d.kind === 'taller') return !d.h.sub && !Object.values(d.it).some(x => x.v != null || x.o || x.ph.length) && !d.svc.length;
  return false;
}
function purgeEmpty() { for (const d of [...DOCS.values()]) if (isEmptyDoc(d) && !(CUR && CUR.arg && CUR.arg.id === d.id)) { DOCS.delete(d.id); dirty.delete(d); dbDel(d.id); cloudDelete(d); } }
SCREENS.home = () => {
  setTop('', true); purgeEmpty();
  const all = [...DOCS.values()].sort((a, b) => (b.updated || 0) - (a.updated || 0));
  const by = st => all.filter(d => stOf(d) === st);
  const pend = by('pending'), drafts = by('draft'), fin = all.filter(d => ['done', 'sent'].includes(stOf(d)));
  const fecha = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const setB = h('button', { class: 'hbtn', type: 'button', 'aria-label': 'Ajustes' }, icon('gear')); setB.onclick = () => go('settings', null, { reset: true });
  V.append(h('section', { class: 'hero2' },
    h('img', { class: 'bn', src: 'banner.jpg', alt: 'Air Rail' }),
    h('div', { class: 'htop' }, (() => { const c = h('button', { class: 'hchip', type: 'button' }, icon('cloud'), h('span', { 'data-cloud': '' }, cloudLabel())); c.onclick = () => go('settings', null, { reset: true }); return c; })(), setB),
    h('div', { class: 'hgreet' }, h('small', null, [fecha.charAt(0).toUpperCase() + fecha.slice(1), SET.airport].filter(Boolean).join(' · ')), h('h2', null, SET.name ? `Hola, ${SET.name.trim().split(/\s+/).slice(0, SET.name.trim().split(/\s+/).length >= 3 ? 2 : 1).join(' ')}` : 'Bienvenido a AR Auditor'))));
  const stat = (n, t, cls, f) => { const b = h('button', { class: 'stat ' + cls, type: 'button' }, h('b', null, String(n)), h('span', null, t)); b.onclick = () => go('docs', { st: f }, { reset: true }); return b; };
  V.append(h('div', { class: 'stats' }, stat(pend.length, 'Sin firma', 's-pend', 'pending'), stat(drafts.length, 'En curso', 's-draft', 'draft'), stat(fin.length, 'Terminados', 's-done', 'fin')));
  if (INSTALL) { const b = btn([icon('pdf'), 'Instalar AR Auditor en el móvil'], 'pri full', async () => { const ev = INSTALL; INSTALL = null; try { ev.prompt(); await ev.userChoice; } catch (e) { } draw(); }); V.append(h('div', { style: 'margin:4px 0 6px' }, b)); }
  if (!SET.name) { const b = btn('Configura tu nombre, aeropuerto y los emails de envío', 'ghost full', () => go('settings', null, { reset: true })); V.append(h('div', { style: 'margin:4px 0 6px' }, b)); }
  const tile = (kind, t, sub, fn) => { const k = KINDS[kind]; const b = h('button', { class: 'tile2', type: 'button', style: `--kc:${k.c}` }, h('span', { class: 'ti' }, icon(k.ic)), h('b', null, t), h('span', null, sub), h('span', { class: 'go' }, icon('arrow'))); b.onclick = fn; return b; };
  V.append(h('h2', { class: 'hsec' }, 'Empezar'),
    h('div', { class: 'tiles2' },
      tile('acta', 'Acta de máquina', 'Entrega o recogida', () => go('actaNew')),
      tile('fotos', 'Fotos de máquina', 'Guiadas o libres', () => go('fotos', {})),
      tile('formacion', 'Formación', 'Asistencia y firmas', () => go('formacion', {})),
      tile('taller', 'Auditoría de taller', 'Puntuación automática', () => go('taller', { tab: 'datos' }))),
    (() => { const b = h('button', { class: 'import', type: 'button' }, icon('list'), h('span', { class: 'txt' }, h('b', null, 'Importar lista de entregas'), h('small', null, 'Pega la tabla de entregas y se crean las actas')), icon('arrow')); b.onclick = () => go('batch'); return b; })());
  const cont = [...pend, ...drafts].slice(0, 10);
  if (cont.length) {
    V.append(h('h2', { class: 'hsec' }, 'Continuar'), h('div', { class: 'carousel' }, cont.map(d => {
      const L = docLine(d); const k = KINDS[d.kind]; const st = stOf(d); const pr = Math.round(progressOf(d) * 100);
      const c = h('button', { class: 'ccard', type: 'button', style: `--kc:${k.c}` }, h('div', { class: 'cc-top' }, badge(d.kind, 32), h('span', { class: 'pill ' + STATUS[st][1] }, STATUS[st][0])),
        h('small', { class: 'kt', style: `color:${k.c}` }, k.s), h('b', null, L.t), h('small', null, L.s), h('div', { class: 'cbar' }, h('i', { style: `width:${pr}%` })));
      c.onclick = L.open; return c;
    })));
  }
  V.append(h('div', { class: 'hsec-row' }, h('h2', { class: 'hsec' }, 'Terminados'), (() => { const b = h('button', { class: 'link', type: 'button' }, 'Ver todo'); b.onclick = () => go('docs', { st: 'fin' }, { reset: true }); return b; })()));
  const finList = h('div');
  let kf = 'all';
  const paintFin = () => {
    const items = fin.filter(d => kf === 'all' || d.kind === kf);
    finList.replaceChildren();
    if (!items.length) { finList.append(h('p', { class: 'empty' }, kf === 'all' ? 'Aún no hay documentos terminados.' : 'Nada de este tipo todavía.')); return; }
    const kinds = kf === 'all' ? Object.keys(KINDS) : [kf];
    for (const kk of kinds) { const g = items.filter(d => d.kind === kk).slice(0, 6); if (!g.length) continue; finList.append(h('div', { class: 'ghead', style: `--kc:${KINDS[kk].c}` }, KINDS[kk].t, h('span', null, String(items.filter(d => d.kind === kk).length))), h('div', { class: 'list' }, g.map(docRow))); }
  };
  V.append(chips([{ v: 'all', t: 'Todos' }, { v: 'acta', t: 'Actas' }, { v: 'fotos', t: 'Fotos' }, { v: 'formacion', t: 'Formación' }, { v: 'taller', t: 'Auditorías' }], kf, v => { kf = v; paintFin(); }), finList);
  paintFin();
  if (!DB.ok && !CLOUD.ok) V.append(h('div', { class: 'warn', style: 'margin-top:16px' }, 'Aquí no se pueden guardar borradores: genera o envía el documento antes de salir.'));
};
SCREENS.docs = (arg) => {
  setTop('Documentos');
  const st = Object.assign({ q: '', k: 'all', st: 'all' }, arg || {});
  const search = h('input', { type: 'search', placeholder: 'Buscar por nº de serie, cliente, aeropuerto…', value: st.q, 'aria-label': 'Buscar' });
  const out = h('div');
  const paint = () => {
    CUR.arg = st; const q = st.q.trim().toLowerCase();
    const all = [...DOCS.values()].sort((a, b) => (b.updated || 0) - (a.updated || 0)).filter(d => {
      const s = stOf(d); if (st.st === 'fin' ? !['done', 'sent'].includes(s) : (st.st !== 'all' && s !== st.st)) return false;
      if (st.k !== 'all' && d.kind !== st.k) return false;
      if (q) { const L = docLine(d); if (!(L.t + ' ' + L.s + ' ' + JSON.stringify(d.h || {})).toLowerCase().includes(q)) return false; }
      return true;
    });
    out.replaceChildren();
    if (!all.length) { out.append(h('p', { class: 'empty' }, 'No hay documentos con este filtro.')); return; }
    for (const kk of Object.keys(KINDS)) { const g = all.filter(d => d.kind === kk); if (!g.length) continue; out.append(h('div', { class: 'ghead', style: `--kc:${KINDS[kk].c}` }, KINDS[kk].t, h('span', null, String(g.length))), h('div', { class: 'list' }, g.map(docRow))); }
  };
  search.oninput = () => { st.q = search.value; paint(); };
  V.append(h('div', { class: 'card' }, search,
    h('div', { style: 'margin-top:10px' }, chips([{ v: 'all', t: 'Todo' }, { v: 'acta', t: 'Actas' }, { v: 'fotos', t: 'Fotos' }, { v: 'formacion', t: 'Formación' }, { v: 'taller', t: 'Auditorías' }], st.k, v => { st.k = v; paint(); })),
    h('div', { style: 'margin-top:8px' }, chips([{ v: 'all', t: 'Cualquier estado' }, { v: 'pending', t: 'Sin firma' }, { v: 'draft', t: 'En curso' }, { v: 'fin', t: 'Terminados' }], st.st, v => { st.st = v; paint(); }))), out);
  paint();
};
function msCard() {
  if (!msConfigured()) return card('Microsoft 365', h('div', { class: 'note' }, 'Pendiente de conectar: el responsable de sistemas tiene que registrar la app en Microsoft 365 y poner su identificador en config.js (ver README). Hasta entonces todo se guarda en este aparato y "Enviar" no está disponible; "PDF" sí funciona.'));
  if (!MSG.on) return card('Microsoft 365', h('div', { class: 'warn' }, 'No se pudo iniciar Microsoft 365: ' + (MSG.err || 'error desconocido')));
  if (!MSG.account) return card('Microsoft 365', h('div', { class: 'note', style: 'margin-bottom:10px' }, 'Entra con tu cuenta de Air Rail para guardar los borradores en tu OneDrive y enviar los documentos desde tu Outlook con el PDF adjunto.'), btn('Entrar con Microsoft', 'pri full', () => msLogin()));
  return card('Microsoft 365', h('div', { class: 'note', style: 'margin-bottom:10px' }, 'Conectado como ', h('b', null, MSG.account.username || MSG.account.name || '')), btn('Cerrar sesión', 'ghost', async () => { if (await ask('¿Cerrar la sesión de Microsoft en este aparato? Lo que no se haya subido queda en el móvil.', 'Cerrar sesión')) msLogout(); }));
}
SCREENS.settings = () => {
  setTop('Ajustes');
  const save = () => saveSettings();
  const F = (label, obj, key, o = {}) => { const i = h(o.area ? 'textarea' : 'input', { type: o.area ? null : (o.type || 'text'), rows: o.area ? 2 : null, autocomplete: 'off', autocapitalize: o.caps, inputmode: o.inputmode, placeholder: o.ph || '' }); i.value = obj[key] || ''; i.oninput = () => { obj[key] = i.value; save(); if (o.after) o.after(); }; return h('label', { class: 'f' }, label, i, o.hint ? h('small', { class: 'hint' }, o.hint) : null); };
  const chk = (label, key) => { const c = h('input', { type: 'checkbox', style: 'width:24px;height:24px;margin:0;flex:none' }); c.checked = !!SET[key]; c.onchange = () => { SET[key] = c.checked; save(); }; return h('label', { style: 'display:flex;gap:12px;align-items:center;min-height:44px' }, c, label); };
  SET.mail = SET.mail || {};
  const mailHint = 'Varios separados por coma. Se envía desde tu Outlook.';
  V.append(h('div', { class: 'setgrid' },
    inClaude() ? null : msCard(),
    card('Tus datos', F('Nombre y apellidos', SET, 'name'), F('Tu e-mail', SET, 'email', { type: 'email', caps: 'none', inputmode: 'email' }), F('Aeropuerto habitual (IATA)', SET, 'airport', { caps: 'characters' })),
    card('Emails de envío', h('div', { class: 'note', style: 'margin-bottom:10px' }, inClaude() ? 'A quién se envía cada documento al pulsar "Enviar". El PDF y las fotos se guardan en tu OneDrive y el correo lleva el enlace.' : 'A quién se envía cada documento al pulsar "Enviar". El correo sale de tu Outlook con el PDF adjunto y un enlace a las fotos en tu OneDrive.'),
      F('Actas de máquina', SET.mail, 'actas', { type: 'email', caps: 'none', inputmode: 'email', ph: 'p. ej. nombre@air-rail.org', hint: mailHint }),
      F('Fotos de máquina', SET.mail, 'fotos', { type: 'email', caps: 'none', inputmode: 'email', hint: mailHint }),
      F('Formaciones', SET.mail, 'formacion', { type: 'email', caps: 'none', inputmode: 'email', hint: mailHint }),
      F('Auditorías de taller', SET.mail, 'taller', { type: 'email', caps: 'none', inputmode: 'email', hint: mailHint }),
      chk('Enviarme copia a mí', 'ccMe'),
      F('Carpeta en OneDrive', SET, 'odFolder', { ph: 'AR Auditor', hint: inClaude() ? 'Compártela una vez con quien recibe los correos para que puedan abrir los enlaces.' : 'El enlace del correo lo puede abrir cualquier persona de Air Rail.', after: () => { if (SET.od) SET.od.root = null; } })),
    card('Actas y fotos', h('div', { class: 'note', style: 'margin-bottom:8px' }, 'Idioma por defecto de las actas (se puede cambiar en cada una):'), chips(LANGS, SET.lang, v => { SET.lang = v; save(); }),
      h('div', { style: 'margin-top:8px' }, chk('Sellar las fotos con AR Auditor, fecha, lugar y nº de serie', 'stamp'))),
    !inClaude() ? null : card('Cámara', h('div', { class: 'note', style: 'margin-bottom:10px' }, 'Comprueba si en este aparato el botón abre la cámara o la galería.'),
      h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, (() => { const res = h('div', { class: 'note', style: 'width:100%;margin-top:6px' }); const l = camLabel('btn dark', [icon('cam'), 'Probar cámara'], () => { }, {}); l.addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (!f) return; const fresh = f.lastModified && Date.now() - f.lastModified < 3 * 60 * 1000; res.textContent = fresh ? 'La cámara funciona en este aparato.' : 'Se ha abierto la galería: en este aparato usa AR Auditor desde Chrome.'; res.style.color = fresh ? 'var(--ok)' : 'var(--bad)'; }, true); return [l, btn('Ayuda', 'ghost', () => camHelp('ayuda')), res]; })())),
    card('Guardado', h('div', { class: 'note' }, h('b', { 'data-cloud': '' }, cloudLabel()), ' · ', CLOUD.ok ? (CLOUD.kind === 'graph' ? 'Los borradores, fotos y firmas se guardan en tu OneDrive (carpeta ' + odRoot() + '/_datos) y los ves en el móvil y en el PC.' : 'Los borradores, fotos y firmas se guardan en tu cuenta de Claude y los ves en el móvil y en el PC.') : 'Ahora mismo se guarda solo en este aparato.'),
      h('div', { class: 'note', style: 'margin-top:6px' }, `${DOCS.size} documentos.`),
      h('div', { style: 'margin-top:10px' }, btn('Borrar todos los documentos', 'ghost', async () => { if (await ask('Se borran todas las actas, fotos y firmas, también de tu cuenta. ¿Seguro?', 'Borrar todo')) { for (const d of [...DOCS.values()]) { dbDel(d.id); cloudDelete(d); } DOCS.clear(); toast('Borrado'); goHome(); } })))));
};

/* ---------- arranque ---------- */
(async function init() {
  try {
    const [c, a] = await Promise.all([fetch('catalog.json').then(r => r.json()), fetch('audit.json').then(r => r.json())]);
    CAT = c; AUD = a;
  } catch (e) { V.replaceChildren(h('p', { class: 'warn' }, 'No se pudieron cargar las plantillas. Recarga la página.')); return; }
  loadSettings(); await dbOpen();
  for (const d of await dbAll()) DOCS.set(d.id, d);
  buildNav();
  if (!inClaude()) {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e));
    if (window.AR_CONFIG && AR_CONFIG.clientId) {
      await loadScript('msal-browser.min.js').catch(() => { }); await msInit();
      if (MSG.account) { let ch = false; if (!SET.email && MSG.account.username) { SET.email = MSG.account.username; ch = true; } if (!SET.name && MSG.account.name) { SET.name = MSG.account.name; ch = true; } if (ch) saveSettingsLocal(); }
    }
  }
  let back = null; try { back = JSON.parse(sessionStorage.getItem('ar-return') || 'null'); sessionStorage.removeItem('ar-return'); } catch (e) { }
  if (back && back.name && SCREENS[back.name] && (!back.arg || !back.arg.id || DOCS.has(back.arg.id))) { go('home', null, { reset: true }); go(back.name, back.arg); }
  else go('home', null, { reset: true });
  cloudInit();
})();
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); }); }
let INSTALL = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); INSTALL = e; if (CUR && CUR.name === 'home') draw(); });
window.addEventListener('appinstalled', () => { INSTALL = null; toast('AR Auditor instalada en tu móvil'); });

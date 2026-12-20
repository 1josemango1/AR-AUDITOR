'use strict';
/* Sincronización con la cuenta (borradores en móvil y PC) y envío por Outlook. */

const CLOUD = { kind: '', ok: false, state: 'off', col: null, assets: null, pending: new Set(), busy: false, t: null, setT: null, stale: new Set(), err: '' };

/* ---------- imágenes: subir a la cuenta y recuperar ---------- */
function isImgObj(o) { return o && typeof o === 'object' && !Array.isArray(o) && ('w' in o) && ('h' in o) && (('d' in o) || ('img' in o) || ('aid' in o) || ('oid' in o)); }
function walkImgs(x, fn) {
  if (!x || typeof x !== 'object') return;
  if (isImgObj(x)) { fn(x); return; }
  if (Array.isArray(x)) { for (const v of x) walkImgs(v, fn); return; }
  for (const k of Object.keys(x)) walkImgs(x[k], fn);
}
function dataToBlob(data) {
  const [head, b64] = data.split(','); const type = (/data:([^;]+)/.exec(head) || [])[1] || 'image/jpeg';
  const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Blob([u], { type });
}
async function hydrate(doc) {
  const need = []; walkImgs(doc, o => { if (!o.d && !o.img && (o.aid || o.oid)) need.push(o); });
  for (const o of need) {
    try {
      if (!o.aid && o.oid) { const raw = await odBlob(o.oid); const data = await blobToData(new Blob([raw], { type: o.ty === 's' ? 'image/png' : 'image/jpeg' })); if (o.ty === 's') o.img = data; else o.d = data; continue; }
      const im = await loadImg('/_blob/' + o.aid);
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0);
      if (o.ty === 's') o.img = c.toDataURL('image/png'); else o.d = c.toDataURL('image/jpeg', 0.85);
    } catch (e) { console.warn('hydrate', o.aid, e); }
  }
}
function dropAsset(o) {
  if (!o) return;
  if (CLOUD.kind === 'graph') { const ids = []; walkImgs(o, x => { if (x.oid) ids.push(x.oid); }); for (const id of ids) gfetch(`/me/drive/items/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => { }); return; }
  if (!CLOUD.assets) return; const ids = []; walkImgs(o, x => { if (x.aid) ids.push(x.aid); });
  for (const id of ids) CLOUD.assets.delete(id).catch(() => { });
}
async function toCloud(doc) {
  const imgs = []; walkImgs(doc, o => { if (!o.aid && (o.d || o.img)) imgs.push(o); });
  for (const o of imgs) {
    if (!o.ty) o.ty = o.img ? 's' : 'p';
    const blob = dataToBlob(o.d || o.img);
    const r = await CLOUD.assets.upload(blob, { type: blob.type });
    o.aid = r.id;
  }
  walkImgs(doc, o => { if (!o.ty) o.ty = ('img' in o) ? 's' : 'p'; });
  return JSON.parse(JSON.stringify(doc, (k, v) => ((k === 'd' || k === 'img') && typeof v === 'string' && v.startsWith('data:')) ? undefined : v));
}
function mergeLocalImages(remote, local) {
  if (!local) return remote; const m = new Map(); walkImgs(local, o => { if (o.id && (o.d || o.img)) m.set(o.id, o); });
  walkImgs(remote, o => { const l = o.id && m.get(o.id); if (l) { if (l.d) o.d = l.d; if (l.img) o.img = l.img; } });
  return remote;
}

/* ---------- sincronización ---------- */
async function graphInit() {
  if (!MSG.on) { CLOUD.state = msConfigured() ? 'error' : 'off'; paintCloud(); return; }
  if (!MSG.account) { CLOUD.state = 'nologin'; paintCloud(); return; }
  CLOUD.kind = 'graph'; CLOUD.ok = true; CLOUD.state = 'connecting'; paintCloud();
  const pull = async (first) => {
    if (!navigator.onLine) { CLOUD.state = 'slow'; paintCloud(); return; }
    try {
      const changed = await graphPull();
      if (first || CLOUD.state !== 'ok') {
        CLOUD.state = 'ok'; const seen = getSeen();
        for (const d of DOCS.values()) if (!seen[d.id] || (d.synced || 0) < (d.updated || 0)) CLOUD.pending.add(d.id);
        if (!seen.settings && (SET.updated || SET.name)) queueSettings();
        cloudKick();
      }
      paintCloud();
      if (changed && CUR && NAV_SCREENS.includes(CUR.name)) draw();
    } catch (e) { if (e && e.code === 'redirecting') return; CLOUD.state = 'error'; CLOUD.err = e && (e.message || e.code); paintCloud(); }
  };
  await pull(true);
  setInterval(() => { if (document.visibilityState === 'visible') pull(false); }, 90000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(false); });
  window.addEventListener('online', () => pull(false));
}
async function cloudInit() {
  if (!(window.claude && typeof window.claude.use === 'function')) { await graphInit(); return; }
  CLOUD.kind = 'claude';
  CLOUD.state = 'connecting'; paintCloud();
  try {
    const [db, user, assets] = await Promise.all([claude.use('db'), claude.use('user'), claude.use('assets')]);
    const id = user ? await user.id() : null;
    if (!db || !id || !assets) { CLOUD.state = 'off'; paintCloud(); return; }
    CLOUD.col = db.collection('data/users/' + id); CLOUD.assets = assets; CLOUD.ok = true;
    const timer = setTimeout(() => { if (CLOUD.state === 'connecting') { CLOUD.state = 'slow'; paintCloud(); } }, 10000);
    CLOUD.col.onSnapshot(snap => {
      let changed = false;
      for (const ch of snap.docChanges()) {
        if (ch.type === 'removed') continue;
        if (onRemote(ch.doc)) changed = true;
      }
      if (!snap.metadata.fromCache) {
        clearTimeout(timer);
        if (CLOUD.state !== 'ok') {
          CLOUD.state = 'ok';
          const ids = new Set(snap.docs.map(d => d.id));
          for (const d of DOCS.values()) if (!ids.has(d.id) || (d.synced || 0) < (d.updated || 0)) CLOUD.pending.add(d.id);
          if (!ids.has('settings') && (SET.updated || SET.name)) queueSettings();
          cloudKick();
        }
      }
      paintCloud();
      if (changed && CUR && NAV_SCREENS.includes(CUR.name)) draw();
    }, e => { clearTimeout(timer); CLOUD.state = 'error'; CLOUD.err = e && e.code; paintCloud(); });
  } catch (e) { CLOUD.state = 'off'; paintCloud(); }
}
function onRemote(snap) {
  const r = snap.data(); if (!r) return false;
  if (snap.id === 'settings') {
    if ((r.updated || 0) > (SET.updated || 0)) { SET = Object.assign(SET, JSON.parse(JSON.stringify(r))); SET.mail = Object.assign({ actas: '', fotos: '', formacion: '', taller: '' }, SET.mail || {}); saveSettingsLocal(); return true; }
    return false;
  }
  const local = DOCS.get(snap.id);
  if (local && (local.updated || 0) >= (r.updated || 0)) return false;
  if (CUR && CUR.arg && CUR.arg.id === snap.id) { CLOUD.stale.add(snap.id); return false; }
  const doc = mergeLocalImages(JSON.parse(JSON.stringify(r)), local);
  doc.synced = doc.updated; DOCS.set(doc.id, doc); dbPut(doc);
  return true;
}
function queueCloud(doc) { if (!CLOUD.ok) return; CLOUD.pending.add(doc.id); clearTimeout(CLOUD.t); CLOUD.t = setTimeout(cloudFlush, 5000); paintCloud(); }
function queueSettings() { if (!CLOUD.ok) return; clearTimeout(CLOUD.setT); CLOUD.setT = setTimeout(async () => { try { if (CLOUD.kind === 'graph') { await graphPushSettings(); return; } const s = JSON.parse(JSON.stringify(SET)); await CLOUD.col.doc('settings').set(s); } catch (e) { } }, 1500); }
function cloudKick() { if (CLOUD.ok && CLOUD.pending.size) { clearTimeout(CLOUD.t); CLOUD.t = setTimeout(cloudFlush, 50); } }
async function cloudFlush() {
  if (!CLOUD.ok || CLOUD.state !== 'ok' || CLOUD.busy) return;
  CLOUD.busy = true; paintCloud();
  try {
    for (const id of [...CLOUD.pending]) {
      const d = DOCS.get(id); CLOUD.pending.delete(id); if (!d) continue;
      try {
        const stamp = d.updated;
        if (CLOUD.kind === 'graph') await graphPush(d); else { const body = await toCloud(d); await CLOUD.col.doc(id).set(body); }
        d.synced = stamp; dbPut(d);
      } catch (e) { CLOUD.pending.add(id); CLOUD.err = (e && (e.code || e.message)) || 'error'; break; }
    }
  } finally { CLOUD.busy = false; paintCloud(); }
}
async function cloudSaveNow(doc) {
  if (!CLOUD.ok) return 'local';
  if (CLOUD.state !== 'ok') return 'later';
  CLOUD.pending.add(doc.id); clearTimeout(CLOUD.t);
  toast('Guardando en tu cuenta…', 8000);
  for (let i = 0; i < 40 && CLOUD.busy; i++) await new Promise(r => setTimeout(r, 250));
  await cloudFlush();
  return CLOUD.pending.has(doc.id) ? 'later' : true;
}
async function cloudDelete(doc) {
  if (!CLOUD.ok) return; CLOUD.pending.delete(doc.id);
  if (CLOUD.kind === 'graph') { graphDelete(doc).catch(() => { }); return; }
  try { await CLOUD.col.doc(doc.id).delete(); } catch (e) { }
  dropAsset(doc);
}
window.addEventListener('online', () => cloudKick());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') cloudKick(); });
function cloudLabel() {
  if (CLOUD.state === 'ok') return CLOUD.busy || CLOUD.pending.size ? 'Guardando…' : (CLOUD.kind === 'graph' ? 'En tu OneDrive' : 'En tu cuenta');
  if (CLOUD.state === 'nologin') return 'Sin iniciar sesión';
  if (CLOUD.state === 'connecting') return 'Conectando…';
  if (CLOUD.state === 'slow') return 'Sin conexión';
  if (CLOUD.state === 'error') return 'Sin sincronizar';
  return 'Solo este aparato';
}
function paintCloud() { for (const el of document.querySelectorAll('[data-cloud]')) el.textContent = cloudLabel(); }

/* ---------- envío por email (Outlook) con PDF y fotos en OneDrive ---------- */
const MS = 'Microsoft 365';
const MAIL_CAT = { acta: ['actas', 'Actas'], fotos: ['fotos', 'Fotos'], formacion: ['formacion', 'Formaciones'], taller: ['taller', 'Auditorias taller'] };
let MCP_NS;
async function mcpNS() { if (MCP_NS !== undefined) return MCP_NS; MCP_NS = (window.claude && claude.use) ? await claude.use('mcp') : null; return MCP_NS; }
function textOf(res) {
  const parts = []; for (const c of (res && res.content) || []) if (c && c.type === 'text' && c.text) parts.push(c.text);
  if (!parts.length && res && res.payload != null) parts.push(typeof res.payload === 'string' ? res.payload : JSON.stringify(res.payload));
  return parts.join('\n');
}
async function mcall(tool, input) { const m = await mcpNS(); if (!m) throw { code: 'no_mcp' }; return m.callTool(MS, tool, input, { cache: false }); }
let FILE_ARGS;
async function fileArgs() { if (FILE_ARGS !== undefined) return FILE_ARGS; try { const m = await mcpNS(); const r = m ? await m.listTools() : null; FILE_ARGS = !!(r && r.fileArgs); } catch (e) { FILE_ARGS = false; } return FILE_ARGS; }
function parseItems(t) { const out = []; const rx = /^\s*\d+\.\s+(.*?)\s+\((folder|file)[^)]*\)\s+file:\/\/\/([^\/\s]+)\/(\S+)/gm; let m; while ((m = rx.exec(t))) out.push({ name: m[1], kind: m[2], drive: m[3], id: m[4] }); return out; }
const webOf = t => { const m = /<(https:\/\/[^>\s]+)>/.exec(t) || /"webUrl"\s*:\s*"(https:[^"]+)"/.exec(t) || /(https:\/\/[^\s"'<>)]+sharepoint\.com[^\s"'<>)]*)/.exec(t); return m ? m[1] : ''; };
const idOf = (t, drive) => { const m = new RegExp('file:///' + drive.replace(/[!.*+?^${}()|[\]\\]/g, '\\$&') + '/([A-Za-z0-9!_-]{6,})').exec(t) || /"id"\s*:\s*"([A-Za-z0-9!_-]{6,})"/.exec(t); return m ? m[1] : ''; };
async function listFolder(drive, id) { const t = textOf(await mcall('read_resource', { uri: `file:///${drive}/${id || ''}` })); return { items: parseItems(t), web: webOf(t) }; }
async function ensureFolder(drive, parent, name) {
  const l = await listFolder(drive, parent); const f = l.items.find(x => x.kind === 'folder' && x.name.toLowerCase() === name.toLowerCase());
  if (f) return f.id;
  const t = textOf(await mcall('sharepoint_create_folder', parent ? { driveId: drive, parentItemId: parent, name } : { driveId: drive, name }));
  const id = idOf(t, drive); if (id) return id;
  const l2 = await listFolder(drive, parent); const f2 = l2.items.find(x => x.kind === 'folder' && x.name.toLowerCase() === name.toLowerCase());
  if (f2) return f2.id; throw new Error('No se pudo crear la carpeta ' + name);
}
async function oneDrive(cat) {
  SET.od = SET.od || {};
  if (!SET.od.drive) {
    const t = textOf(await mcall('read_resource', { uri: 'drive:///users/me' }));
    const ds = []; const rx = /^(.*?)\s+\(drive\)\s+file:\/\/\/([^\/\s]+)\//gm; let m; while ((m = rx.exec(t))) ds.push({ name: m[1].trim(), id: m[2] });
    const p = ds.find(d => /^(documentos|documents|onedrive)/i.test(d.name)) || ds.find(d => !/cache|suspens|preserv|hold|conserv/i.test(d.name)) || ds[0];
    if (!p) throw new Error('No encuentro tu OneDrive');
    SET.od.drive = p.id;
  }
  const root = (SET.odFolder || 'AR Auditor').trim() || 'AR Auditor';
  if (!SET.od.root || SET.od.rootName !== root) { SET.od.root = await ensureFolder(SET.od.drive, null, root); SET.od.rootName = root; SET.od.cats = {}; }
  SET.od.cats = SET.od.cats || {};
  if (!SET.od.cats[cat]) SET.od.cats[cat] = await ensureFolder(SET.od.drive, SET.od.root, MAIL_CAT[cat][1]);
  saveSettings();
  return { drive: SET.od.drive, folder: SET.od.cats[cat] };
}
async function uploadFile(drive, parent, filename, blob) {
  if (blob.size > 1048576) throw new Error(`${filename} pesa más de 1 MB`);
  let content;
  if (await fileArgs()) content = { $file: { data: blob, name: filename, type: blob.type || 'application/octet-stream' } };
  else { const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); content = btoa(s); if (content.length > 1000000) throw new Error(`${filename} es demasiado grande para enviarlo desde aquí`); }
  const t = textOf(await mcall('sharepoint_upload_file', { driveId: drive, parentItemId: parent, filename, contentBase64: content, conflictBehavior: 'rename' }));
  return { id: idOf(t, drive), web: webOf(t) };
}
function mailError(e) {
  const c = e && e.code;
  if (c === 'ms_off') return 'Falta conectar la app con Microsoft 365 (lo hace el responsable de sistemas una vez: ver README). Mientras, usa "PDF" para descargarlo.';
  if (c === 'ms_login') return 'Entra con tu cuenta de Air Rail en Ajustes → Microsoft 365.';
  if (c === 'graph_401' || c === 'graph_403') return 'Microsoft 365 no da permiso para esta acción. Revisa con sistemas los permisos de la app (Mail.Send y Files.ReadWrite). ' + String(e.message || '').slice(0, 120);
  if (c === 'graph_413') return 'El archivo es demasiado grande para enviarlo.';
  if (c && String(c).startsWith('graph_')) return 'Microsoft 365 respondió con un error: ' + String(e.message || c).slice(0, 180);
  if (c === 'no_mcp') return 'El envío por Outlook no está disponible en esta vista. Abre la app desde claude.ai (móvil o PC).';
  if (c === 'server_not_connected' || c === 'server_not_found') return 'Microsoft 365 no está conectado. Conéctalo en Claude → Ajustes → Conectores y vuelve a intentarlo.';
  if (c === 'needs_reauth') return 'Tu sesión de Microsoft 365 ha caducado. Vuelve a conectarla en Claude → Ajustes → Conectores.';
  if (c === 'not_in_manifest' || c === 'approval_required') return 'Hace falta tu permiso para usar Outlook y OneDrive. Vuelve a pulsar "Enviar" y elige Permitir.';
  if (c === 'blocked_by_policy') return 'Esta acción de Microsoft 365 no está disponible para ti.';
  if (c === 'selection_required') return 'Tienes más de una conexión de Microsoft 365: elige una en el aviso de Claude.';
  if (c === 'rate_limited' || c === 'server_unavailable') return 'Microsoft 365 no responde ahora. Prueba en un momento.';
  if (c === 'tool_error') return 'Microsoft 365 rechazó la operación: ' + String(e.message || '').slice(0, 160);
  return (e && e.message) ? String(e.message).slice(0, 200) : 'No se pudo enviar.';
}
function busy(msg) {
  let ov = document.getElementById('busy');
  if (!msg) { if (ov) ov.remove(); return; }
  if (!ov) { ov = h('div', { id: 'busy', role: 'status', 'aria-live': 'polite' }, h('div', { class: 'box' }, h('div', { class: 'spin' }), h('p', null, ''))); document.body.append(ov); }
  ov.querySelector('p').textContent = msg;
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const emailsOf = s => String(s || '').split(/[;,\s]+/).map(x => x.trim()).filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));

/* pack = {cat, subject, folderName, pdf:{name, make(level)}, photos:[{d,name}], rows:[[k,v]], notes:[...]} */
async function sendPack(doc, pack) {
  const [mk] = MAIL_CAT[pack.cat];
  const to = emailsOf(SET.mail && SET.mail[mk]);
  if (!to.length) { if (await ask(`No hay ningún email configurado para "${MAIL_CAT[pack.cat][1]}". ¿Ir a Ajustes para ponerlo?`, 'Ir a Ajustes')) go('settings'); return false; }
  const cc = SET.ccMe && emailsOf(SET.email).length ? emailsOf(SET.email) : [];
  if (!await ask(`Se guardará el PDF${pack.count ? ` y ${pack.count} foto${pack.count === 1 ? '' : 's'}` : ''} en tu OneDrive (carpeta ${SET.odFolder || 'AR Auditor'}) y se enviará un correo desde tu Outlook a: ${to.join(', ')}${cc.length ? ' (copia a ti)' : ''}. ¿Enviar?`, 'Enviar')) return false;
  try {
    busy('Generando PDF…');
    await hydrate(doc);
    const photos = typeof pack.photos === 'function' ? pack.photos() : (pack.photos || []);
    let pdf = await pack.pdf.make('full');
    if (pdf.size > 1000000) { busy('Ajustando tamaño del PDF…'); pdf = await pack.pdf.make('light'); }
    if (pdf.size > 1000000) pdf = await pack.pdf.make('none');
    busy('Conectando con OneDrive…');
    const od = await oneDrive(pack.cat);
    const t = textOf(await mcall('sharepoint_create_folder', { driveId: od.drive, parentItemId: od.folder, name: pack.folderName, conflictBehavior: 'rename' }));
    let fid = idOf(t, od.drive); let fweb = webOf(t);
    if (!fid) { const l = await listFolder(od.drive, od.folder); const f = l.items.filter(x => x.kind === 'folder' && x.name.startsWith(pack.folderName)).pop(); if (!f) throw new Error('No se pudo crear la carpeta del documento'); fid = f.id; }
    if (!fweb) { try { fweb = (await listFolder(od.drive, fid)).web; } catch (e) { } }
    busy('Subiendo PDF…');
    const up = await uploadFile(od.drive, fid, pack.pdf.name, pdf);
    const pdfWeb = up.web || (fweb ? fweb + '/' + encodeURIComponent(pack.pdf.name) : '');
    let n = 0;
    for (const ph of photos) {
      n++; busy(`Subiendo fotos ${n} de ${photos.length}…`);
      try { await uploadFile(od.drive, fid, ph.name, dataToBlob(ph.d)); } catch (e) { console.warn('foto', e); }
    }
    busy('Enviando correo…');
    const rows = pack.rows.filter(r => r[1] != null && r[1] !== '').map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('');
    const notes = (pack.notes || []).length ? `<p><b>A destacar:</b></p><ul>${pack.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    const links = `<p>${pdfWeb ? `<a href="${esc(pdfWeb)}">Abrir el PDF</a>` : ''}${fweb ? `${pdfWeb ? ' · ' : ''}<a href="${esc(fweb)}">Carpeta con ${photos.length ? photos.length + ' fotos y ' : ''}el PDF</a>` : ''}</p>`;
    const body = `<p>Hola,</p><p>${esc(pack.intro)}</p><table>${rows}</table>${notes}${links}<p>Enviado desde AR Auditor por ${esc(SET.name || 'Air Rail')}.</p>`;
    await mcall('outlook_send_mail', Object.assign({ to, subject: pack.subject.slice(0, 250), body, bodyType: 'html' }, cc.length ? { cc } : {}));
    doc.sent = { at: Date.now(), to, url: pdfWeb || fweb || '' }; touch(doc); flush();
    busy(null); toast('Enviado a ' + to.join(', '), 4500);
    return true;
  } catch (e) { busy(null); console.error(e); await ask(mailError(e), 'Entendido'); return false; }
}

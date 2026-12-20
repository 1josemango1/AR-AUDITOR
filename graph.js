'use strict';
/* Microsoft 365 cuando la app está en GitHub (fuera de Claude):
   inicio de sesión con la cuenta de Air Rail, borradores en OneDrive y correo con el PDF adjunto. */

const MSG = { app: null, account: null, on: false, err: '' };
const GSCOPES = ['User.Read', 'Mail.Send', 'Files.ReadWrite'];
const inClaude = () => !!(window.claude && typeof window.claude.use === 'function');
const msConfigured = () => !inClaude() && !!(window.AR_CONFIG && AR_CONFIG.clientId) && !!window.msal;

async function msInit() {
  if (!msConfigured()) return false;
  try {
    MSG.app = new msal.PublicClientApplication({
      auth: {
        clientId: AR_CONFIG.clientId,
        authority: 'https://login.microsoftonline.com/' + (AR_CONFIG.tenantId || 'organizations'),
        redirectUri: new URL(AR_CONFIG.redirectPath || 'redirect.html', location.href).href,
      },
      cache: { cacheLocation: 'localStorage' },
    });
    await MSG.app.initialize();
    const r = await MSG.app.handleRedirectPromise();
    if (r && r.account) MSG.app.setActiveAccount(r.account);
    MSG.account = MSG.app.getActiveAccount() || MSG.app.getAllAccounts()[0] || null;
    if (MSG.account) MSG.app.setActiveAccount(MSG.account);
    MSG.on = true;
    return true;
  } catch (e) { MSG.err = (e && (e.errorMessage || e.message)) || String(e); console.error('MSAL', e); return false; }
}
function rememberScreen() { flush(); try { sessionStorage.setItem('ar-return', JSON.stringify(CUR || {})); } catch (e) { } }
async function msLogin() { if (!MSG.on) throw { code: 'ms_off' }; rememberScreen(); await MSG.app.loginRedirect({ scopes: GSCOPES, prompt: 'select_account' }); }
async function msLogout() { if (!MSG.on || !MSG.account) return; flush(); await MSG.app.logoutRedirect({ account: MSG.account, postLogoutRedirectUri: location.href.split('#')[0] }); }
async function msToken() {
  if (!MSG.on) throw { code: 'ms_off' };
  if (!MSG.account) throw { code: 'ms_login' };
  try { return (await MSG.app.acquireTokenSilent({ scopes: GSCOPES, account: MSG.account })).accessToken; }
  catch (e) {
    if (e && (e.name === 'InteractionRequiredAuthError' || /interaction_required|consent_required|login_required/.test(e.errorCode || ''))) {
      rememberScreen(); await MSG.app.acquireTokenRedirect({ scopes: GSCOPES, account: MSG.account }); throw { code: 'redirecting' };
    }
    throw e;
  }
}
async function gfetch(path, opts = {}, tries = 0) {
  const t = await msToken();
  const r = await fetch(path.startsWith('http') ? path : 'https://graph.microsoft.com/v1.0' + path, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + t }, opts.headers || {}) }));
  if ((r.status === 429 || r.status === 503) && tries < 3) { const wait = Math.min(30, +r.headers.get('Retry-After') || 2 * (tries + 1)); await new Promise(z => setTimeout(z, wait * 1000)); return gfetch(path, opts, tries + 1); }
  if (!r.ok) { let m = ''; try { const j = await r.json(); m = j.error && j.error.message; } catch (e) { } throw { code: 'graph_' + r.status, status: r.status, message: m || r.statusText }; }
  if (r.status === 202 || r.status === 204) return null;
  return (r.headers.get('content-type') || '').includes('json') ? r.json() : r;
}
const gpath = p => p.split('/').filter(Boolean).map(encodeURIComponent).join('/');
const odRoot = () => ((SET.odFolder || 'AR Auditor').trim() || 'AR Auditor');
const odPut = (path, blob) => gfetch(`/me/drive/root:/${gpath(path)}:/content?@microsoft.graph.conflictBehavior=replace`, { method: 'PUT', body: blob, headers: { 'Content-Type': blob.type || 'application/octet-stream' } });
const odGet = path => gfetch(`/me/drive/root:/${gpath(path)}`);
const odDel = path => gfetch(`/me/drive/root:/${gpath(path)}`, { method: 'DELETE' }).catch(() => { });
async function odList(path) {
  let out = [], url = `/me/drive/root:/${gpath(path)}:/children?$top=200`;
  while (url) {
    let j; try { j = await gfetch(url); } catch (e) { if (e.status === 404) return out; throw e; }
    out = out.concat(j.value || []); url = j['@odata.nextLink'] || null;
  }
  return out;
}
async function odBlob(itemId) { const it = await gfetch(`/me/drive/items/${encodeURIComponent(itemId)}`); const u = it['@microsoft.graph.downloadUrl']; const r = await fetch(u); if (!r.ok) throw new Error('descarga ' + r.status); return r.blob(); }
const blobToData = b => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = rej; f.readAsDataURL(b); });

/* ---------- borradores en OneDrive (carpeta AR Auditor/_datos) ---------- */
const seenKey = 'ar-od-seen';
const getSeen = () => { try { return JSON.parse(localStorage.getItem(seenKey) || '{}'); } catch (e) { return {}; } };
const setSeen = s => { try { localStorage.setItem(seenKey, JSON.stringify(s)); } catch (e) { } };
async function graphPush(doc) {
  const base = odRoot() + '/_datos';
  const imgs = []; walkImgs(doc, o => { if (!o.oid && (o.d || o.img)) imgs.push(o); });
  for (const o of imgs) {
    if (!o.id) o.id = uid(); if (!o.ty) o.ty = o.img ? 's' : 'p';
    const r = await odPut(`${base}/img/${o.id}.${o.ty === 's' ? 'png' : 'jpg'}`, dataToBlob(o.d || o.img));
    o.oid = r.id;
  }
  walkImgs(doc, o => { if (!o.ty) o.ty = ('img' in o) ? 's' : 'p'; });
  const body = JSON.stringify(doc, (k, v) => ((k === 'd' || k === 'img') && typeof v === 'string' && v.startsWith('data:')) ? undefined : v);
  const r = await odPut(`${base}/docs/${doc.id}.json`, new Blob([body], { type: 'application/json' }));
  const s = getSeen(); s[doc.id] = r && r.lastModifiedDateTime; setSeen(s);
}
async function graphPushSettings() {
  const r = await odPut(odRoot() + '/_datos/settings.json', new Blob([JSON.stringify(SET)], { type: 'application/json' }));
  const s = getSeen(); s.settings = r && r.lastModifiedDateTime; setSeen(s);
}
async function graphPull() {
  const base = odRoot() + '/_datos'; const seen = getSeen(); const got = [];
  const items = (await odList(base + '/docs')).concat((await odList(base)).filter(x => x.name === 'settings.json'));
  for (const it of items) {
    if (!it.file || !/\.json$/.test(it.name)) continue;
    const id = it.name.replace(/\.json$/, '');
    if (seen[id] && seen[id] === it.lastModifiedDateTime) continue;
    try {
      const u = it['@microsoft.graph.downloadUrl'] || (await gfetch(`/me/drive/items/${encodeURIComponent(it.id)}`))['@microsoft.graph.downloadUrl'];
      const data = await (await fetch(u)).json();
      seen[id] = it.lastModifiedDateTime;
      if (onRemote({ id, data: () => data })) got.push(id);
    } catch (e) { console.warn('pull', id, e); }
  }
  setSeen(seen);
  for (const id of got) { const d = DOCS.get(id); if (d) { await hydrate(d); dbPut(d); } }
  return got.length > 0;
}
async function graphDelete(doc) {
  const base = odRoot() + '/_datos'; await odDel(`${base}/docs/${doc.id}.json`);
  const ids = []; walkImgs(doc, o => { if (o.oid) ids.push(o.oid); });
  for (const id of ids) gfetch(`/me/drive/items/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => { });
}

/* ---------- enviar: PDF y fotos a OneDrive, correo con el PDF adjunto ---------- */
async function sendPackGraph(doc, pack) {
  const [mk] = MAIL_CAT[pack.cat];
  if (!MSG.on) { await ask(mailError({ code: 'ms_off' }), 'Entendido'); return false; }
  if (!MSG.account) { if (await ask('Para enviar, entra con tu cuenta de Air Rail (Microsoft 365). Tu trabajo queda guardado.', 'Entrar')) await msLogin(); return false; }
  const to = emailsOf(SET.mail && SET.mail[mk]);
  if (!to.length) { if (await ask(`No hay ningún email configurado para "${MAIL_CAT[pack.cat][1]}". ¿Ir a Ajustes para ponerlo?`, 'Ir a Ajustes')) go('settings'); return false; }
  const cc = SET.ccMe && emailsOf(SET.email).length ? emailsOf(SET.email) : [];
  if (!await ask(`Se enviará un correo desde tu Outlook a ${to.join(', ')}${cc.length ? ' (copia a ti)' : ''} con el PDF adjunto. El PDF${pack.count ? ` y ${pack.count} foto${pack.count === 1 ? '' : 's'}` : ''} se guardan también en tu OneDrive (${odRoot()}). ¿Enviar?`, 'Enviar')) return false;
  try {
    busy('Generando PDF…'); await hydrate(doc);
    const photos = typeof pack.photos === 'function' ? pack.photos() : (pack.photos || []);
    let pdf = await pack.pdf.make('full');
    if (pdf.size > 2900000) { busy('Ajustando tamaño del PDF…'); pdf = await pack.pdf.make('light'); }
    if (pdf.size > 2900000) pdf = await pack.pdf.make('none');
    const folder = `${odRoot()}/${MAIL_CAT[pack.cat][1]}/${pack.folderName}`;
    busy('Guardando en OneDrive…');
    const up = await odPut(`${folder}/${pack.pdf.name}`, pdf);
    let n = 0;
    for (const ph of photos) { n++; busy(`Guardando fotos ${n} de ${photos.length}…`); try { await odPut(`${folder}/${ph.name}`, dataToBlob(ph.d)); } catch (e) { console.warn('foto', e); } }
    let fweb = '';
    try { const f = await odGet(folder); fweb = f.webUrl || ''; try { const l = await gfetch(`/me/drive/items/${encodeURIComponent(f.id)}/createLink`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'view', scope: 'organization' }) }); if (l && l.link && l.link.webUrl) fweb = l.link.webUrl; } catch (e) { } } catch (e) { }
    busy('Enviando correo…');
    const b64 = (await blobToData(pdf)).split(',')[1];
    const rows = pack.rows.filter(r => r[1] != null && r[1] !== '').map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('');
    const notes = (pack.notes || []).length ? `<p><b>A destacar:</b></p><ul>${pack.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    const link = fweb ? `<p><a href="${esc(fweb)}">Carpeta en OneDrive${photos.length ? ` con las ${photos.length} fotos` : ''}</a></p>` : '';
    const content = `<p>Hola,</p><p>${esc(pack.intro)} Va adjunto en PDF.</p><table>${rows}</table>${notes}${link}<p>Enviado desde AR Auditor por ${esc(SET.name || 'Air Rail')}.</p>`;
    const message = { subject: pack.subject.slice(0, 250), body: { contentType: 'HTML', content }, toRecipients: to.map(a => ({ emailAddress: { address: a } })), attachments: [{ '@odata.type': '#microsoft.graph.fileAttachment', name: pack.pdf.name, contentType: 'application/pdf', contentBytes: b64 }] };
    if (cc.length) message.ccRecipients = cc.map(a => ({ emailAddress: { address: a } }));
    await gfetch('/me/sendMail', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message, saveToSentItems: true }) });
    doc.sent = { at: Date.now(), to, url: fweb || (up && up.webUrl) || '' }; touch(doc); flush();
    busy(null); toast('Enviado a ' + to.join(', '), 4500);
    return true;
  } catch (e) {
    busy(null); if (e && e.code === 'redirecting') return false;
    console.error(e); await ask(mailError(e), 'Entendido'); return false;
  }
}

'use strict';
/* Cámara propia de AR Auditor (solo fuera de Claude, con https): logo, guía de encuadre,
   disparo seguido y recorrido guiado por los huecos de fotos. */

const CAMX = {
  ok: () => !inClaude() && window.isSecureContext && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
  denied: false,
};
const CAM_HINTS = { 'Frontal': 'Frente completo de la máquina', 'Trasera': 'Parte trasera completa', 'Lateral izq.': 'Lado izquierdo entero', 'Lateral dcho.': 'Lado derecho entero', 'Bajos / chasis': 'Agáchate: bajos y chasis', 'Cabina / puesto': 'Puesto de conducción o mandos', 'Horómetro': 'Que se lean bien las horas', 'Detalle / daños': 'Acércate al detalle o al golpe', 'Placa': 'Que se lea el nº de serie', 'Placa / nº de serie': 'Que se lea el nº de serie' };

/* steps: [{title, hint, onShot(photo)}] para un recorrido; o burst:{title, onShot} para disparar sin parar */
function openCamera({ steps = null, burst = null, stamp = null }) {
  return new Promise(async (resolve, reject) => {
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } });
    } catch (e) { if (e && e.name === 'NotAllowedError') CAMX.denied = true; reject(e); return; }
    const track = stream.getVideoTracks()[0];
    let idx = 0, shots = 0, torch = false, busyShot = false;
    const video = h('video', { playsinline: '', muted: '', autoplay: '' }); video.muted = true; video.srcObject = stream;
    const title = h('b', { class: 'camtitle' }); const hint = h('div', { class: 'camhint' }); const count = h('div', { class: 'camcount' });
    const last = h('img', { class: 'camlast', alt: '' }); const flash = h('div', { class: 'camflash' });
    const close = () => { try { stream.getTracks().forEach(t => t.stop()); } catch (e) { } ov.remove(); document.removeEventListener('keydown', onKey); resolve(shots); };
    const xBtn = h('button', { class: 'camx', type: 'button', 'aria-label': 'Cerrar cámara' }, '×'); xBtn.onclick = close;
    const shutter = h('button', { class: 'shutter', type: 'button', 'aria-label': 'Hacer foto' });
    const torchBtn = h('button', { class: 'camtool', type: 'button', 'aria-label': 'Linterna' }, 'Flash');
    const skipBtn = h('button', { class: 'camtool', type: 'button' }, 'Saltar');
    const caps = (track.getCapabilities && track.getCapabilities()) || {};
    if (!caps.torch) torchBtn.style.visibility = 'hidden';
    torchBtn.onclick = async () => { try { torch = !torch; await track.applyConstraints({ advanced: [{ torch }] }); torchBtn.classList.toggle('on', torch); } catch (e) { torchBtn.style.visibility = 'hidden'; } };
    const galIn = h('input', { type: 'file', accept: 'image/*', multiple: '', class: 'vh' });
    const gal = h('label', { class: 'camtool' }, 'Galería', galIn);
    galIn.onchange = async () => { const files = [...(galIn.files || [])]; galIn.value = ''; for (const f of files) { try { deliver(await compress(f, stampText())); } catch (e) { } } };
    const stampText = () => SET.stamp ? (typeof stamp === 'function' ? stamp() : stamp) : null;
    const cur = () => steps ? steps[idx] : burst;
    const paint = () => {
      const c = cur(); title.textContent = c ? c.title : '';
      hint.textContent = c ? (c.hint || CAM_HINTS[c.title] || 'Encuadra la máquina') : '';
      count.textContent = steps ? `${idx + 1} de ${steps.length}` : (shots ? `${shots} foto${shots === 1 ? '' : 's'}` : 'Dispara todas las que quieras');
      skipBtn.style.display = steps && steps.length > 1 ? '' : 'none';
    };
    function deliver(ph) {
      const c = cur(); if (!c) return;
      if (c.title && !ph.tag) ph.tag = c.title;
      c.onShot(ph); shots++; last.src = ph.d; last.classList.add('on');
      if (steps) { idx++; if (idx >= steps.length) { setTimeout(close, 350); return; } }
      paint();
    }
    skipBtn.onclick = () => { idx++; if (idx >= steps.length) close(); else paint(); };
    shutter.onclick = async () => {
      if (busyShot || !video.videoWidth) return; busyShot = true;
      try {
        flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); if (navigator.vibrate) navigator.vibrate(25);
        const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight; c.getContext('2d').drawImage(video, 0, 0);
        const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
        deliver(await compress(new File([blob], 'foto.jpg', { type: 'image/jpeg', lastModified: Date.now() }), stampText()));
      } catch (e) { toast('No se pudo hacer la foto'); }
      busyShot = false;
    };
    const onKey = e => { if (e.key === 'Escape') close(); if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); shutter.click(); } };
    document.addEventListener('keydown', onKey);
    const ov = h('div', { class: 'camv', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Cámara de AR Auditor' },
      video,
      h('div', { class: 'camframe', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')),
      h('div', { class: 'camtop' }, h('span', { class: 'cambadge' }, h('i'), 'AR Auditor'), title, xBtn),
      hint,
      h('div', { class: 'cambot' }, h('div', { class: 'camleft' }, last, gal), h('div', { class: 'camcenter' }, shutter, count), h('div', { class: 'camright' }, torchBtn, skipBtn)),
      flash);
    document.body.append(ov);
    paint();
    try { await video.play(); } catch (e) { }
  });
}
/* Abre la cámara propia; si no se puede, deja que el móvil abra la suya */
async function cameraOr(fallbackInput, opts) {
  try { await openCamera(opts); }
  catch (e) {
    if (CAMX.denied) toast('Sin permiso para la cámara. Actívalo en Chrome → Ajustes del sitio → Cámara.', 5000);
    fallbackInput.click();
  }
}

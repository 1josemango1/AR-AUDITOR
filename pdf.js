'use strict';
/* Generación de PDF en el propio móvil (jsPDF). */
const PDFX = (() => {
  const W = 210, H = 297, M = 12, PT = 0.3528;
  const NAVY = [31, 45, 93], CORAL = [229, 94, 91], INK = [20, 26, 46], MUTE = [93, 102, 128], LINE = [196, 201, 214], OKC = [17, 128, 79], BADC = [200, 48, 44], FILL = [238, 240, 247], WHITE = [255, 255, 255];
  const EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
  const safe = s => String(s ?? '').normalize('NFC').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/[\u2010\u2011]/g, '-').replace(/[^\x00-\xFF]/g, ch => EXTRA.includes(ch) ? ch : '?');
  const noColon = s => String(s || '').trim().replace(/\s*:\s*$/, '');
  const cache = {};
  async function asset(url) {
    if (cache[url]) return cache[url];
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0);
    const png = /\.png$/i.test(url);
    return (cache[url] = { d: c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.9), w: c.width, h: c.height, fmt: png ? 'PNG' : 'JPEG' });
  }

  class P {
    constructor({ title, sub, logo }) {
      this.d = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
      this.title = safe(title); this.sub = safe(sub || ''); this.logo = logo; this.y = M; this.head(true);
    }
    get cw() { return W - 2 * M; }
    font(sz, st = 'normal', col = INK) { this.d.setFont('helvetica', st); this.d.setFontSize(sz); this.d.setTextColor(...col); }
    lh(sz) { return sz * PT * 1.2; }
    split(t, w, sz, st = 'normal') { this.d.setFont('helvetica', st); this.d.setFontSize(sz); return this.d.splitTextToSize(safe(t), w); }
    head(first) {
      const d = this.d;
      if (first) {
        let lw = 0;
        if (this.logo) { lw = 32; d.addImage(this.logo.d, 'PNG', M, M, lw, lw * this.logo.h / this.logo.w, 'logo'); }
        const x0 = M + (lw ? lw + 5 : 0), tw = W - M - x0;
        const tl = this.split(this.title, tw, 13, 'bold'); this.font(13, 'bold', NAVY); d.text(tl, x0, M + 1.5, { baseline: 'top' });
        let yy = M + 1.5 + tl.length * this.lh(13) + 0.8;
        if (this.sub) { this.font(8, 'normal', MUTE); d.text(this.split(this.sub, tw, 8), x0, yy, { baseline: 'top' }); yy += this.lh(8) + 0.5; }
        this.y = Math.max(M + (this.logo ? lw * this.logo.h / this.logo.w : 0) + 2, yy + 2);
        d.setDrawColor(...CORAL); d.setLineWidth(0.7); d.line(M, this.y, W - M, this.y); this.y += 4;
      } else {
        this.font(8, 'bold', NAVY); d.text(this.split(this.title, this.cw, 8, 'bold')[0], M, M - 2, { baseline: 'top' });
        d.setDrawColor(...LINE); d.setLineWidth(0.3); d.line(M, M + 2.5, W - M, M + 2.5); this.y = M + 6;
      }
    }
    ensure(hh) { if (this.y + hh > H - M - 5) { this.d.addPage(); this.head(false); return true; } return false; }
    gap(n = 3) { this.y += n; }
    bar(t) { this.ensure(16); const d = this.d; d.setFillColor(...NAVY); d.rect(M, this.y, this.cw, 6.5, 'F'); this.font(9, 'bold', WHITE); d.text(this.split(t, this.cw - 4, 9, 'bold')[0], M + 2, this.y + 1.5, { baseline: 'top' }); this.y += 8.5; }
    para(t, { sz = 9, st = 'normal', col = INK, ind = 0 } = {}) {
      if (t == null || t === '') return;
      const ls = this.split(t, this.cw - ind, sz, st); const lh = this.lh(sz);
      for (const l of ls) { this.ensure(lh); this.font(sz, st, col); this.d.text(l, M + ind, this.y, { baseline: 'top' }); this.y += lh; }
      this.y += 1.2;
    }
    kv(pairs, cols = 2) {
      const d = this.d; const cw = this.cw / cols;
      for (let i = 0; i < pairs.length; i += cols) {
        const row = pairs.slice(i, i + cols);
        const vals = row.map(([, v]) => this.split(v || '—', cw - 4, 9.5));
        const rh = Math.max(10.5, ...vals.map(v => 5 + v.length * this.lh(9.5) + 1.5));
        this.ensure(rh);
        row.forEach(([l], j) => {
          const x = M + j * cw; d.setDrawColor(...LINE); d.setLineWidth(0.25); d.rect(x, this.y, cw, rh);
          this.font(6.8, 'bold', MUTE); d.text(this.split(String(l).toUpperCase(), cw - 4, 6.8, 'bold')[0] || '', x + 2, this.y + 1.4, { baseline: 'top' });
          this.font(9.5, 'normal', INK); d.text(vals[j], x + 2, this.y + 5, { baseline: 'top' });
        });
        if (row.length < cols) { d.rect(M + row.length * cw, this.y, cw * (cols - row.length), rh); }
        this.y += rh;
      }
      this.y += 3;
    }
    table(cols, rows, { sz = 8.5 } = {}) {
      const d = this.d; const tot = cols.reduce((a, c) => a + c.w, 0); const ws = cols.map(c => c.w * this.cw / tot);
      const xs = []; let x = M; for (const w of ws) { xs.push(x); x += w; }
      const drawHead = () => {
        const hl = cols.map((c, i) => this.split(c.t, ws[i] - 3, sz - 0.5, 'bold'));
        const hh = Math.max(...hl.map(l => l.length)) * this.lh(sz - 0.5) + 3;
        this.ensure(hh + 14); d.setFillColor(...NAVY); d.rect(M, this.y, this.cw, hh, 'F');
        this.font(sz - 0.5, 'bold', WHITE); hl.forEach((l, i) => d.text(l, cols[i].align === 'center' ? xs[i] + ws[i] / 2 : xs[i] + 1.5, this.y + 1.5, { baseline: 'top', align: cols[i].align === 'center' ? 'center' : 'left' }));
        this.y += hh;
      };
      drawHead();
      for (const r of rows) {
        if (r.section) {
          if (this.ensure(13)) drawHead();
          d.setFillColor(...FILL); d.rect(M, this.y, this.cw, 6, 'F'); d.setDrawColor(...LINE); d.setLineWidth(0.2); d.rect(M, this.y, this.cw, 6);
          this.font(sz, 'bold', NAVY); d.text(this.split(r.section, this.cw - 3, sz, 'bold')[0], M + 1.5, this.y + 1.4, { baseline: 'top' }); this.y += 6; continue;
        }
        const cells = r.cells.map(c => (c && typeof c === 'object') ? c : { t: c });
        const lines = cells.map((c, i) => c.img ? [] : this.split(c.t ?? '', ws[i] - 3, c.sz || sz, c.st || 'normal'));
        const rh = Math.max(5.4, r.minH || 0, ...lines.map((l, i) => l.length * this.lh(cells[i].sz || sz) + 2.6), ...cells.map(c => c.img ? (c.ih || 10) + 2 : 0));
        if (this.ensure(rh)) drawHead();
        cells.forEach((c, i) => {
          if (c.fill) { d.setFillColor(...c.fill); d.rect(xs[i], this.y, ws[i], rh, 'F'); }
          if (c.img) { const ih = c.ih || 10; const iw = Math.min(ws[i] - 2, ih * c.img.w / c.img.h); d.addImage(c.img.img || c.img.d, 'PNG', xs[i] + (ws[i] - iw) / 2, this.y + 1, iw, ih); }
          else { this.font(c.sz || sz, c.st || 'normal', c.col || INK); const ctr = (c.align || cols[i].align) === 'center'; d.text(lines[i], ctr ? xs[i] + ws[i] / 2 : xs[i] + 1.5, this.y + 1.3, { baseline: 'top', align: ctr ? 'center' : 'left' }); }
        });
        d.setDrawColor(...LINE); d.setLineWidth(0.2); d.rect(M, this.y, this.cw, rh); for (let i = 1; i < xs.length; i++) d.line(xs[i], this.y, xs[i], this.y + rh);
        this.y += rh;
      }
      this.y += 3;
    }
    image(img, maxH = 80) {
      const r = Math.min(this.cw / img.w, maxH / img.h); const w = img.w * r, hh = img.h * r;
      this.ensure(hh + 2); this.d.addImage(img.d, img.fmt || 'JPEG', M + (this.cw - w) / 2, this.y, w, hh); this.y += hh + 3;
    }
    async photos(list, perRow = 2, level = 'full') {
      if (level === 'light') list = await Promise.all(list.map(p => shrink(p)));
      const d = this.d, gap = 4, cw = (this.cw - gap * (perRow - 1)) / perRow, ih = Math.min(cw * 0.75, 72);
      for (let i = 0; i < list.length; i += perRow) {
        const row = list.slice(i, i + perRow);
        const caps = row.map(p => this.split(`${p.n ? p.n + '. ' : ''}${p.cap || ''}`, cw, 7.5));
        const ch = Math.max(...caps.map(c => Math.min(c.length, 3))) * this.lh(7.5);
        this.ensure(ih + ch + 5);
        row.forEach((p, j) => {
          const x = M + j * (cw + gap); const r = Math.min(cw / p.w, ih / p.h); const w = p.w * r, hh = p.h * r;
          d.setFillColor(...FILL); d.rect(x, this.y, cw, ih, 'F'); d.addImage(p.d, 'JPEG', x + (cw - w) / 2, this.y + (ih - hh) / 2, w, hh);
          this.font(7.5, 'normal', MUTE); d.text(caps[j].slice(0, 3), x, this.y + ih + 1.2, { baseline: 'top' });
        });
        this.y += ih + ch + 5;
      }
    }
    sigs(list) {
      const d = this.d, n = list.length, gap = 6, cw = (this.cw - gap * (n - 1)) / n, bh = 42;
      this.ensure(bh + 4);
      list.forEach((s, i) => {
        const x = M + i * (cw + gap); d.setDrawColor(...LINE); d.setLineWidth(0.3); d.rect(x, this.y, cw, bh);
        this.font(7.5, 'bold', NAVY); const lt = this.split(s.label, cw - 4, 7.5, 'bold'); d.text(lt, x + 2, this.y + 1.8, { baseline: 'top' });
        let yy = this.y + 2.6 + lt.length * this.lh(7.5);
        this.font(8.5, 'normal', INK); for (const l of s.lines || []) { d.text(this.split(l, cw - 4, 8.5)[0] || '', x + 2, yy, { baseline: 'top' }); yy += 4; }
        const ih = this.y + bh - yy - 2;
        if (s.sig && ih > 5) { const iw = Math.min(cw - 4, ih * s.sig.w / s.sig.h); d.addImage(s.sig.img, 'PNG', x + 2, yy, iw, ih); }
        else if (s.pending) { this.font(10, 'bold', CORAL); d.text(safe(s.pending), x + cw / 2, yy + ih / 2, { align: 'center', baseline: 'middle' }); }
      });
      this.y += bh + 4;
    }
    finish(foot) {
      const d = this.d, n = d.getNumberOfPages();
      for (let i = 1; i <= n; i++) { d.setPage(i); this.font(7, 'normal', MUTE); d.text(this.split(foot, this.cw - 20, 7)[0] || '', M, H - M + 2.5, { baseline: 'top' }); d.text(`${i} / ${n}`, W - M, H - M + 2.5, { align: 'right', baseline: 'top' }); }
      return d.output('blob');
    }
  }

  async function shrink(p) {
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = p.d; });
      const k = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight)); const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return Object.assign({}, p, { d: c.toDataURL('image/jpeg', 0.5), w: c.width, h: c.height });
    } catch (e) { return p; }
  }
  const annexNote = { es: 'Las fotos están en la carpeta compartida junto a este PDF.', en: 'Photos are in the shared folder next to this PDF.', it: 'Le foto sono nella cartella condivisa insieme a questo PDF.', fr: 'Les photos sont dans le dossier partagé avec ce PDF.' };
  async function damageMap(url, dmg) {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0);
    const r = Math.max(12, c.width / 42);
    dmg.forEach((d, i) => {
      if (d.x == null) return; const px = d.x * c.width, py = d.y * c.height;
      x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fillStyle = '#e55e5b'; x.fill(); x.lineWidth = r / 5; x.strokeStyle = '#fff'; x.stroke();
      x.fillStyle = '#fff'; x.font = `bold ${Math.round(r * 1.1)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), px, py + 1);
    });
    return { d: c.toDataURL('image/jpeg', 0.85), w: c.width, h: c.height, fmt: 'JPEG' };
  }
  const sigDate = s => s ? nowStr(s.at) : '';

  /* ----- acta de máquina ----- */
  async function acta(doc, t, { annex: lvl = 'full' } = {}) {
    await hydrate(doc);
    const L = lab(doc.tk.lang); const logo = await asset('logo.png').catch(() => null);
    const p = new P({ title: t.title, sub: t.edition, logo });
    const HL = t.header || {}; const hd = doc.h; const multi = t.kind === 'multi';
    // numerar fotos del anexo
    const annex = allPhotos(doc); const num = new Map(); annex.forEach((ph, i) => { ph.n = i + 1; num.set(ph.id + '|' + (ph.ref || ''), i + 1); });
    const refs = (arr, ref) => (arr || []).map(ph => num.get(ph.id + '|' + (ref || ''))).filter(Boolean);
    const pairs = [[HL.marca || L.h.marca, hd.marca], [HL.modelo || L.h.modelo, hd.modelo]];
    if (!multi) pairs.push([HL.ns || L.h.ns, hd.ns], [HL.horas || L.h.horas, hd.horas]); else pairs.push([HL.unidades || L.h.unidades, String(doc.units.length)], [L.client, doc.sn.clco || hd.cliente]);
    pairs.push([HL.ot || L.h.ot, hd.ot], [HL.fecha || L.h.fecha, hd.fecha], [HL.lugar || L.h.lugar, hd.lugar]);
    if (!multi) pairs.push([L.client, doc.sn.clco || hd.cliente]);
    p.kv(pairs, 2);

    if (multi) {
      const C = t.columns || []; const cond = v => v ? (L.cond[v] || v) : ''; const sn = v => v ? (L.sn[v] || v) : '';
      const short = (s, i) => { s = String(s || ''); if (i === 2) return s.split(/\s/)[0] || s; if (i === 4) return s.split(/\s\d/)[0] || s; return s; };
      const cols = [{ t: '#', w: 6, align: 'center' }, ...C.map((c, i) => ({ t: short(c, i), w: [24, 20, 13, 14, 14, 12, 15, 15, 40][i] || 15, align: (i >= 2 && i <= 7) ? 'center' : 'left' }))];
      const rows = doc.units.map((u, i) => {
        const r = refs(u.ph, 'u' + i);
        return { cells: [String(i + 1), u.ns, u.nc, u.tipo || '', sn(u.fun), u.pint || '', sn(u.gol), cond(u.rue), cond(u.lan), [u.obs, r.length ? `[${L.photoRef} ${r.join(', ')}]` : ''].filter(Boolean).join(' ')] };
      });
      p.table(cols, rows.length ? rows : [{ cells: ['', '—', '', '', '', '', '', '', '', ''] }], { sz: 7.8 });
      p.para(C[2] ? safe(C[2]) : '', { sz: 7, col: MUTE }); p.para(C[4] ? safe(C[4]) : '', { sz: 7, col: MUTE });
      if (t.docLabel) { p.bar(t.docLabel); p.para(doc.docu || '—'); }
    } else {
      const th = t.thead || []; const elemOnly = !th[1];
      const cols = elemOnly ? [{ t: th[0] || L.elem, w: 92 }, { t: L.estado, w: 18, align: 'center' }, { t: th[2] || L.obs, w: 76 }]
        : [{ t: th[0] || L.elem, w: 40 }, { t: th[1], w: 60 }, { t: L.estado, w: 17, align: 'center' }, { t: th[2] || L.obs, w: 69 }];
      const rows = [];
      t.sections.forEach((s, si) => {
        rows.push({ section: s.t }); let prev = null;
        s.items.forEach(([el, d], ii) => {
          const c = doc.it[si + '.' + ii] || {};
          const st = c.s === 'ok' ? { t: 'OK', col: OKC, st: 'bold' } : c.s === 'nok' ? { t: 'NO OK', col: BADC, st: 'bold' } : c.s === 'na' ? { t: 'N/A', col: MUTE } : { t: '' };
          const r = refs(c.ph, si + '.' + ii);
          const obs = [c.o, r.length ? `[${L.photoRef} ${r.join(', ')}]` : ''].filter(Boolean).join(' ');
          if (elemOnly) rows.push({ cells: [el || d, st, obs] });
          else { rows.push({ cells: [{ t: el !== prev ? el : '', st: 'bold' }, d, st, obs] }); prev = el; }
        });
      });
      p.table(cols, rows);
      // daños
      p.bar(L.damages);
      const ty = typeById(doc.type) || typeById(doc.tk.type);
      if (doc.dmg.length) {
        if (ty && ty.img && doc.dmg.some(x => x.x != null)) { try { p.image(await damageMap(ty.img, doc.dmg), 70); } catch (e) { } }
        doc.dmg.forEach((x, i) => { const r = refs(x.ph, 'd' + i); p.para(`${i + 1}. ${x.o || '—'}${r.length ? `  [${L.photoRef} ${r.join(', ')}]` : ''}`); });
      } else {
        if (ty && ty.img) { try { p.image(await asset(ty.img), 45); } catch (e) { } }
        p.para('—', { col: MUTE });
      }
    }
    p.bar(t.obsLabel || L.obs); p.para(doc.obs || '—');

    if (doc.fam && doc.fam.on) {
      const f = famOf(doc.tk.lang);
      p.bar(f.familTitle); p.para(f.familWarn, { sz: 8, st: 'bold', col: CORAL });
      f.famil.forEach((tp, i) => p.para(`${doc.fam.topics[i] ? '[X]' : '[  ]'}  ${tp}${i === f.famil.length - 1 && doc.fam.otros ? ' ' + doc.fam.otros : ''}`, { sz: 8.5 }));
      p.gap(1); p.ensure(32); p.para(f.familPeopleLabel, { sz: 8.5, st: 'bold' });
      const fc = f.familCols || ['Nombre y apellidos', 'DNI', 'FIRMA'];
      p.table([{ t: fc[0], w: 80 }, { t: fc[1], w: 40 }, { t: fc[2], w: 66, align: 'center' }], (doc.fam.people.length ? doc.fam.people : [{}]).map(x => ({ cells: [x.n || '', x.dni || '', x.sig ? { img: x.sig, ih: 11 } : ''], minH: 13 })));
      if (doc.fam.people.some(x => x.sig)) p.para(f.familAccepted, { sz: 8.5, st: 'bold' });
    }

    if (t.survey && t.survey.length) {
      p.bar(t.surveyTitle || L.surveyTitle);
      let sc = t.surveyCols && t.surveyCols.length === 2 && t.surveyCols[0] !== t.surveyCols[1] ? t.surveyCols : L.surveyCols;
      const ans = v => v === 'S' ? L.yes : v === 'N' ? L.no : v === 'NA' ? L.na : '';
      p.table([{ t: '', w: 100 }, { t: sc[0], w: 22, align: 'center' }, { t: sc[1], w: 64 }], t.survey.map((q, i) => { const a = doc.sv[i] || {}; return { cells: [q, { t: ans(a.v), st: 'bold' }, a.c || ''] }; }));
      p.para(t.ratingText || L.ratingText, { sz: 7.5, col: MUTE });
      p.para(`${noColon(t.ratingLabel || L.ratingLabel)}: ${doc.rating != null ? doc.rating + ' / 10' : '—'}`, { sz: 10, st: 'bold', col: NAVY });
      if (doc.why) p.para(`${L.why}: ${doc.why}`);
    }
    p.gap(2);
    const nl = noColon(t.nameLabel || L.name), dl = noColon(t.dateSignLabel || L.dateSign);
    p.sigs([
      { label: t.signLeft || L.signLeft, lines: [`${nl}: ${doc.sn.ar || ''}`, `${L.company}: AIR RAIL, S.L.`, `${dl}: ${sigDate(doc.sig.ar)}`], sig: doc.sig.ar, pending: doc.sig.ar ? null : L.pending },
      { label: t.signRight || L.signRight, lines: [`${nl}: ${doc.sn.cl || ''}`, `${L.company}: ${doc.sn.clco || hd.cliente || ''}`, `${dl}: ${sigDate(doc.sig.cl)}`], sig: doc.sig.cl, pending: doc.sig.cl ? null : L.pending },
    ]);
    if (annex.length) { p.d.addPage(); p.head(false); p.bar(L.photos); if (lvl === 'none') p.para(annexNote[doc.tk.lang] || annexNote.es); else await p.photos(annex, 2, lvl); }
    return p.finish(`${typeName(doc.type)} · ${multi ? doc.units.length + ' uds' : 'NS ' + (hd.ns || '—')} · OT ${hd.ot || '—'} · ${hd.lugar || ''} · AR Auditor · ${t.src ? '' : ''}${doc.id}`);
  }

  /* ----- registro de fotos ----- */
  async function fotos(doc, { annex: lvl = 'full' } = {}) {
    await hydrate(doc);
    const logo = await asset('logo.png').catch(() => null); const hd = doc.h;
    const p = new P({ title: 'REGISTRO FOTOGRÁFICO DE MÁQUINA', sub: `${hd.lugar || ''} · ${hd.fecha || ''}`, logo });
    const list = allPhotos(doc);
    p.kv([['Tipo', typeName(hd.type)], ['Marca / modelo', [hd.marca, hd.modelo].filter(Boolean).join(' ')], ['Nº de serie', hd.nsNo ? 'No legible (ver foto de la placa)' : hd.ns], ['Nº cliente / matrícula', hd.nc], ['Aeropuerto', hd.lugar], ['Cliente', hd.cliente], ['Horas', hd.horas], ['Fecha', hd.fecha], ['Realizado por', SET.name], ['Nº de fotos', String(list.length)]], 2);
    if (hd.notas) { p.bar('NOTAS'); p.para(hd.notas); }
    list.forEach((x, i) => Object.assign(x, { n: i + 1, cap: `${x.cap || ''} · ${nowStr(x.t)}` }));
    p.bar('FOTOGRAFÍAS'); if (lvl === 'none') p.para(annexNote.es); else await p.photos(list, 2, lvl);
    return p.finish(`Fotos · ${hd.ns || hd.nc || '—'} · ${hd.lugar || ''} · AR Auditor · ${doc.id}`);
  }

  /* ----- hoja de asistencia a formación ----- */
  async function formacion(doc) {
    await hydrate(doc);
    const logo = await asset('logo.png').catch(() => null); const hd = doc.h;
    const p = new P({ title: 'CONTROL ASISTENCIA A CURSO DE FORMACIÓN', sub: 'AIR RAIL, S.L.', logo });
    p.kv([['Nombre del curso', hd.curso], ['Cliente / proveedor', hd.cliente], ['Fecha', hd.fecha], ['Lugar', hd.lugar], ['Máquina / modelo', hd.maquina], ['Formador', hd.formador]], 2);
    if (hd.contenido) { p.bar('CONTENIDO'); p.para(hd.contenido); }
    p.bar('ASISTENTES');
    const rows = doc.att.map((a, i) => ({ cells: [String(i + 1), a.n, a.a, a.dni, a.mail, a.sig ? { img: a.sig, ih: 10 } : ''], minH: 12 }));
    for (let i = rows.length; i < Math.max(rows.length, 3); i++) rows.push({ cells: [String(i + 1), '', '', '', '', ''], minH: 12 });
    p.table([{ t: 'Nº', w: 7, align: 'center' }, { t: 'NOMBRE', w: 30 }, { t: 'APELLIDOS', w: 38 }, { t: 'DNI', w: 22 }, { t: 'E-MAIL', w: 44 }, { t: 'FIRMA', w: 45, align: 'center' }], rows);
    p.gap(2);
    p.sigs([{ label: 'FORMADOR (NOMBRE Y FIRMA)', lines: [hd.formador || '', `Fecha: ${hd.fecha || ''}`], sig: doc.sigF, pending: doc.sigF ? null : 'PENDIENTE DE FIRMA' }]);
    return p.finish(`Formación · ${hd.curso || ''} · ${hd.lugar || ''} · ${doc.att.length} asistentes · AR Auditor · ${doc.id}`);
  }

  /* ----- auditoría de taller ----- */
  async function taller(doc, { annex: lvl = 'full' } = {}) {
    await hydrate(doc);
    const logo = await asset('logo.png').catch(() => null); const hd = doc.h; const sc = tallerScore(doc); const vd = verdict(sc);
    const p = new P({ title: AUD.title, sub: AUD.revision, logo });
    p.kv([['Subcontrata', hd.sub], ['Fecha', hd.fecha], ['Ubicación', hd.lugar], ['Auditor Air Rail', hd.auditor], ['Responsable subcontrata', hd.resp], ['Resultado', `${sc.p} / ${sc.m} puntos (${Math.round(sc.pct * 100)}%) · ${vd.t}`]], 2);
    const annex = allPhotos(doc); annex.forEach((x, i) => x.n = i + 1);
    const refs = ref => annex.filter(x => x.ref === ref).map(x => x.n);
    for (const s of AUD.sections) {
      const r = sc.secs.find(x => x.n === s.n);
      p.bar(`${s.n}. ${s.t.toUpperCase()}  ·  ${r.p} / ${r.m}`);
      p.table([{ t: 'Nº', w: 9 }, { t: 'Aspecto', w: 78 }, { t: 'Peso', w: 10, align: 'center' }, { t: 'Valor. (0-5)', w: 14, align: 'center' }, { t: 'Puntos', w: 13, align: 'center' }, { t: 'Observaciones', w: 62 }],
        s.items.map(it => { const a = doc.it[it.id] || {}; const v = a.v; const rf = refs(it.id); return { cells: [it.id, it.t, String(it.w), v === 'na' ? 'N/A' : v == null ? '' : String(v), typeof v === 'number' ? String(v * it.w) : '', [a.o, rf.length ? `[Foto ${rf.join(', ')}]` : ''].filter(Boolean).join(' ')] }; }), { sz: 8 });
      if (doc.rec[s.n]) { p.para('Acciones recomendadas:', { sz: 8.5, st: 'bold' }); p.para(doc.rec[s.n], { sz: 8.5 }); }
    }
    p.bar(`6. AUDITORÍA DE SERVICIOS  ·  ${sc.secs[5].p} / ${sc.secs[5].m}`);
    if (!doc.svc.length) p.para('No se auditaron servicios.', { col: MUTE });
    doc.svc.forEach((s, i) => {
      p.para(`Servicio ${i + 1}`, { sz: 9.5, st: 'bold', col: NAVY });
      p.kv(AUD.service_fields.map((lb, j) => [lb, s.f[j]]), 2);
      const yn = v => v === 'S' ? 'Sí' : v === 'N' ? 'No' : v === 'NA' ? 'N/A' : '';
      p.table([{ t: 'Comprobación', w: 150 }, { t: 'Resultado', w: 36, align: 'center' }], AUD.service_checks.map((q, j) => ({ cells: [q, { t: yn(s.ck[j]), st: 'bold' }] })), { sz: 8 });
      if (s.eq.length) p.table([{ t: 'Cód. equipo', w: 35 }, { t: 'Próx. verificación / calibración', w: 50 }, { t: 'Descripción', w: 101 }], s.eq.map(e => ({ cells: [e.cod, e.fecha, e.desc] })), { sz: 8 });
      const rf = refs('s' + i);
      p.para(`Valoración: ${s.v == null ? '—' : s.v} × ${AUD.service_weight} = ${s.v == null ? '—' : s.v * AUD.service_weight} / ${5 * AUD.service_weight}${s.o ? ' · ' + s.o : ''}${rf.length ? `  [Foto ${rf.join(', ')}]` : ''}`, { sz: 9, st: 'bold' });
      p.gap(1);
    });
    p.bar('RESUMEN DE PUNTUACIÓN');
    p.table([{ t: 'Sección', w: 120 }, { t: 'Puntos', w: 33, align: 'center' }, { t: 'Máximo', w: 33, align: 'center' }],
      [...sc.secs.map(s => ({ cells: [`${s.n}. ${s.t}`, String(s.p), String(s.m)] })), { cells: [{ t: 'TOTAL', st: 'bold' }, { t: String(sc.p), st: 'bold' }, { t: String(sc.m), st: 'bold' }] },
      { cells: ['Mínimo admisible (50%)', String(Math.ceil(sc.adm)), ''] }, { cells: ['Mínimo deseable (75%)', String(Math.ceil(sc.des)), ''] },
      { cells: [{ t: 'Resultado', st: 'bold' }, { t: `${vd.t} (${Math.round(sc.pct * 100)}%)`, st: 'bold', col: sc.p >= sc.des ? OKC : sc.p >= sc.adm ? [176, 112, 0] : BADC }, ''] }]);
    p.para('Los puntos valorados como N/A no suman al máximo.', { sz: 7.5, col: MUTE });
    p.bar('CONCLUSIONES'); p.para(doc.concl || '—');
    if (doc.acts.length) p.table([{ t: 'Acción', w: 110 }, { t: 'Fecha límite', w: 30 }, { t: 'Responsable', w: 46 }], doc.acts.map(a => ({ cells: [a.a, a.f, a.r] })));
    p.gap(2);
    p.sigs([
      { label: 'AIR RAIL (NOMBRE Y FIRMA)', lines: [hd.auditor || '', `Fecha: ${sigDate(doc.sig.ar) || hd.fecha || ''}`], sig: doc.sig.ar, pending: doc.sig.ar ? null : 'PENDIENTE DE FIRMA' },
      { label: 'SUBCONTRATA (NOMBRE Y FIRMA)', lines: [[hd.resp, hd.sub].filter(Boolean).join(' · '), `Fecha: ${sigDate(doc.sig.sub) || hd.fecha || ''}`], sig: doc.sig.sub, pending: doc.sig.sub ? null : 'PENDIENTE DE FIRMA' },
    ]);
    if (annex.length) { p.d.addPage(); p.head(false); p.bar('FOTOS ASOCIADAS AL INFORME'); if (lvl === 'none') p.para(annexNote.es); else await p.photos(annex, 2, lvl); }
    return p.finish(`Auditoría de taller · ${hd.sub || ''} · ${hd.lugar || ''} · ${hd.fecha || ''} · AR Auditor · ${doc.id}`);
  }

  return { acta, fotos, formacion, taller };
})();

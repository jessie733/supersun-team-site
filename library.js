// Library reader: opens a document (library/<id>) straight at a section, e.g. ssOpenDoc('sales-script', '5b').
// With no section (open: 'consult-script') it shows the whole document in one scroll, and the menu jumps to a part.
// Checklist items and tasks with an "open" field ("sales-script#5b") get an "Open" button that lands here.
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #libDlg{border:0;padding:0;width:min(760px,100vw);max-width:100vw;height:min(92vh,100dvh);max-height:100dvh;border-radius:14px;background:var(--panel);color:var(--ink)}
  #libDlg::backdrop{background:rgba(0,0,0,.45)}
  @media (max-width:640px){#libDlg{width:100vw;height:100dvh;border-radius:0}}
  #libDlg .lb{display:flex;flex-direction:column;height:100%}
  #libDlg .lbh{display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid var(--line)}
  #libDlg .lbh b{flex:1;font-size:15px}
  #libDlg .lbh select{font:inherit;max-width:55%}
  #libDlg .lbb{overflow:auto;padding:16px 20px 24px;flex:1;line-height:1.55}
  #libDlg .lbb h2{margin:0 0 4px;font-size:22px}
  #libDlg .lbb section+section{margin-top:26px;padding-top:20px;border-top:1px solid var(--line)}
  #libDlg .lbb .sid{display:inline-block;background:var(--navy);color:var(--panel);border-radius:6px;padding:1px 8px;font-size:13px;font-weight:700;margin-bottom:8px}
  #libDlg .lbb p{margin:0 0 10px}
  #libDlg .lbb ul{margin:0 0 10px;padding-left:20px}
  #libDlg .lbb li{margin:4px 0}
  #libDlg .lbb .dr{background:color-mix(in srgb,var(--sun) 25%,transparent);border-radius:4px;padding:0 3px;font-size:12px;font-weight:700}
  #libDlg .lbf{display:flex;gap:8px;justify-content:space-between;padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line)}
  .opendoc{font:inherit;font-size:13px;font-weight:700;border:1px solid var(--navy);color:var(--navy);background:transparent;border-radius:999px;padding:4px 12px;cursor:pointer;white-space:nowrap}
  `;
  document.head.appendChild(css);
  let LIB = null, sub = false, cur = null;
  const dlg = document.createElement('dialog'); dlg.id = 'libDlg'; dlg.setAttribute('aria-label', 'Reader'); document.body.appendChild(dlg);

  function load(){ if (sub || typeof DB === 'undefined' || !DB) return; sub = true;
    DB.collection('library').onSnapshot(sn => { LIB = {}; sn.docs.forEach(d => { LIB[d.id] = d.data(); }); if (dlg.open && cur) draw(); }, () => {}); }
  function fmt(body){
    const out = []; let ul = false;
    String(body || '').split('\n').forEach(l => {
      const li = /^\s*-\s+/.test(l), t = esc(l.replace(/^\s*-\s+/, '')).replace(/\[DRAFT[^\]]*\]/g, m => `<span class="dr">${m.slice(1, -1)}</span>`);
      if (li && !ul){ out.push('<ul>'); ul = true; } if (!li && ul){ out.push('</ul>'); ul = false; }
      if (t.trim()) out.push(li ? `<li>${t}</li>` : `<p>${t}</p>`); });
    if (ul) out.push('</ul>'); return out.join(''); }
  function draw(){
    const d = LIB && LIB[cur.doc];
    if (!d){ dlg.innerHTML = `<div class="lb"><div class="lbh"><b>Loading...</b><button class="ghost" type="button" data-libclose>Close</button></div><div class="lbb"><p class="note">${LIB ? 'This document is not in the app yet.' : 'Loading...'}</p></div></div>`; return; }
    if (!cur.sec){
      const all = d.sections || [];
      dlg.innerHTML = `<div class="lb"><div class="lbh"><b>${esc(d.title || '')}</b>
        <select data-libjump aria-label="Jump to a part"><option value="">Jump to...</option>${all.map((x, n) => `<option value="${n}">${esc(x.id)}. ${esc(x.title)}</option>`).join('')}</select>
        <button class="ghost" type="button" data-libclose>Close</button></div>
        <div class="lbb">${d.intro ? `<p class="note">${esc(d.intro)}</p>` : ''}${all.map((x, n) => `<section data-libpart="${n}"><h2>${esc(x.id)}. ${esc(x.title)}</h2>${fmt(x.body)}</section>`).join('')}</div>
        <div class="lbf"><span></span><button class="act" type="button" data-libclose>Done reading</button><span></span></div></div>`;
      return;
    }
    const ss = d.sections || [], i = Math.max(0, ss.findIndex(s => s.id === cur.sec)), s = ss[i] || {};
    dlg.innerHTML = `<div class="lb"><div class="lbh"><b>${esc(d.title || '')}</b>
      <select data-libsec aria-label="Section">${ss.map(x => `<option value="${esc(x.id)}"${x.id === s.id ? ' selected' : ''}>${esc(x.id)}. ${esc(x.title)}</option>`).join('')}</select>
      <button class="ghost" type="button" data-libclose>Close</button></div>
      <div class="lbb"><span class="sid">Section ${esc(s.id || '')}</span><h2>${esc(s.title || '')}</h2>${fmt(s.body)}
      ${d.intro && i === 0 ? `<p class="note">${esc(d.intro)}</p>` : ''}</div>
      <div class="lbf"><button class="ghost" type="button" data-libgo="${i - 1}"${i ? '' : ' disabled'}>&larr; ${i ? esc(ss[i - 1].id) : ''}</button>
      <button class="act" type="button" data-libclose>Done reading</button>
      <button class="ghost" type="button" data-libgo="${i + 1}"${i < ss.length - 1 ? '' : ' disabled'}>${i < ss.length - 1 ? esc(ss[i + 1].id) : ''} &rarr;</button></div></div>`;
    const b = dlg.querySelector('.lbb'); if (b) b.scrollTop = 0;
  }
  window.ssOpenDoc = (doc, sec) => { load(); cur = {doc, sec: sec || ''}; draw(); if (!dlg.open) dlg.showModal(); };
  // task.links = [['label', target], ...]. Targets: https URL, 'pol:<policy>' (read and sign), 'person:<name>|<tab>' (leaders), or a library doc.
  const linkBtn = (t, [label, to]) => /^https:\/\//.test(to) ? `<a class="opendoc" href="${esc(to)}" target="_blank" rel="noopener">${esc(label)} &rarr;</a>`
    : /^pol:/.test(to) ? `<button class="opendoc" type="button" data-pol="${esc(to.slice(4))}|${esc(t.owner)}">${esc(label)} &rarr;</button>`
    : /^person:/.test(to) ? `<button class="opendoc" type="button" data-goperson="${esc(to.slice(7))}" data-wk="${esc(t.week || '')}">${esc(label)} &rarr;</button>`
    : `<button class="opendoc" type="button" data-opendoc="${esc(to)}">${esc(label)} &rarr;</button>`;
  window.ssOpenBtn = t => { if (t && Array.isArray(t.links) && t.links.length) return `<span class="linkrow">${t.links.map(l => linkBtn(t, l)).join('')}</span>`;
    if (!t || !t.open) return ''; const [doc, sec] = String(t.open).split('#');
    if (/^https:\/\//.test(t.open)) return `<a class="opendoc" href="${esc(t.open)}" target="_blank" rel="noopener">${/loom\.com/.test(t.open) ? 'Watch the video' : 'Open link'} &rarr;</a>`;
    return `<button class="opendoc" type="button" data-opendoc="${esc(t.open)}" aria-label="Open ${esc(doc)}${sec ? ' section ' + esc(sec) : ''}">Open ${sec ? 'section ' + esc(sec) : /script$/.test(doc) ? 'the full script' : ''} &rarr;</button>`; };
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-opendoc]'); if (o){ e.preventDefault(); const [doc, sec] = o.dataset.opendoc.split('#'); window.ssOpenDoc(doc, sec); return; }
    if (!dlg.open) return;
    if (e.target.closest('[data-libclose]') || e.target === dlg){ dlg.close(); return; }
    const g = e.target.closest('[data-libgo]'); if (g){ const ss = (LIB[cur.doc] || {}).sections || []; const s = ss[+g.dataset.libgo]; if (s){ cur.sec = s.id; draw(); } }
  });
  dlg.addEventListener('change', e => { const j = e.target.closest('[data-libjump]'); if (j){ const p = dlg.querySelector(`[data-libpart="${j.value}"]`); if (p) p.scrollIntoView(); j.value = ''; return; }
    const s = e.target.closest('[data-libsec]'); if (s){ cur.sec = s.value; draw(); } });
  setTimeout(load, 1500);
})();

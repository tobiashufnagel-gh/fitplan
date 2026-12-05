// Leo – Zusatzbereiche: Supplements & Wasser (persönlich) und Zyklus-Tracker (für Frauen, persönlich).
// Diese Daten liegen nur auf dem eigenen Gerät und werden NICHT mit dem Haushalt geteilt.
// Wird vor app.js geladen; die Funktionen werden von app.js beim Zeichnen aufgerufen.

/* ===================== Supplements & Wasser ===================== */
// k/p = kcal und Eiweiß je Einheit (zählt bei „Heute“ mit), tip = kurzer Hinweis
const SUPP_CAT = [
  { id: 'water', n: 'Wasser', i: '💧', unit: 'Glas', step: 1, goal: 8, tip: '1 Glas ≈ 250 ml. 2–3 Liter am Tag unterstützen Sättigung und Stoffwechsel.' },
  { id: 'vitd', n: 'Vitamin D3', i: '☀️', unit: 'IE', step: 1000, goal: 2000, tip: 'Die DGE nennt 800 IE (20 µg) als Schätzwert bei fehlender Sonne. Höhere Dosen (z. B. 2.000–4.000 IE) nur nach Blutwert bzw. ärztlicher Absprache. Am besten zu einer fetthaltigen Mahlzeit.' },
  { id: 'protein', n: 'Eiweißpulver', i: '🥤', unit: 'Messlöffel', step: 1, goal: 1, k: 115, p: 23, tip: '1 Messlöffel (≈ 30 g) ≈ 23 g Eiweiß, 115 kcal – als Shake, im Müsli/Joghurt oder als Snack. Wird bei „Heute“ zu Kalorien & Eiweiß gezählt.' },
  { id: 'omega3', n: 'Omega-3', i: '🐟', unit: 'Kapsel', step: 1, goal: 2, tip: 'Sinnvoll, wenn du selten fetten Seefisch isst. Ziel ca. 250–500 mg EPA+DHA am Tag (Packungsangabe pro Kapsel beachten).' },
  { id: 'mg', n: 'Magnesium', i: '⚡', unit: 'mg', step: 100, goal: 300, tip: 'Kann bei viel Sport oder Wadenkrämpfen helfen. Mehr als 250 mg zusätzlich nur nach Absprache (kann abführend wirken).' },
  { id: 'creatine', n: 'Kreatin', i: '💪', unit: 'g', step: 3, goal: 3, tip: '3–5 g täglich (Monohydrat) unterstützen Kraft & Muskelerhalt beim Abnehmen. Gut erforscht; ausreichend trinken.' },
  { id: 'b12', n: 'Vitamin B12', i: '🌱', unit: 'Tablette', step: 1, goal: 1, tip: 'Wichtig bei vegetarischer/veganer Ernährung, da B12 fast nur in tierischen Lebensmitteln steckt.' },
  { id: 'iron', n: 'Eisen', i: '🩸', unit: 'Tablette', step: 1, goal: 1, tip: 'Nur bei nachgewiesenem Mangel (z. B. starke Periode) und nach ärztlicher Rücksprache. Mit Vitamin C, nicht mit Kaffee/Milch einnehmen.' },
];
const suppList = () => (S.supps || []).filter(s => s && s.id);
const suppDay = d => (S.suppLog && S.suppLog[d]) || {};
const suppFmt = (s, v) => `${num(v, s.step % 1 ? 1 : 0)} ${s.unit}`;
// Kalorien/Eiweiß aus Supplements (z. B. Eiweißshake) für einen Tag
function suppNutrition(d) {
  let k = 0, p = 0; const log = suppDay(d);
  for (const s of suppList()) { const c = SUPP_CAT.find(x => x.id === s.id); if (c && c.k && log[s.id]) { const n = log[s.id] / s.step; k += c.k * n; p += c.p * n; } }
  return { k, p };
}
function suppTodayCard() {
  const list = suppList(), d = iso(today()), log = suppDay(d);
  if (!list.length) return `<div class="card suppcard"><div class="row spread"><h2 style="margin:0">💊 Supplements & Wasser</h2>
    <button class="btn" data-sp="setup">＋ Einrichten</button></div><p class="small muted" style="margin:6px 0 0">Vitamin D, Eiweißshake, Omega-3, Wasser … täglich abhaken und im Verlauf auswerten.</p></div>`;
  const done = list.filter(s => (log[s.id] || 0) >= s.goal).length;
  return `<div class="card suppcard"><div class="row spread"><h2 style="margin:0">💊 Supplements & Wasser</h2><span class="pill ${done === list.length ? 'ok' : ''}">${done}/${list.length}</span></div>
    <div class="supps">${list.map(s => { const v = log[s.id] || 0, pct = Math.min(100, v / s.goal * 100), ok = v >= s.goal;
      return `<div class="supp ${ok ? 'ok' : ''}"><span class="si">${s.i}</span>
        <div class="sb"><div class="row spread"><b>${s.n}</b><span class="small ${ok ? 'oktxt' : 'muted'}">${num(v, s.step % 1 ? 1 : 0)} / ${suppFmt(s, s.goal)}${ok ? ' ✓' : ''}</span></div>
        <div class="bar"><div style="width:${pct}%"></div></div></div>
        <button class="btn icon" data-sp="minus" data-id="${s.id}" aria-label="weniger" ${v ? '' : 'disabled'}>−</button>
        <button class="btn icon plus" data-sp="plus" data-id="${s.id}" aria-label="mehr">＋</button></div>`; }).join('')}</div>
  </div>`;
}
function suppSettingsCard() {
  const list = suppList();
  const rows = SUPP_CAT.concat(list.filter(s => !SUPP_CAT.some(c => c.id === s.id))).map(c => {
    const s = list.find(x => x.id === c.id), on = !!s, cur = s || c;
    return `<div class="sset ${on ? 'on' : ''}"><label class="row" style="gap:8px;flex:1;min-width:150px"><input type="checkbox" name="on_${c.id}" ${on ? 'checked' : ''}> <span>${c.i} <b>${c.n}</b></span></label>
      <label class="small muted">je Tipp <input type="number" name="st_${c.id}" value="${cur.step}" min="0.1" step="any" inputmode="decimal"></label>
      <label class="small muted">Tagesziel <input type="number" name="go_${c.id}" value="${cur.goal}" min="0.1" step="any" inputmode="decimal"> ${c.unit}</label>
      ${c.tip ? `<details class="small"><summary>Info</summary>${c.tip}</details>` : ''}</div>`;
  }).join('');
  return `<div class="card" id="suppset"><h2>💊 Supplements & Wasser <span class="small muted">· persönlich</span></h2>
    <p class="small muted">Wähle aus, was du täglich nimmst. Bei „Heute“ zählst du mit ＋ hoch (z. B. Vitamin D je Tipp 1.000 IE), im Verlauf siehst du die Auswertung.</p>
    <form id="suppform">${rows}
      <div class="sset custom"><span class="small"><b>＋ Eigenes:</b></span>
        <input name="cn" placeholder="Name, z. B. Zink" maxlength="24" style="flex:1;min-width:120px"><input name="cu" placeholder="Einheit" maxlength="12" style="width:90px">
        <input type="number" name="cs" placeholder="je Tipp" step="any" style="width:80px"><input type="number" name="cg" placeholder="Ziel" step="any" style="width:80px"></div>
      <div class="row" style="margin-top:10px"><button class="btn primary">💾 Speichern</button></div>
    </form>
    <p class="small muted" style="margin-bottom:0">ℹ️ Nahrungsergänzung ersetzt keine ausgewogene Ernährung. Bei Vorerkrankungen, Schwangerschaft oder Medikamenten bitte ärztlich abklären.</p></div>`;
}
// Auswertung im Verlauf: letzte 28 Tage als Punkte, Quote, Serie, Ø
function suppStatsCard() {
  const list = suppList();
  if (!list.length) return '';
  const days = Array.from({ length: 28 }, (_, i) => iso(addDays(today(), i - 27)));
  return `<div class="card"><h2>💊 Supplements & Wasser – letzte 4 Wochen</h2>
    ${list.map(s => {
      const vals = days.map(d => suppDay(d)[s.id] || 0);
      const hit = vals.filter(v => v >= s.goal).length, avg = vals.reduce((a, b) => a + b, 0) / 28;
      let streak = 0; for (let i = 27; i >= 0; i--) { if (vals[i] >= s.goal) streak++; else if (i === 27) continue; else break; }
      const q = Math.round(hit / 28 * 100);
      return `<div class="sstat"><div class="row spread"><span><span class="si">${s.i}</span> <b>${s.n}</b></span>
        <span class="small"><span class="pill ${q >= 80 ? 'ok' : q >= 50 ? 'mid' : ''}">${q} %</span></span></div>
        <div class="dots">${vals.map((v, i) => `<i class="${v >= s.goal ? 'full' : v ? 'half' : ''}" title="${dm(parse(days[i]))}: ${suppFmt(s, v)}"></i>`).join('')}</div>
        <div class="small muted">Ø ${suppFmt(s, avg)} pro Tag · Ziel an ${hit} von 28 Tagen erreicht${streak > 1 ? ` · 🔥 ${streak} Tage in Folge` : ''}</div></div>`;
    }).join('')}
    <div class="legend"><span><i class="dotl full"></i>Ziel erreicht</span><span><i class="dotl half"></i>teilweise</span><span><i class="dotl"></i>nichts</span></div></div>`;
}

/* ===================== Zyklus-Tracker ===================== */
const CY_SYM = [['kraempfe', '😣 Krämpfe'], ['kopf', '🤕 Kopfschmerzen'], ['muede', '😴 Müdigkeit'], ['hunger', '🍫 Heißhunger'], ['blaeh', '🎈 Blähbauch'],
  ['stimmung', '🌧️ Stimmungstief'], ['haut', '🫧 Unreine Haut'], ['brust', '💗 Brustspannen'], ['energie', '⚡ Viel Energie'], ['gut', '😊 Alles gut']];
const isWoman = () => !!(S.profile && S.profile.sex === 'w');
const cyc = () => (S.cycle = S.cycle || { periods: [], sym: {}, len: 28, plen: 5 });
const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
function cycStats() {
  const c = cyc(), ps = [...c.periods].sort((a, b) => a.s.localeCompare(b.s));
  const lens = []; for (let i = 1; i < ps.length; i++) { const l = dayDiff(ps[i - 1].s, ps[i].s); if (l >= 18 && l <= 50) lens.push(l); }
  const last6 = lens.slice(-6), plens = ps.filter(p => p.e).map(p => dayDiff(p.s, p.e) + 1).filter(l => l >= 1 && l <= 12).slice(-6);
  const len = last6.length ? Math.round(last6.reduce((a, b) => a + b, 0) / last6.length) : (c.len || 28);
  const plen = plens.length ? Math.round(plens.reduce((a, b) => a + b, 0) / plens.length) : (c.plen || 5);
  const varia = last6.length >= 2 ? Math.max(...last6) - Math.min(...last6) : null;
  return { ps, len, plen, lens, varia };
}
const PHASES = {
  mens: { n: 'Menstruation', c: '#ec7fa4', i: '🩸', tip: 'Eisenreich essen (Linsen, Spinat, Haferflocken, Fleisch) – mit Vitamin C kombiniert. Training gern sanfter: Spazieren, Yoga, lockeres Rad. Wärme hilft bei Krämpfen.' },
  foll: { n: 'Follikelphase', c: '#b8a2e6', i: '🌱', tip: 'Energie steigt, Insulinempfindlichkeit ist meist gut: idealer Zeitraum für intensivere Einheiten und Kraftsteigerung. Hunger ist oft geringer – gute Phase fürs Defizit.' },
  fert: { n: 'Fruchtbares Fenster', c: '#8fd5cb', i: '✨', tip: 'Oft Leistungshoch. Rund um den Eisprung ist die Fruchtbarkeit am höchsten (keine Verhütungsmethode!).' },
  ovu: { n: 'Eisprung (geschätzt)', c: '#5fbfb2', i: '🥚', tip: 'Leistungshoch – gut für Kraft & Intervalle. Auf gutes Aufwärmen achten (Bänder sind etwas lockerer).' },
  lut: { n: 'Lutealphase', c: '#f4b896', i: '🍂', tip: 'Der Bedarf steigt leicht (ca. +100–200 kcal), Heißhunger ist normal: eiweißreich & ballaststoffreich essen, dunkle Schokolade in Maßen. Wassereinlagerungen können das Gewicht um 0,5–2 kg erhöhen – das ist kein Fett!' },
  late: { n: 'Periode erwartet', c: '#d9668f', i: '⏳', tip: 'Die Periode ist laut Berechnung fällig. Stress, Schlafmangel, starke Gewichtsveränderung oder Sport können den Zyklus verschieben. Bei Unsicherheit oder längerem Ausbleiben ärztlich abklären.' },
};
function cycInfo(dIso) {
  const st = cycStats(); if (!st.ps.length) return null;
  const past = st.ps.filter(p => p.s <= dIso); if (!past.length) return null;
  const last = past.at(-1), day = dayDiff(last.s, dIso) + 1, ovu = st.len - 14;
  const inPeriod = last.e ? dIso <= last.e : day <= st.plen;
  let ph = inPeriod ? 'mens' : day > st.len ? 'late' : day === ovu ? 'ovu' : day >= ovu - 5 && day <= ovu + 1 ? 'fert' : day < ovu - 5 ? 'foll' : 'lut';
  const next = iso(addDays(parse(last.s), st.len * Math.max(1, Math.ceil(day / st.len))));
  return { day, ph, next, inDays: dayDiff(dIso, next), ovuDate: iso(addDays(parse(last.s), ovu - 1)), last, st, open: !last.e && inPeriod };
}
// Vorhersage für ein Datum (für den Kalender), basierend auf der letzten echten Periode
function cycPredict(dIso) {
  const st = cycStats(); if (!st.ps.length) return null;
  for (const p of st.ps) { const e = p.e || iso(addDays(parse(p.s), st.plen - 1)); if (dIso >= p.s && dIso <= e) return 'mens'; }
  const last = st.ps.at(-1); if (dIso < last.s) return null;
  const day = ((dayDiff(last.s, dIso)) % st.len) + 1, ovu = st.len - 14;
  if (day <= st.plen && dayDiff(last.s, dIso) >= st.len) return 'pred';
  if (day === ovu) return 'ovu';
  if (day >= ovu - 5 && day <= ovu + 1) return 'fert';
  return null;
}
function cycWheel(info) {
  const L = info.st.len, P = info.st.plen, ovu = L - 14, R = 82, cx = 100, cy = 100;
  const pt = (d, r = R) => { const a = (d - 1) / L * 2 * Math.PI - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const arc = (d0, d1, col) => { const [x0, y0] = pt(d0), [x1, y1] = pt(d1 + 1); const big = (d1 + 1 - d0) / L > .5 ? 1 : 0;
    return `<path d="M${x0.toFixed(1)},${y0.toFixed(1)} A${R},${R} 0 ${big} 1 ${x1.toFixed(1)},${y1.toFixed(1)}" stroke="${col}" class="warc" pathLength="100" style="animation-delay:${(d0 / L * .9).toFixed(2)}s"/>`; };
  const segs = [arc(1, P, PHASES.mens.c), arc(P + 1, ovu - 6, PHASES.foll.c), arc(ovu - 5, ovu + 1, PHASES.fert.c), arc(ovu + 2, L, PHASES.lut.c)].join('');
  const d = Math.min(info.day, L), [mx, my] = pt(d), [ox, oy] = pt(ovu);
  return `<svg viewBox="0 0 200 200" class="wheel"><circle cx="100" cy="100" r="${R}" class="wtrack"/>${segs}<circle cx="${ox}" cy="${oy}" r="5" fill="#fff" stroke="${PHASES.ovu.c}" stroke-width="3"/>
    <circle cx="${mx}" cy="${my}" r="11" fill="none" stroke="${PHASES[info.ph].c}" stroke-width="3" class="wpulse"/><circle cx="${mx}" cy="${my}" r="11" fill="#fff" stroke="${PHASES[info.ph].c}" stroke-width="5" class="wmark"/></svg>
    <div class="wheelt"><span class="small">Zyklustag</span><b>${info.day}</b><span class="small">${PHASES[info.ph].i} ${PHASES[info.ph].n}</span></div>`;
}
function cycCalendar() {
  const t = today(), out = [];
  for (let m = -1; m <= 1; m++) {
    const first = new Date(t.getFullYear(), t.getMonth() + m, 1), dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    let cells = '<span class="cw">Mo</span><span class="cw">Di</span><span class="cw">Mi</span><span class="cw">Do</span><span class="cw">Fr</span><span class="cw">Sa</span><span class="cw">So</span>';
    cells += '<span></span>'.repeat(wd(first));
    for (let d = 1; d <= dim; d++) {
      const di = iso(new Date(first.getFullYear(), first.getMonth(), d)), k = cycPredict(di), sym = (cyc().sym[di] || []).length;
      cells += `<span class="cd ${k || ''} ${di === iso(t) ? 'today' : ''}" data-cy="day" data-d="${di}" title="${dm(parse(di))}">${d}${sym ? '<i class="sd"></i>' : ''}</span>`;
    }
    out.push(`<div class="cal"><div class="calh">${first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</div><div class="calg">${cells}</div></div>`);
  }
  return out.join('');
}
// kleiner Hinweis auf der Heute-Seite
function cycTodayChip() {
  if (!isWoman()) return '';
  const info = cycInfo(iso(today()));
  if (!info) return `<div class="card cychip" data-tab="zyklus">🌸 <b>Zyklus-Tracker</b> <span class="small muted">– letzte Periode eintragen und Phasen, Prognose & Tipps sehen ›</span></div>`;
  const P = PHASES[info.ph];
  return `<div class="card cychip" data-tab="zyklus" style="border-left:5px solid ${P.c}">🌸 <b>Zyklustag ${info.day}</b> · ${P.i} ${P.n}
    <span class="small muted">· ${info.ph === 'late' ? 'Periode erwartet' : info.inDays === 0 ? 'Periode heute erwartet' : `nächste Periode in ${info.inDays} Tagen`}${info.ph === 'lut' ? ' · Gewicht kann durch Wasser etwas höher sein' : ''} ›</span></div>`;
}
function vZyklus() {
  if (!isWoman()) return '<h1>🌸 Zyklus</h1><div class="card">Dieser Bereich ist für Frauen (Geschlecht im Profil).</div>';
  const c = cyc(), info = cycInfo(iso(today())), st = cycStats(), td = iso(today());
  if (!info) return `<div class="cyc-area"><h1>🌸 Dein Zyklus</h1>
    <div class="card cyhero cyintro"><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span><div style="position:relative"><h2>Willkommen im Zyklus-Tracker</h2><p>Trag den Beginn deiner letzten Periode ein. Die App zeigt dir dann Zyklustag, Phase, die nächste Periode, das fruchtbare Fenster – und passende Tipps für Ernährung, Training und Gewicht.</p>
    <form id="cyform" class="form-grid">
      <label class="f">Beginn der letzten Periode<input type="date" name="s" value="${td}" max="${td}" required></label>
      <label class="f">Typische Zykluslänge (Tage)<input type="number" name="len" value="${c.len || 28}" min="20" max="45"></label>
      <label class="f">Typische Periodendauer (Tage)<input type="number" name="plen" value="${c.plen || 5}" min="2" max="10"></label>
      <div class="row" style="align-self:end"><button class="btn primary">🌸 Starten</button></div>
    </form></div></div>${cycDisclaimer()}</div>`;
  const P = PHASES[info.ph], sym = c.sym[td] || [];
  // Sicherheitsnetz: falls das Gerät Animationen pausiert (Energiesparmodus), nach kurzer Zeit den Endzustand zeigen
  setTimeout(() => { const w = document.querySelector('.wheelwrap'); if (w) w.classList.add('settled'); }, 2200);
  const nextTxt = info.ph === 'late' ? `seit ${-info.inDays || info.day - st.len} Tag(en) erwartet` : info.inDays === 0 ? 'heute erwartet' : `in <b>${info.inDays} Tagen</b> (${dm(parse(info.next))})`;
  return `<div class="cyc-area"><h1>🌸 Dein Zyklus</h1>
  <div class="card cyhero" style="--pc:${P.c}"><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span>
    <div class="wheelwrap">${cycWheel(info)}</div>
    <div class="cytxt">
      <div class="cyph">${P.i} ${P.n}</div>
      <div>🩸 Nächste Periode ${nextTxt}</div>
      ${info.ph !== 'mens' && info.ph !== 'late' && dayDiff(td, info.ovuDate) >= 0 ? `<div>🥚 Eisprung ca. ${dm(parse(info.ovuDate))}</div>` : ''}
      <div class="small muted">Ø Zyklus ${st.len} Tage · Ø Periode ${st.plen} Tage${st.varia != null ? ` · Schwankung ${st.varia} Tage` : ''}</div>
      <div class="row" style="margin-top:10px">
        ${info.open ? `<button class="btn primary" data-cy="end">✅ Periode heute beendet</button>` : `<button class="btn primary" data-cy="start">🩸 Periode hat heute begonnen</button>`}
        <button class="btn" data-cy="other">📅 Anderes Datum</button>
      </div>
    </div>
  </div>
  <div class="card phasetip" style="border-left:5px solid ${P.c}"><h2>${P.i} Tipps für diese Phase</h2><p style="margin:0">${P.tip}</p></div>
  <div class="card"><h2>Wie geht es dir heute?</h2>
    <div class="chips">${CY_SYM.map(([k, l]) => `<button class="chipbtn ${sym.includes(k) ? 'on' : ''}" data-cy="sym" data-k="${k}" data-d="${td}">${l}</button>`).join('')}</div></div>
  <div class="card"><h2>📅 Kalender</h2><div class="cals">${cycCalendar()}</div>
    <div class="legend"><span><i class="cl mens"></i>Periode</span><span><i class="cl pred"></i>Periode (Prognose)</span><span><i class="cl fert"></i>Fruchtbar</span><span><i class="cl ovu"></i>Eisprung</span><span><i class="sd"></i> Symptome</span></div>
    <p class="small muted" style="margin-bottom:0">Tipp auf einen Tag: Periode an diesem Tag starten/beenden oder Symptome ansehen.</p></div>
  <div class="card"><h2>Verlauf</h2>
    <table class="t"><tr><th>Beginn</th><th>Dauer</th><th>Zyklus</th><th></th></tr>
    ${[...st.ps].reverse().slice(0, 12).map((p, i, arr) => { const nxt = arr[i - 1]; return `<tr><td>${dm(parse(p.s))}${parse(p.s).getFullYear()}</td>
      <td>${p.e ? dayDiff(p.s, p.e) + 1 + ' Tage' : '<span class="muted">läuft</span>'}</td><td>${nxt ? dayDiff(p.s, nxt.s) + ' Tage' : '–'}</td>
      <td class="n"><button class="btn icon danger" data-cy="del" data-d="${p.s}" title="Löschen">✕</button></td></tr>`; }).join('')}</table></div>
  ${cycDisclaimer()}</div>`;
}
const cycDisclaimer = () => '<div class="card note">ℹ️ Die Berechnung ist eine Schätzung auf Basis deiner Einträge und <b>keine Verhütungsmethode</b>. Bei starken Beschwerden, sehr unregelmäßigem Zyklus oder Ausbleiben der Periode bitte ärztlich abklären. Diese Daten bleiben nur auf deinem Gerät.</div>';
function cycStart(d) {
  const c = cyc(), st = cycStats();
  // offene Periode davor automatisch beenden
  for (const p of c.periods) if (!p.e && p.s < d) p.e = iso(addDays(parse(p.s), Math.min(st.plen, dayDiff(p.s, d)) - 1));
  if (c.periods.some(p => p.s === d)) return;
  c.periods = c.periods.filter(p => !(p.s <= d && (p.e || p.s) >= d)).concat({ s: d });
}
function cycEnd(d) {
  const c = cyc(), open = [...c.periods].sort((a, b) => a.s.localeCompare(b.s)).filter(p => p.s <= d).at(-1);
  if (open) open.e = d;
}

/* ===================== Ereignisse ===================== */
document.addEventListener('click', e => {
  const sp = e.target.closest('[data-sp]'), cy = e.target.closest('[data-cy]');
  if (sp) {
    const a = sp.dataset.sp;
    if (a === 'setup') { go('profil'); psec = 'supp'; render(); window.scrollTo(0, 0); return; }
    const s = suppList().find(x => x.id === sp.dataset.id); if (!s) return;
    const d = iso(today()); S.suppLog = S.suppLog || {}; const log = (S.suppLog[d] = S.suppLog[d] || {});
    log[s.id] = Math.max(0, Math.round(((log[s.id] || 0) + (a === 'plus' ? s.step : -s.step)) * 100) / 100);
    if (!log[s.id]) delete log[s.id];
    // alte Einträge (> 1 Jahr) aufräumen
    const lim = iso(addDays(today(), -400)); for (const k of Object.keys(S.suppLog)) if (k < lim) delete S.suppLog[k];
    save(); const y = window.scrollY; render(); window.scrollTo(0, y);
    if (a === 'plus' && log[s.id] >= s.goal && log[s.id] - s.step < s.goal) toast(`${s.i} ${s.n}: Tagesziel erreicht!`);
    return;
  }
  if (cy) {
    const a = cy.dataset.cy, td = iso(today()), c = cyc();
    if (a === 'start') { cycStart(td); toast('🩸 Periode eingetragen.'); }
    else if (a === 'end') { cycEnd(td); toast('✅ Periode beendet.'); }
    else if (a === 'other') {
      const v = prompt('Datum (TT.MM.JJJJ) – an diesem Tag hat die Periode begonnen:', dm(today()) + today().getFullYear());
      const m = v && v.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/); if (!m) return;
      const d = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; if (d > td) { alert('Das Datum liegt in der Zukunft.'); return; }
      cycStart(d); toast('🩸 Periode eingetragen.');
    }
    else if (a === 'del') { if (!confirm('Diesen Eintrag löschen?')) return; c.periods = c.periods.filter(p => p.s !== cy.dataset.d); }
    else if (a === 'sym') { const k = cy.dataset.k, d = cy.dataset.d, l = (c.sym[d] = c.sym[d] || []); const i = l.indexOf(k); if (i >= 0) l.splice(i, 1); else l.push(k); if (!l.length) delete c.sym[d]; }
    else if (a === 'day') {
      const d = cy.dataset.d; if (d > td) { toast('Das liegt in der Zukunft.'); return; }
      const syms = (c.sym[d] || []).map(k => (CY_SYM.find(x => x[0] === k) || [, k])[1]).join(', ');
      const inP = c.periods.find(p => p.s <= d && (p.e || td) >= d);
      const q = inP ? `${dm(parse(d))}: Periode an diesem Tag beenden?` : `${dm(parse(d))}: Periode an diesem Tag beginnen lassen?`;
      if (syms && !confirm(`Symptome am ${dm(parse(d))}: ${syms}\n\nWeiter zu: ${inP ? 'Periode beenden' : 'Periode eintragen'}?`)) return;
      if (!confirm(q)) return;
      if (inP) inP.e = d; else cycStart(d);
    }
    save(); const y = window.scrollY; render(); window.scrollTo(0, y);
  }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'suppform') {
    e.preventDefault();
    const fd = new FormData(e.target), list = [];
    const all = SUPP_CAT.concat(suppList().filter(s => !SUPP_CAT.some(c => c.id === s.id)));
    for (const c of all) if (fd.get('on_' + c.id)) {
      const step = Math.max(0.1, parseFloat(String(fd.get('st_' + c.id)).replace(',', '.')) || c.step), goal = Math.max(step, parseFloat(String(fd.get('go_' + c.id)).replace(',', '.')) || c.goal);
      list.push({ id: c.id, n: c.n, i: c.i, unit: c.unit, step, goal });
    }
    const cn = String(fd.get('cn') || '').replace(/[<>"&]/g, '').trim();
    if (cn) { const step = parseFloat(fd.get('cs')) || 1; list.push({ id: 'c' + Date.now().toString(36), n: cn.slice(0, 24), i: '💊', unit: String(fd.get('cu') || 'Stück').replace(/[<>"&]/g, '').slice(0, 12) || 'Stück', step, goal: Math.max(step, parseFloat(fd.get('cg')) || step) }); }
    S.supps = list; save(); const y = window.scrollY; render(); window.scrollTo(0, y);
    toast(list.length ? `💊 ${list.length} Supplement(s) gespeichert – hochzählen bei „Heute“.` : 'Supplements ausgeschaltet.');
  }
  if (e.target.id === 'cyform') {
    e.preventDefault();
    const fd = new FormData(e.target), c = cyc();
    c.len = Math.min(45, Math.max(20, +fd.get('len') || 28)); c.plen = Math.min(10, Math.max(2, +fd.get('plen') || 5));
    cycStart(String(fd.get('s')));
    save(); render(); toast('🌸 Zyklus-Tracker gestartet.');
  }
});

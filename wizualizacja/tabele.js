// tabele.js - fundamenty: działania na wektorach, macierzach i tensorach narysowane jako tabele liczb.
// Najpierw wspólny rysunek (tabela, strzałka, żółty przycisk z nazwą działania), potem strony „Macierze i działania” i „Funkcje na tabelach”.
'use strict';

// =====================================================================
// RYSUNEK
// Tabela: {k: klucz, M: wiersze liczb, n: podpis, v: 'r' wektor w wierszu | 'k' wektor w kolumnie | 's' jedna liczba,
//          wie, kol: podpisy wierszy i kolumn, neu: bez kolorów, zazn(i, j): żółta ramka, duch: przerywana ramka, z(i, j): [rachunek, [[klucz, i, j], ...]]}
// Pudełko: {w, up, dn, d(x, cy)}: szerokość, ile zajmuje nad i pod linią środka, rysowanie. Rząd składa pudełka od lewej do prawej.
// =====================================================================
const TB = new Map();      // id rysunku → {klucz: tabela}, z tego korzysta podświetlanie
let TB_T = {};             // tabele rysunku, który właśnie powstaje
const TBW = 52, TBH = 32, TBZ = 7.9;   // szerokość i wysokość komórki, szerokość znaku

const tl = (v, n = 2) => {  // liczba bez zbędnych zer: 2,50 → 2,5
  if (typeof v !== 'number') return String(v);
  if (!Number.isFinite(v)) return fx(v);
  const r = Math.sign(v) * Math.round(Math.abs(v) * 10 ** n + 1e-9) / 10 ** n;   // połówki tak samo dla dodatnich i ujemnych
  return String(r === 0 ? 0 : r).replace('-', '−').replace('.', ',');
};
const tn = (v, n = 3) => (v < 0 ? `(${tl(v, n)})` : tl(v, n));      // ujemna w nawiasie, gdy stoi po znaku działania
const ro = (v, n = 3) => (!Number.isFinite(v) || Math.abs(v - Math.round(v * 10 ** n) / 10 ** n) < 1e-9 ? '= ' : '≈ ') + `<b>${tl(v, n)}</b>`;
const plusy = (vs, n = 3) => vs.map((v, i) => (i ? tn(v, n) : tl(v, n))).join(' + ');
const tbKsz = t => t.ksz ?? (t.v === 's' ? '[ ]' : t.v === 'r' ? `[${t.M[0].length}]` : t.v === 'k' ? `[${t.M.length}]` : `[${t.M.length}, ${t.M[0].length}]`);
const kolumna = v => v.map(x => [x]);
const tbNap = (x, y, t, kl = '', kot = 'middle') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${kot}" class="${kl}">${esc(t)}</text>`;
const tbStrz = (x1, y1, x2, y2, kl = '') => {
  const d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, bx = x2 - ux * 8, by = y2 - uy * 8, q = v => v.toFixed(1);
  return `<path class="tb-s ${kl}" d="M${q(x1)} ${q(y1)}L${q(bx)} ${q(by)}"/><path class="tb-g ${kl}" d="M${q(x2)} ${q(y2)}L${q(bx - uy * 4)} ${q(by + ux * 4)}L${q(bx + uy * 4)} ${q(by - ux * 4)}z"/>`;
};
const tbOw = t => t.length * TBZ + 24;
const tbOwal = (x, cy, t) => `<rect class="tb-o" x="${x.toFixed(1)}" y="${(cy - 15).toFixed(1)}" width="${tbOw(t).toFixed(1)}" height="30" rx="15"/>` + tbNap(x + tbOw(t) / 2, cy + 5, t, 'tb-ot');
const tbTyt = (x, y, t, kot = 'middle') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${kot}"><tspan class="tb-n">${esc(t.n ?? t.k)}</tspan> <tspan class="tb-w">${tbKsz(t)}</tspan></text>`;
const tbTytW = t => ((t.n ?? t.k).length + tbKsz(t).length + 1) * TBZ;

function tbCialo(t, x, y) {    // same komórki, lewy górny róg w (x, y)
  TB_T[t.k] = t;
  const licz = t.M.flat().filter(v => typeof v === 'number' && Number.isFinite(v)), mx = Math.max(...licz.map(Math.abs), 1e-9);
  let s = '';
  t.M.forEach((r, i) => r.forEach((v, j) => {
    const moc = t.neu || !Number.isFinite(v) ? 0 : Math.round(Math.sqrt(Math.abs(v) / mx) * 46), X = x + j * TBW, Y = y + i * TBH;
    s += `<g class="tb-k${t.duch ? ' duch' : ''}${t.blada?.(i, j) ? ' blada' : ''}" data-tb="${t.k}:${i},${j}"><rect x="${X.toFixed(1)}" y="${Y.toFixed(1)}" width="${TBW}" height="${TBH}" style="fill:color-mix(in srgb, var(${v < 0 ? '--neg' : '--pos'}) ${moc}%, var(--bg))"/>${tbNap(X + TBW / 2, Y + TBH / 2 + 5, tl(v, t.cy ?? 2))}</g>`;
  }));
  if (t.zazn) t.M.forEach((r, i) => r.forEach((_, j) => { if (t.zazn(i, j)) s += `<rect class="tb-z" x="${(x + j * TBW + 1).toFixed(1)}" y="${(y + i * TBH + 1).toFixed(1)}" width="${TBW - 2}" height="${TBH - 2}"/>`; }));
  if (t.wie) s += t.wie.map((n, i) => tbNap(x - 8, y + (i + .5) * TBH + 5, n, 'tb-w', 'end')).join('');
  if (t.kol) s += t.kol.map((n, j) => tbNap(x + (j + .5) * TBW, y - 7, n, 'tb-w')).join('');
  return s;
}
const tbL = t => (t.wie ? Math.max(...t.wie.map(n => n.length)) * TBZ + 12 : 0);    // miejsce na podpisy wierszy
function pTab(t) {
  const bw = t.M[0].length * TBW, bh = t.M.length * TBH, l = tbL(t), za = Math.max(0, (tbTytW(t) - bw) / 2), lewa = Math.max(l, za), gora = t.kol ? 24 : 0;
  return { w: lewa + bw + za, up: bh / 2 + 24 + gora, dn: bh / 2 + 2, d: (x, cy) => tbCialo(t, x + lewa, cy - bh / 2) + tbTyt(x + lewa + bw / 2, cy - bh / 2 - 9 - gora, t) };
}
const pOwal = (t, luz = 0) => ({ w: tbOw(t) + 40, up: 16, dn: 16, d: (x, cy) => `<path class="tb-s" d="M${x + 4} ${cy}h15"/>` + tbStrz(x + 19 + tbOw(t), cy, x + 36 + tbOw(t) + luz, cy) + tbOwal(x + 19, cy, t) });
const pStart = (t, luz = 0) => ({ w: tbOw(t) + 24, up: 16, dn: 16, d: (x, cy) => tbStrz(x + tbOw(t), cy, x + 20 + tbOw(t) + luz, cy) + tbOwal(x, cy, t) });
// działanie na każdym wierszu osobno: strzałka przy każdym wierszu, nazwa nad nimi
const pWiersze = (t, n) => ({ w: Math.max(tbOw(t), 44) + 16, up: n * TBH / 2 + 34, dn: n * TBH / 2, d(x, cy) { const W_ = this.w; return Array.from({ length: n }, (_, i) => tbStrz(x + 6, cy + (i + .5 - n / 2) * TBH, x + W_ - 6, cy + (i + .5 - n / 2) * TBH)).join('') + tbOwal(x + (W_ - tbOw(t)) / 2, cy - n * TBH / 2 - 17, t); } });
const pZnak = z => ({ w: 28, up: 12, dn: 12, d: (x, cy) => tbNap(x + 14, cy + 7, z, 'tb-znak') });
const pudlo = q => (q.d ? q : q.M ? pTab(q) : pZnak(q.znak));
// od lewej do prawej: tabele, pudełka, napis = żółte działanie, {znak: '+'} = sam znak
function rzad(...co) {
  const p = co.map((q, i) => (typeof q === 'string' ? (i ? pOwal : pStart)(q, co[i + 1]?.luz) : pudlo(q)));
  return { w: p.reduce((s, q) => s + q.w, 0), up: Math.max(...p.map(q => q.up)), dn: Math.max(...p.map(q => q.dn)), d(x, cy) { let s = ''; for (const q of p) { s += q.d(x, cy); x += q.w; } return s; } };
}
// z góry na dół: strzałka w każdej kolumnie, nazwa działania z prawej (jak x.mean(dim=0))
function pion(t, ...dalej) {       // dalej: [działanie, tabela], [działanie, tabela]
  const bw = t.M[0].length * TBW, bh = t.M.length * TBH, l = Math.max(tbL(t), (tbTytW(t) - bw) / 2, ...dalej.map(q => tbTytW(q[1]) + 12)), OD = 40;
  const pr = Math.max((tbTytW(t) - bw) / 2, ...dalej.map(q => tbOw(q[0]) + 18));
  return { w: l + bw + pr, luz: l - tbL(t) - 4, up: pTab(t).up, dn: bh / 2 + dalej.length * (OD + TBH) + 2, d(x, cy) {
    let y = cy + bh / 2, s = tbCialo(t, x + l, cy - bh / 2) + tbTyt(x + l + bw / 2, cy - bh / 2 - 9 - (t.kol ? 24 : 0), t);
    for (const [op, u] of dalej) {
      s += t.M[0].map((_, j) => tbStrz(x + l + (j + .5) * TBW, y + 4, x + l + (j + .5) * TBW, y + OD - 3)).join('') + tbOwal(x + l + bw + 14, y + OD / 2, op);
      s += tbCialo(u, x + l, y + OD) + tbTyt(x + l - 10, y + OD + TBH / 2 + 5, u, 'end'); y += OD + TBH;
    }
    return s;
  } };
}
// mnożenie macierzy: A z lewej, B nad wynikiem, wynik na przecięciu
function krzyz(A, B, Y) {
  const aw = A.M[0].length * TBW, ah = A.M.length * TBH, bw = B.M[0].length * TBW, bh = B.M.length * TBH, l = Math.max(tbL(A), (tbTytW(A) - aw) / 2), G = Math.max(28, tbTytW(B) + 36 - aw / 2, tbL(B) + 10), OD = 34;
  return { w: l + aw + G + bw + tbTytW(Y) + 14, up: ah / 2 + OD + bh + (B.kol ? 22 : 8), dn: ah / 2 + 4, d(x, cy) {
    const xa = x + l, xb = xa + aw + G, ya = cy - ah / 2, yb = ya - OD - bh;
    return tbCialo(A, xa, ya) + tbTyt(xa + aw / 2, ya - 9 - (A.kol ? 24 : 0), A) + tbCialo(B, xb, yb) + tbTyt(xb - tbL(B) - 10, yb + 21, B, 'end') + tbCialo(Y, xb, ya) + tbTyt(xb + bw + 10, ya + 21, Y, 'start')
      + tbStrz(xa + aw + 4, cy, xb - 4, cy) + B.M[0].map((_, j) => tbStrz(xb + (j + .5) * TBW, yb + bh + 4, xb + (j + .5) * TBW, ya - 3)).join('') + tbOwal(Math.max(xa + aw / 2 - tbOw('@') / 2, x), yb + bh - 14 + (bh > 60 ? -20 : 0), '@');
  } };
}
// wybór wierszy z tabeli: numer → wiersz E → wiersz wyniku
function wybor(I, E, Y) {
  const G = 66, h = Math.max(I.M.length, E.M.length) * TBH, il = Math.max(tbL(I), (tbTytW(I) - TBW) / 2), ew = E.M[0].length * TBW, yw = Y.M[0].length * TBW, le = tbL(E);
  return { w: il + TBW + G + le + ew + G + yw + 12, up: h / 2 + 26, dn: h / 2 + 2, d(x, cy) {
    const xi = x + il, xe = xi + TBW + G + le, xy = xe + ew + G, yi = cy - I.M.length * TBH / 2, ye = cy - E.M.length * TBH / 2, sr = (y0, i) => y0 + (i + .5) * TBH;
    return tbCialo(I, xi, yi) + tbTyt(xi + TBW / 2, yi - 9, I) + tbCialo(E, xe, ye) + tbTyt(xe + ew / 2, ye - 9, E) + tbCialo(Y, xy, yi) + tbTyt(xy + yw / 2, yi - 9, Y)
      + I.M.map(([n], i) => tbStrz(xi + TBW + 4, sr(yi, i), xe - le - 2, sr(ye, n)) + tbStrz(xe + ew + 4, sr(ye, n), xy - 4, sr(yi, i))).join('');
  } };
}
const TB_START = 'Najedź na liczbę albo jej dotknij: zobaczysz, skąd się wzięła.';
function rysTab(id, opis, ...rzedy) {
  TB_T = {};
  const W_ = Math.ceil(Math.max(...rzedy.map(r => r.w)) + 12); let y = 4, s = '';
  for (const r of rzedy) { s += r.d(6, y + r.up); y += r.up + r.dn + 26; }
  TB.set(id, TB_T);
  const H_ = Math.ceil(y - 20);
  return `<div class="tb" data-tbf="${id}"><div class="scroll"><svg viewBox="0 0 ${W_} ${H_}" width="${W_}" height="${H_}" role="img" aria-label="${esc(opis)}">${s}</svg></div><p class="wzor tb-info" aria-live="polite">${TB_START}</p></div>`;
}
const tbZrodla = (tabs, k, i, j) => { const z = tabs[k]?.z?.(i, j); return z ? z[1] : []; };
function tbPokaz(e) {
  const c = e.target.closest?.('[data-tb]'), f = c?.closest('.tb');
  if (!f) return;
  const tabs = TB.get(f.dataset.tbf), [k, ij] = c.dataset.tb.split(':'), [i, j] = ij.split(',').map(Number), t = tabs?.[k];
  if (!t || i >= t.M.length || j >= t.M[0].length) return;
  f.querySelectorAll('.zr,.cel').forEach(q => q.classList.remove('zr', 'cel'));
  c.classList.add('cel');
  const swiec = (a, b, d) => f.querySelector(`[data-tb="${a}:${b},${d}"]`)?.classList.add('zr'), z = t.z?.(i, j);
  const adres = t.v === 's' ? '' : t.v === 'r' ? `[${j}]` : t.v === 'k' ? `[${i}]` : `[${i}, ${j}]`, naz = `${esc(t.n ?? t.k)}${adres}`;
  if (z) { z[1].forEach(q => swiec(...q)); f.querySelector('.tb-info').innerHTML = `${naz}: ${z[0]}`; return; }
  let ile = 0;                         // liczba z wejścia: pokaż, dokąd trafia
  for (const [a, u] of Object.entries(tabs)) if (u.z) u.M.forEach((r, p) => r.forEach((_, q) => { if (tbZrodla(tabs, a, p, q).some(m => m[0] === k && m[1] === i && m[2] === j)) { swiec(a, p, q); ile++; } }));
  f.querySelector('.tb-info').innerHTML = `${naz} = <b>${tl(t.M[i][j], 3)}</b>, liczba z wejścia. ${ile ? `Korzysta z niej ${odm(ile, 'zaznaczona liczba', 'zaznaczone liczby', 'zaznaczonych liczb')}.` : 'Nie trafia do wyniku.'}`;
}
document.addEventListener('mouseover', tbPokaz);
document.addEventListener('click', tbPokaz);

// =====================================================================
// WSPÓLNE KAWAŁKI RACHUNKÓW
// =====================================================================
const mapM = (M, f) => M.map((r, i) => r.map((v, j) => f(v, i, j)));
const tb_transp = M => M[0].map((_, j) => M.map(r => r[j]));
const sumaT = v => v.reduce((a, b) => a + b, 0);
const poWierszu = (k, i, n) => Array.from({ length: n }, (_, j) => [k, i, j]);
const poKolumnie = (k, j, n) => Array.from({ length: n }, (_, i) => [k, i, j]);
// tabela policzona liczba po liczbie z tabeli A: f liczy, op pisze rachunek
const zKazdej = (k, A, f, op, o = {}) => ({ k, M: mapM(A.M, f), v: A.v, wie: A.wie, ...o, z(i, j) { return [`${op(A.M[i][j], i, j)} ${ro(this.M[i][j])}`, [[A.k, i, j], ...(o.zr?.(i, j) ?? [])]]; } });
// tabela z pary tabel o tym samym kształcie
const zPary = (k, A, B, f, zn, o = {}) => ({ k, M: mapM(A.M, (v, i, j) => f(v, B.M[i][j])), v: A.v, wie: A.wie, ...o, z(i, j) { return [`${tl(A.M[i][j], 3)} ${zn} ${tn(B.M[i][j])} ${ro(this.M[i][j])}`, [[A.k, i, j], [B.k, i, j]]]; } });
const sumaDol = (k, A, o = {}) => ({ k, v: 'r', M: [tb_transp(A.M).map(sumaT)], ...o, z(i, j) { return [`${plusy(A.M.map(r => r[j]))} ${ro(this.M[0][j])}`, poKolumnie(A.k, j, A.M.length)]; } });
const sumaPrawo = (k, A, o = {}) => ({ k, v: 'k', M: A.M.map(r => [sumaT(r)]), ...o, z(i) { return [`${plusy(A.M[i])} ${ro(this.M[i][0])}`, poWierszu(A.k, i, A.M[0].length)]; } });
const srPrawo = (k, A, o = {}) => ({ k, v: 'k', M: A.M.map(r => [sumaT(r) / r.length]), ...o, z(i) { return [`(${plusy(A.M[i])}) ÷ ${A.M[0].length} ${ro(this.M[i][0])}`, poWierszu(A.k, i, A.M[0].length)]; } });
// przepisana liczba: y[i, j] = A[skąd(i, j)]
const przepisz = (k, wzor, skad, o = {}) => ({ k, M: wzor, ...o, z(i, j) { const [a, p, q, nap] = skad(i, j); return [`ta sama liczba co ${nap ?? `${a}[${p}, ${q}]`}, ${tl(this.M[i][j], 3)}`, [[a, p, q]]]; } });
const iloczynMac = (k, A, B, o = {}) => ({ k, M: A.M.map(r => B.M[0].map((_, j) => sumaT(r.map((v, q) => v * B.M[q][j])))), ...o,
  z(i, j) { return [`${A.M[i].map((v, q) => `${q ? tn(v) : tl(v, 3)}·${tn(B.M[q][j])}`).join(' + ')} ${ro(this.M[i][j])}`, [...poWierszu(A.k, i, A.M[0].length), ...poKolumnie(B.k, j, B.M.length)]]; } });

// =====================================================================
// WEKTORY: rysunek pod płaszczyzną (tensory.js), dla wybranego działania
// =====================================================================
function wTabela() {
  const a = { k: 'a', v: 'k', M: kolumna(P.wa) }, b = { k: 'b', v: 'k', M: kolumna(P.wb) }, op = P.wOp, la = wDl(P.wa), lb = wDl(P.wb), y = 'wynik';
  const kw = (k, A) => zKazdej(k, A, v => v * v, v => `${tn(v)}²`, { n: `${A.k}²` });
  const dl = (k, A, s) => ({ k, n: `‖${A.k}‖`, v: 's', M: [[Math.sqrt(s.M[0][0])]], z() { return [`√${tl(s.M[0][0], 3)} ${ro(this.M[0][0])}`, [[s.k, 0, 0]]]; } });
  const rys = (...r) => rysTab('wektor', `Działanie ${op} na wektorach a i b zapisane w tabelach`, ...r);
  const iloczynW = () => { const ab = zPary('ab', a, b, (p, q) => p * q, '·', { n: 'a ⊙ b' }); return [ab, sumaDol('s', ab, { v: 's', n: 'a · b' })]; };
  switch (op) {
    case 'suma': return rys(rzad(a, { znak: '+' }, b, 'dodaj', zPary('y', a, b, (p, q) => p + q, '+', { n: y })));
    case 'roznica': return rys(rzad(a, { znak: '−' }, b, 'odejmij', zPary('y', a, b, (p, q) => p - q, '−', { n: y })));
    case 'skalar': return rys(rzad(a, `razy ${tl(P.wk)}`, zKazdej('y', a, v => v * P.wk, v => `${tl(P.wk)} · ${tn(v)}`, { n: y })));
    case 'hadamard': return rys(rzad(a, { znak: '⊙' }, b, 'pary razy', zPary('y', a, b, (p, q) => p * q, '·', { n: y })));
    case 'skalarny': { const [ab, s] = iloczynW(); return rys(rzad(a, { znak: '·' }, b, 'pary razy', pion(ab, ['dodaj', s]))); }
    case 'dlugosc': { const q = kw('q', a), s = sumaDol('s', q, { v: 's', n: 'suma' }); return rys(rzad(a, 'kwadrat', pion(q, ['dodaj', s], ['pierwiastek', dl('y', a, s)]))); }
    case 'norm': { const q = kw('q', a), s = sumaDol('s', q, { v: 's', n: 'suma' }), d = dl('d', a, s), g = rzad(a, 'kwadrat', pion(q, ['dodaj', s], ['pierwiastek', d]));
      return la < 1e-9 ? rys(g) : rys(g, rzad('a ÷ ‖a‖', zKazdej('y', a, v => v / la, v => `${tl(v, 3)} ÷ ${tl(la, 3)}`, { n: y, zr: () => [['d', 0, 0]] }))); }
    case 'cos': { const [ab, s] = iloczynW(), g = rzad(a, { znak: '·' }, b, 'pary razy', pion(ab, ['dodaj', s]));
      if (la < 1e-9 || lb < 1e-9) return rys(g);
      const L = [['da', P.wa, la, 'a'], ['db', P.wb, lb, 'b']].map(([k, v, d, n]) => ({ k, n: `‖${n}‖`, v: 's', M: [[d]], z: () => [`√(${v.map(x => `${tn(x)}²`).join(' + ')}) ${ro(d)}`, v.map((_, i) => [n, i, 0])] }));
      return rys(g, rzad(L[0], { znak: '·' }, L[1], '(a · b) ÷ (‖a‖·‖b‖)', { k: 'y', n: 'cos', v: 's', M: [[wDot(P.wa, P.wb) / (la * lb)]], z() { return [`${tl(s.M[0][0], 3)} ÷ (${tl(la, 3)} · ${tl(lb, 3)}) ${ro(this.M[0][0])}`, [['s', 0, 0], ['da', 0, 0], ['db', 0, 0]]]; } })); }
  }
  return '';
}

// =====================================================================
// GALERIA: lista funkcji, każda z własnym rysunkiem
// Pozycja: {id, t, gr, krotko, war: [{t, ...}], rys(w): rzędy, kod(w): Python z wynikiem w y, dane(w): tensory do kodu, opis(w), gpt}
// =====================================================================
P.tbW = {};
const tbWar = f => (f.war ? f.war[Math.min(P.tbW[f.id] ?? 0, f.war.length - 1)] : {});
function tbPozycja(f) {
  const w = tbWar(f);
  return `<section class="tb-f" id="f-${f.id}"><h3>${esc(f.t)}</h3>
    <p>${f.krotko}</p>
    ${f.war ? `<div class="przelaczniki">${f.war.map((q, i) => `<button class="mini mono${q === w ? ' akt' : ''}" data-tbwar="${f.id}:${i}" aria-pressed="${q === w}">${esc(q.t)}</button>`).join('')}</div>` : ''}
    <pre class="kod-wycinek">${esc(f.kod(w))}</pre>
    ${rysTab(f.id, `${f.t}: ${f.kod(w).split('\n').pop()}`, ...f.rys(w))}
    ${f.opis ? `<p>${f.opis(w)}</p>` : ''}${f.gpt ? `<p class="mala"><b>W MiniGPT.</b> ${f.gpt}</p>` : ''}</section>`;
}
const tbSpis = lista => `<div class="przelaczniki">${lista.map(f => `<button class="mini mono" data-tbskok="${f.id}">${esc(f.t)}</button>`).join('')}</div>`;
function tbObsluga(el, losuj, wroc) {
  el.querySelectorAll('[data-tbwar]').forEach(b => b.onclick = () => { const [id, i] = b.dataset.tbwar.split(':'); P.tbW[id] = +i; odswiez(); });
  el.querySelectorAll('[data-tbskok]').forEach(b => b.onclick = () => el.querySelector('#f-' + b.dataset.tbskok).scrollIntoView({ block: 'start' }));
  el.querySelectorAll('[data-tblos]').forEach(b => b.onclick = () => { b.dataset.tblos === '1' ? losuj() : wroc(); odswiez(); });
}
const tbLosuj = '<div class="przelaczniki"><button class="drugi" data-tblos="1">Losuj liczby</button><button class="drugi" data-tblos="0">Wróć do przykładu</button></div>';
const losM = (r, c, od = -3, d = 3) => Array.from({ length: r }, () => Array.from({ length: c }, () => Math.round((od + Math.random() * (d - od)) * 2) / 2));

// ---------- MACIERZE ----------
const MA0 = { A: [[1, 2, -1], [0, 3, 2]], B: [[2, -1, 0], [1, 1, -2]], C: [[1, 0], [2, -1], [0, 3]], v: [2, 1, -1], u: [1, -2] };
P.ma = structuredClone(MA0);
const mA = () => ({ k: 'A', M: P.ma.A }), mB = () => ({ k: 'B', M: P.ma.B });
const MA_F = [
  { id: 'ma-suma', t: 'A + B, A − B', krotko: 'Liczby stojące na tych samych miejscach. Obie macierze muszą mieć ten sam kształt i taki sam ma wynik.',
    war: [{ t: 'A + B', z: '+', o: 'dodaj' }, { t: 'A - B', z: '−', o: 'odejmij' }], kod: w => `y = ${w.t}`, dane: () => ({ A: P.ma.A, B: P.ma.B }),
    rys: w => { const A = mA(), B = mB(); return [rzad(A, { znak: w.z }, B, w.o, zPary('y', A, B, w.z === '+' ? (a, b) => a + b : (a, b) => a - b, w.z))]; } },
  { id: 'ma-skalar', t: 'k · A', krotko: 'Każda liczba macierzy razy ta sama liczba k. Kształt zostaje.',
    war: [{ t: '2 * A', v: 2 }, { t: '-1 * A', v: -1 }, { t: '0.5 * A', v: 0.5 }], kod: w => `y = ${w.t}`, dane: () => ({ A: P.ma.A }),
    rys: w => { const A = mA(); return [rzad(A, `razy ${tl(w.v)}`, zKazdej('y', A, v => v * w.v, v => `${tl(w.v)} · ${tn(v)}`))]; } },
  { id: 'ma-had', t: 'A ⊙ B', krotko: 'Mnożenie pole po polu, w PyTorchu zwykła gwiazdka. To nie jest mnożenie macierzy.', kod: () => 'y = A * B', dane: () => ({ A: P.ma.A, B: P.ma.B }),
    rys: () => { const A = mA(), B = mB(); return [rzad(A, { znak: '⊙' }, B, 'pary razy', zPary('y', A, B, (a, b) => a * b, '·'))]; } },
  { id: 'ma-t', t: 'Aᵀ, transpozycja', krotko: 'Wiersze stają się kolumnami. Liczba z miejsca [i, j] trafia na [j, i].', kod: () => 'y = A.T', dane: () => ({ A: P.ma.A }),
    rys: () => { const A = mA(); return [rzad(A, 'obróć', przepisz('y', tb_transp(A.M), (i, j) => ['A', j, i]))]; } },
  { id: 'ma-av', t: 'A @ v, macierz razy wektor', krotko: 'Każdy wiersz A mnoży się parami z wektorem v i dodaje. Wychodzi jedna liczba na wiersz. Tak liczy warstwa neuronów: wiersz to wagi jednego neuronu.', kod: () => 'y = A @ v', dane: () => ({ A: P.ma.A, v: P.ma.v }),
    rys: () => { const A = mA(), v = { k: 'v', v: 'k', M: kolumna(P.ma.v) }; return [krzyz(A, v, iloczynMac('y', A, v, { v: 'k' }))]; }, opis: () => 'Wektor v stoi tu w kolumnie, żeby było widać, które liczby się spotykają. W PyTorchu ma po prostu kształt [3], bez wierszy i kolumn.' },
  { id: 'ma-va', t: 'u @ A, wektor razy macierz', krotko: 'Teraz wektor stoi z lewej, więc spotyka się z kolumnami A. Wychodzi jedna liczba na kolumnę.', kod: () => 'y = u @ A', dane: () => ({ A: P.ma.A, u: P.ma.u }),
    rys: () => { const A = mA(), u = { k: 'u', v: 'r', M: [P.ma.u] }; return [krzyz(u, A, iloczynMac('y', u, A, { v: 'r' }))]; }, opis: () => 'Ten sam wynik daje <code>A.T @ u</code>: gdy wektor przechodzi na drugą stronę, macierz trzeba obrócić.' },
  { id: 'ma-ab', t: 'A @ C, macierz razy macierz', krotko: 'To samo dla każdej kolumny C naraz. Liczba w wyniku leży na przecięciu wiersza A i kolumny C, z których powstała.', kod: () => 'y = A @ C', dane: () => ({ A: P.ma.A, C: P.ma.C }),
    rys: () => { const A = mA(), B = { k: 'C', M: P.ma.C }; return [krzyz(A, B, iloczynMac('y', A, B))]; }, opis: () => '[2, 3] @ [3, 2] daje [2, 2]: środkowe liczby muszą być równe i znikają. Więcej o kształtach jest na stronie <a href="#matmul">Mnożenie macierzy</a>.' },
];
strona({
  id: 'macierze', t: 'Macierze i działania', g: 'podstawy', rodzic: 'podstawy', za: 'wektory',
  r() {
    return `<h1>Macierze i działania na nich</h1>
    <p class="lead">Macierz to tabela liczb: wiersze i kolumny. Kształt [2, 3] znaczy 2 wiersze po 3 liczby. Na tej stronie jest siedem działań, a każde rysujemy jako tabele: co wchodzi, co się dzieje i co wychodzi.</p>
    <p>Czerwone pola to liczby dodatnie, niebieskie to ujemne, a im mocniejszy kolor, tym większa liczba. Najedź na dowolne pole, a podświetlą się liczby, z których powstało.</p>
    ${tbSpis(MA_F)}${tbLosuj}
    ${MA_F.map(tbPozycja).join('')}
    ${nizej(['wektory', 'funkcje', 'matmul', 'spojrzenia'])}`;
  },
  po(el) { tbObsluga(el, () => { P.ma = { A: losM(2, 3), B: losM(2, 3), C: losM(3, 2), v: losM(1, 3)[0], u: losM(1, 2)[0] }; }, () => { P.ma = structuredClone(MA0); }); },
});

// ---------- FUNKCJE ----------
const FU_W = ['Ala', 'ma', 'kota'];
const FU0 = { x: [[1, -2, 0.5, 3], [0, 1.5, -1, 2], [-0.5, 2, 1, -1.5]], s: [[2, -1, 0.5], [0, 1.5, 1], [1, -0.5, 2]], p: [[0.5, 0, 1, -1], [-1, 0.5, 0, 1], [1, 1, -0.5, 0]] };
P.fu = structuredClone(FU0);
const fX = (o = {}) => ({ k: 'x', M: P.fu.x, wie: FU_W, ...o }), fS = (o = {}) => ({ k: 's', M: P.fu.s, wie: FU_W, kol: FU_W, ...o });
const smT = v => { const m = Math.max(...v), e = v.map(q => Math.exp(q - m)), s = sumaT(e); return e.map(q => q / s); };
const softW = (k, A, o = {}) => ({ k, M: A.M.map(smT), wie: A.wie, ...o, z(i, j) { return [`e do potęgi ${tn(A.M[i][j])}, podzielone przez sumę takich potęg z całego wiersza ${ro(this.M[i][j])}`, poWierszu(A.k, i, A.M[0].length)]; } });
const expT = (k, A, o) => zKazdej(k, A, Math.exp, v => `e do potęgi ${tn(v)}`, o);
const FU_WB = [[1, 0], [0, 1], [1, -1], [0, 2]], FU_E = [[0.2, -1, 0.5], [1, 0.5, -0.5], [-1.5, 1, 0], [0.5, 2, 1], [2, -0.5, 1.5]], FU_E_N = ['0 .', '1 Ala', '2 ma', '3 kota', '4 psa'];
const FU_G = [1.5, 1, 0.5, 2], FU_BE = [0, 0.5, 0, -1], FU_PR = [0.1, 0.35, 0.05, 0.3, 0.2], FU_CEL = [3, 1, 2], FU_NOWY = [[2, 0, -1, 1]], FU_MASKA = [[1, 1, 0, 1], [1, 1, 1, 0], [0, 1, 1, 1]];

const FU = [
  // ----- wiele liczb w jedną
  { id: 'sum', t: 'sum', gr: 'zbierz', krotko: 'Dodaje liczby wzdłuż wybranego wymiaru. Ten wymiar potem znika.',
    war: [{ t: 'dim=0', d: 0 }, { t: 'dim=1', d: 1 }, { t: 'bez dim', d: null }], kod: w => `y = x.sum(${w.d === null ? '' : w.t})`, dane: () => ({ x: P.fu.x }),
    rys: w => { const x = fX(); return [w.d === 0 ? pion(x, ['dodaj', sumaDol('y', x)]) : w.d === 1 ? rzad(x, pWiersze('dodaj', 3), sumaPrawo('y', x)) : rzad(x, 'dodaj wszystko', { k: 'y', v: 's', M: [[sumaT(x.M.flat())]], z() { return [`suma wszystkich 12 liczb ${ro(this.M[0][0])}`, x.M.flatMap((r, i) => poWierszu('x', i, r.length))]; } })]; },
    opis: w => (w.d === 0 ? 'dim=0 to wiersze: idziemy w dół, przez wszystkie tokeny, osobno w każdej kolumnie. Zostają cztery liczby.' : w.d === 1 ? 'dim=1 to kolumny: idziemy w prawo, więc każdy wiersz dostaje własną sumę. To samo robi dim=-1, czyli „ostatni wymiar”.' : 'Bez dim wszystko dodaje się do jednej liczby. Jej kształt to [ ], czyli zero wymiarów.'),
    gpt: 'Suma jest w środku softmaxu, średniej i każdego mnożenia macierzy.' },
  { id: 'mean', t: 'mean', gr: 'zbierz', krotko: 'Średnia: suma podzielona przez to, ile liczb dodano.',
    war: [{ t: 'dim=0', d: 0 }, { t: 'dim=-1, keepdim=True', d: 1 }], kod: w => `y = x.mean(${w.t})`, dane: () => ({ x: P.fu.x }),
    rys: w => { const x = fX(), pol = (s, n, o) => zKazdej('y', s, v => v / n, v => `${tl(v, 3)} ÷ ${n}`, o); if (w.d === 0) { const s = sumaDol('suma', x); return [pion(x, ['dodaj', s], ['÷ 3', pol(s, 3)])]; } const s = sumaPrawo('suma', x); return [rzad(x, pWiersze('dodaj', 3), s, '÷ 4', pol(s, 4, { v: undefined }))]; },
    opis: w => (w.d === 0 ? 'Średnia w dół każdej kolumny. Z trzech wektorów powstaje jeden, w środku ciężkości tamtych.' : 'keepdim=True zostawia wymiar z długością 1: wynik ma kształt [3, 1], a nie [3]. Dzięki temu można go od razu odjąć od x, każdy wiersz dostanie swoją średnią.'),
    gpt: 'RMSNorm liczy średnią kwadratów każdego wektora, a strata to średnia z wszystkich pozycji.' },
  { id: 'var', t: 'var, wariancja', gr: 'zbierz', krotko: 'Jak bardzo liczby są rozrzucone wokół swojej średniej: średnia z kwadratów odległości.', kod: () => 'y = x.var(dim=-1, correction=0)', dane: () => ({ x: P.fu.x }),
    rys: () => { const x = fX(), m = srPrawo('m', x, { n: 'średnia' }), d = zKazdej('d', x, (v, i) => v - m.M[i][0], (v, i) => `${tl(v)} − ${tn(m.M[i][0])}`, { n: 'x − średnia', zr: i => [['m', i, 0]] }), q = zKazdej('q', d, v => v * v, v => `${tn(v)}²`, { n: 'kwadraty' }); return [rzad(x, pWiersze('średnia', 3), m, 'odejmij', d), rzad('kwadrat', q, pWiersze('średnia', 3), srPrawo('y', q))]; },
    opis: () => 'correction=0 znaczy „dziel przez liczbę elementów”. Domyślnie PyTorch dzieli przez o jeden mniej, a LayerNorm liczy właśnie tak jak tutaj. Pierwiastek z wariancji to odchylenie standardowe, <code>std</code>.',
    gpt: 'W MiniGPT jej nie ma. Używa jej LayerNorm ze starszych modeli, zaraz po średniej.' },
  { id: 'max', t: 'max', gr: 'zbierz', krotko: 'Największa liczba w każdym wierszu.', kod: () => 'y = x.max(dim=-1).values', dane: () => ({ x: P.fu.x }),
    rys: () => { const naj = P.fu.x.map(r => r.indexOf(Math.max(...r))), x = fX({ zazn: (i, j) => naj[i] === j }); return [rzad(x, pWiersze('największa', 3), { k: 'y', v: 'k', M: naj.map((j, i) => [x.M[i][j]]), z(i) { return [`największa liczba w wierszu ${i} ${ro(this.M[i][0])}`, [['x', i, naj[i]]]]; } })]; },
    opis: () => 'max(dim=…) oddaje dwie rzeczy naraz: <code>values</code>, czyli same liczby, i <code>indices</code>, czyli ich miejsca. Miejsca daje też następna funkcja, argmax.' },
  { id: 'argmax', t: 'argmax', gr: 'zbierz', krotko: 'Numer miejsca, na którym stoi największa liczba. Nie sama liczba.', kod: () => 'y = x.argmax(dim=-1)', dane: () => ({ x: P.fu.x }),
    rys: () => { const naj = P.fu.x.map(r => r.indexOf(Math.max(...r))), x = fX({ kol: ['0', '1', '2', '3'], zazn: (i, j) => naj[i] === j }); return [rzad(x, pWiersze('miejsce', 3), { k: 'y', v: 'k', neu: true, M: kolumna(naj), z: i => [`największa liczba wiersza ${i} to ${tl(x.M[i][naj[i]])}, stoi w kolumnie <b>${naj[i]}</b>`, [['x', i, naj[i]]]] })]; },
    gpt: 'Przy temperaturze 0 tak wybiera się następny token: numer największego logitu to numer tokenu.' },

  // ----- każda liczba osobno
  { id: 'skala', t: 'x / 2, x * 2, x - 1', gr: 'osobno', krotko: 'Działanie z jedną liczbą trafia do każdego pola osobno. Kształt zostaje.',
    war: [{ t: 'x / 2', o: '÷ 2', f: v => v / 2, z: '÷ 2' }, { t: 'x * 2', o: 'razy 2', f: v => v * 2, z: '· 2' }, { t: 'x - 1', o: 'minus 1', f: v => v - 1, z: '− 1' }], kod: w => `y = ${w.t}`, dane: () => ({ x: P.fu.x }),
    rys: w => { const x = fX(); return [rzad(x, w.o, zKazdej('y', x, w.f, v => `${tl(v)} ${w.z}`))]; }, gpt: 'W atencji wyniki dzieli się przez √16 = 4, a logity przed losowaniem przez temperaturę.' },
  { id: 'exp', t: 'exp, log', gr: 'osobno', krotko: 'exp to liczba e ≈ 2,718 podniesiona do potęgi. log to działanie odwrotne: do jakiej potęgi trzeba podnieść e.',
    war: [{ t: 'exp', e: true }, { t: 'log' }], kod: w => (w.e ? 'y = x.exp()' : 'y = p.log()'), dane: w => (w.e ? { x: P.fu.x } : { p: P.fu.x.map(smT) }),
    rys: w => { if (w.e) { const x = fX(); return [rzad(x, 'exp', expT('y', x))]; } const p = { k: 'p', M: P.fu.x.map(smT), wie: FU_W }; return [rzad(p, 'log', zKazdej('y', p, Math.log, v => `log(${tl(v, 3)})`))]; },
    opis: w => (w.e ? 'Wynik jest zawsze dodatni. exp(0) = 1, liczby ujemne lądują między 0 a 1, a dodatnie szybko rosną.' : 'Tutaj na wejściu stoją prawdopodobieństwa. log(1) = 0, a im bliżej zera, tym mocniej na minus. Dlatego −log dobrze mierzy pomyłkę: pewność daje 0, a mała szansa dużą karę.'),
    gpt: 'exp jest pierwszym krokiem softmaxu, a log siedzi w funkcji straty.' },
  { id: 'relu', t: 'silu, gelu, relu', gr: 'osobno', krotko: 'Funkcje aktywacji. Przepuszczają liczby dodatnie, a ujemne gaszą.',
    war: [{ t: 'silu', f: v => silu(v) }, { t: 'gelu', f: v => gelu(v) }, { t: 'relu', f: v => Math.max(0, v) }], kod: w => `y = F.${w.t}(x)`, dane: () => ({ x: P.fu.x }),
    rys: w => { const x = fX(); return [rzad(x, w.t, zKazdej('y', x, w.f, v => `${w.t}(${tl(v)})`))]; },
    opis: w => (w.t === 'relu' ? 'relu(x) to większa z liczb: x albo 0.' : w.t === 'silu' ? 'silu(x) to x razy sigmoid(x). Wygina się łagodnie: duże liczby zostawia prawie bez zmian, a ujemne zamienia na wartości tuż poniżej zera.' : 'gelu wygląda prawie jak silu, tylko szybciej schodzi do zera. Używały jej GPT-2 i GPT-3.'), gpt: 'MLP w każdym bloku używa silu jako bramki, na każdej z 64 liczb osobno.' },
  { id: 'maska', t: 'masked_fill', gr: 'osobno', krotko: 'Wpisuje podaną liczbę wszędzie tam, gdzie warunek jest prawdziwy. Resztę zostawia.', kod: () => 'maska = torch.ones(3, 3).tril()\ny = s.masked_fill(maska == 0, float("-inf"))', dane: () => ({ s: P.fu.s }),
    rys: () => { const s = fS({ kol: undefined }), m = { k: 'maska', neu: true, M: mapM(s.M, (_, i, j) => +(j <= i)) }; return [rzad(s, { znak: 'i' }, m, 'zakryj zera', { k: 'y', M: mapM(s.M, (v, i, j) => (j <= i ? v : -Infinity)), z: (i, j) => [j <= i ? `w masce stoi 1, więc liczba zostaje: <b>${tl(s.M[i][j])}</b>` : 'w masce stoi 0, więc wpisujemy <b>−∞</b>', [['s', i, j], ['maska', i, j]]] })]; },
    opis: () => 'Wiersz to token, który pyta, kolumna to token, na który patrzy. Nad przekątną są tokeny z przyszłości. Po softmaksie −∞ zamienia się dokładnie w 0.', gpt: 'Maska przyczynowa w atencji: token nie może podglądać następnych.' },
  { id: 'dropout', t: 'dropout', gr: 'osobno', krotko: 'W czasie treningu zeruje losowo wybrane liczby, a pozostałe trochę powiększa, żeby średnia się nie zmieniła.', kod: () => 'maska = (torch.rand(3, 4) > 0.25).float()\ny = x * maska / (1 - 0.25)      # to samo robi F.dropout(x, p=0.25)', dane: () => ({ x: P.fu.x, maska: FU_MASKA }),
    rys: () => { const x = fX(), m = { k: 'maska', neu: true, M: FU_MASKA }; return [rzad(x, { znak: '⊙' }, m, '÷ 0,75', zPary('y', x, m, (a, b) => a * b / 0.75, '·', { z(i, j) { return [`${tl(x.M[i][j])} · ${m.M[i][j]} ÷ 0,75 ${ro(this.M[i][j])}`, [['x', i, j], ['maska', i, j]]]; } }))]; },
    opis: () => 'Maska jest za każdym razem inna. Tutaj pokazujemy jedno przykładowe losowanie. Gdy model już pisze, dropout jest wyłączony i nic nie robi.', gpt: 'Nie ma go: model jest za mały, żeby wkuwać tekst na pamięć. W dużych modelach często też się go pomija.' },

  // ----- cały wiersz naraz
  { id: 'softmax', t: 'softmax', gr: 'wiersz', krotko: 'Zamienia dowolne liczby na dodatnie, które dają razem 1. Trzy kroki: exp, suma, dzielenie.',
    war: [{ t: 'dim=-1', d: 1 }, { t: 'dim=0', d: 0 }], kod: w => `y = s.softmax(${w.t})`, dane: () => ({ s: P.fu.s }),
    rys: w => {
      const s = fS({ kol: undefined }), e = expT('e', s, { n: 'exp(s)' });
      if (w.d) { const u = sumaPrawo('suma', e), y = zKazdej('y', e, (v, i) => v / u.M[i][0], (v, i) => `${tl(v, 3)} ÷ ${tl(u.M[i][0], 3)}`, { zr: i => [['suma', i, 0]] }); return [rzad(s, 'exp', e, pWiersze('dodaj', 3), u), rzad('exp(s) ÷ suma', y, pWiersze('dodaj', 3), sumaPrawo('r', y, { n: 'razem' }))]; }
      const u = sumaDol('suma', e), y = zKazdej('y', e, (v, i, j) => v / u.M[0][j], (v, i, j) => `${tl(v, 3)} ÷ ${tl(u.M[0][j], 3)}`, { zr: (i, j) => [['suma', 0, j]] }); return [rzad(s, 'exp', pion(e, ['dodaj', u])), rzad('exp(s) ÷ suma', pion(y, ['dodaj', sumaDol('r', y, { n: 'razem' })]))];
    },
    opis: w => (w.d ? 'dim=-1: każdy wiersz liczy się osobno i daje razem 1. Największa liczba dostaje najwięcej, ale mniejsze też coś dostają.' : 'dim=0: teraz do 1 sumuje się każda kolumna. Kształt wyniku jest ten sam, więc pomylonego dim łatwo nie zauważyć.'),
    gpt: 'Dwa miejsca: wagi atencji i prawdopodobieństwa następnego tokenu. Więcej na stronie <a href="#softmax">Softmax i temperatura</a>.' },
  { id: 'layernorm', t: 'RMSNorm, LayerNorm', gr: 'wiersz', krotko: 'Wyrównuje skalę każdego wektora, każdy token osobno. RMSNorm dzieli przez pierwiastek ze średniej kwadratów, a starszy LayerNorm najpierw odejmuje jeszcze średnią.',
    war: [{ t: 'RMSNorm', r: true }, { t: 'LayerNorm bez wag' }, { t: 'LayerNorm z wagami γ i β', g: true }], dane: w => (w.g ? { x: P.fu.x, g: FU_G, b: FU_BE } : { x: P.fu.x }),
    kod: w => (w.r ? 'y = x / x.pow(2).mean(dim=-1, keepdim=True).sqrt()' : w.g ? 'y = F.layer_norm(x, (4,), g, b)      # to liczy nn.LayerNorm(4)' : 'y = F.layer_norm(x, (4,))'),
    rys: w => {
      const x = fX(), dziel = (k, A, v, o) => zKazdej(k, A, (a, i) => a / (Math.sqrt(v.M[i][0] + (w.r ? 0 : 1e-5)) || 1), (a, i) => `${tl(a, 3)} ÷ √${tl(v.M[i][0], 3)}`, { zr: i => [[v.k, i, 0]], ...o });
      if (w.r) { const q = zKazdej('q', x, v => v * v, v => `${tn(v)}²`, { n: 'kwadraty' }), v = srPrawo('v', q, { n: 'średnia' }); return [rzad(x, 'kwadrat', q, pWiersze('średnia', 3), v), rzad('x ÷ √średnia', dziel('y', x, v))]; }
      const m = srPrawo('m', x, { n: 'średnia' }), d = zKazdej('d', x, (v, i) => v - m.M[i][0], (v, i) => `${tl(v)} − ${tn(m.M[i][0])}`, { n: 'x − średnia', zr: i => [['m', i, 0]] });
      const v = { k: 'v', v: 'k', n: 'wariancja', M: d.M.map(r => [sumaT(r.map(q => q * q)) / 4]), z(i) { return [`(${d.M[i].map(q => `${tn(q)}²`).join(' + ')}) ÷ 4 ${ro(this.M[i][0])}`, poWierszu('d', i, 4)]; } }, n = dziel(w.g ? 'n' : 'y', d, v, w.g ? { n: 'wyrównane' } : {});
      const r = [rzad(x, pWiersze('średnia', 3), m, 'odejmij', d), rzad(pWiersze('wariancja x − średnia', 3), v, '(x − średnia) ÷ √wariancja', n)];
      if (w.g) { const g = { k: 'g', n: 'γ', v: 'r', M: [FU_G] }, b = { k: 'b', n: 'β', v: 'r', M: [FU_BE] }; r.push(rzad(g, { znak: 'i' }, b), rzad('razy γ, plus β', zKazdej('y', n, (a, i, j) => a * FU_G[j] + FU_BE[j], (a, i, j) => `${tl(a, 3)} · ${tn(FU_G[j])} + ${tn(FU_BE[j])}`, { zr: (i, j) => [['g', 0, j], ['b', 0, j]] }))); }
      return r;
    },
    opis: w => (w.r ? 'Tak liczy MiniGPT i większość nowych modeli, na przykład Llama. W modelu dochodzi jeszcze jedno: każda kolumna mnoży się przez swoją wyuczoną wagę g, a do średniej dodaje się 0,00001, żeby nigdy nie dzielić przez zero.' : w.g ? 'Po wyrównaniu każda kolumna ma jeszcze własny mnożnik γ i przesunięcie β. To jedyne liczby, których LayerNorm się uczy. Na starcie γ to same jedynki, a β same zera.' : 'Po tym kroku każdy wiersz ma średnią 0 i odchylenie 1. Do wariancji dodaje się jeszcze 0,00001, żeby nigdy nie dzielić przez zero.'),
    gpt: 'RMSNorm stoi przed atencją, przed MLP i na samym końcu. Tam wektor ma 32 liczby zamiast czterech, więc dzieli się przez 32.' },
  { id: 'cross', t: 'cross_entropy', gr: 'wiersz', krotko: 'Strata: jak bardzo model się pomylił. Bierze prawdopodobieństwo właściwego tokenu i liczy z niego −log.', kod: () => 'y = F.cross_entropy(x, cel)', dane: () => ({ x: P.fu.x, cel: FU_CEL }),
    rys: () => { const x = fX({ kol: ['0', '1', '2', '3'] }), p = softW('p', x, { zazn: (i, j) => FU_CEL[i] === j, kol: x.kol }), c = { k: 'cel', v: 'k', neu: true, wie: FU_W, M: kolumna(FU_CEL) }, b = { k: 'pc', n: 'p[cel]', v: 'k', M: FU_CEL.map((j, i) => [p.M[i][j]]), z(i) { return [`z wiersza ${i} liczba numer ${FU_CEL[i]} ${ro(this.M[i][0])}`, [['p', i, FU_CEL[i]], ['cel', i, 0]]]; } }, l = zKazdej('l', b, v => -Math.log(v), v => `−log(${tl(v, 3)})`, { n: 'kary' });
      return [rzad(x, pWiersze('softmax', 3), p), rzad(c, 'wybierz z p', b, '−log', l, 'średnia', { k: 'y', v: 's', M: [[sumaT(l.M.flat()) / 3]], z() { return [`(${plusy(l.M.flat())}) ÷ 3 ${ro(this.M[0][0])}`, poKolumnie('l', 0, 3)]; } })]; },
    opis: () => 'x to logity, a cel to numery tokenów, które naprawdę stoją dalej. Softmax jest już w środku tej funkcji, więc nie liczy się go wcześniej samemu.', gpt: 'Jedna liczba, od której zaczyna się cały <a href="#backprop">trening</a>. Więcej na stronie <a href="#strata">Entropia krzyżowa</a>.' },
  { id: 'topk', t: 'topk', gr: 'wiersz', krotko: 'Kilka największych liczb z każdego wiersza, od największej, razem z ich miejscami.', kod: () => 'v, y = x.topk(2, dim=-1)', dane: () => ({ x: P.fu.x }),
    rys: () => { const n = P.fu.x.map(r => r.map((v, j) => [v, j]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 2)), x = fX({ kol: ['0', '1', '2', '3'], zazn: (i, j) => n[i].some(q => q[1] === j) }); return [rzad(x, pWiersze('2 największe', 3), { k: 'v', M: n.map(r => r.map(q => q[0])), z(i, j) { return [`${j ? 'druga' : 'największa'} liczba wiersza ${i} ${ro(this.M[i][j])}`, [['x', i, n[i][j][1]]]]; } }, { znak: 'i' }, { k: 'y', neu: true, M: n.map(r => r.map(q => q[1])), z: (i, j) => [`liczba ${tl(n[i][j][0])} stoi w kolumnie <b>${n[i][j][1]}</b>`, [['x', i, n[i][j][1]]]] })]; },
    gpt: 'Przed losowaniem można zostawić tylko k najlepszych tokenów, a resztę zakryć −∞.' },
  { id: 'multi', t: 'cumsum, multinomial', gr: 'wiersz', krotko: 'Losowanie numeru, w którym większe prawdopodobieństwo daje większą szansę. W środku jest suma narastająca, cumsum.',
    war: [0.2, 0.6, 0.95].map(l => ({ t: `los = ${l}`, l })), kod: w => `los = ${w.l}                          # normalnie torch.rand(1)\ny = (p.cumsum(dim=0) < los).sum()   # tak losuje torch.multinomial(p, 1)`, dane: () => ({ p: FU_PR }),
    rys: w => { const p = { k: 'p', v: 'r', M: [FU_PR], kol: ['0', '1', '2', '3', '4'] }; let a = 0; const c = { k: 'c', n: 'cumsum', v: 'r', M: [FU_PR.map(v => (a += v))], z(i, j) { return [`${plusy(FU_PR.slice(0, j + 1))} ${ro(this.M[0][j])}`, poWierszu('p', 0, j + 1)]; } }, n = c.M[0].filter(v => v < w.l).length; c.zazn = (i, j) => j === n;
      return [pion(p, ['dodawaj w prawo', c]), rzad({ k: 'los', v: 's', M: [[w.l]] }, 'które pole?', { k: 'y', v: 's', neu: true, M: [[n]], z: () => [`${n ? `suma do miejsca ${n - 1} to ${tl(c.M[0][n - 1])}, za mało` : 'już pierwsze pole wystarcza'}. Los ${tl(w.l)} mieści się w ${tl(c.M[0][n])}, więc wypada numer <b>${n}</b>`, [['los', 0, 0], ['c', 0, n]]] })]; },
    opis: () => 'Wyobraź sobie pasek od 0 do 1 pocięty na odcinki o długościach z p. Los wskazuje jeden punkt na pasku, a wynikiem jest numer odcinka. PyTorch liczy to własnym sposobem, ale szanse są takie same.', gpt: 'Tak powstaje każdy token, gdy temperatura jest większa od zera.' },

  // ----- dwie tabele
  { id: 'dodaj', t: 'x + p, x * p', gr: 'dwie', krotko: 'Dwie tabele o tym samym kształcie: liczby z tych samych miejsc.',
    war: [{ t: 'x + p', z: '+', o: 'dodaj', f: (a, b) => a + b }, { t: 'x * p', z: '·', o: 'pary razy', f: (a, b) => a * b }], kod: w => `y = ${w.t}`, dane: () => ({ x: P.fu.x, p: P.fu.p }),
    rys: w => { const x = fX(), p = { k: 'p', M: P.fu.p }; return [rzad(x, { znak: w.z }, p), rzad(w.o, zPary('y', x, p, w.f, w.z))]; }, gpt: 'W każdym bloku <code>x = x + …</code>: poprawka dodana do tego, co już było. Mnożenie parami łączy w MLP bramkę z cechą.' },
  { id: 'broad', t: 'broadcasting', gr: 'dwie', krotko: 'Gdy kształty się różnią, PyTorch powtarza mniejszą tabelę, aż będzie pasować.',
    war: [{ t: 'x + b', k: true }, { t: 'x - m' }], kod: w => (w.k ? 'y = x + b      # [3, 4] + [4]' : 'm = x.mean(dim=-1, keepdim=True)\ny = x - m      # [3, 4] - [3, 1]'), dane: w => (w.k ? { x: P.fu.x, b: FU_G } : { x: P.fu.x }),
    rys: w => { const x = fX(), b = w.k ? { k: 'b', v: 'r', M: [FU_G] } : { ...srPrawo('m', x), v: undefined }, d = { k: 'd', n: w.k ? 'b powtórzone' : 'm powtórzone', duch: true, M: x.M.map((r, i) => r.map((_, j) => (w.k ? FU_G[j] : b.M[i][0]))), z(i, j) { return [`ta sama liczba ${w.k ? `b[${j}]` : `m[${i}, 0]`}, użyta jeszcze raz: ${tl(this.M[i][j], 3)}`, [w.k ? ['b', 0, j] : ['m', i, 0]]]; } }, y = zPary('y', x, d, w.k ? (p, q) => p + q : (p, q) => p - q, w.k ? '+' : '−');
      return w.k ? [rzad(b, 'powtórz w dół', d), rzad(x, { znak: '+' }, 'dodaj', y)] : [rzad(x, pWiersze('średnia', 3), b, 'powtórz w prawo', d), rzad('x − m', y)]; },
    opis: w => `Tabela z przerywaną ramką nie zajmuje pamięci, PyTorch tylko czyta te same liczby wiele razy. Kształty porównuje od prawej: brakujący wymiar albo wymiar o długości 1 wolno powtórzyć. ${w.k ? 'Tu brakuje wierszy, więc b trafia do każdego.' : 'Tu m ma jedną kolumnę, więc powtarza się w prawo.'}`, gpt: 'Maska [T, T] w atencji, kąty obrotu [T, 8] i wagi g w RMSNorm.' },
  { id: 'matmul', t: 'x @ w', gr: 'dwie', krotko: 'Mnożenie macierzy: każdy wiersz z lewej spotyka się z każdą kolumną z góry. Pary razy i dodaj.',
    war: [{ t: 'x @ w' }, { t: 'x @ x.T', t2: true }], kod: w => `y = ${w.t}`, dane: w => (w.t2 ? { x: P.fu.x } : { x: P.fu.x, w: FU_WB }),
    rys: w => { const x = fX(), b = w.t2 ? przepisz('xt', tb_transp(P.fu.x), (i, j) => ['x', j, i], { n: 'x.T', kol: FU_W }) : { k: 'w', M: FU_WB }; return [krzyz(x, b, iloczynMac('y', x, b))]; },
    opis: w => (w.t2 ? 'Każdy token z każdym: wynik [3, 3] mówi, jak bardzo wektory dwóch tokenów są zgodne. Z takiej tabeli powstają wagi atencji.' : 'Każdy token przechodzi przez tę samą tabelę wag i z czterech liczb robią się dwie.'), gpt: 'Prawie całe liczenie w modelu. Więcej na stronie <a href="#matmul">Mnożenie macierzy</a>.' },

  // ----- wybieranie i układanie
  { id: 'embedding', t: 'E[idx], embedding', gr: 'uklad', krotko: 'Lista numerów wybiera wiersze z tabeli. Nic się nie liczy, liczby są tylko przepisywane.', kod: () => 'y = E[idx]      # to samo robi nn.Embedding', dane: () => ({ E: FU_E, idx: [1, 2, 3] }),
    rys: () => { const I = [1, 2, 3]; return [wybor({ k: 'idx', v: 'k', neu: true, wie: FU_W, M: kolumna(I) }, { k: 'E', M: FU_E, wie: FU_E_N, blada: i => !I.includes(i) }, przepisz('y', I.map(i => FU_E[i]), (i, j) => ['E', I[i], j]))]; },
    opis: () => 'Numer tokenu to numer wiersza. Ten sam token zawsze dostaje te same liczby, a trening je zmienia.', gpt: 'Pierwszy krok modelu: <code>tok_emb(idx)</code>. Tabela ma tam 160 wierszy po 32 liczby.' },
  { id: 'indeks', t: 'x[…], wybieranie', gr: 'uklad', krotko: 'Nawias kwadratowy wybiera wiersze i kolumny. Pojedynczy numer usuwa wymiar, a zakres od:do go zostawia.',
    war: [{ t: 'x[-1]', r: [2], v: 'r' }, { t: 'x[:, 1:]', c: [1, 2, 3] }, { t: 'x[:2]', r: [0, 1] }, { t: 'x[:, 0]', c: [0], v: 'k' }], kod: w => `y = ${w.t}`, dane: () => ({ x: P.fu.x }),
    rys: w => { const r = w.r ?? [0, 1, 2], c = w.c ?? [0, 1, 2, 3]; return [rzad(fX({ blada: (i, j) => !r.includes(i) || !c.includes(j) }), 'wybierz', przepisz('y', r.map(i => c.map(j => P.fu.x[i][j])), (i, j) => ['x', r[i], c[j]], { v: w.v, wie: w.v === 'r' ? undefined : r.map(i => FU_W[i]) }))]; },
    opis: w => ({ 'x[-1]': '−1 to ostatni wiersz. Zostaje wektor [4], bo wymiar wierszy zniknął.', 'x[:, 1:]': 'Dwukropek to „wszystkie wiersze”, a 1: to „kolumny od numeru 1 do końca”.', 'x[:2]': 'Wiersze od początku do numeru 2, ale bez niego, czyli 0 i 1.', 'x[:, 0]': 'Ze wszystkich wierszy tylko kolumna 0. Zostaje wektor [3].' })[w.t], gpt: '<code>logits[0, -1]</code>: do wylosowania następnego tokenu wystarczy ostatni wiersz.' },
  { id: 'transp', t: 'x.T, transpose', gr: 'uklad', krotko: 'Zamienia dwa wymiary miejscami. Wiersze stają się kolumnami.', kod: () => 'y = x.transpose(0, 1)', dane: () => ({ x: P.fu.x }),
    rys: () => [rzad(fX(), 'obróć', przepisz('y', tb_transp(P.fu.x), (i, j) => ['x', j, i], { kol: FU_W }))], gpt: '<code>k.transpose(-2, -1)</code> ustawia klucze w kolumnach, żeby każde pytanie mogło się z nimi spotkać.' },
  { id: 'view', t: 'view', gr: 'uklad', krotko: 'Te same liczby w tej samej kolejności, tylko inaczej podzielone na wiersze.',
    war: [{ t: '(2, 6)', r: 2 }, { t: '(6, 2)', r: 6 }, { t: '(-1)', r: 1, v: 'r' }], kod: w => `y = x.view${w.t}`, dane: () => ({ x: P.fu.x }),
    rys: w => { const p = P.fu.x.flat(), n = 12 / w.r, y = przepisz('y', Array.from({ length: w.r }, (_, i) => p.slice(i * n, (i + 1) * n)), (i, j) => ['x', Math.floor((i * n + j) / 4), (i * n + j) % 4], { v: w.v }); return w.r === 1 ? [rzad(fX()), rzad('podziel inaczej', y)] : [rzad(fX(), 'podziel inaczej', y)]; },
    opis: w => (w.v ? '−1 znaczy „policz sam”. Z 12 liczb wychodzi jeden wektor [12].' : 'Czytaj x wiersz po wierszu i wpisuj po kolei. Liczba pól musi się zgadzać: 3 · 4 = 12.'), gpt: 'Podział wektora na głowy: 32 liczby stają się dwoma kawałkami po 16.' },
  { id: 'split', t: 'split', gr: 'uklad', krotko: 'Tnie tabelę na kawałki podanej szerokości.', kod: () => 'a, y = x.split(2, dim=-1)', dane: () => ({ x: P.fu.x }),
    rys: () => { const cz = (k, o) => przepisz(k, P.fu.x.map(r => r.slice(o, o + 2)), (i, j) => ['x', i, j + o]); return [rzad(fX(), 'potnij po 2', cz('a', 0), { znak: 'i' }, cz('y', 2))]; }, gpt: 'Jedna warstwa liczy 96 liczb na token, a split dzieli je na Q, K i V po 32.' },
  { id: 'cat', t: 'cat', gr: 'uklad', krotko: 'Skleja tabele wzdłuż wymiaru, który już mają.',
    war: [{ t: 'dim=0', d: 0 }, { t: 'dim=1', d: 1 }], kod: w => `y = torch.cat([x, n], ${w.t})`, dane: w => ({ x: P.fu.x, n: w.d ? [[2], [0], [-1]] : FU_NOWY }),
    rys: w => { const n = { k: 'n', M: w.d ? [[2], [0], [-1]] : FU_NOWY, wie: w.d ? undefined : ['psa'] }, x = P.fu.x, y = przepisz('y', w.d ? x.map((r, i) => [...r, n.M[i][0]]) : [...x, ...n.M], (i, j) => (w.d ? (j < 4 ? ['x', i, j] : ['n', i, 0]) : i < 3 ? ['x', i, j] : ['n', 0, j]), { wie: w.d ? FU_W : [...FU_W, 'psa'], zazn: (i, j) => (w.d ? j === 4 : i === 3) }); return [rzad(fX(), { znak: 'i' }, n), rzad('sklej', y)]; },
    opis: w => (w.d ? 'Nowa kolumna z prawej. Liczba wierszy musi się zgadzać.' : 'Nowy wiersz na dole. Tak rośnie pamięć KV: każdy nowy token dopisuje swój wiersz.'), gpt: 'MiniGPT ma w pamięci KV od razu miejsce na 64 wiersze i wpisuje w nie kolejne, a efekt jest taki sam jak przy cat.' },
  { id: 'stack', t: 'stack', gr: 'uklad', krotko: 'Kładzie wektory jeden pod drugim i tworzy nowy wymiar.',
    war: [{ t: 'dim=0', d: 0 }, { t: 'dim=1', d: 1 }], kod: w => `y = torch.stack([a, b], ${w.t})`, dane: () => ({ a: P.fu.x[0], b: P.fu.x[1] }),
    rys: w => { const [a, b] = P.fu.x, m = [a, b], q = (k, v) => ({ k, v: 'r', M: [v] }); return [rzad(q('a', a), { znak: 'i' }, q('b', b)), rzad(w.d ? 'ustaw w kolumny' : 'ułóż w wiersze', przepisz('y', w.d ? tb_transp(m) : m, (i, j) => (w.d ? ['ab'[j], 0, i, `${'ab'[j]}[${i}]`] : ['ab'[i], 0, j, `${'ab'[i]}[${j}]`])))]; },
    opis: () => 'cat przedłuża wymiar, który już jest, a stack dodaje nowy: z dwóch wektorów [4] powstaje tabela.', gpt: 'W treningu układa 32 kawałki tekstu w jeden batch.' },
  { id: 'tril', t: 'ones, tril', gr: 'uklad', krotko: 'ones tworzy tabelę jedynek, a tril zeruje wszystko nad przekątną.', kod: () => 'y = torch.ones(4, 4).tril()', dane: () => ({}),
    rys: () => { const j = { k: 'j', n: 'ones', neu: true, M: Array.from({ length: 4 }, () => [1, 1, 1, 1]) }; return [rzad(j, 'tril', { k: 'y', M: mapM(j.M, (_, a, b) => +(b <= a)), z: (a, b) => [b <= a ? `kolumna ${b} nie leży dalej niż wiersz ${a}, więc zostaje <b>1</b>` : `kolumna ${b} leży za przekątną wiersza ${a}, więc jest <b>0</b>`, [['j', a, b]]] })]; }, gpt: 'Z tej tabeli bierze się maska: wiersz i widzi tylko miejsca od 0 do i.' },
];
const FU_GR = [['zbierz', 'Wiele liczb w jedną', 'Wybrany wymiar znika albo zostaje z długością 1.'], ['osobno', 'Każda liczba osobno', 'Kształt się nie zmienia, a pole wyniku zależy tylko od pola z tego samego miejsca.'],
  ['wiersz', 'Cały wiersz naraz', 'Każda liczba wyniku zależy od całego wiersza, ale wiersze nie wpływają na siebie nawzajem.'], ['dwie', 'Dwie tabele', 'Dodawanie, mnożenie i dopasowanie kształtów.'], ['uklad', 'Wybieranie i układanie', 'Liczby się nie zmieniają, zmienia się tylko ich miejsce.']];
strona({
  id: 'funkcje', t: 'Funkcje na tabelach', g: 'podstawy', rodzic: 'podstawy', za: 'tensorop',
  r() {
    return `<h1>Funkcje na tabelach</h1>
    <p class="lead">Funkcje i działania PyTorcha, z których da się złożyć cały LLM. Każda ma swój rysunek: tabela na wejściu, kroki po drodze i wynik, z prawdziwymi liczbami.</p>
    <p>Prawie wszędzie na wejściu stoi ta sama tabela <b>x</b>: trzy tokeny, każdy ma cztery liczby. Najedź na dowolne pole, a pod rysunkiem pojawi się rachunek i podświetlą się liczby, z których powstało.</p>
    ${FU_GR.map(([g, t]) => `<p class="tb-gr">${t}</p>${tbSpis(FU.filter(f => f.gr === g))}`).join('')}${tbLosuj}
    ${FU_GR.map(([g, t, o]) => `<h2>${t}</h2><p>${o}</p>${FU.filter(f => f.gr === g).map(tbPozycja).join('')}`).join('')}
    <p>Te same operacje na tensorze z trzema wymiarami, z kostkami w 3D, są na stronie <a href="#tensorop">Operacje na tensorach</a>.</p>
    ${nizej(['macierze', 'tensorop', 'matmul', 'softmax', 'atencja'])}`;
  },
  po(el) { tbObsluga(el, () => { P.fu = { x: losM(3, 4), s: losM(3, 3), p: losM(3, 4, -1.5, 1.5) }; }, () => { P.fu = structuredClone(FU0); }); },
});

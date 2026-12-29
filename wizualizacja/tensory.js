// tensory.js - fundamenty: wektory i działania na nich, operacje na tensorach
// (co dzieje się z kształtem i z każdą liczbą: view, transpose, cat, sum, softmax, broadcasting...).
'use strict';

Object.assign(P, { wa: [3, 1], wb: [1, 2.5], wOp: 'skalarny', wk: 2, wTok: Math.max(0, VOC.indexOf('Ala')), wKl: null, toOp: 'view', toWar: 0 });

// liczba bez zbędnych zer: 3 → „3”, 2,50 → „2,5”, −∞
const lc = (v, n = 2) => (v === -Infinity ? '−∞' : Number.isInteger(v) ? String(v).replace('-', '−') : fx(v, n).replace(/,?0+$/, ''));
const lp = v => (v < 0 ? `(${lc(v)})` : lc(v));   // ujemna w nawiasie, gdy stoi po znaku działania

// =====================================================================
// WEKTORY
// =====================================================================
const W_OPS = [['suma', 'a + b'], ['roznica', 'a − b'], ['skalar', 'k · a'], ['hadamard', 'a ⊙ b'],
  ['skalarny', 'a · b'], ['dlugosc', '‖a‖'], ['cos', 'cos(a, b)'], ['norm', 'a / ‖a‖']];
const W_TYLKO_A = ['skalar', 'dlugosc', 'norm'];
const wDot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const wDl = a => Math.sqrt(wDot(a, a));
const wW = v => `[${v.map(x => lc(x)).join(', ')}]`;

const W_OPIS = {
  suma: ['Dodajemy liczby stojące na tych samych miejscach. Na rysunku b doczepione do końca a (albo a do końca b) daje równoległobok, a wynik to jego przekątna.',
    'Połączenie rezydualne: <code>x = x + self.attn(self.norm1(x), …)</code>. Blok nie nadpisuje wektora tokenu, tylko dodaje do niego poprawkę.'],
  roznica: ['Odejmujemy liczby na tych samych miejscach. Na rysunku a − b to strzałka od końca b do końca a.',
    'Krok treningu: w ← w − lr · gradient. Starszy LayerNorm odejmował też od każdego wektora jego średnią; RMSNorm w MiniGPT już tego nie robi.'],
  skalar: ['Każda liczba razy k. Kierunek zostaje (dla ujemnego k odwraca się), zmienia się tylko długość.',
    'W atencji wyniki q · k dzielimy przez √16 = 4, czyli mnożymy przez 0,25. W treningu krok to lr · gradient.'],
  hadamard: ['Mnożymy liczby stojące na tych samych miejscach (iloczyn Hadamarda, w PyTorchu zwykłe <code>a * b</code>). Wynik to znowu wektor. Na rysunku ta strzałka nie ma prostego sensu: to działanie na liczbach, nie na kierunkach.',
    'MLP mnoży tak bramkę i cechę: <code>F.silu(self.W1(x)) * self.W3(x)</code>. RMSNorm na koniec mnoży każdą z 32 liczb przez jej własną wagę g.'],
  skalarny: ['Mnożymy pary i sumujemy, a wynik to jedna liczba. Dodatnia: wektory wskazują podobny kierunek. Zero: są prostopadłe. Ujemna: wskazują przeciwne strony. Na rysunku to długość rzutu b na kierunek a razy długość a.',
    'To serce atencji: dopasowanie pytania do klucza to q · k (16 liczb na głowę). Logit tokenu to iloczyn skalarny wektora wyjściowego z wierszem tego tokenu w lm_head. Neuron też liczy iloczyn skalarny wejść i wag. Niżej liczymy jeden taki iloczyn na liczbach z modelu.'],
  dlugosc: ['Długość (norma) z twierdzenia Pitagorasa: pierwiastek z sumy kwadratów. Dla 32 liczb wzór jest ten sam, tylko składników jest więcej.',
    'Po RMSNorm (przed wagami g) długość każdego wektora wynosi √32 ≈ 5,66. Obrót w atencji zmienia kierunek Q i K, ale nie ich długość. Przy treningu dużych modeli przycina się też gradient, gdy jest za długi.'],
  cos: ['Iloczyn skalarny podzielony przez obie długości. Zostaje sam kąt: 1 to ten sam kierunek, 0 prostopadle, −1 przeciwnie. Długość wektorów przestaje mieć znaczenie.',
    'Tak mierzy się podobieństwo embeddingów. Niżej sprawdzisz, które tokeny MiniGPT uważa za podobne.'],
  norm: ['Dzielimy wektor przez jego długość. Kierunek zostaje, a długość wynosi 1: koniec strzałki leży na okręgu o promieniu 1.',
    'RMSNorm robi prawie to samo: dzieli przez pierwiastek ze średniej kwadratów, więc każdy wektor ma potem długość √32, zanim dojdą wagi g.'],
};

function wWynik() {   // {v: wektor wyniku albo null, wz: wzór z liczbami, typ}
  const a = P.wa, b = P.wb, k = P.wk, op = P.wOp, la = wDl(a), lb = wDl(b);
  const para = (z, f) => `[${lc(a[0])} ${z} ${lp(b[0])}, ${lc(a[1])} ${z} ${lp(b[1])}]`;
  switch (op) {
    case 'suma': { const v = a.map((x, i) => x + b[i]); return { v, wz: `a + b = ${wW(a)} + ${wW(b)} = ${para('+')} = <b>${wW(v)}</b>`, typ: 'wektor, 2 liczby' }; }
    case 'roznica': { const v = a.map((x, i) => x - b[i]); return { v, wz: `a − b = ${wW(a)} − ${wW(b)} = ${para('−')} = <b>${wW(v)}</b>`, typ: 'wektor, 2 liczby' }; }
    case 'skalar': { const v = a.map(x => k * x); return { v, wz: `k · a = ${lc(k)} · ${wW(a)} = [${lc(k)}·${lp(a[0])}, ${lc(k)}·${lp(a[1])}] = <b>${wW(v)}</b>`, typ: 'wektor, 2 liczby' }; }
    case 'hadamard': { const v = a.map((x, i) => x * b[i]); return { v, wz: `a ⊙ b = [${lc(a[0])}·${lp(b[0])}, ${lc(a[1])}·${lp(b[1])}] = <b>${wW(v)}</b>`, typ: 'wektor, 2 liczby' }; }
    case 'skalarny': {
      const s = wDot(a, b), kier = Math.abs(s) < 1e-9 ? 'prostopadłe' : s > 0 ? 'w podobną stronę' : 'w przeciwne strony';
      return { v: null, wz: `a · b = ${lc(a[0])}·${lp(b[0])} + ${lc(a[1])}·${lp(b[1])} = <b>${lc(s)}</b>&emsp;(${kier})`, typ: 'jedna liczba (tensor 0D)' };
    }
    case 'dlugosc': return { v: null, wz: `‖a‖ = √(${lp(a[0])}² + ${lp(a[1])}²) = √${lc(wDot(a, a))} = <b>${lc(la)}</b>`, typ: 'jedna liczba, zawsze ≥ 0' };
    case 'cos': {
      if (la < 1e-9 || lb < 1e-9) return { v: null, wz: 'Wektor zerowy nie ma kierunku: nie da się policzyć kąta.', typ: 'brak' };
      const c = wDot(a, b) / (la * lb), kat = Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
      return { v: null, wz: `cos = a · b / (‖a‖ · ‖b‖) = ${lc(wDot(a, b))} / (${lc(la)} · ${lc(lb)}) = <b>${lc(c)}</b>&emsp;kąt ≈ ${Math.round(kat)}°`, typ: 'jedna liczba od −1 do 1' };
    }
    case 'norm': {
      if (la < 1e-9) return { v: null, wz: 'Wektor zerowy ma długość 0: nie da się przez nią podzielić.', typ: 'brak' };
      const v = a.map(x => x / la);
      return { v, wz: `a / ‖a‖ = ${wW(a)} / ${lc(la)} = <b>${wW(v)}</b>&emsp;długość 1`, typ: 'wektor, 2 liczby, długość 1' };
    }
  }
  return { v: null, wz: '', typ: '' };
}

const W_S0 = () => Math.min(380, Math.max(280, (window.innerWidth || 800) - 48));
function wPlaszczyzna() {
  const S0 = W_S0(), R = 5, k = S0 / (2 * R + 1), c = S0 / 2;
  const X = x => c + x * k, Y = y => c - y * k;
  const a = P.wa, b = P.wb, op = P.wOp, wy = wWynik(), tylkoA = W_TYLKO_A.includes(op);
  let s = '';
  for (let i = -R; i <= R; i++) {
    s += `<line x1="${X(i)}" x2="${X(i)}" y1="${Y(R + 0.5)}" y2="${Y(-R - 0.5)}" class="pl-s${i === 0 ? ' os' : ''}"/>`;
    s += `<line y1="${Y(i)}" y2="${Y(i)}" x1="${X(-R - 0.5)}" x2="${X(R + 0.5)}" class="pl-s${i === 0 ? ' os' : ''}"/>`;
  }
  s += `<text x="${X(1)}" y="${Y(0) + 15}" text-anchor="middle" class="pl-sk">1</text><text x="${X(0) - 7}" y="${Y(1) + 4}" text-anchor="end" class="pl-sk">1</text>`;
  const grot = (x1, y1, x2, y2, kl) => {
    const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy);
    if (d < 2) return '';
    const ux = dx / d, uy = dy / d, L = Math.min(13, d * 0.5), Wd = L * 0.42, bx = x2 - ux * L, by = y2 - uy * L;
    return `<polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${(bx - uy * Wd).toFixed(1)},${(by + ux * Wd).toFixed(1)} ${(bx + uy * Wd).toFixed(1)},${(by - ux * Wd).toFixed(1)}" class="pl-g ${kl}"/>`;
  };
  const strz = (p, q, kl, et) => {
    const x1 = X(p[0]), y1 = Y(p[1]), x2 = X(q[0]), y2 = Y(q[1]), d = Math.hypot(x2 - x1, y2 - y1);
    if (d < 2) return et ? `<circle cx="${x2}" cy="${y2}" r="4" class="pl-g ${kl}"/>` : '';
    const ux = (x2 - x1) / d, uy = (y2 - y1) / d, kon = Math.max(0, d - 8);
    const napis = et ? `<text x="${(x2 + ux * 14 - uy * 4).toFixed(1)}" y="${(y2 + uy * 14 + ux * 4 + 5).toFixed(1)}" text-anchor="middle" class="pl-t ${kl}">${et}</text>` : '';
    return `<line x1="${x1}" y1="${y1}" x2="${(x1 + ux * kon).toFixed(1)}" y2="${(y1 + uy * kon).toFixed(1)}" class="pl-l ${kl}"/>${grot(x1, y1, x2, y2, kl)}${napis}`;
  };
  const kres = (p, q) => `<line x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(q[0])}" y2="${Y(q[1])}" class="pl-l pom"/>`;
  const O = [0, 0];
  let tlo = '', przod = '';
  if (op === 'suma') { tlo += kres(a, wy.v) + kres(b, wy.v); przod += strz(O, wy.v, 'w', 'a+b'); }
  else if (op === 'roznica') { tlo += strz(b, a, 'pom', ''); przod += strz(O, wy.v, 'w', 'a−b'); }
  else if (op === 'skalar') tlo += strz(O, wy.v, 'w gruba', `${lc(P.wk)}·a`);
  else if (op === 'hadamard') przod += strz(O, wy.v, 'w', 'a⊙b');
  else if (op === 'skalarny') {
    const la2 = wDot(a, a);
    if (la2 > 1e-9) {
      const t = wDot(a, b) / la2, p = a.map(x => x * t), dl = R * 1.5 / Math.sqrt(la2);
      tlo += `<line x1="${X(-a[0] * dl)}" y1="${Y(-a[1] * dl)}" x2="${X(a[0] * dl)}" y2="${Y(a[1] * dl)}" class="pl-l kier"/>` + kres(b, p);
      tlo += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(p[0])}" y2="${Y(p[1])}" class="pl-l w rzut"/><circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" class="pl-g w"/>`;
      const la = Math.sqrt(la2), nx = -a[1] / la, ny = a[0] / la, st = Math.sign(nx * b[0] + ny * b[1]) || 1;
      tlo += `<text x="${X(p[0] / 2 - st * 0.55 * nx)}" y="${Y(p[1] / 2 - st * 0.55 * ny) + 5}" text-anchor="middle" class="pl-t w">rzut</text>`;
    }
  } else if (op === 'dlugosc') {
    tlo += kres(O, [a[0], 0]) + kres([a[0], 0], a);
    tlo += `<text x="${X(a[0] / 2)}" y="${Y(0) + (a[1] >= 0 ? 16 : -8)}" text-anchor="middle" class="pl-t pom">${lc(a[0])}</text>`;
    tlo += `<text x="${X(a[0]) + (a[0] >= 0 ? 8 : -8)}" y="${Y(a[1] / 2) + 4}" text-anchor="${a[0] >= 0 ? 'start' : 'end'}" class="pl-t pom">${lc(a[1])}</text>`;
  } else if (op === 'cos' && wDl(a) > 1e-9 && wDl(b) > 1e-9) {
    const ta = Math.atan2(a[1], a[0]), tb = Math.atan2(b[1], b[0]);
    let d = tb - ta;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d <= -Math.PI) d += 2 * Math.PI;
    const r = 1.1, p1 = [r * Math.cos(ta), r * Math.sin(ta)], p2 = [r * Math.cos(tb), r * Math.sin(tb)], sr = ta + d / 2;
    tlo += `<path d="M${X(p1[0])} ${Y(p1[1])} A${r * k} ${r * k} 0 0 ${d > 0 ? 0 : 1} ${X(p2[0])} ${Y(p2[1])}" class="pl-l w luk"/>`;
    tlo += `<text x="${X(1.75 * Math.cos(sr))}" y="${Y(1.75 * Math.sin(sr)) + 5}" text-anchor="middle" class="pl-t w">${Math.round(Math.abs(d) * 180 / Math.PI)}°</text>`;
  } else if (op === 'norm' && wy.v) {
    tlo += `<circle cx="${X(0)}" cy="${Y(0)}" r="${k}" class="pl-l pom okrag"/>`;
    przod += strz(O, wy.v, 'w gruba', '');
  }
  s += tlo + strz(O, a, 'a', 'a') + (tylkoA ? '' : strz(O, b, 'b', 'b')) + przod;
  s += `<circle cx="${X(a[0])}" cy="${Y(a[1])}" r="11" class="pl-u a" data-w="a"/>`;
  if (!tylkoA) s += `<circle cx="${X(b[0])}" cy="${Y(b[1])}" r="11" class="pl-u b" data-w="b"/>`;
  return `<svg viewBox="0 0 ${S0} ${S0}" width="${S0}" height="${S0}" class="pl-svg" role="img" aria-label="Płaszczyzna: a = ${wW(a)}${tylkoA ? '' : `, b = ${wW(b)}`}">${s}</svg>`;
}
function wWyniki() {
  const wy = wWynik(), [o, g] = W_OPIS[P.wOp], tylkoA = W_TYLKO_A.includes(P.wOp);
  return `<p class="pl-ab"><span class="pl-kol a">a = ${wW(P.wa)}</span>${tylkoA ? '' : `<span class="pl-kol b">b = ${wW(P.wb)}</span>`}</p>
    <p class="wzor">${wy.wz}</p>
    <p class="pl-typ">Wynik: <b>${wy.typ}</b></p>
    <p>${o}</p>
    <p class="mala"><b>W MiniGPT.</b> ${g}</p>`;
}

const W_TABELA = [
  ['suma, różnica', 'a + b, a − b', 'a + b', 'wektor [n]', 'połączenie rezydualne, krok treningu'],
  ['razy liczba', 'k · a', 'k * a', 'wektor [n]', 'skala 1/√16 w atencji, lr · gradient'],
  ['po elemencie', 'a ⊙ b', 'a * b', 'wektor [n]', 'bramka razy cecha w MLP, wagi g w RMSNorm'],
  ['iloczyn skalarny', 'a · b', 'a @ b', 'liczba', 'q · k w atencji, logit = wektor · wiersz lm_head, każdy neuron'],
  ['długość', '‖a‖', 'a.norm()', 'liczba ≥ 0', 'przycinanie gradientu do długości 1'],
  ['podobieństwo', 'cos(a, b)', 'F.cosine_similarity(a, b, dim=0)', 'liczba od −1 do 1', 'analiza embeddingów (niżej)'],
  ['suma, średnia', 'Σ a', 'a.sum(), a.mean()', 'liczba', 'średnia kwadratów w RMSNorm, średnia strata'],
  ['softmax', '', 'F.softmax(a, dim=-1)', 'wektor [n], suma 1', 'wagi atencji, rozkład następnego tokenu'],
  ['argmax', '', 'a.argmax()', 'numer (indeks)', 'wybór tokenu przy temperaturze 0'],
  ['iloczyn zewnętrzny', 'a ⊗ b', 'torch.outer(a, b)', 'macierz [n, m]', 'każde mnożenie macierzy to suma takich tabel'],
];

strona({
  id: 'wektory', t: 'Wektory i działania', g: 'podstawy', rodzic: 'podstawy', za: 'podstawy',
  r() {
    const tylkoA = W_TYLKO_A.includes(P.wOp);
    return `<h1>Wektory i działania na nich</h1>
    <p class="lead">Wektor to lista liczb. Dwie liczby można narysować jako strzałkę na płaszczyźnie, a 32 liczby to strzałka w 32 wymiarach. Narysować się jej nie da, ale działania są te same. W MiniGPT każdy token to wektor ${C} liczb, a w GPT-3 ma ich 12 288.</p>
    ${intuicja('Wektor to jak adres w mieście: „3 ulice na wschód, 1 na północ”. Dodanie dwóch takich wskazówek to przejście jednej, a potem drugiej. Iloczyn skalarny mówi, na ile dwie wskazówki prowadzą w tę samą stronę.')}
    <h2>Dwa wektory na płaszczyźnie</h2>
    <p>Przeciągnij końce strzałek <span class="pl-kol a">a</span>${tylkoA ? '' : ` i <span class="pl-kol b">b</span>`} albo dotknij płaszczyzny. Wybierz działanie:</p>
    <div class="przelaczniki">${W_OPS.map(([id, t]) => `<button class="mini${id === P.wOp ? ' akt' : ''}" data-wop="${id}">${t}</button>`).join('')}</div>
    <div class="przelaczniki"><span>gotowe ustawienia:</span>
      <button class="mini" data-wpr="zg">zgodne</button><button class="mini" data-wpr="pr">prostopadłe</button><button class="mini" data-wpr="pk">przeciwne</button><button class="mini" data-wpr="lo">losuj</button>
      ${P.wOp === 'skalar' ? `<label for="w-k">k = <b>${lc(P.wk)}</b></label><input type="range" id="w-k" min="-2" max="3" step="0.5" value="${P.wk}">` : ''}</div>
    <div class="pl-uklad"><div id="pl-wrap">${wPlaszczyzna()}</div><div id="pl-wyniki">${wWyniki()}</div></div>
    <h3>To samo na tabelach</h3>
    <p>Wektor stoi tu w kolumnie. Czerwone pola to liczby dodatnie, niebieskie ujemne, a żółty napis mówi, co się z nimi dzieje.</p>
    <div id="pl-tabela">${wTabela()}</div>

    <h2>Wynik: wektor, liczba czy macierz?</h2>
    <p>Najważniejsze przy czytaniu kodu: co wychodzi z działania. Dla dwóch wektorów po n liczb:</p>
    <div class="scroll"><table><thead><tr><th>działanie</th><th>zapis</th><th>PyTorch</th><th>wynik</th><th>gdzie w MiniGPT</th></tr></thead>
    <tbody>${W_TABELA.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${esc(r[2])}</code></td><td><b>${r[3]}</b></td><td>${r[4]}</td></tr>`).join('')}</tbody></table></div>
    <p>Iloczyn skalarny i iloczyn zewnętrzny to dwa skrajne przypadki <a href="#matmul">mnożenia macierzy</a>: [1, n] @ [n, 1] daje jedną liczbę, a [n, 1] @ [1, m] całą tabelę.</p>

    ${this.qk()}
    ${this.podobne()}
    ${nizej(['macierze', 'tensor', 'funkcje', 'matmul', 'atencja'])}`;
  },
  qk() {
    const d = dane('prefill'), R = d.R, T = d.T, h = 0, i = T - 1;
    const q = R['blocks.0.attn.q'], k = R['blocks.0.attn.k'], sc = R['blocks.0.attn.scores'], wg = R['blocks.0.attn.weights'];
    const wiersz_ = wg.d.subarray((h * T + i) * T, (h * T + i + 1) * T);
    const j = P.wKl == null || P.wKl > i ? wiersz_.indexOf(Math.max(...wiersz_)) : P.wKl;
    const qv = Array.from(q.d.subarray((h * T + i) * HD, (h * T + i + 1) * HD)), kv = Array.from(k.d.subarray((h * T + j) * HD, (h * T + j + 1) * HD));
    const il = qv.map((x, n) => x * kv[n]), suma = il.reduce((a, b) => a + b, 0), model = sc.d[(h * T + i) * T + j];
    const M = ten([3, HD], Float32Array.from([...qv, ...kv, ...il]));
    const et = ['q (pytanie)', 'k (klucz)', 'q ⊙ k'];
    return `<h2>Iloczyn skalarny w atencji, na liczbach z modelu</h2>
    <p>Ostatni token promptu „${esc(tt(d.wiersze[i]))}” zadaje pytanie q, a każdy token ma swój klucz k. Oba to wektory ${HD} liczb (blok 0, głowa 0). Kliknij token, którego klucz porównać:</p>
    <p>${chipy(d.wiersze, { klik: true, akcja: 'wkl', zazn: j })}</p>
    ${mapa(M, { w: et, max: Math.max(...M.d.map(Math.abs)), opis: (r, c, v) => `${et[r]}, liczba ${c}<b>${fx(v, 3)}</b>` })}
    <p class="wzor">q · k = suma wiersza q ⊙ k = ${fx(suma, 3)}&emsp;÷ √${HD} = <b>${fx(suma / Math.sqrt(HD), 3)}</b></p>
    <p>Model w atencji policzył dla tej pary <code>scores = ${fx(model, 3)}</code>: to ta sama liczba. Po softmaksie całego wiersza klucz „${esc(tt(d.wiersze[j]))}” dostaje <b>${proc(wiersz_[j])}</b> uwagi. Czerwone komórki w trzecim wierszu podnoszą wynik, niebieskie go obniżają. ${nizej(['atencja'], 'Więcej')}</p>`;
  },
  podobne() {
    const E = W['tok_emb.weight'], t0 = P.wTok, v0 = Array.from(wiersz(E, t0)), l0 = wDl(v0);
    const cs = VOC.map((_, j) => { const v = Array.from(wiersz(E, j)); return [j, wDot(v0, v) / (l0 * wDl(v))]; }).filter(x => x[0] !== t0).sort((a, b) => b[1] - a[1]);
    const t1 = cs[0][0], v1 = Array.from(wiersz(E, t1)), il = v0.map((x, n) => x * v1[n]);
    const szybkie = ['Ala', ' w', ' Pies', ' Kuba', ' jest', '.', 'a'].map(s => VOC.indexOf(s)).filter(x => x >= 0);
    const sl = lista => slupki(lista.map(([j, c]) => ({ eh: `<span class="chip">${esc(tt(j))}</span>`, v: c, t: fx(c, 2) })), { max: 1 });
    const M = ten([3, C], Float32Array.from([...v0, ...v1, ...il]));
    const et = [tt(t0), tt(t1), 'iloczyn'];
    return `<h2>Podobne tokeny: cosinus na embeddingach</h2>
    <p>Każdy token ma w tabeli <code>tok_emb</code> swój wektor ${C} liczb. Nikt nie mówił modelowi, które słowa są podobne, a jednak po treningu tokeny używane w podobnych miejscach mają podobne kierunki. Wybierz token:</p>
    <div class="przelaczniki">${szybkie.map(id => `<button class="mini${id === t0 ? ' akt' : ''}" data-wtok="${id}">${esc(tt(id))}</button>`).join('')}
      <label for="w-tok">albo dowolny:</label><select id="w-tok">${VOC.map((_, id) => `<option value="${id}"${id === t0 ? ' selected' : ''}>${esc(tt(id))}</option>`).join('')}</select></div>
    <div class="dwie por"><div class="por-kol"><h3>Najbardziej podobne do „${esc(tt(t0))}”</h3>${sl(cs.slice(0, 8))}</div>
      <div class="por-kol"><h3>Najmniej podobne</h3>${sl(cs.slice(-4).reverse())}</div></div>
    <p>Wektory „${esc(tt(t0))}” i najbliższego „${esc(tt(t1))}” obok siebie, z iloczynem po elemencie:</p>
    ${mapa(M, { w: et, opis: (r, c, v) => `${esc(et[r])}, liczba ${c}<b>${fx(v, 3)}</b>` })}
    <p class="wzor">a · b = ${fx(wDot(v0, v1), 3)}&emsp;‖a‖ = ${fx(l0, 3)}&emsp;‖b‖ = ${fx(wDl(v1), 3)}&emsp;cos = <b>${fx(cs[0][1], 3)}</b></p>
    <p>Dla „Ala” najbliżej są inne imiona, a dla „·w” inne przyimki. Model nauczył się tego sam, z samego przewidywania następnego tokenu, bo po imieniu i po przyimku przychodzą podobne rzeczy. Duże modele mają w takich kierunkach zapisane znaczenia słów.</p>`;
  },
  po(el) {
    el.querySelectorAll('[data-wop]').forEach(b => b.onclick = () => { P.wOp = b.dataset.wop; odswiez(); });
    el.querySelectorAll('[data-wtok]').forEach(b => b.onclick = () => { P.wTok = +b.dataset.wtok; odswiez(); });
    el.querySelectorAll('[data-wkl]').forEach(b => b.onclick = () => { P.wKl = +b.dataset.wkl; odswiez(); });
    const sel = el.querySelector('#w-tok');
    if (sel) sel.onchange = () => { P.wTok = +sel.value; odswiez(); };
    const kk = el.querySelector('#w-k');
    if (kk) kk.oninput = () => { P.wk = +kk.value; odswiez(); };
    const pres = { zg: [[3, 1], [2.5, 2]], pr: [[3, 1], [-1, 3]], pk: [[3, 1], [-2, -1.5]] };
    el.querySelectorAll('[data-wpr]').forEach(b => b.onclick = () => {
      const l = () => Math.round((Math.random() * 8 - 4) * 2) / 2;
      [P.wa, P.wb] = b.dataset.wpr === 'lo' ? [[l(), l()], [l(), l()]] : pres[b.dataset.wpr].map(v => v.slice());
      odswiez();
    });
    // przeciąganie: przerysowujemy tylko płaszczyznę i wynik, żeby nie zgubić wskaźnika
    const wrap = el.querySelector('#pl-wrap'), wyn = el.querySelector('#pl-wyniki'), tab = el.querySelector('#pl-tabela');
    if (!wrap) return;
    let ciag = null;
    const doPunktu = e => {
      const svg = wrap.querySelector('svg'), b = svg.getBoundingClientRect(), S0 = svg.viewBox.baseVal.width, k = S0 / 11;
      const sx = (e.clientX - b.left) * S0 / b.width, sy = (e.clientY - b.top) * S0 / b.height;
      const z = v => Math.max(-5, Math.min(5, Math.round(v * 2) / 2));
      return [z((sx - S0 / 2) / k), z((S0 / 2 - sy) / k)];
    };
    const ustaw = e => {
      const p = doPunktu(e), st = ciag === 'a' ? P.wa : P.wb;
      if (p[0] === st[0] && p[1] === st[1]) return;
      if (ciag === 'a') P.wa = p; else P.wb = p;
      wrap.innerHTML = wPlaszczyzna(); wyn.innerHTML = wWyniki(); tab.innerHTML = wTabela();
    };
    wrap.onpointerdown = e => {
      const u = e.target.closest('[data-w]');
      if (u) ciag = u.dataset.w;
      else {   // dotknięcie płaszczyzny: przesuwamy bliższy koniec
        const p = doPunktu(e), da = Math.hypot(p[0] - P.wa[0], p[1] - P.wa[1]), db = Math.hypot(p[0] - P.wb[0], p[1] - P.wb[1]);
        ciag = W_TYLKO_A.includes(P.wOp) || da <= db ? 'a' : 'b';
      }
      wrap.setPointerCapture(e.pointerId);
      ustaw(e);
      e.preventDefault();
    };
    wrap.onpointermove = e => { if (ciag) ustaw(e); };
    wrap.onpointerup = wrap.onpointercancel = () => { if (ciag) { ciag = null; odswiez(); } };
  },
});

// =====================================================================
// OPERACJE NA TENSORACH
// =====================================================================
const iloczyn = s => s.reduce((a, b) => a * b, 1);
const krokiS = s => s.map((_, i) => iloczyn(s.slice(i + 1)));
const naInd = (i, s) => { const k = krokiS(s); return s.map((n, j) => Math.floor(i / k[j]) % n); };
const zInd = (ix, s) => { const k = krokiS(s); return ix.reduce((a, v, j) => a + v * k[j], 0); };
// tensor do pokazu: s kształt, n nazwy wymiarów, d liczby; tecza: kolor wg numeru liczby (kol), kl: jeden styl dla wszystkich
const tP = (s, n, f, o = {}) => ({ s, n, d: Array.from({ length: iloczyn(s) }, (_, i) => f(naInd(i, s), i)), ...o });
// wynik: fn(ix) zwraca [wartość, źródła [[nr wejścia, indeks], ...]]
function licz(s, n, fn, o = {}) {
  const d = [], z = [];
  for (let i = 0; i < iloczyn(s); i++) { const [v, zr] = fn(naInd(i, s)); d.push(v); z.push(zr); }
  return { s, n, d, z, ...o };
}
const bez = (a, k) => a.filter((_, j) => j !== k);
const wstaw = (a, k, v) => [...a.slice(0, k), v, ...a.slice(k)];
const indStr = (nazwa, ix) => `${nazwa}[${ix.join(', ')}]`;

const TX = () => tP([2, 3, 4], ['B', 'T', 'C'], (ix, i) => i, { nazwa: 'x', tecza: true });
const TS = () => { const r = mulberry32(11); return tP([2, 3, 3], ['H', 'T', 'T'], () => Math.round((r() * 4 - 2) * 10) / 10, { nazwa: 's', kl: 'ws' }); };
const smx = a => { const m = Math.max(...a), e = a.map(v => (v === -Infinity ? 0 : Math.exp(v - m))), s = e.reduce((p, q) => p + q, 0); return e.map(v => v / s); };
// grupa wzdłuż wymiaru dim dla indeksu ix (wszystkie indeksy różniące się tylko na dim)
const grupa = (s, ix, dim) => Array.from({ length: s[dim] }, (_, q) => { const j = ix.slice(); j[dim] = q; return zInd(j, s); });

const T_OPS = [
  { id: 'view', t: 'view', gr: 'ksztalt',
    war: [{ t: '(6, 4)', s: [6, 4], n: ['B·T', 'C'] }, { t: '(2, 12)', s: [2, 12], n: ['B', 'T·C'] }, { t: '(24)', s: [24], n: ['B·T·C'] }],
    we: () => [TX()],
    wy: ([x], w) => [licz(w.s, w.n, ix => { const i = zInd(ix, w.s); return [x.d[i], [[0, i]]]; }, { nazwa: 'y' })],
    kod: w => `y = x.view${w.t}`,
    opis: () => 'view czyta te same 24 liczby w tej samej kolejności i tylko inaczej dzieli je na wymiary. Nic się nie kopiuje ani nie przesuwa: tęcza kolorów zostaje w tym samym porządku. Iloczyn wymiarów musi się zgadzać: 2·3·4 = 6·4 = 24. Jeden wymiar można podać jako -1, wtedy PyTorch sam go policzy.',
    gpt: () => 'W stracie: <code>logits.reshape(-1, V)</code> skleja batch i pozycje, [32, 64, 160] → [2048, 160], bo <code>cross_entropy</code> chce listy wierszy. W atencji: <code>x.view(B, T, self.n_head, self.head_dim)</code> dzieli 32 liczby na 2 głowy po 16.' },
  { id: 'transpose', t: 'transpose', gr: 'ksztalt',
    war: [{ t: '(1, 2)', a: 1, b: 2 }, { t: '(0, 1)', a: 0, b: 1 }],
    we: () => [TX()],
    wy: ([x], w) => {
      const s = x.s.slice(), n = x.n.slice();
      [s[w.a], s[w.b]] = [s[w.b], s[w.a]]; [n[w.a], n[w.b]] = [n[w.b], n[w.a]];
      return [licz(s, n, ix => { const j = ix.slice(); [j[w.a], j[w.b]] = [j[w.b], j[w.a]]; const i = zInd(j, x.s); return [x.d[i], [[0, i]]]; }, { nazwa: 'y' })];
    },
    kod: w => `y = x.transpose${w.t}`,
    opis: w => `transpose zamienia dwa wymiary miejscami: ${w.a === 1 ? 'y[b, c, t] = x[b, t, c], wiersze stają się kolumnami w każdej płycie' : 'y[t, b, c] = x[b, t, c], płyty i wiersze zamieniają się rolami'}. W pamięci liczby zostają tam, gdzie były; PyTorch zmienia tylko kolejność czytania. Dlatego pasek niżej nie jest już tęczą po kolei, a przed <code>view</code> trzeba wywołać <code>contiguous()</code>, które ułoży liczby od nowa.`,
    gpt: () => 'W atencji <code>k.transpose(-2, -1)</code> robi z K [T, 16] macierz Kᵀ [16, T] do mnożenia Q · Kᵀ. Na końcu atencji <code>y.transpose(1, 2).contiguous().view(B, T, C)</code> skleja głowy z powrotem w wektor 32 liczb.' },
  { id: 'indeks', t: 'x[…] numer', gr: 'ksztalt',
    war: [{ t: 'x[:, -1, :]', dim: 1, i: -1 }, { t: 'x[0]', dim: 0, i: 0 }, { t: 'x[:, :, 0]', dim: 2, i: 0 }],
    we: () => [TX()],
    wy: ([x], w) => [licz(bez(x.s, w.dim), bez(x.n, w.dim), ix => { const j = wstaw(ix, w.dim, w.i < 0 ? x.s[w.dim] + w.i : w.i); const i = zInd(j, x.s); return [x.d[i], [[0, i]]]; }, { nazwa: 'y' })],
    kod: w => `y = ${w.t}`,
    opis: () => 'Pojedynczy numer w nawiasie wybiera jeden kawałek wymiaru, a sam wymiar znika: z [2, 3, 4] zostaje tensor o jeden wymiar mniejszy. -1 oznacza ostatni element, jak w liście Pythona.',
    gpt: () => '<code>logits[0, -1]</code> w generate.py: z logitów [1, T, 160] zostaje wektor [160] dla ostatniej pozycji, czyli rozkład następnego tokenu. Wszystkie wcześniejsze wiersze generacja wyrzuca.' },
  { id: 'wycinek', t: 'x[a:b] wycinek', gr: 'ksztalt',
    war: [{ t: 'x[:, 1:, :]', dim: 1, od: 1, do: 3 }, { t: 'x[:, :, :2]', dim: 2, od: 0, do: 2 }],
    we: () => [TX()],
    wy: ([x], w) => { const s = x.s.slice(); s[w.dim] = w.do - w.od; return [licz(s, x.n.slice(), ix => { const j = ix.slice(); j[w.dim] += w.od; const i = zInd(j, x.s); return [x.d[i], [[0, i]]]; }, { nazwa: 'y' })]; },
    kod: w => `y = ${w.t}`,
    opis: () => 'Wycinek od:do zostawia wymiar, tylko krótszy. Liczby nie są kopiowane: wynik to widok na fragment tej samej pamięci, dlatego w pasku niżej widać dziury w tęczy.',
    gpt: () => 'Pamięć KV ma miejsce na 64 pozycje, a <code>self.k[:, :, :self.len]</code> bierze tylko już zapisane. W generate.py <code>ids[-model.cfg.block_size:]</code> przycina tekst do 64 ostatnich tokenów.' },
  { id: 'cat', t: 'cat', gr: 'ksztalt',
    war: [{ t: 'dim=1', dim: 1 }, { t: 'dim=2', dim: 2 }, { t: 'dim=0', dim: 0 }],
    we: w => { const x = TX(), s = x.s.slice(); s[w.dim] = 1; return [x, tP(s, x.n, (ix, i) => 100 + i, { nazwa: 'nowy', kl: 'nowe' })]; },
    wy: ([x, y], w) => { const s = x.s.slice(); s[w.dim] += 1; return [licz(s, x.n.slice(), ix => { if (ix[w.dim] < x.s[w.dim]) { const i = zInd(ix, x.s); return [x.d[i], [[0, i]]]; } const j = ix.slice(); j[w.dim] = 0; const i = zInd(j, y.s); return [y.d[i], [[1, i]]]; }, { nazwa: 'y' })]; },
    kod: w => `y = torch.cat([x, nowy], ${w.t})`,
    opis: w => `cat skleja tensory wzdłuż jednego wymiaru, a pozostałe wymiary muszą być równe. ${w.dim === 1 ? 'Tu dokładamy jeden nowy wiersz T do każdej płyty: dokładnie tak rośnie pamięć KV w każdym kroku decode.' : 'Zmień dim i zobacz, że ten sam pomysł działa w każdym kierunku.'}`,
    gpt: () => 'MiniGPT ma w pamięci KV gotowe miejsce na 64 pozycje i wpisuje nowy wiersz wycinkiem: <code>self.k[:, :, self.len:self.len + t] = k</code>. Prostsze implementacje robią to przez <code>torch.cat([past_k, k], dim=2)</code>. Efekt jest ten sam: wymiar T rośnie o 1.' },
  { id: 'split', t: 'split', gr: 'ksztalt',
    war: [{ t: 'split(2, dim=2)', dim: 2, k: 2 }, { t: 'split(1, dim=0)', dim: 0, k: 1 }],
    we: () => [TX()],
    wy: ([x], w) => Array.from({ length: x.s[w.dim] / w.k }, (_, q) => { const s = x.s.slice(); s[w.dim] = w.k; return licz(s, x.n.slice(), ix => { const j = ix.slice(); j[w.dim] += q * w.k; const i = zInd(j, x.s); return [x.d[i], [[0, i]]]; }, { nazwa: 'ab'[q] }); }),
    kod: w => `a, b = x.${w.t}`,
    opis: () => 'split tnie jeden wymiar na kawałki podanej długości. Wynik to kilka tensorów, które są widokami na tę samą pamięć.',
    gpt: () => 'MiniGPT ma osobne macierze Wq, Wk i Wv, więc split nie jest mu potrzebny. GPT-2 liczył Q, K i V jedną warstwą i ciął wynik: [B, T, 3C] → 3 × [B, T, C].' },
  { id: 'stack', t: 'stack', gr: 'ksztalt',
    war: [{ t: 'dim=0', dim: 0 }, { t: 'dim=1', dim: 1 }, { t: 'dim=2', dim: 2 }],
    we: () => [tP([3, 4], ['T', 'C'], (ix, i) => i, { nazwa: 'a', tecza: true }), tP([3, 4], ['T', 'C'], (ix, i) => 12 + i, { nazwa: 'b', tecza: true, kol: i => 12 + i })],
    wy: ([a, b], w) => [licz(wstaw(a.s, w.dim, 2), wstaw(a.n, w.dim, 'B'), ix => { const q = ix[w.dim], j = bez(ix, w.dim), i = zInd(j, a.s); return [[a, b][q].d[i], [[q, i]]]; }, { nazwa: 'y' })],
    kod: w => `y = torch.stack([a, b], ${w.t})`,
    opis: () => 'stack kładzie tensory o tym samym kształcie jeden przy drugim i tworzy nowy wymiar o długości 2. cat przedłuża wymiar, który już jest, a stack dodaje nowy.',
    gpt: () => 'W train.py <code>torch.stack([d[i:i + cfg.block_size] for i in ix])</code> układa 32 okna tekstu po 64 tokeny w batch [32, 64].' },

  { id: 'element', t: 'x * 2, x * x', gr: 'liczenie',
    war: [{ t: 'x * 2', f: v => v * 2, z: 'x · 2' }, { t: 'x - 12', f: v => v - 12, z: 'x − 12' }, { t: 'x * x', f: v => v * v, z: 'x · x' }],
    we: () => [TX()],
    wy: ([x], w) => [licz(x.s, x.n, ix => { const i = zInd(ix, x.s); return [w.f(x.d[i]), [[0, i]]]; }, { nazwa: 'y' })],
    kod: w => `y = ${w.t}`,
    wz: (we, i, wy, w) => `${w.z.replace(/x/g, lc(we[0].d[wy.z[i][0][1]]))} = ${lc(wy.d[i])}`,
    opis: () => 'Działania +, −, *, / z liczbą albo z tensorem tego samego kształtu idą komórka po komórce. Kształt się nie zmienia, a każda liczba wyniku zależy tylko od liczby z tego samego miejsca.',
    gpt: () => '<code>/ math.sqrt(d)</code> w atencji dzieli każdą liczbę wyników przez 4. SiLU w MLP działa tak samo, osobno na każdej z 64 liczb.' },
  { id: 'rozciag', t: 'broadcasting', gr: 'liczenie',
    war: [{ t: 'x + b, b: [4]', nb: 'b', s: [4], n: ['C'], f: ix => (ix[0] + 1) * 100 },
      { t: 'x + p, p: [3, 4]', nb: 'p', s: [3, 4], n: ['T', 'C'], f: ix => (ix[0] + 1) * 100 },
      { t: 'x − m, m: [2, 3, 1]', nb: 'm', s: [2, 3, 1], n: ['B', 'T', 'C'], f: ix => (ix[0] * 3 + ix[1]) * 4 + 1.5, minus: true }],
    we: w => [TX(), tP(w.s, w.n, w.f, { nazwa: w.nb, kl: 'wb' })],
    wy: ([x, b], w) => {
      const map = ix => zInd(ix.slice(ix.length - b.s.length).map((v, k) => (b.s[k] === 1 ? 0 : v)), b.s);
      return [licz(x.s, x.n, ix => { const j = map(ix); return [b.d[j], [[1, j]]]; }, { nazwa: `${w.nb} rozciągnięte`, duch: true }),
        licz(x.s, x.n, ix => { const i = zInd(ix, x.s), j = map(ix); return [w.minus ? x.d[i] - b.d[j] : x.d[i] + b.d[j], [[0, i], [1, j]]]; }, { nazwa: 'y', liczy: true })];
    },
    kod: w => `y = ${w.t.split(',')[0]}`,
    wz: (we, i, wy, w) => { const z = wy.z[i]; if (z.length < 2) return `${lc(wy.d[i])} (ta sama liczba ${w.nb} czytana wiele razy)`; return `${lc(we[0].d[z[0][1]])} ${w.minus ? '−' : '+'} ${lp(we[1].d[z[1][1]])} = ${lc(wy.d[i])}`; },
    opis: w => `Broadcasting: PyTorch dopasowuje kształty od prawej. Wymiar, którego brakuje, albo wymiar o długości 1 jest „rozciągany” do długości drugiego tensora. Środkowy tensor z przerywaną ramką pokazuje ${w.nb} po rozciągnięciu, ale w pamięci go nie ma: ta sama liczba jest czytana wiele razy.`,
    gpt: w => ({ b: 'Wagi g w RMSNorm mają kształt [32] i trafiają do każdego tokenu w każdym tekście batcha. Tak samo działa bias w warstwach, które go mają: <code>y = x Wᵀ + b</code>.',
      p: 'Kąty obrotu w <code>rope</code>: Q ma kształt [B, H, T, 8] na każdą z dwóch liczb pary, a cosinusy tylko [T, 8]. Każda głowa w każdym tekście dostaje te same kąty.',
      m: 'Starszy LayerNorm odejmuje od każdego wektora jego własną średnią: x − x.mean(dim=-1, keepdim=True). Średnia ma kształt [B, T, 1] i rozciąga się na wszystkie liczby wektora. RMSNorm tak samo dzieli przez jedną liczbę na wektor. Tu każdy wiersz dostaje liczby −1,5, −0,5, 0,5, 1,5: średnia wiersza to teraz 0.' })[w.nb] },
  { id: 'suma', t: 'sum, mean', gr: 'liczenie',
    war: [{ t: 'sum(dim=0)', dim: 0 }, { t: 'sum(dim=1)', dim: 1 }, { t: 'sum(dim=2)', dim: 2 }, { t: 'sum()', dim: null }, { t: 'mean(dim=-1, keepdim=True)', dim: 2, sr: true, keep: true }],
    we: () => [TX()],
    wy: ([x], w) => {
      if (w.dim == null) return [licz([], [], () => [x.d.reduce((a, b) => a + b, 0), x.d.map((_, i) => [0, i])], { nazwa: 'y', liczy: true })];
      const s = w.keep ? x.s.map((v, k) => (k === w.dim ? 1 : v)) : bez(x.s, w.dim), n = w.keep ? x.n.slice() : bez(x.n, w.dim);
      return [licz(s, n, ix => { const j = w.keep ? ix.slice() : wstaw(ix, w.dim, 0); const g = grupa(x.s, j, w.dim), sm = g.reduce((a, i) => a + x.d[i], 0); return [w.sr ? sm / g.length : sm, g.map(i => [0, i])]; }, { nazwa: 'y', liczy: true })];
    },
    kod: w => `y = x.${w.t}`,
    wz: (we, i, wy, w) => { const v = wy.z[i].map(([, j]) => lc(we[0].d[j])), dl = v.length > 8 ? `${v.slice(0, 4).join(' + ')} + … + ${v[v.length - 1]}` : v.join(' + '); return w.sr ? `(${dl}) / ${v.length} = ${lc(wy.d[i])}` : `${dl} = ${lc(wy.d[i])}`; },
    opis: w => (w.keep ? 'mean liczy średnią wzdłuż wymiaru. keepdim=True zostawia ten wymiar z długością 1, a nie usuwa go. Dzięki temu wynik [2, 3, 1] można od razu odjąć od x [2, 3, 4] (broadcasting).'
      : w.dim == null ? 'sum() bez dim dodaje wszystko i zostaje jedna liczba: tensor 0D o kształcie [ ].'
        : 'sum(dim=d) dodaje liczby wzdłuż wymiaru d i ten wymiar znika. Najedź na wynik: podświetlą się liczby, które się na niego złożyły. Najedź na liczbę z x: zobaczysz, do której sumy trafiła.'),
    gpt: () => 'RMSNorm liczy średnią kwadratów po ostatnim wymiarze, czyli po 32 liczbach każdego wektora: <code>x.pow(2).mean(dim=-1, keepdim=True)</code>. <code>F.cross_entropy</code> na koniec uśrednia straty 2048 pozycji do jednej liczby, od której startuje <code>loss.backward()</code>.' },
  { id: 'softmax', t: 'softmax', gr: 'liczenie',
    war: [{ t: 'dim=-1', dim: 2 }, { t: 'dim=1', dim: 1 }, { t: 'dim=0', dim: 0 }],
    we: () => [TS()],
    wy: ([x], w) => [licz(x.s, x.n, ix => { const g = grupa(x.s, ix, w.dim), p = smx(g.map(i => x.d[i])); return [p[ix[w.dim]], g.map(i => [0, i])]; }, { nazwa: 'y', liczy: true })],
    kod: w => `y = s.softmax(${w.t})`,
    wz: (we, i, wy) => { const g = wy.z[i].map(([, j]) => we[0].d[j]); return `exp(${lc(we[0].d[i])}) / (${g.map(v => `exp(${lc(v)})`).join(' + ')}) = ${lc(wy.d[i])}`; },
    opis: w => `softmax liczy się wzdłuż jednego wymiaru: w każdej grupie liczby zamieniają się na dodatnie i sumują do 1, a kształt zostaje. Najedź na wynik: podświetli się jego grupa. ${w.dim === 2 ? 'Tu grupą jest wiersz.' : 'Zły dim to częsty błąd: kształt wyniku jest dobry, ale sumuje się do 1 w złą stronę.'}`,
    gpt: () => 'W atencji <code>weights = scores.softmax(dim=-1)</code>: każdy wiersz (jedno pytanie) rozdziela 100% uwagi między klucze. W generate.py <code>F.softmax(logits, dim=-1)</code> zamienia 160 logitów na rozkład następnego tokenu.' },
  { id: 'argmax', t: 'argmax', gr: 'liczenie',
    war: [{ t: 'dim=-1', dim: 2 }, { t: 'dim=1', dim: 1 }],
    we: () => [TS()],
    wy: ([x], w) => [licz(bez(x.s, w.dim), bez(x.n, w.dim), ix => { const g = grupa(x.s, wstaw(ix, w.dim, 0), w.dim), v = g.map(i => x.d[i]), m = v.indexOf(Math.max(...v)); return [m, [[0, g[m]]]]; }, { nazwa: 'y', liczy: true })],
    kod: w => `y = s.argmax(${w.t})`,
    wz: (we, i, wy) => `największa liczba w grupie to ${lc(we[0].d[wy.z[i][0][1]])}, stoi na miejscu ${wy.d[i]}`,
    opis: () => 'argmax zwraca numer największej liczby w każdej grupie, a nie samą liczbę. Wymiar znika, a wynik to liczby całkowite (indeksy). Najedź na wynik: podświetli się zwycięzca.',
    gpt: () => 'Przy temperaturze 0 <code>torch.argmax(logits[0, -1])</code> w generate.py wybiera numer najbardziej prawdopodobnego tokenu. Ten numer to id następnego tokenu.' },
  { id: 'maska', t: 'masked_fill', gr: 'liczenie',
    war: [{ t: 'masked_fill', sm: false }, { t: 'potem softmax(dim=-1)', sm: true }],
    we: () => [TS(), tP([3, 3], ['T', 'T'], ix => (ix[1] <= ix[0] ? 1 : 0), { nazwa: 'maska', kl: 'wm' })],
    wy: ([x, m], w) => {
      const zm = licz(x.s, x.n, ix => { const i = zInd(ix, x.s), j = zInd(ix.slice(1), m.s); return m.d[j] ? [x.d[i], [[0, i], [1, j]]] : [-Infinity, [[1, j]]]; }, { nazwa: 'y', liczy: true });
      if (!w.sm) return [zm];
      return [zm, licz(x.s, x.n, ix => { const g = grupa(x.s, ix, 2), p = smx(g.map(i => zm.d[i])); return [p[ix[2]], g.map(i => [0, i])]; }, { nazwa: 'y.softmax(-1)', liczy: true })];
    },
    kod: w => `y = s.masked_fill(~maska, float("-inf"))${w.sm ? '\nw = y.softmax(dim=-1)' : ''}`,
    wz: (we, i, wy) => (wy.d[i] === -Infinity ? 'maska = 0: to przyszłość, wpisujemy −∞' : wy.z[i].length === 2 && wy.nazwa === 'y' ? `maska = 1: zostaje ${lc(wy.d[i])}` : `po softmaksie wiersza: ${lc(wy.d[i])}`),
    opis: w => `masked_fill wpisuje podaną liczbę wszędzie tam, gdzie warunek jest prawdziwy. Maska [3, 3] rozciąga się na obie głowy (broadcasting). 1 znaczy „widać”, 0 to przyszłość.${w.sm ? ' Po softmaksie −∞ daje dokładnie 0: token nie widzi tokenów, które przyjdą po nim.' : ''}`,
    gpt: () => 'W model.py (funkcja attention_by_hand): <code>maska = torch.ones(Tq, Tk, dtype=torch.bool).tril()</code> i <code>scores.masked_fill(~maska, float("-inf"))</code>. tril() zostawia dolny trójkąt.' },
  { id: 'matmul', t: 'x @ w', gr: 'liczenie',
    war: [{ t: 'x @ w, w: [4, 2]', xt: false }, { t: 'x @ x.transpose(1, 2)', xt: true }],
    we: w => (w.xt ? [TX()] : [TX(), tP([4, 2], ['C', 'N'], (ix, i) => [1, 0, 0, 1, 1, -1, 0, 2][i], { nazwa: 'w', kl: 'wb' })]),
    wy: ([x, ww], w) => {
      if (w.xt) return [licz([2, 3, 3], ['B', 'T', 'T'], ([b, t, u]) => { const zr = [], wz = [...Array(4).keys()]; let s = 0; wz.forEach(c => { const i = zInd([b, t, c], x.s), j = zInd([b, u, c], x.s); s += x.d[i] * x.d[j]; zr.push([0, i]); }); wz.forEach(c => zr.push([0, zInd([b, u, c], x.s)])); return [s, zr]; }, { nazwa: 'y', liczy: true })];
      return [licz([2, 3, 2], ['B', 'T', 'N'], ([b, t, n]) => { const zr = []; let s = 0; for (let c = 0; c < 4; c++) { s += x.d[zInd([b, t, c], x.s)] * ww.d[c * 2 + n]; zr.push([0, zInd([b, t, c], x.s)]); } for (let c = 0; c < 4; c++) zr.push([1, c * 2 + n]); return [s, zr]; }, { nazwa: 'y', liczy: true })];
    },
    kod: w => `y = ${w.t.split(',')[0]}`,
    wz: (we, i, wy, w) => { const z = wy.z[i], h = z.length / 2, a = z.slice(0, h).map(([t, j]) => we[t].d[j]), b = z.slice(h).map(([t, j]) => we[t].d[j]); return `${a.map((v, q) => `${lc(v)}·${lp(b[q])}`).join(' + ')} = ${lc(wy.d[i])}`; },
    opis: w => (w.xt ? 'x @ x.transpose(1, 2) to układ Q · Kᵀ: każdy wiersz z każdym wierszem tej samej płyty. Wynik [2, 3, 3] to tabela T × T dla każdej płyty.'
      : 'Mnożenie macierzy liczy się na każdej płycie B osobno. Komórka wyniku to iloczyn skalarny wiersza x i kolumny w (najedź, żeby zobaczyć). Macierz w nie ma wymiaru B, więc ta sama w służy obu płytom.'),
    gpt: w => (w.xt ? '<code>scores = q @ k.transpose(-2, -1) / math.sqrt(d)</code>: [B, H, T, 16] @ [B, H, 16, T] → [B, H, T, T].'
      : 'Każda warstwa liniowa, np. <code>self.W1(x)</code>: [B, T, 32] @ [32, 64] → [B, T, 64]. ' + nizej(['matmul'], 'Kształty mnożenia')) },
];

// ---------- rysowanie tensora: kostki 3D i płaskie płyty z liczbami ----------
const KOL_WYM = { B: 'zl', H: 'zl', T: 'pf', C: 'dc', D: 'dc', N: 'tr', 1: 'sz' };
const wymKl = n => 'w-' + (KOL_WYM[n] || 'tr');
const kszT = t => (t.s.length ? `[${t.s.map((v, k) => `<b class="${wymKl(t.n[k])}">${esc(t.n[k])}</b>=${v}`).join(', ')}]` : '[ ] jedna liczba');
function stylKom(we, t, i) {
  if (t.z) {
    const z = t.z[i];
    if (z.length === 1 && !t.liczy) return stylKom(we, we[z[0][0]], z[0][1]);
    return { kl: 'liczona' };
  }
  if (t.tecza) return { kl: 'tk', st: `--k:${t.kol ? t.kol(i) : i}` };
  return { kl: t.kl || 'liczona' };
}
const atrKom = (t, gdzie, nr, i) => (gdzie === 'we' ? `data-t="${nr}" data-i="${i}"` : `data-o="${nr}" data-i="${i}" data-z="${t.z[i].map(([a, b]) => a + ':' + b).join(' ')}"`);

function kostki(t, gdzie, nr, we) {
  const s = t.s.slice();
  while (s.length < 3) s.unshift(1);
  const [Z, Yn, Xn] = s, u = Math.max(6, Math.min(20, 170 / (Xn + Z * 0.55), 120 / (Yn + Z * 0.55))), dz = u * 0.55;
  const W_ = Xn * u + Z * dz + 4, H_ = Yn * u + Z * dz + 4;
  const pt = (x, y, z) => `${(2 + x * u + z * dz).toFixed(1)},${(2 + Z * dz + y * u - z * dz).toFixed(1)}`;
  let g = '';
  for (let z = Z - 1; z >= 0; z--) for (let y = Yn - 1; y >= 0; y--) for (let x = 0; x < Xn; x++) {
    const i = (z * Yn + y) * Xn + x, st = stylKom(we, t, i);
    g += `<g class="kb ${st.kl}${t.duch ? ' duch' : ''}" ${atrKom(t, gdzie, nr, i)}${st.st ? ` style="${st.st}"` : ''}>
      <polygon points="${pt(x, y, z)} ${pt(x, y, z + 1)} ${pt(x + 1, y, z + 1)} ${pt(x + 1, y, z)}" class="g"/>
      <polygon points="${pt(x + 1, y, z)} ${pt(x + 1, y, z + 1)} ${pt(x + 1, y + 1, z + 1)} ${pt(x + 1, y + 1, z)}" class="p"/>
      <polygon points="${pt(x, y, z)} ${pt(x + 1, y, z)} ${pt(x + 1, y + 1, z)} ${pt(x, y + 1, z)}" class="f"/></g>`;
  }
  return `<svg viewBox="0 0 ${W_.toFixed(0)} ${H_.toFixed(0)}" width="${W_.toFixed(0)}" height="${H_.toFixed(0)}" class="kostka" aria-hidden="true">${g}</svg>`;
}
function plaskie(t, gdzie, nr, we) {
  const s = t.s, r = s.length;
  const kom = i => { const st = stylKom(we, t, i); return `<span class="tc ${st.kl}${t.duch ? ' duch' : ''}" ${atrKom(t, gdzie, nr, i)}${st.st ? ` style="${st.st}"` : ''}>${lc(t.d[i])}</span>`; };
  const plyta = (od, R_, K_, nap) => `<div class="tn-pl">${nap ? `<p class="tn-pn">${nap}</p>` : ''}<div class="tn-g" style="grid-template-columns:repeat(${K_}, auto)">${Array.from({ length: R_ * K_ }, (_, q) => kom(od + q)).join('')}</div></div>`;
  if (r === 0) return plyta(0, 1, 1);
  if (r === 1) return plyta(0, 1, s[0]);
  if (r === 2) return plyta(0, s[0], s[1]);
  return Array.from({ length: s[0] }, (_, p) => plyta(p * s[1] * s[2], s[1], s[2], `${esc(t.nazwa.split(' ')[0])}[${p}]`)).join('');
}
function tensorHtml(t, gdzie, nr, we) {
  const os = t.s.length >= 2 ? `<p class="tn-osie">${t.s.length === 3 ? `płyty: <b class="${wymKl(t.n[0])}">${esc(t.n[0])}</b>, ` : ''}wiersze: <b class="${wymKl(t.n[t.s.length - 2])}">${esc(t.n[t.s.length - 2])}</b>, kolumny: <b class="${wymKl(t.n[t.s.length - 1])}">${esc(t.n[t.s.length - 1])}</b></p>` : '';
  return `<div class="tn${t.duch ? ' tn-duch' : ''}"><p class="tn-nag"><code>${esc(t.nazwa)}</code> <span class="ksz">${kszT(t)}</span>${t.duch ? ' <span class="mala">wirtualnie, bez kopiowania</span>' : ''}</p>
    <div class="tn-cialo">${kostki(t, gdzie, nr, we)}<div class="tn-plaskie">${plaskie(t, gdzie, nr, we)}</div></div>${os}</div>`;
}
function pasekPamieci(t, we) {
  return `<div class="tn-pasek" aria-hidden="true">${t.d.map((_, i) => { const st = stylKom(we, t, i); return `<i class="${st.kl}"${st.st ? ` style="${st.st}"` : ''}></i>`; }).join('')}</div>`;
}
function tOp() {
  const op = T_OPS.find(o => o.id === P.toOp) || T_OPS[0], w = op.war[Math.min(P.toWar, op.war.length - 1)];
  const we = op.we(w), wy = op.wy(we, w);
  return { op, w, we, wy };
}

strona({
  id: 'tensorop', t: 'Operacje na tensorach', g: 'podstawy', rodzic: 'podstawy', za: 'tensor',
  r() {
    const { op, w, we, wy } = tOp();
    const przyc = gr => T_OPS.filter(o => o.gr === gr).map(o => `<button class="mini${o.id === op.id ? ' akt' : ''}" data-top="${o.id}">${esc(o.t)}</button>`).join('');
    const pasek = op.gr === 'ksztalt' ? `<h3>Kolejność czytania wyniku</h3>
      <p class="mala">Komórki wyniku wiersz po wierszu, w kolorach liczb z wejścia. Tęcza bez przerw znaczy, że liczby leżą w pamięci po kolei, tak jak w x.</p>
      ${[...we, ...wy].map(t => `<p class="tn-pasek-n"><code>${esc(t.nazwa)}</code>${t.z ? '' : ', wejście'}</p>${pasekPamieci(t, we)}`).join('')}` : '';
    const sciaga = T_OPS.map(o => { const w0 = o.war[0], e = o.we(w0), y = o.wy(e, w0); const ost = y[y.length - 1];
      return `<tr><td><a href="#tensorop" data-top="${o.id}">${esc(o.t)}</a></td><td><code>${esc(o.kod(w0).split('\n')[0])}</code></td><td><code>[${e[0].s.join(', ')}] → ${y.length > 1 && !y[0].duch && o.id !== 'maska' ? `${y.length} × ` : ''}[${ost.s.join(', ')}]</code></td><td>${o.gr === 'ksztalt' ? 'te same, przestawione' : 'nowe'}</td></tr>`; }).join('');
    return `<h1>Operacje na tensorach</h1>
    <p class="lead">Kod modelu to w większości przestawianie tensorów i liczenie na nich. Tu każda operacja działa na małym tensorze, żeby było widać, dokąd trafia każda liczba.</p>
    <p>Tensor x ma kształt [2, 3, 4]: 2 płyty, w każdej 3 wiersze po 4 liczby, razem liczby od 0 do 23. Po lewej jest bryła z kostek, po prawej te same płyty rozłożone obok siebie. Kolor komórki zależy od jej liczby, więc po przestawieniu łatwo ją znaleźć. <b>Najedź na komórkę wyniku</b> (albo jej dotknij): podświetlą się liczby, z których powstała. Najedź na liczbę z wejścia: zobaczysz, dokąd trafiła.</p>
    <div class="tn-wybor"><span>Przestawianie, liczby się nie zmieniają:</span><div class="przelaczniki">${przyc('ksztalt')}</div>
      <span>Liczenie, powstają nowe liczby:</span><div class="przelaczniki">${przyc('liczenie')}</div></div>
    ${op.war.length > 1 ? `<div class="przelaczniki"><span>wariant:</span>${op.war.map((x, i) => `<button class="mini mono${x === w ? ' akt' : ''}" data-twar="${i}">${esc(x.t)}</button>`).join('')}</div>` : ''}
    <pre class="kod-wycinek">${esc(op.kod(w))}</pre>
    <p class="tn-przejscie">${we.map(t => `<span class="ksz">${kszT(t)}</span>`).join(' i ')} → ${wy.filter(t => !t.duch).map(t => `<span class="ksz">${kszT(t)}</span>`).join(' i ')}</p>
    <div class="tn-scena">
      <div class="tn-we">${we.map((t, i) => tensorHtml(t, 'we', i, we)).join('')}</div>
      <p class="tn-strz">↓ <code>${esc(op.kod(w).split('\n')[0])}</code></p>
      <div class="tn-wy">${wy.map((t, i) => tensorHtml(t, 'wy', i, we)).join('')}</div>
      <p class="wzor tn-info" aria-live="polite">Najedź na komórkę wyniku, a tu pojawi się, jak powstała.</p>
    </div>
    <p>${op.opis(w)}</p>
    <p class="mala"><b>W MiniGPT.</b> ${op.gpt(w)}</p>
    ${pasek}
    <h2>Ściąga: co operacja robi z kształtem</h2>
    <div class="scroll"><table class="sciaga"><thead><tr><th>operacja</th><th>przykład</th><th>kształt</th><th>liczby</th></tr></thead><tbody>${sciaga}</tbody></table></div>
    <p>Dwie zasady wystarczą do czytania większości kodu: <b>numer w nawiasie, sum, mean i argmax usuwają wymiar</b> (chyba że keepdim=True), a <b>działania komórka po komórce nie zmieniają kształtu</b>, o ile broadcasting może kształty dopasować od prawej.</p>
    ${nizej(['funkcje', 'tensor', 'matmul', 'wektory', 'softmax'])}`;
  },
  po(el) {
    el.querySelectorAll('[data-top]').forEach(b => b.onclick = e => { e.preventDefault(); P.toOp = b.dataset.top; P.toWar = 0; odswiez(); if (b.tagName === 'A') el.querySelector('.tn-wybor').scrollIntoView({ block: 'center' }); });
    el.querySelectorAll('[data-twar]').forEach(b => b.onclick = () => { P.toWar = +b.dataset.twar; odswiez(); });
    const sc = el.querySelector('.tn-scena'), info = el.querySelector('.tn-info');
    if (!sc) return;
    const { op, w, we, wy } = tOp();
    const czysc = () => sc.querySelectorAll('.zr,.cel').forEach(e => e.classList.remove('zr', 'cel'));
    const pokaz = e => {
      const c = e.target.closest('[data-i]');
      if (!c || !sc.contains(c)) return;
      czysc();
      const i = +c.dataset.i;
      if (c.dataset.o != null) {
        const o = +c.dataset.o, t = wy[o];
        sc.querySelectorAll(`[data-o="${o}"][data-i="${i}"]`).forEach(x => x.classList.add('cel'));
        c.dataset.z.split(' ').forEach(k => { const [a, b] = k.split(':'); sc.querySelectorAll(`[data-t="${a}"][data-i="${b}"]`).forEach(x => x.classList.add('zr')); });
        wy.forEach((u, k) => { if (u.duch && k !== o) sc.querySelectorAll(`[data-o="${k}"][data-i="${i}"]`).forEach(x => x.classList.add('zr')); });
        const z = t.z[i], zr = z.length === 1 ? ` = ${indStr(we[z[0][0]].nazwa, naInd(z[0][1], we[z[0][0]].s))}` : '';
        info.innerHTML = `${indStr(esc(t.nazwa.split(' ')[0]), naInd(i, t.s))}${zr}${op.wz ? ':  ' + op.wz(we, i, t, w) : ` = ${lc(t.d[i])}`}`;
      } else {
        const a = +c.dataset.t, t = we[a];
        sc.querySelectorAll(`[data-t="${a}"][data-i="${i}"]`).forEach(x => x.classList.add('cel'));
        const ile = sc.querySelectorAll(`.tn-plaskie [data-z~="${a}:${i}"]`);
        sc.querySelectorAll(`[data-z~="${a}:${i}"]`).forEach(x => x.classList.add('zr'));
        info.innerHTML = `${indStr(esc(t.nazwa), naInd(i, t.s))} = ${lc(t.d[i])}: ${ile.length ? `trafia do ${odm(ile.length, 'komórki', 'komórek', 'komórek')} wyniku` : 'nie trafia do wyniku'}`;
      }
    };
    sc.onmouseover = pokaz;
    sc.onclick = pokaz;
    sc.onmouseleave = czysc;
  },
});

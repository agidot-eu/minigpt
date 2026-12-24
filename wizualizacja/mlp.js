// mlp.js - strona MLP: przepływ przez sieć, rysunek sieci 32 → 128 → 32, jeden neuron od środka,
// na co reagują neurony (na tekście jak z treningu) i funkcja składana z wygiętych kawałków.
'use strict';

// ---------- tekst jak w mini_llm/tekst.py: te same listy słów i ten sam przepis na historię ----------
const TXT = {
  osoby: ['Ala', 'Ola', 'Ela', 'Zosia', 'Tomek', 'Kuba', 'Janek', 'Bartek'],
  zwierzeta: [['kot', 'kota'], ['pies', 'psa'], ['koń', 'konia'], ['lis', 'lisa'], ['jeż', 'jeża'], ['ptak', 'ptaka']],
  miejsca: ['w kuchni', 'w ogrodzie', 'na łące', 'w lesie', 'na dachu', 'pod stołem', 'przy oknie', 'w domu'],
  czynnosci: ['śpi', 'je', 'siedzi', 'leży', 'czeka', 'bawi się'],
  zajecia: ['czyta książkę', 'pije mleko', 'je jabłko', 'rysuje dom', 'śpiewa piosenkę', 'pisze list'],
  cele: ['do szkoły', 'do sklepu', 'do lasu', 'do parku', 'nad rzekę'],
  pogoda: ['Dziś jest ciepło.', 'Pada deszcz.', 'Świeci słońce.', 'Wieje wiatr.', 'Jest zimno.'],
};
function korpusHistorii(n = 36, seed = 7) {
  const r = mulberry32(seed), los = a => a[Math.floor(r() * a.length)], duza = s => s[0].toUpperCase() + s.slice(1);
  const historia = () => {
    const o = los(TXT.osoby), o2 = los(TXT.osoby.filter(x => x !== o)), [zw, zwB] = los(TXT.zwierzeta), m = los(TXT.miejsca), za = los(TXT.zajecia), z = [];
    if (r() < 0.4) z.push(los(TXT.pogoda));
    z.push(`${o} ma ${zwB}.`, `${duza(zw)} ${los(TXT.czynnosci)} ${m}.`);
    const robi = r() < 0.6;
    if (robi) z.push(`${o} ${za}.`);
    if (r() < 0.4) z.push(`${o} i ${o2} idą ${los(TXT.cele)}.`);
    z.push(`Gdzie jest ${zw}? ${duza(zw)} jest ${m}.`);
    if (robi && r() < 0.7) z.push(`Co robi ${o}? ${o} ${za}.`);
    return z.join(' ');
  };
  return Array.from({ length: n }, historia).join('\n') + '\n';
}

// Aktywacje neuronów MLP na całym tekście (liczone raz): okna po 64 tokeny, oba bloki.
let MLP_K = null;
function mlpKorpus() {
  if (MLP_K) return MLP_K;
  const ids = koduj(korpusHistorii()), okna = [], N = 4 * C;
  for (let s = 0; s + BLOK <= ids.length; s += BLOK) okna.push(ids.slice(s, s + BLOK));
  const akt = okna.map(w => { const R = forward(w, null, 0); return [0, 1].map(l => R[`blocks.${l}.mlp.act`].d); });
  // jak wybiórczy jest neuron: najmocniejsze zapalenie minus średnia
  const wyb = [0, 1].map(l => {
    const sr = new Float64Array(N), mx = new Float64Array(N).fill(-Infinity);
    let n = 0;
    akt.forEach(a => { const A = a[l]; for (let t = 0; t < BLOK; t++) { n++; for (let j = 0; j < N; j++) { const v = A[t * N + j]; sr[j] += v; if (v > mx[j]) mx[j] = v; } } });
    return Array.from({ length: N }, (_, j) => [j, mx[j] - sr[j] / n]).sort((a, b) => b[1] - a[1]);
  });
  return (MLP_K = { okna, akt, wyb, tokenow: okna.length * BLOK });
}
// miejsca w tekście, gdzie neuron j bloku l zapala się najmocniej (bez powtórek tego samego kontekstu)
function kontekstyNeuronu(l, j, k = 8) {
  const { okna, akt } = mlpKorpus(), N = 4 * C, lista = [];
  okna.forEach((w, o) => { for (let t = 0; t < w.length; t++) lista.push([o, t, akt[o][l][t * N + j]]); });
  lista.sort((a, b) => b[2] - a[2]);
  const byly = new Set(), wyn = [];
  for (const [o, t, v] of lista) {
    const prz = okna[o].slice(Math.max(0, t - 5), t), klucz = prz.join(',') + '|' + okna[o][t];
    if (byly.has(klucz)) continue;
    byly.add(klucz);
    wyn.push({ prz, tok: okna[o][t], v });
    if (wyn.length >= k) break;
  }
  return wyn;
}
// Na które tokeny neuron „głosuje”: kierunek, który dopisuje do wektora (kolumna proj, razy wagi ln_f),
// porównany z embeddingiem każdego tokenu. Przybliżenie: pomija dalsze warstwy i normalizację.
function glosNeuronu(l, j, k = 6) {
  const P_ = W[`blocks.${l}.mlp.proj.weight`], g = W['ln_f.weight'], E = W['tok_emb.weight'], N = 4 * C;
  const kier = Array.from({ length: C }, (_, c) => P_.d[c * N + j] * g.d[c]);
  return topk(VOC.map((_, v) => kier.reduce((s, x, c) => s + x * E.d[v * C + c], 0)), k);
}

// ---------- rysunek sieci: wejście 32, neurony 128, wyjście 32; połączenia jednego neuronu ----------
function rysSiec(xIn, act, wyj, l, j) {
  const N = 4 * C, L = 20, Pr = 740, yI = 56, yH = 206, yO = 356, H0 = 392;
  const px = (k, n) => L + (k + 0.5) * (Pr - L) / n;
  const fcW = W[`blocks.${l}.mlp.fc.weight`], prW = W[`blocks.${l}.mlp.proj.weight`];
  const wIn = Array.from({ length: C }, (_, k) => fcW.d[j * C + k]), wOut = Array.from({ length: C }, (_, c) => prW.d[c * N + j]);
  const mIn = Math.max(...wIn.map(Math.abs)), mOut = Math.max(...wOut.map(Math.abs));
  const mx = Math.max(1e-9, ...Array.from(xIn, Math.abs)), mw = Math.max(1e-9, ...Array.from(wyj, Math.abs)), ma = Math.max(1e-9, ...Array.from(act));
  const znak = v => (v >= 0 ? 'pos' : 'neg');
  const linia = (x1, y1, x2, y2, w, m) => `<line x1="${x1.toFixed(1)}" y1="${y1}" x2="${x2.toFixed(1)}" y2="${y2}" class="ms-l ${znak(w)}" style="stroke-width:${(0.4 + 2.6 * Math.abs(w) / m).toFixed(2)};stroke-opacity:${(0.12 + 0.78 * Math.abs(w) / m).toFixed(2)}"/>`;
  const kolko = (x, y, v, m, opis) => `<circle cx="${x.toFixed(1)}" cy="${y}" r="7.5" class="ms-k ${znak(v)}" style="fill-opacity:${(Math.abs(v) / m).toFixed(2)}"><title>${opis}: ${fx(v, 3)}</title></circle>`;
  const hx = px(j, N), bw = (Pr - L) / N;
  let s = '';
  wIn.forEach((w, k) => { s += linia(px(k, C), yI + 9, hx, yH - 17, w, mIn); });
  wOut.forEach((w, c) => { s += linia(hx, yH + 17, px(c, C), yO - 9, w, mOut); });
  Array.from(xIn).forEach((v, k) => { s += kolko(px(k, C), yI, v, mx, `wejście ${k}`); });
  Array.from(wyj).forEach((v, c) => { s += kolko(px(c, C), yO, v, mw, `wyjście ${c}`); });
  Array.from(act).forEach((a, n) => {
    const w = n === j;
    s += `<rect x="${(L + n * bw + 0.4).toFixed(1)}" y="${yH - (w ? 17 : 11)}" width="${(bw - 0.8).toFixed(2)}" height="${w ? 34 : 22}" class="ms-n${w ? ' wyb' : ''}${a < 0 ? ' neg' : ''}" style="fill-opacity:${(0.07 + 0.93 * Math.max(0, a) / ma).toFixed(2)}" data-neuron="${n}"><title>neuron ${n}: ${fx(a, 3)} po GELU</title></rect>`;
  });
  const et = (x, y, t, kl = '', a = 'start') => `<text x="${x}" y="${y}" text-anchor="${a}" class="ms-t ${kl}">${t}</text>`;
  s += et(L, yI - 18, `wejście: ${C} liczby wektora tokenu (po LayerNorm 2)`);
  s += et(L, yH - 26, `${N} neuronów po GELU (kliknij któryś)`);
  s += et(Math.min(Pr - 4, Math.max(L + 4, hx)), yH + 36, `neuron ${j}`, 'wyb', hx < 80 ? 'start' : hx > 680 ? 'end' : 'middle');
  s += et(L, yO + 30, `wyjście: ${C} liczby, poprawka dodawana do wektora tokenu`);
  return `<div class="scroll"><svg viewBox="0 0 760 ${H0}" class="ms-svg" role="img" aria-label="Sieć MLP: ${C} wejść, ${N} neuronów, ${C} wyjść; połączenia neuronu ${j}">${s}</svg></div>`;
}

// ---------- funkcja z kawałków: 1 wejście, n neuronów z GELU, 1 wyjście ----------
const MLP_FUN = {
  garb: ['garb', x => 2 * Math.exp(-x * x)],
  fala: ['fala', x => Math.sin(1.6 * x)],
  v: ['litera V', x => 0.7 * Math.abs(x) - 1],
  schodek: ['schodek', x => (x > 0.5 ? 1.5 : -0.5)],
};
function rozwiaz(A, b) {   // eliminacja Gaussa z wyborem elementu głównego
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    [M[k], M[p]] = [M[p], M[k]];
    for (let i = k + 1; i < n; i++) { const f = M[i][k] / M[k][k]; for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j]; }
  }
  const x = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
  return x;
}
// Neuron j: GELU(s_j · (x − c_j)), zgięcia w równych odstępach, na przemian w prawo i w lewo.
// Wagi wyjściowe dobrane metodą najmniejszych kwadratów.
function dopasuj(f, n) {
  const xs = Array.from({ length: 161 }, (_, i) => -4 + i * 0.05);
  const c = n === 1 ? [0] : Array.from({ length: n }, (_, j) => -3.5 + 7 * j / (n - 1)), s = c.map((_, j) => (j % 2 ? -2 : 2));
  const fi = x => [1, ...c.map((cj, j) => gelu(s[j] * (x - cj)))];
  const m = n + 1, A = Array.from({ length: m }, () => Array(m).fill(0)), b = Array(m).fill(0);
  xs.forEach(x => { const p = fi(x), y = f(x); for (let a = 0; a < m; a++) { b[a] += p[a] * y; for (let q = 0; q < m; q++) A[a][q] += p[a] * p[q]; } });
  for (let a = 1; a < m; a++) A[a][a] += 1e-3;
  const v = rozwiaz(A, b), wy = x => fi(x).reduce((t, p, k) => t + p * v[k], 0);
  const blad = Math.sqrt(xs.reduce((t, x) => t + (wy(x) - f(x)) ** 2, 0) / xs.length);
  return { xs, c, s, v, fi, wy, blad };
}

strona({
  id: 'mlp', t: 'MLP', g: 'model', rodzic: 'blok', za: 'atencja',
  r() {
    const d = dane(), R = d.R, i = d.wybr, l = S.warstwa, p = `blocks.${l}.mlp.`, N = 4 * C;
    const fc = wiersz(R[p + 'fc'], i), act = wiersz(R[p + 'act'], i);
    const top = topk(act, 8);
    const j = S.neuron && S.neuron[0] === l && S.neuron[1] < N ? S.neuron[1] : top[0][0];
    const krzywa = Array.from({ length: 81 }, (_, k) => { const x = -4 + k * 0.1; return [x, gelu(x)]; });
    const pkt = Array.from(fc, (x, k) => [x, act[k]]);
    const tok = `<span class="chip zazn">${esc(tt(d.wiersze[i]))}</span>`;
    const klik = n => ` data-neuron="${n}" role="button" tabindex="0" title="pokaż neuron ${n}"`;
    return `
    ${pasek()}
    <h1>MLP: każdy token myśli osobno</h1>
    <p class="lead">Po atencji token wie już coś o innych tokenach. MLP to mała sieć neuronowa, która ten wektor przetwarza: ${C} liczb → ${N} neuronów → funkcja GELU → ${C} liczb.
    Nie patrzy na inne tokeny. Ma ${tysiace(C * N * 2 + 5 * C)} wag, dwie trzecie całego bloku.</p>
    ${intuicja(`Jak zbiór ${N} detektorów: każdy neuron sprawdza, czy wektor tokenu pasuje do jego wzorca, i jeśli tak, dopisuje do wektora swoją poprawkę.`)}
    <div class="przelaczniki"><span>Blok:</span>${[0, 1].map(x => `<button class="mini${x === l ? ' akt' : ''}" data-warstwa="${x}">${x}</button>`).join('')}</div>
    <div class="paski">
      <div><span>wejście (po LayerNorm 2), ${C}</span>${mapa(wektor(R, `blocks.${l}.ln2`, i), { kom: 18 })}</div>
      <div><span>fc: × macierz ${N}×${C} + bias, ${N}</span>${mapa(ten([1, N], fc), { kom: 6 })}</div>
      <div><span>GELU, ${N}</span>${mapa(ten([1, N], act), { kom: 6 })}</div>
      <div><span>proj: × macierz ${C}×${N} + bias, ${C}</span>${mapa(wektor(R, p + 'proj', i), { kom: 18 })}</div>
    </div>
    <div class="dwie">
      <div><h3>GELU i ${N} neuronów tokenu ${tok}</h3>
        ${wykres([{ p: krzywa, kl: 'l-ink' }, { p: pkt, kl: 'l-pkt', krop: true, r: 2.5, bez: true }], { h: 220, ymin: -0.5, ymax: 4, xmin: -4, xmax: 4, fx: x => fx(x, 0) })}
        <p class="mala">Linia to GELU(x). Kropki to neurony: oś x to wartość po <code>fc</code>, oś y po GELU. Ujemne prawie gasną, dodatnie przechodzą.</p></div>
      <div><h3>Najbardziej aktywne neurony</h3>${slupki(top.map(([n, v]) => ({ e: 'neuron ' + n, v, t: fx(v), attr: klik(n), kl: n === j ? 'wyb' : '' })))}
        <p class="mala">Kliknij neuron, żeby obejrzeć go niżej. Neurony MLP często reagują na konkretne wzorce, np. „po tym tokenie powinna być nazwa miejsca”. Uważa się, że w dużych modelach tu siedzi duża część wiedzy o świecie.</p></div>
    </div>
    ${this.siec(R, i, l, j, act, tok)}
    ${this.neuron(R, i, l, j, act, tok, klik)}
    ${this.reaguje(l, j)}
    ${this.kawalki()}
    <section><h2>MLP w trzech trybach</h2>
    ${trzyTryby({
      tr: `<p>${ksz([['B', 32], ['T', 64], ['C', C]])} → ${ksz([['B', 32], ['T', 64], ['4C', N]])} → z powrotem. Mnożenie macierz × macierz, 2048 wektorów naraz.</p>`,
      pf: `<p>${ksz([['T', KROKI[0].wej.length], ['C', C]])} → ${ksz([['T', KROKI[0].wej.length], ['4C', N]])}. Też macierz × macierz: GPU jest dobrze wykorzystane.</p>`,
      dc: `<p>Jeden wektor: macierz × wektor. Żeby policzyć ${N * C * 2} mnożeń, trzeba przeczytać z pamięci wszystkie wagi. W dużych modelach to czytanie, a nie liczenie, ogranicza szybkość decode.</p>`,
    }, d.tryb)}
    ${nizej(['siecwiel', 'neuron', 'aktywacja', 'matmul'])}</section>`;
  },

  siec(R, i, l, j, act, tok) {
    const N = 4 * C;
    return `<h2>Sieć jako rysunek: ${C} → ${N} → ${C}</h2>
    <p>Kółka u góry to ${C} liczby wektora tokenu ${tok}, paski w środku to ${N} neuronów, kółka na dole to ${C} liczby wyjścia. Czerwone kółko to liczba dodatnia, niebieskie ujemna, a im mocniejszy kolor, tym większa. Im wyraźniejszy pasek neuronu, tym mocniej neuron się zapalił, a żółty to neuron wybrany.
    Linie to połączenia jednego neuronu: ${C} wag na wejściu (wiersz macierzy <code>fc</code>) i ${C} na wyjściu (kolumna macierzy <code>proj</code>). Grubość linii to wielkość wagi, kolor to znak.</p>
    ${rysSiec(wiersz(R[`blocks.${l}.ln2`], i), act, wiersz(R[`blocks.${l}.mlp.proj`], i), l, j)}
    <p class="mala">Wszystkich połączeń jest ${C}·${N} + ${N}·${C} = ${tysiace(2 * C * N)}. Rysunek pokazuje tylko połączenia jednego neuronu, bo wszystkie razem dałyby jednolitą plamę.</p>`;
  },

  neuron(R, i, l, j, act, tok, klik) {
    const N = 4 * C, p = `blocks.${l}.mlp.`, fcW = W[p + 'fc.weight'], fcB = W[p + 'fc.bias'], prW = W[p + 'proj.weight'], prB = W[p + 'proj.bias'];
    const x = Array.from(wiersz(R[`blocks.${l}.ln2`], i)), w = Array.from(fcW.d.subarray(j * C, (j + 1) * C)), il = x.map((v, k) => v * w[k]);
    const suma = il.reduce((a, b) => a + b, 0), z = suma + fcB.d[j], a = gelu(z);
    const wOut = Array.from({ length: C }, (_, c) => prW.d[c * N + j]), pop = wOut.map(v => a * v);
    // sprawdzenie: suma poprawek wszystkich neuronów + bias = wyjście MLP z modelu
    const wyj = wiersz(R[p + 'proj'], i);
    let roz = 0;
    for (let c = 0; c < C; c++) { let s = prB.d[c]; for (let n = 0; n < N; n++) s += act[n] * prW.d[c * N + n]; roz = Math.max(roz, Math.abs(s - wyj[c])); }
    const wklad = Array.from({ length: N }, (_, n) => { let s = 0; for (let c = 0; c < C; c++) s += (act[n] * prW.d[c * N + n]) ** 2; return [n, Math.sqrt(s)]; }).sort((u, v) => v[1] - u[1]).slice(0, 8);
    const etA = ['wejście x', `wagi neuronu ${j}`, 'x ⊙ wagi'], etB = [`wagi wyjściowe ${j}`, `${fx(a, 2)} × wagi`];
    const stan = a > 0.5 ? 'Neuron się zapalił: wejście pasuje do jego wzorca, więc dopisuje wyraźną poprawkę.'
      : a > 0.05 ? 'Neuron zapalił się słabo: dopisuje małą poprawkę.'
        : 'Neuron prawie milczy: z jest ujemne, więc GELU daje prawie zero i poprawka tego neuronu jest bliska zeru.';
    return `<h2>Neuron ${j} od środka (blok ${l}, token ${tok})</h2>
    <p>Neuron liczy iloczyn skalarny wejścia ze swoimi ${C} wagami, dodaje bias i przepuszcza wynik przez GELU. To jedna liczba a. Potem mnoży swoje ${C} wagi wyjściowe przez a i dopisuje je do wektora tokenu.</p>
    ${mapa(ten([3, C], Float32Array.from([...x, ...w, ...il])), { w: etA, opis: (r, c, v) => `${etA[r]}, liczba ${c}<b>${fx(v, 3)}</b>` })}
    <p class="wzor">z = Σ(x ⊙ wagi) + bias = ${fx(suma, 3)} + ${fcB.d[j] < 0 ? `(${fx(fcB.d[j], 3)})` : fx(fcB.d[j], 3)} = ${fx(z, 3)}&emsp;a = GELU(z) = <b>${fx(a, 3)}</b></p>
    <p>${stan}</p>
    ${mapa(ten([2, C], Float32Array.from([...wOut, ...pop])), { w: etB, opis: (r, c, v) => `${etB[r]}, liczba ${c}<b>${fx(v, 3)}</b>` })}
    <div class="dwie">
      <div><h3>Kto dopisuje najwięcej</h3>${slupki(wklad.map(([n, v]) => ({ e: 'neuron ' + n, v, t: fx(v), attr: klik(n), kl: n === j ? 'wyb' : '' })))}
        <p class="mala">Długość poprawki od każdego neuronu dla tego tokenu: a razy długość jego wag wyjściowych.</p></div>
      <div><h3>Wszystkie neurony razem</h3><p>MLP robi to samo dla ${N} neuronów naraz: jedno mnożenie przez macierz <code>fc</code> liczy wszystkie z, drugie przez <code>proj</code> wszystkie poprawki. Wyjście MLP to suma ${N} poprawek plus bias.</p>
        <p class="zgodnosc">Sprawdzenie na liczbach z modelu: suma ${N} poprawek + bias daje wyjście MLP z różnicą ${roz < 1e-5 ? 'mniejszą niż 0,00001' : fx(roz, 6)}.</p></div>
    </div>`;
  },

  reaguje(l, j) {
    const K = mlpKorpus(), ks = kontekstyNeuronu(l, j), gl = glosNeuronu(l, j);
    const wyb = K.wyb[l].slice(0, 8).map(([n]) => n);
    const wiersze = ks.map(k => ({ eh: `<span class="ctx">${esc(k.prz.map(tt).join(''))}</span><span class="chip zazn">${esc(tt(k.tok))}</span>`, v: k.v, t: fx(k.v) }));
    return `<h2>Na co reaguje neuron ${j} (blok ${l})</h2>
    <p>Przepuszczamy przez model ${tysiace(K.tokenow)} tokenów tekstu w stylu treningowego (historie o osobach, zwierzętach i miejscach) i szukamy miejsc, w których ten neuron zapala się najmocniej.
    Żółty token to ten, dla którego liczymy neuron; szary tekst przed nim to kontekst, który model widział.</p>
    <div class="szerokie">${slupki(wiersze)}</div>
    <p>Kiedy neuron się zapala, dopisuje do wektora kierunek, który podnosi logity tych tokenów: ${gl.map(([v]) => `<span class="chip">${esc(tt(v))}</span>`).join(' ')}</p>
    <p class="mala">To przybliżenie: liczymy tak, jakby poprawka neuronu szła prosto do logitów. Dla bloku 0 jest słabsze, bo po drodze jest jeszcze cały blok 1.</p>
    <h3>Najbardziej wybiórcze neurony</h3>
    <div class="przelaczniki"><span>blok:</span>${[0, 1].map(x => `<button class="mini${x === l ? ' akt' : ''}" data-warstwa="${x}">${x}</button>`).join('')}</div>
    <div class="przelaczniki"><span>neuron:</span>${wyb.map(n => `<button class="mini mono${n === j ? ' akt' : ''}" data-neuron="${n}">${n}</button>`).join('')}</div>
    <p>To neurony, które zapalają się mocno tylko w niektórych miejscach tekstu. W bloku 0 zwykle reagują na kawałki słów i pisownię, w bloku 1 na rolę tokenu w zdaniu, na przykład na „·ma” po imieniu, po którym przyjdzie zwierzę. Przełącz blok i porównaj.</p>`;
  },

  kawalki() {
    const [nazwa, f] = MLP_FUN[S.mlpF] || MLP_FUN.garb, n = zakres(S.mlpN, 1, 12), m = dopasuj(f, n);
    const serie = [{ p: m.xs.map(x => [x, f(x)]), kl: 'l-cel' }];
    if (S.mlpPokaz) m.c.forEach((_, k) => serie.push({ p: m.xs.map(x => [x, m.v[k + 1] * m.fi(x)[k + 1]]), kl: 'l-neur' }));
    serie.push({ p: m.xs.map(x => [x, m.wy(x)]), kl: 'l-ink' });
    return `<h2>Po co tyle neuronów: funkcja z wygiętych kawałków</h2>
    <p>Jeden neuron z GELU to „wygięta linia”: płasko, a od pewnego miejsca prosto w górę albo w dół. Dodając takie kawałki z różnymi wagami, można złożyć prawie dowolny kształt.
    Tu sieć ma jedno wejście x, jedno wyjście i tyle neuronów, ile ustawisz. Wagi wyjściowe są dobrane tak, żeby wynik jak najlepiej pasował do celu.</p>
    <div class="przelaczniki"><span>cel:</span>${Object.entries(MLP_FUN).map(([k, [t]]) => `<button class="mini${k === S.mlpF ? ' akt' : ''}" data-mlpf="${k}">${t}</button>`).join('')}</div>
    <div class="przelaczniki"><label for="mlp-n">neuronów: <b>${n}</b></label><input type="range" id="mlp-n" min="1" max="12" step="1" value="${n}">
      <label><input type="checkbox" id="mlp-pokaz"${S.mlpPokaz ? ' checked' : ''}> pokaż każdy neuron osobno</label></div>
    ${wykres(serie, { h: 280, xmin: -4, xmax: 4, ymin: -1.5, ymax: 2.5, przytnij: true, fx: x => fx(x, 1) })}
    <p class="legenda"><span><i class="sw l-cel-sw"></i>cel: ${nazwa}</span><span><i class="sw l-ink-sw"></i>wyjście sieci: suma neuronów + bias</span>${S.mlpPokaz ? '<span><i class="sw l-neur-sw"></i>wkład pojedynczych neuronów</span>' : ''}</p>
    <div class="liczby"><div><b>${n}</b><span>neuronów</span></div><div><b>${fx(m.blad, 3)}</b><span>średni błąd (pierwiastek z błędu kwadratowego)</span></div></div>
    <p>Z 1 do 3 neuronów wychodzi tylko kilka prostych odcinków. Od około 8 krzywa prawie pokrywa cel, poza ostrym schodkiem, który wymaga bardzo stromych neuronów.
    Tu zgięcia stoją w równych odstępach. W prawdziwym treningu wagi i bias pierwszej warstwy przesuwają je tam, gdzie są potrzebne. MLP w MiniGPT robi to samo, tylko w ${C} wymiarach naraz i z ${4 * C} neuronami.</p>`;
  },

  po(el) {
    el.querySelectorAll('[data-neuron]').forEach(b => {
      const f = () => { S.neuron = [S.warstwa, +b.dataset.neuron]; odswiez(); };
      b.onclick = f;
      b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } };
    });
    el.querySelectorAll('[data-mlpf]').forEach(b => b.onclick = () => { S.mlpF = b.dataset.mlpf; odswiez(); });
    const n = el.querySelector('#mlp-n');
    if (n) n.oninput = () => { S.mlpN = +n.value; odswiez(); };
    const pk = el.querySelector('#mlp-pokaz');
    if (pk) pk.onchange = () => { S.mlpPokaz = pk.checked; odswiez(); };
  },
});

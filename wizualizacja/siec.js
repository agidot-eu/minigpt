// siec.js - fundamenty: mała sieć wielowarstwowa 2 → 6 → 6 → 2 na macierzach.
// Każda warstwa to Z = X Wᵀ + b i aktywacja; 8 punktów płaszczyzny przechodzi przez sieć warstwa po warstwie.
'use strict';

// Zadanie: czy punkt (x1, x2) leży w kółku o promieniu 1,2. Wagi po treningu: 240 losowych punktów,
// 250 kroków Adama (lr 0,03), entropia krzyżowa; trafność na 400 nowych punktach 98,8%.
// Liczone raz w Node tym samym kodem co swPrzejscie, wpisane tu, żeby strona nie trenowała przy każdym wejściu.
const SW_WYTR = [
  { W: [[1.22, -1.57], [-0.75, -1.94], [-0.26, 0.15], [1.85, -0.36], [-1.99, 0.16], [0.4, 1.99]], b: [-0.98, -0.76, 0.74, -1.28, -0.72, -0.75] },
  { W: [[0.83, 0.99, -0.45, 0.87, 1.41, 0.34], [1.06, 1.15, 0.1, 1.32, 0.92, 1.53], [1.64, 1.24, -0.25, 1.14, 1.73, 2.45], [2.7, 1.14, -1.27, 0.87, 2.66, 3.21], [0.03, 0.01, -1.31, -0.41, 1.49, 0.96], [1.33, 1.46, -0.84, 1.66, 2.17, 2.16]], b: [-0.83, -1.17, -1, -0.94, -0.73, -0.78] },
  { W: [[0.74, 1.71, 1.75, 2.58, 1.56, 1.25], [-1.19, -0.51, -0.49, -1.92, -2.11, -1.49]], b: [-0.8, 0.8] },
];
const SW_ROZ = [2, 6, 6, 2], SW_PROMIEN = 1.2, SW_ZAKRES = 2.5;
// Wagi przed treningiem: losowe z rozkładu normalnego, skala 1/√wejść, bias 0 (ten sam start co trening).
let SW_LOS = null;
function swLosowe() {
  const r = mulberry32(5), gauss = () => { const u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return SW_ROZ.slice(1).map((o, l) => ({ W: Array.from({ length: o }, () => Array.from({ length: SW_ROZ[l] }, () => Math.round(gauss() / Math.sqrt(SW_ROZ[l]) * 100) / 100)), b: Array(o).fill(0) }));
}
const SW_PKT0 = [[0, 0], [0.6, 0.5], [-0.8, 0.3], [1, 0.6], [0.9, -0.9], [1.6, 0.4], [-1.5, -1.2], [0.3, 1.7]];
Object.assign(P, { sw: { wyt: true, war: 0, wiersz: 1, pkt: SW_PKT0.map(p => p.slice()) } });
const swSiec = () => (P.sw.wyt ? SW_WYTR : (SW_LOS = SW_LOS || swLosowe()));
const swKlasa = x => (Math.hypot(x[0], x[1]) < SW_PROMIEN ? 1 : 0);

// Przejście batcha X [B, 2]: dla każdej warstwy {X, Wt, b, Z, Y}. Y warstwy = X następnej.
function swPrzejscie(S, X) {
  const w = [];
  let A = X;
  S.forEach((L, l) => {
    const Z = A.map(x => L.W.map((r, o) => r.reduce((s, v, k) => s + v * x[k], L.b[o])));
    const ost = l === S.length - 1, Y = ost ? Z.map(z => softmax(z)) : Z.map(z => z.map(silu));
    w.push({ X: A, Wt: L.W[0].map((_, k) => L.W.map(r => r[k])), b: L.b, Z, Y, ost });
    A = Y;
  });
  return w;
}
const swP = (S, x) => { const w = swPrzejscie(S, [x]); return w[w.length - 1].Y[0][1]; };   // p(kółko)

// ---------- rysowanie ----------
const swMax = M => Math.max(1e-9, ...M.flat().map(Math.abs));
function swKol(v, max, seq) {
  if (seq) return `color-mix(in srgb, var(--ink) ${Math.round(Math.min(1, v / max) * 62)}%, var(--bg))`;
  return `color-mix(in srgb, ${v < 0 ? 'var(--neg)' : 'var(--pos)'} ${Math.round(Math.sqrt(Math.min(1, Math.abs(v) / max)) * 62)}%, var(--bg))`;
}
// Macierz jako siatka kolorowych komórek z liczbami. o: {id, et: etykiety wierszy, seq, mini, wyb: wybrany wiersz,
//   zw / zk: wiersz albo kolumna z obwódką}
function swMac(M, o = {}) {
  const max = o.max || swMax(M), K = M[0].length;
  const kom = (v, r, c) => `<span class="swc${o.mini ? ' mini' : ''}${r === o.zw || c === o.zk ? ' zr' : ''}" data-m="${o.id}" data-wr="${r}" data-wc="${c}" style="background:${swKol(v, max, o.seq)}"${o.mini ? ` title="${fx(v, 2)}"` : ''}>${o.mini ? '' : esc(fx(Math.abs(v) < 0.005 ? 0 : v, 2))}</span>`;
  const wiersze = M.map((row, r) => (o.et ? `<span class="swe${r === o.wyb ? ' wyb' : ''}" data-wiersz="${r}" role="button" tabindex="0">${o.et[r]}</span>` : '') + row.map((v, c) => kom(v, r, c)).join('')).join('');
  return `<div class="swg" style="grid-template-columns:${o.et ? 'auto ' : ''}repeat(${K}, auto)">${wiersze}</div>`;
}
function swPlaszczyzna(S) {
  const R = SW_ZAKRES, N = 30, S0 = 300, k = S0 / (2 * R), X = x => (x + R) * k, Y = y => (R - y) * k;
  let s = '';
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = -R + (j + 0.5) * 2 * R / N, y = R - (i + 0.5) * 2 * R / N, p = swP(S, [x, y]);
    s += `<rect x="${(j * S0 / N).toFixed(1)}" y="${(i * S0 / N).toFixed(1)}" width="${(S0 / N + 0.5).toFixed(1)}" height="${(S0 / N + 0.5).toFixed(1)}" style="fill:color-mix(in srgb, ${p > 0.5 ? 'var(--dc)' : 'var(--tr)'} ${Math.round(Math.abs(p - 0.5) * 2 * 45)}%, var(--bg))"/>`;
  }
  s += `<line x1="${X(0)}" x2="${X(0)}" y1="0" y2="${S0}" class="sw-os"/><line y1="${Y(0)}" y2="${Y(0)}" x1="0" x2="${S0}" class="sw-os"/>`;
  s += `<circle cx="${X(0)}" cy="${Y(0)}" r="${SW_PROMIEN * k}" class="sw-kolo"/>`;
  P.sw.pkt.forEach((p, i) => {
    s += `<g class="sw-pkt${i === P.sw.wiersz ? ' wyb' : ''}" data-wiersz="${i}"><circle cx="${X(p[0])}" cy="${Y(p[1])}" r="10"/><text x="${X(p[0])}" y="${Y(p[1]) + 4}" text-anchor="middle">${i + 1}</text></g>`;
  });
  return `<svg viewBox="0 0 ${S0} ${S0}" width="${S0}" height="${S0}" class="sw-pl" role="img" aria-label="Płaszczyzna: kolor to odpowiedź sieci, przerywane kółko to prawdziwa granica">${s}</svg>`;
}
// co widzi neuron: jego wartość w każdym punkcie płaszczyzny (siatka 24 × 24)
function swMapaNeuronu(S, l, j) {
  const N = 24, R = SW_ZAKRES, d = new Float32Array(N * N);
  for (let i = 0; i < N; i++) for (let c = 0; c < N; c++) {
    const x = [-R + (c + 0.5) * 2 * R / N, R - (i + 0.5) * 2 * R / N], w = swPrzejscie(S, [x]);
    d[i * N + c] = w[l].Y[0][j];
  }
  return mapa(ten([N, N], d), { typ: 'seq', kom: 4, staly: true, max: Math.max(1e-6, ...d), opis: (r, c, v) => `x1 = ${fx(-R + (c + 0.5) * 2 * R / N, 1)}, x2 = ${fx(R - (r + 0.5) * 2 * R / N, 1)}<b>${fx(v, 2)}</b>` });
}

// Dymki do przeglądu sieci: co znaczy każda macierz i każda liczba w jej kształcie.
// Zwraca listę: X, W1ᵀ, H1, W2ᵀ, H2, W3ᵀ, P; każda pozycja {n, nazwa: [tytuł, opis], s: kształt, d: [[liczba, tytuł, opis] x 2]}.
function swOpisy(B) {
  const R = SW_ROZ, L = R.length - 1, pkt = (t) => [B, `${B}: liczba punktów (batch)`, `${t} Każdy wiersz to jeden punkt. Liczba punktów przechodzi przez całą sieć bez zmian, bo każda warstwa przerabia każdy wiersz osobno. W MiniGPT wierszami są tokeny.`];
  const o = [{ n: 'X', nazwa: ['X: dane wejściowe', `Macierz ${B} punktów płaszczyzny. Wiersz to jeden punkt, kolumny to jego współrzędne x1 i x2.`], s: [B, R[0]],
    d: [pkt(`Tyle punktów przechodzi przez sieć naraz.`), [R[0], `${R[0]}: wymiar punktu, czyli liczba wejść sieci`, `Każdy punkt to ${R[0]} liczby: x1 i x2. Tyle też wejść ma każdy neuron warstwy 1, dlatego W1ᵀ ma ${R[0]} wiersze.`]] }];
  for (let k = 0; k < L; k++) {
    const ost = k === L - 1, nWe = R[k], nWy = R[k + 1], skad = k === 0 ? 'szerokością X, czyli wymiarem punktu' : `szerokością H${k}, czyli liczbą neuronów warstwy ${k}`;
    o.push({ n: `W${k + 1}ᵀ`, nazwa: [`W${k + 1}ᵀ: wagi warstwy ${k + 1}`, `Macierz [wejścia, neurony]: kolumna to wagi jednego neuronu. Liczby punktów w niej nie ma: te same wagi służą wszystkim ${B} punktom. Trening dobiera te liczby.`], s: [nWe, nWy],
      d: [[nWe, `${nWe}: wejścia warstwy ${k + 1}`, `Wiersz na każde wejście. Ta liczba musi się zgadzać z ${skad}, bo przy mnożeniu [${B}, ${nWe}] @ [${nWe}, ${nWy}] ta liczba znika: każda komórka wyniku zjada ${odm(nWe, 'parę', 'pary', 'par')} liczb.`],
        [nWy, ost ? `${nWy}: neurony wyjściowe, po jednym na klasę` : `${nWy}: neurony warstwy ${k + 1}, czyli jej wyjścia`, ost ? `Jeden neuron na odpowiedź: „poza kółkiem” i „w kółku”. Ich wyniki to logity, z których softmax robi prawdopodobieństwa.` : `Kolumna na każdy neuron. Ile kolumn, tyle liczb wychodzi z warstwy dla każdego punktu, dlatego H${k + 1} ma szerokość ${nWy}.${nWe === nWy ? ` Wejść i neuronów jest tu tyle samo (${nWe}), ale to dwie różne rzeczy: tak po prostu zbudowaliśmy sieć.` : ''}`]] });
    o.push(ost
      ? { n: 'P', nazwa: ['P: prawdopodobieństwa', `Wynik sieci: dla każdego punktu softmax z ${nWy} logitów. Każdy wiersz sumuje się do 1.`], s: [B, nWy],
        d: [pkt('Te same punkty co w X.'), [nWy, `${nWy}: prawdopodobieństwa na punkt`, `Kolumna 1 to „poza kółkiem”, kolumna 2 to „w kółku”. Sieć odpowiada tą, która jest większa.`]] }
      : { n: `H${k + 1}`, nazwa: [`H${k + 1}: wynik warstwy ${k + 1}`, `X${k ? ` (tu H${k})` : ''} razy W${k + 1}ᵀ, plus bias, potem SiLU na każdej liczbie. Wiersz to ten sam punkt co w X, tylko opisany ${nWy} nowymi liczbami.`], s: [B, nWy],
        d: [pkt('Te same punkty co w X: każdy wiersz wejścia daje jeden wiersz wyniku.'), [nWy, `${nWy}: wyjścia ${nWy} neuronów warstwy ${k + 1}`, `Po jednej liczbie od każdego neuronu warstwy ${k + 1}. To zarazem wejścia warstwy ${k + 2}, dlatego W${k + 2}ᵀ ma ${nWy} wierszy.`]] });
  }
  return o;
}
// Klasyczny rysunek sieci dla jednego punktu: kółka to neurony z wartościami, linie to wagi (wszystkie 60).
function swWezly(S, x) {
  const w = swPrzejscie(S, [x]), war = [x, ...w.map(W_ => W_.Y[0])], L = SW_ROZ.length;
  const kx = [70, 235, 400, 565], H0 = 360, srodek = 188, krok = 46;
  const yN = (l, i) => srodek + (i - (SW_ROZ[l] - 1) / 2) * krok;
  let s = '';
  for (let l = 0; l < L - 1; l++) {
    const Wl = S[l].W, m = Math.max(...Wl.flat().map(Math.abs));
    Wl.forEach((row, j) => row.forEach((v, i) => {
      s += `<line x1="${kx[l] + 19}" y1="${yN(l, i)}" x2="${kx[l + 1] - 19}" y2="${yN(l + 1, j)}" class="sw-e ${v < 0 ? 'neg' : 'pos'}" data-l="${l + 1}" data-j="${j}" data-i="${i}" style="stroke-width:${(0.6 + 3 * Math.abs(v) / m).toFixed(2)};stroke-opacity:${(0.2 + 0.7 * Math.abs(v) / m).toFixed(2)}"/>`;
    }));
  }
  war.forEach((vals, l) => {
    const ost = l === L - 1, max = ost ? 1 : Math.max(1e-9, ...vals.map(Math.abs));
    vals.forEach((v, i) => {
      s += `<g class="sw-wz" data-l="${l}" data-j="${i}"><circle cx="${kx[l]}" cy="${yN(l, i)}" r="19" style="fill:${swKol(v, max, ost)}"/><text x="${kx[l]}" y="${yN(l, i) + 4}" text-anchor="middle">${fx(Math.abs(v) < 0.005 ? 0 : v, 2)}</text></g>`;
    });
  });
  const nag = ['x [2]', 'h1 [6]', 'h2 [6]', 'p [2]'], pod = ['wejście', 'warstwa 1 + SiLU', 'warstwa 2 + SiLU', 'wyjście + softmax'];
  nag.forEach((t, l) => { s += `<text x="${kx[l]}" y="28" text-anchor="middle" class="sw-wn">${t}</text><text x="${kx[l]}" y="${H0 - 10}" text-anchor="middle" class="sw-wp">${pod[l]}</text>`; });
  ['x1', 'x2'].forEach((t, i) => { s += `<text x="${kx[0] - 28}" y="${yN(0, i) + 4}" text-anchor="end" class="sw-wp">${t}</text>`; });
  ['poza kółkiem', 'w kółku'].forEach((t, i) => { s += `<text x="${kx[3] + 28}" y="${yN(3, i) + 4}" class="sw-wp">${t}</text>`; });
  return `<div class="scroll"><svg viewBox="0 0 700 ${H0}" width="700" height="${H0}" class="sw-wezly" role="img" aria-label="Sieć 2, 6, 6, 2 neurony z wartościami dla jednego punktu">${s}</svg></div>`;
}

const SW_NAZWY = ['Warstwa 1: 2 → 6', 'Warstwa 2: 6 → 6', 'Warstwa 3: 6 → 2, wyjście'];
strona({
  id: 'siecwiel', t: 'Sieć wielowarstwowa', g: 'podstawy', rodzic: 'podstawy', za: 'aktywacja',
  r() {
    const S = swSiec(), X = P.sw.pkt.map(p => p.slice()), w = swPrzejscie(S, X), l = P.sw.war, L = w[l], ri = P.sw.wiersz;
    const et = P.sw.pkt.map((p, i) => `<i class="sw-kl k${swKlasa(p)}"></i>${i + 1}`);
    const nIn = SW_ROZ[l], nOut = SW_ROZ[l + 1], nX = l === 0 ? 'X' : `H${l}`, nY = L.ost ? 'P' : `H${l + 1}`;
    // przegląd: wszystkie macierze sieci w jednym rzędzie
    const op = swOpisy(X.length), nag = o => `<p>${tw(o.n, ...o.nazwa)}<br><small>[${tw(...o.d[0])}, ${tw(...o.d[1])}]</small></p>`;
    const ciag = [`<div class="sw-kr">${nag(op[0])}${swMac(X, { id: 'p0', mini: true })}</div>`];
    w.forEach((W_, k) => {
      ciag.push(`<div class="sw-kr sw-krw${k === l ? ' akt' : ''}" data-swar="${k}" role="button" tabindex="0">${nag(op[1 + 2 * k])}${swMac(W_.Wt, { id: 'pw' + k, mini: true })}</div>`);
      ciag.push(`<div class="sw-kr">${nag(op[2 + 2 * k])}${swMac(W_.Y, { id: 'py' + k, mini: true, seq: W_.ost })}</div>`);
    });
    const wyn = w[w.length - 1].Y, traf = wyn.filter((p, i) => (p[1] > 0.5 ? 1 : 0) === swKlasa(X[i])).length;
    const lancuch = [['x', X[ri]], ...w.map((W_, k) => [W_.ost ? 'logity z' : `h${k + 1}`, W_.ost ? W_.Z[ri] : W_.Y[ri]]), ['p', wyn[ri]]];
    return `<h1>Sieć wielowarstwowa na macierzach</h1>
    <p class="lead">Kilka warstw ustawionych jedna po drugiej. Każda warstwa to mnożenie macierzy, dodanie biasu i funkcja aktywacji. Wynik jednej warstwy jest wejściem następnej.
    Tu mała sieć z dwiema warstwami ukrytymi: 2 liczby → 6 neuronów → 6 neuronów → 2 liczby.</p>
    ${intuicja('Jak linia produkcyjna: każde stanowisko (warstwa) dostaje tabelę od poprzedniego, przerabia każdy wiersz według swojej macierzy i podaje dalej. Wiersz to jeden punkt, tak jak w MiniGPT wiersz to jeden token.')}
    <h2>Zadanie: czy punkt leży w kółku</h2>
    <div class="sw-zad"><div>${swPlaszczyzna(S)}</div>
      <div><p>Wejście to punkt płaszczyzny: dwie liczby x1 i x2. Wyjście to dwie liczby, z których softmax robi prawdopodobieństwo „poza kółkiem” i „w kółku”.
      Tło to odpowiedź sieci w każdym miejscu: <span class="sw-leg k1">w kółku</span>, <span class="sw-leg k0">poza kółkiem</span>, a przerywane kółko to prawdziwa granica.</p>
      <p>Przez sieć idzie naraz 8 ponumerowanych punktów, czyli macierz X o kształcie [8, 2]. <b>Kliknij punkt</b>, żeby go wybrać, a potem kliknij w inne miejsce płaszczyzny, żeby go tam przesunąć.</p>
      <div class="przelaczniki"><button class="mini${P.sw.wyt ? ' akt' : ''}" data-swyt="1">wagi po treningu</button><button class="mini${P.sw.wyt ? '' : ' akt'}" data-swyt="0">wagi losowe, przed treningiem</button><button class="mini" data-swreset>punkty od nowa</button></div>
      <p class="mala">Sieć odpowiada dobrze dla ${traf} z 8 punktów. ${P.sw.wyt ? 'Na 400 nowych losowych punktach trafia w 98,8%.' : 'Z losowymi wagami tło jest przypadkowe: sieć jeszcze niczego nie umie.'}</p></div></div>

    ${this.jeden(S, X, w, ri)}

    <h2>8 punktów naraz: cała sieć macierz po macierzy</h2>
    <p>Od lewej: dane X, wagi pierwszej warstwy, wynik pierwszej warstwy H1, wagi drugiej, H2, wagi trzeciej i prawdopodobieństwa P. Każdy kwadracik to jedna liczba: czerwony dodatnia, niebieski ujemna, mocniejszy kolor większa.
    W macierzach X, H1, H2 i P wiersz to jeden z 8 punktów. Kliknij wagi, żeby obejrzeć warstwę z bliska.</p>
    <p class="mala">Najedź na nazwę macierzy albo na liczbę w jej kształcie (albo dotknij): dymek powie, co ta liczba znaczy.</p>
    <div class="scroll"><div class="sw-ciag">${ciag.join('<span class="sw-strz">→</span>')}</div></div>
    <pre class="kod-wycinek">model = nn.Sequential(
    nn.Linear(2, 6), nn.SiLU(),   # warstwa 1: X [8, 2]  → H1 [8, 6]
    nn.Linear(6, 6), nn.SiLU(),   # warstwa 2: H1 [8, 6] → H2 [8, 6]
    nn.Linear(6, 2),              # warstwa 3: H2 [8, 6] → logity [8, 2], potem softmax
)</pre>
    ${this.rownania(w, l)}

    <h2>Jak X przechodzi w Y w jednej warstwie</h2>
    <div class="przelaczniki">${SW_NAZWY.map((t, k) => `<button class="mini${k === l ? ' akt' : ''}" data-swar="${k}">${t}</button>`).join('')}</div>
    <p>${l === 0 ? 'Wejściem pierwszej warstwy są dane: X [8, 2].' : `Wejściem warstwy ${l + 1} jest wynik warstwy ${l}: to, co tam było Y (H${l}), tu jest X.`}
    Warstwa mnoży X przez macierz wag Wᵀ, dodaje bias b (ten sam dla każdego wiersza) i ${L.ost ? 'nie stosuje SiLU: to wyjście, więc z liczb Z, czyli logitów, softmax robi prawdopodobieństwa.' : 'przepuszcza każdą liczbę przez SiLU.'}
    <b>Najedź na komórkę Z albo Y</b>: podświetlą się wiersz X i kolumna Wᵀ, z których powstała.</p>
    <div class="scroll"><div class="sw-scena">
      <div class="sw-mm">
        <div></div>
        <div><p class="sw-n">W${l + 1}ᵀ <span class="ksz">[${nIn}, ${nOut}]</span> wagi</p>${swMac(L.Wt, { id: 'W' })}
          <p class="sw-n">+ b${l + 1} <span class="ksz">[${nOut}]</span> bias</p>${swMac([L.b], { id: 'b' })}</div>
        <div><p class="sw-n">${nX} <span class="ksz">[8, ${nIn}]</span> wejście</p>${swMac(L.X, { id: 'X', et, wyb: ri, seq: false })}</div>
        <div><p class="sw-n">Z = ${nX} W${l + 1}ᵀ + b${l + 1} <span class="ksz">[8, ${nOut}]</span></p>${swMac(L.Z, { id: 'Z' })}</div>
        <div></div>
        <div><p class="sw-n">↓ ${L.ost ? 'softmax w każdym wierszu' : 'SiLU na każdej liczbie'}</p><p class="sw-n">${L.ost ? 'P = softmax(Z)' : `${nY} = SiLU(Z)`} <span class="ksz">[8, ${nOut}]</span> wyjście warstwy</p>${swMac(L.Y, { id: 'Y', seq: L.ost })}</div>
      </div>
    </div></div>
    <p class="wzor sw-info" aria-live="polite">Najedź na komórkę, a tu pojawi się, jak powstała.</p>
    <p>Kształty: [8, ${nIn}] @ [${nIn}, ${nOut}] = [8, ${nOut}]. Liczba wierszy (8 punktów) przechodzi bez zmian, a szerokość zmienia się z ${nIn} na ${nOut}, bo tyle neuronów ma warstwa.
    W PyTorchu <code>nn.Linear(${nIn}, ${nOut})</code> trzyma wagi jako [${nOut}, ${nIn}], dlatego w kodzie jest W transponowane: <code>x @ W.T + b</code>.</p>
    ${l < 2 ? `<p><button data-swar="${l + 1}">Następna warstwa: Y tej warstwy idzie dalej jako X ▶</button></p>` : `<p><button class="drugi" data-swar="0">◀ Od początku, warstwa 1</button></p>`}

    <h2>Ten sam punkt wyjęty z batcha</h2>
    <p>Wiersz punktu ${ri + 1} (x1 = ${fx(X[ri][0], 1)}, x2 = ${fx(X[ri][1], 1)}, ${swKlasa(X[ri]) ? 'w kółku' : 'poza kółkiem'}) z każdej macierzy wyżej. Sieć liczy 8 punktów naraz, ale każdy wiersz idzie przez warstwy osobno, więc wychodzą dokładnie te same liczby co w wersji z jednym punktem na początku strony.</p>
    <div class="sw-lan">${lancuch.map(([n, v], k) => `${k ? '<span class="sw-strz">→</span>' : ''}<div><p class="sw-n">${n} <span class="ksz">[${v.length}]</span></p>${swMac([v], { id: 'l' + k, seq: n === 'p' })}</div>`).join('')}</div>
    <p>Sieć daje temu punktowi ${proc(wyn[ri][1])} na „w kółku”. ${(wyn[ri][1] > 0.5 ? 1 : 0) === swKlasa(X[ri]) ? 'To dobra odpowiedź.' : 'To zła odpowiedź.'}</p>

    <h2>Co widzi każdy neuron</h2>
    <p>Wartość neuronu w każdym miejscu płaszczyzny: jasno znaczy, że neuron się zapala. Tu widać, po co są dwie warstwy ukryte.</p>
    <h3>Warstwa 1: proste cięcia</h3>
    <div class="sw-mapy">${[...Array(6).keys()].map(j => `<div>${swMapaNeuronu(S, 0, j)}<span>neuron ${j + 1}</span></div>`).join('')}</div>
    <p class="mala">Każdy neuron pierwszej warstwy liczy w1·x1 + w2·x2 + b, więc zapala się po jednej stronie prostej linii.</p>
    <h3>Warstwa 2: łączy cięcia w kształty</h3>
    <div class="sw-mapy">${[...Array(6).keys()].map(j => `<div>${swMapaNeuronu(S, 1, j)}<span>neuron ${j + 1}</span></div>`).join('')}</div>
    <p class="mala">Neurony drugiej warstwy dostają wyniki pierwszej, więc mogą łączyć kilka prostych cięć w zakrzywione obszary.</p>
    <h3>Wyjście: prawdopodobieństwo „w kółku”</h3>
    <div class="sw-mapy"><div>${swMapaNeuronu(S, 2, 1)}<span>P(w kółku)</span></div></div>
    <p>Jedna warstwa umie tylko cięcia prostą. Dopiero złożenie warstw z nieliniową aktywacją pomiędzy daje kółko, a w dużych sieciach dowolnie złożone kształty. Bez SiLU trzy warstwy dałoby się zastąpić jedną macierzą (<a href="#aktywacja">funkcja aktywacji</a>).</p>
    <div class="wazne"><p><b>To samo w MiniGPT.</b> <a href="#mlp">MLP</a> w każdym bloku to podobna sieć z jedną warstwą ukrytą: X [T, 32] → [T, 64] → [T, 32]. Różnica jest jedna: po SiLU wynik mnoży się jeszcze przez drugą tabelę [T, 64], policzoną z tych samych wejść (bramka i cecha). Tam wiersz to token, tu punkt. Cały MiniGPT to wiele takich warstw, a trening dobiera ich wagi spadkiem gradientu, tak jak tu.</p></div>
    ${nizej(['matmul', 'aktywacja', 'mlp', 'backprop'])}`;
  },
  // Ta sama sieć jako działania na macierzach: wzory z kształtami, kod bez nn.Sequential i równania z liczbami.
  rownania(w, l) {
    const R = SW_ROZ, B = P.sw.pkt.length, k3 = (a, b) => `[${a}, ${b}]`;
    const wz = [
      [`H1 = SiLU(X · W1ᵀ + b1)`, `${k3(B, R[0])} · ${k3(R[0], R[1])} + [${R[1]}] → ${k3(B, R[1])}`],
      [`H2 = SiLU(H1 · W2ᵀ + b2)`, `${k3(B, R[1])} · ${k3(R[1], R[2])} + [${R[2]}] → ${k3(B, R[2])}`],
      [`Z  = H2 · W3ᵀ + b3`, `${k3(B, R[2])} · ${k3(R[2], R[3])} + [${R[3]}] → ${k3(B, R[3])}`],
      [`P  = softmax(Z)`, `w każdym wierszu osobno  → ${k3(B, R[3])}`],
    ];
    const linia = (W_, k) => {
      const we = k === 0 ? 'X' : `H${k}`, zN = W_.ost ? 'Z' : `Z${k + 1}`, wyn = W_.ost ? 'P' : `H${k + 1}`;
      const m = (M, nz, ksz, o = {}) => `<div class="sw-rk"><span>${nz}</span>${swMac(M, { id: `r${k}${nz}`, mini: true, ...o })}<small>${ksz}</small></div>`;
      return `<div class="sw-rown${k === l ? ' akt' : ''}" data-swar="${k}" role="button" tabindex="0" title="pokaż warstwę ${k + 1} z bliska">
        ${m(W_.X, we, k3(B, R[k]))}<b>·</b>${m(W_.Wt, `W${k + 1}ᵀ`, k3(R[k], R[k + 1]))}<b>+</b>${m([W_.b], `b${k + 1}`, `[${R[k + 1]}]`)}<b>=</b>${m(W_.Z, zN, k3(B, R[k + 1]))}
        <b class="sw-f">${W_.ost ? 'softmax' : 'SiLU'} →</b>${m(W_.Y, wyn, k3(B, R[k + 1]), { seq: W_.ost })}</div>`;
    };
    return `<h2>To samo jako działania na macierzach</h2>
    <p><code>nn.Sequential</code> to tylko skrót. Pod spodem sieć to trzy mnożenia macierzy, trzy dodania biasu i funkcje między nimi. X to macierz danych: ${B} punktów w wierszach, po ${R[0]} liczby w każdym.</p>
    <pre class="kod-wycinek sw-wzory">${wz.map(([a, b]) => `${a.padEnd(26)}${b}`).join('\n')}</pre>
    <p>Na liczbach z tej strony (kolory jak wyżej, kliknij wiersz, żeby obejrzeć warstwę z bliska niżej). Wynik każdej linii jest pierwszą macierzą następnej:</p>
    <div class="scroll"><div class="sw-rowny">${w.map(linia).join('')}</div></div>
    <p>Ten sam rachunek w PyTorchu, na samych tensorach, bez <code>nn.Sequential</code>:</p>
    <pre class="kod-wycinek">W1, b1 = model[0].weight, model[0].bias   # W1: [${R[1]}, ${R[0]}], b1: [${R[1]}]
W2, b2 = model[2].weight, model[2].bias   # W2: [${R[2]}, ${R[1]}], b2: [${R[2]}]
W3, b3 = model[4].weight, model[4].bias   # W3: [${R[3]}, ${R[2]}], b3: [${R[3]}]

h1 = F.silu(x @ W1.T + b1)     # ${wz[0][1].replace(' · ', ' @ ')}
h2 = F.silu(h1 @ W2.T + b2)    # ${wz[1][1].replace(' · ', ' @ ')}
z  = h2 @ W3.T + b3            # ${wz[2][1].replace(' · ', ' @ ')}
p  = F.softmax(z, dim=-1)      # ${k3(B, R[3])}, każdy wiersz sumuje się do 1

torch.allclose(z, model(x))    # True: to samo co nn.Sequential</pre>
    ${this.transpozycja()}
    <h3>Jeszcze dwie rzeczy</h3>
    <ul class="punkty">
      <li><b>Bias.</b> b1 ma ${R[1]} liczb i jest dodawany do każdego z ${B} wierszy osobno. PyTorch robi to sam, przez <a href="#tensorop">broadcasting</a>.</li>
      <li><b>Koszt.</b> ${B} · (${R[0]}·${R[1]} + ${R[1]}·${R[2]} + ${R[2]}·${R[3]}) = ${B * (R[0] * R[1] + R[1] * R[2] + R[2] * R[3])} mnożeń na cały batch. MLP w MiniGPT jest zbudowane podobnie: H = SiLU(X W1ᵀ) ⊙ (X W3ᵀ), Y = H W2ᵀ, gdzie X ma kształt [T, 32]. Zamiast biasu ma drugą macierz wejściową, W3.</li>
    </ul>`;
  },
  // Batch = 1: jeden punkt jako wektor, zapis z podręcznika h = SiLU(W x + b), potem przejście do batcha.
  jeden(S, X, w, ri) {
    const R = SW_ROZ, x = X[ri], kol = v => v.map(a => [a]), B = X.length;
    const w1 = swPrzejscie(S, [x]);
    const linia = (W_, k) => {
      const nX = k === 0 ? 'x' : `h${k}`, nZ = W_.ost ? 'z' : `z${k + 1}`, nY = W_.ost ? 'p' : `h${k + 1}`;
      const m = (M, nz, ksz, o = {}) => `<div class="sw-rk"><span>${nz}</span>${swMac(M, { id: `j${k}${nz}`, ...o })}<small>${ksz}</small></div>`;
      return `<div class="sw-rown sw-wek">
        ${m(S[k].W, `W${k + 1}`, `[${R[k + 1]}, ${R[k]}]`)}<b>·</b>${m(kol(W_.X[0]), nX, `[${R[k]}]`)}<b>+</b>${m(kol(S[k].b), `b${k + 1}`, `[${R[k + 1]}]`)}<b>=</b>${m(kol(W_.Z[0]), nZ, `[${R[k + 1]}]`)}
        <b class="sw-f">${W_.ost ? 'softmax' : 'SiLU'} →</b>${m(kol(W_.Y[0]), nY, `[${R[k + 1]}]`, { seq: W_.ost })}</div>`;
    };
    const H1 = w[0].Y, H1t = H1[0].map((_, j) => H1.map(r => r[j]));
    return `<h2>Najpierw jeden punkt (batch = 1)</h2>
    <p>Tak sieć wygląda w podręczniku: wchodzi jeden punkt, czyli wektor x o ${R[0]} liczbach, a każda warstwa liczy <b>h = SiLU(W x + b)</b>. Wagi W1 mają tu kształt [${R[1]}, ${R[0]}] i nie trzeba ich obracać. Poniżej punkt ${ri + 1} (x1 = ${fx(x[0], 1)}, x2 = ${fx(x[1], 1)}); inny wybierzesz, klikając punkt na płaszczyźnie wyżej.</p>
    ${swWezly(S, x)}
    <p class="wzor sw-winfo" aria-live="polite">Najedź na neuron (kółko), a tu pojawi się, jak go policzyć.</p>
    <p>Każde kółko to liczba, każda linia to waga: grubość to jej wielkość, kolor to znak. Wszystkich połączeń jest ${R[0]}·${R[1]} + ${R[1]}·${R[2]} + ${R[2]}·${R[3]} = ${R[0] * R[1] + R[1] * R[2] + R[2] * R[3]}. Te same liczby jako wektory i macierze, kolumna to wektor:</p>
    <div class="scroll"><div class="sw-rowny">${w1.map(linia).join('')}</div></div>
    <pre class="kod-wycinek">x = torch.tensor([${x[0].toFixed(1)}, ${x[1].toFixed(1)}])   # jeden punkt: wektor [${R[0]}]
h1 = F.silu(W1 @ x + b1)       # [${R[1]}, ${R[0]}] @ [${R[0]}] + [${R[1]}] → [${R[1]}]
h2 = F.silu(W2 @ h1 + b2)      # [${R[2]}, ${R[1]}] @ [${R[1]}] + [${R[2]}] → [${R[2]}]
z  = W3 @ h2 + b3              # [${R[3]}, ${R[2]}] @ [${R[2]}] + [${R[3]}] → [${R[3]}]
p  = F.softmax(z, dim=-1)      # [${R[3]}]: prawdopodobieństwa poza kółkiem i w kółku

model(x)                       # nn.Linear przyjmuje też sam wektor: wynik [${R[3]}], ten sam co z</pre>

    <h2>Z jednego punktu na batch</h2>
    <p>Żeby policzyć ${B} punktów, można ${B} razy powtórzyć to samo. Ułóżmy wyniki h1 wszystkich punktów jako kolumny obok siebie: wychodzi macierz SiLU(W1 Xᵀ + b1) o kształcie [${R[1]}, ${B}], kolumna na punkt, bo punkty x też stoją wtedy w kolumnach Xᵀ. PyTorch woli punkty w wierszach, więc tę tabelę obraca i liczy H1 = SiLU(X W1ᵀ + b1) [${B}, ${R[1]}], wiersz na punkt. To te same liczby, tylko obrócone; obwódka to punkt ${ri + 1}.</p>
    <div class="scroll"><div class="sw-rown sw-most">
      <div class="sw-rk"><span>${B} × h1, kolumna na punkt</span>${swMac(H1t, { id: 'mostA', mini: true, zk: ri })}<small>[${R[1]}, ${B}]</small></div>
      <b class="sw-f">obrót →</b>
      <div class="sw-rk"><span>H1, wiersz na punkt</span>${swMac(H1, { id: 'mostB', mini: true, zw: ri })}<small>[${B}, ${R[1]}]</small></div>
    </div></div>
    <div class="wazne"><p><b>Po co batch?</b></p>
      <ul class="punkty">
        <li><b>Szybkość.</b> Jedno mnożenie [${B}, ${R[0]}] @ [${R[0]}, ${R[1]}] zamiast ${B} mnożeń macierzy przez wektor. Wagi czyta się z pamięci raz dla całego batcha, a GPU (i procesor z biblioteką BLAS) liczy jedną dużą macierz dużo wydajniej niż wiele małych. Serwery LLM tak samo łączą pytania wielu ludzi w jeden batch.</li>
        <li><b>Trening.</b> Strata i gradient to średnia z całego batcha, więc krok wag nie zależy od jednego, przypadkowego przykładu. W MiniGPT jeden krok to średnia z 32 okien po 64 tokeny, czyli 2048 przykładów.</li>
        <li><b>Matematyka się nie zmienia.</b> Każdy wiersz liczy się osobno, tymi samymi wagami: wynik punktu w batchu jest taki sam jak przy batch = 1. Wyjątkiem są warstwy, które celowo mieszają przykłady, jak BatchNorm. Transformery używają RMSNorm albo LayerNorm, które działają na każdym tokenie osobno.</li>
        <li><b>Skąd tensory.</b> Batch dokłada jeden wymiar z przodu: wektor [${R[0]}] zmienia się w macierz [${B}, ${R[0]}]. W LLM macierz jest już przy batch = 1, bo tekst ma wiele tokenów: [T, 32]. Z batchem wychodzi tensor [B, T, 32], a atencja z głowami to [B, H, T, T].</li>
      </ul></div>`;
  },
  // Dlaczego X @ W1.T: trzy zapisy jednego mnożenia z rysunkiem kształtów (rysKsztalt z podstawy.js)
  transpozycja() {
    const R = SW_ROZ, B = P.sw.pkt.length, nIn = R[0], nOut = R[1];
    const rys = o => rysKsztalt({ umax: 20, gap: 28, sel: [0, 0], ...o });
    const przyp = [
      { kod: 'X @ W1', ok: false,
        r: rys({ m: B, kA: nIn, kB: nOut, n: nIn, nm: 'punkty', nk: 'wejścia', nkB: 'neurony', nn: 'wejścia', na: 'X', nb: 'W1' }),
        o: `[${B}, ${nIn}] @ [${nOut}, ${nIn}]: nie da się. Wiersz X ma ${nIn} liczby, a kolumna W1 ma ${nOut}, więc nie ma czego mnożyć parami. PyTorch zgłosi <code>RuntimeError: mat1 and mat2 shapes cannot be multiplied (${B}x${nIn} and ${nOut}x${nIn})</code>.` },
      { kod: 'X @ W1.T', ok: true,
        r: rys({ m: B, kA: nIn, kB: nIn, n: nOut, nm: 'punkty', nk: 'wejścia', nn: 'neurony', na: 'X', nb: 'W1ᵀ', nc: 'Z1' }),
        o: `[${B}, ${nIn}] @ [${nIn}, ${nOut}] = [${B}, ${nOut}]. Tak liczy <code>nn.Linear</code>. Kolumna j macierzy W1ᵀ to wiersz j macierzy W1, czyli wagi neuronu j, więc komórka Z1[i, j] to punkt i razy neuron j. Wynik ma punkty w wierszach, tak jak X, i od razu idzie do następnej warstwy.` },
      { kod: 'W1 @ X.T', ok: true,
        r: rys({ m: nOut, kA: nIn, kB: nIn, n: B, nm: 'neurony', nk: 'wejścia', nn: 'punkty', na: 'W1', nb: 'Xᵀ', nc: 'Z1ᵀ' }),
        o: `[${nOut}, ${nIn}] @ [${nIn}, ${B}] = [${nOut}, ${B}]. Też poprawne: to wzór z matematyki h = W1 x, policzony dla wszystkich punktów naraz, z punktami w kolumnach. Dla jednego punktu x o ${nIn} liczbach to po prostu macierz [${nOut}, ${nIn}] razy wektor. Wychodzi ta sama tabela co wyżej, tylko obrócona: <code>(W1 @ X.T).T</code> to dokładnie <code>X @ W1.T</code>. Żeby z niej korzystać, cała sieć musiałaby trzymać punkty w kolumnach.` },
    ];
    return `<h3>Dlaczego W1ᵀ, a nie po prostu W1 [${nOut}, ${nIn}]?</h3>
    <p>W1 jest zapisana jako [${nOut}, ${nIn}]: <code>nn.Linear(${nIn}, ${nOut})</code> trzyma wagi jako [wyjście, wejście], wiersz na neuron. Przy mnożeniu [m, k] @ [k, n] wewnętrzne k musi być równe, a X ma punkty w wierszach, po ${nIn} liczby. Porównaj trzy zapisy tego samego mnożenia:</p>
    <div class="sw-przyp">${przyp.map(x => `<div class="sw-pr${x.ok ? '' : ' zle'}"><p class="sw-pr-kod"><code>${x.kod}</code> <span>${x.ok ? 'działa' : 'błąd kształtów'}</span></p>${x.r}<p>${x.o}</p></div>`).join('')}</div>
    <p><b>To tylko umowa.</b> Wagi można trzymać od razu jako [${nIn}, ${nOut}] i liczyć <code>X @ W</code> bez transpozycji. Tak robią Keras i JAX (Flax), a wynik jest identyczny. PyTorch wybrał [wyjście, wejście], bo wtedy wiersz macierzy to jeden neuron, tak jak we wzorze h = W x. Transpozycja nic nie kosztuje: <code>.T</code> niczego nie kopiuje, tylko mówi funkcji mnożenia, w jakiej kolejności czytać liczby (<a href="#tensorop">operacje na tensorach</a>).</p>
    <p><b>W MiniGPT ta umowa się przydaje.</b> Tabela tokenów ma kształt [${V}, ${C}]: wiersz na token. To jest dokładnie [wyjście, wejście] dla warstwy logitów ${C} → ${V}, więc <code>lm_head</code> ma taką samą tabelę, tylko z własnymi wagami, a logity to <code>x @ lm_head.weight.T</code>. GPT-2 brał w tym miejscu po prostu tabelę tokenów, bez przestawiania (weight tying).</p>`;
  },
  po(el) {
    const ustaw = f => () => { f(); odswiez(); };
    // klik w dymek (dfn) wewnątrz klikalnej macierzy otwiera tylko dymek, nie zmienia warstwy
    el.querySelectorAll('[data-swar]').forEach(b => {
      const f = ustaw(() => { P.sw.war = +b.dataset.swar; });
      b.onclick = e => { if (!e.target.closest('dfn.pojecie')) f(); };
      b.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('dfn.pojecie')) { e.preventDefault(); f(); } };
    });
    el.querySelectorAll('[data-swyt]').forEach(b => b.onclick = ustaw(() => { P.sw.wyt = b.dataset.swyt === '1'; }));
    el.querySelectorAll('[data-swreset]').forEach(b => b.onclick = ustaw(() => { P.sw.pkt = SW_PKT0.map(p => p.slice()); P.sw.wiersz = 1; }));
    el.querySelectorAll('.swe[data-wiersz]').forEach(b => { b.onclick = ustaw(() => { P.sw.wiersz = +b.dataset.wiersz; }); });
    // płaszczyzna: klik w punkt wybiera go, klik obok przesuwa wybrany
    const pl = el.querySelector('.sw-pl');
    if (pl) pl.onclick = e => {
      const g = e.target.closest('[data-wiersz]');
      if (g) { P.sw.wiersz = +g.dataset.wiersz; odswiez(); return; }
      const b = pl.getBoundingClientRect(), R = SW_ZAKRES, z = v => Math.max(-R, Math.min(R, Math.round(v * 10) / 10));
      P.sw.pkt[P.sw.wiersz] = [z(((e.clientX - b.left) / b.width) * 2 * R - R), z(R - ((e.clientY - b.top) / b.height) * 2 * R)];
      odswiez();
    };
    // rysunek z neuronami: najechanie na kółko podświetla jego wagi i pokazuje rachunek
    const wz = el.querySelector('.sw-wezly'), winfo = el.querySelector('.sw-winfo');
    if (wz) {
      const S1 = swSiec(), x1 = P.sw.pkt[P.sw.wiersz], w1 = swPrzejscie(S1, [x1]), war = [x1, ...w1.map(W_ => W_.Y[0])];
      const zgas = () => { wz.classList.remove('wyb'); wz.querySelectorAll('.akt').forEach(e => e.classList.remove('akt')); };
      const pokazW = e => {
        const g = e.target.closest('.sw-wz');
        if (!g) return;
        zgas(); wz.classList.add('wyb'); g.classList.add('akt');
        const l = +g.dataset.l, j = +g.dataset.j, n = k => fx(k, 2), np = k => (k < 0 ? `(${n(k)})` : n(k));
        if (l === 0) {
          wz.querySelectorAll(`.sw-e[data-l="1"][data-i="${j}"]`).forEach(x => x.classList.add('akt'));
          winfo.innerHTML = `x${j + 1} = ${n(x1[j])}: trafia do każdego z ${SW_ROZ[1]} neuronów warstwy 1, za każdym razem z inną wagą`;
          return;
        }
        wz.querySelectorAll(`.sw-e[data-l="${l}"][data-j="${j}"]`).forEach(x => x.classList.add('akt'));
        const Wl = S1[l - 1].W[j], prev = war[l - 1], z = w1[l - 1].Z[0][j], b = S1[l - 1].b[j], ost = l === SW_ROZ.length - 1;
        const suma = prev.map((v, k) => `${np(Wl[k])}·${np(v)}`).join(' + ') + ` + ${np(b)}`;
        winfo.innerHTML = ost ? `z${j + 1} = ${suma} = <b>${fx(z, 3)}</b>&emsp;p = softmax(z)${j + 1} = <b>${fx(war[l][j], 3)}</b>`
          : `h${l}[${j + 1}] = SiLU(${suma}) = SiLU(${fx(z, 3)}) = <b>${fx(war[l][j], 3)}</b>`;
      };
      wz.onmouseover = pokazW; wz.onclick = pokazW; wz.onmouseleave = zgas;
    }
    // podświetlanie: skąd powstała komórka Z albo Y
    const sc = el.querySelector('.sw-scena'), info = el.querySelector('.sw-info');
    if (!sc) return;
    const L = swPrzejscie(swSiec(), P.sw.pkt)[P.sw.war], l = P.sw.war, nX = l === 0 ? 'X' : `H${l}`;
    const czysc = () => sc.querySelectorAll('.zr,.cel').forEach(x => x.classList.remove('zr', 'cel'));
    const zaznacz = (sel, kl) => sc.querySelectorAll(sel).forEach(x => x.classList.add(kl));
    const pokaz = e => {
      const c = e.target.closest('.swc');
      if (!c || !sc.contains(c)) return;
      czysc();
      const m = c.dataset.m, r = +c.dataset.wr, k = +c.dataset.wc;
      c.classList.add('cel');
      if (m === 'Z' || m === 'Y') {
        zaznacz(`[data-m="X"][data-wr="${r}"]`, 'zr'); zaznacz(`[data-m="W"][data-wc="${k}"]`, 'zr'); zaznacz(`[data-m="b"][data-wc="${k}"]`, 'zr');
        zaznacz(`[data-m="${m === 'Z' ? 'Y' : 'Z'}"][data-wr="${r}"][data-wc="${k}"]`, 'cel');
        const iloczyny = L.X[r].map((x, q) => `${fx(x, 2)}·${L.Wt[q][k] < 0 ? `(${fx(L.Wt[q][k], 2)})` : fx(L.Wt[q][k], 2)}`).join(' + ');
        const z = L.Z[r][k];
        info.innerHTML = `z[${r + 1}, ${k + 1}] = ${iloczyny} + ${L.b[k] < 0 ? `(${fx(L.b[k], 2)})` : fx(L.b[k], 2)} = <b>${fx(z, 3)}</b>&emsp;` +
          (L.ost ? `p = exp(z${k + 1}) / (exp(z1) + exp(z2)) = <b>${fx(L.Y[r][k], 3)}</b>` : `SiLU(${fx(z, 3)}) = <b>${fx(L.Y[r][k], 3)}</b>`);
      } else if (m === 'X') {
        zaznacz(`[data-m="W"][data-wr="${k}"]`, 'zr'); zaznacz(`[data-m="Z"][data-wr="${r}"]`, 'zr');
        info.innerHTML = `${nX}[${r + 1}, ${k + 1}] = ${fx(L.X[r][k], 3)}: mnoży się przez wiersz ${k + 1} macierzy Wᵀ i trafia do każdej liczby wiersza ${r + 1} w Z`;
      } else if (m === 'W' || m === 'b') {
        zaznacz(`[data-m="Z"][data-wc="${k}"]`, 'zr');
        if (m === 'W') zaznacz(`[data-m="X"][data-wc="${r}"]`, 'zr');
        info.innerHTML = m === 'W' ? `Wᵀ[${r + 1}, ${k + 1}] = ${fx(L.Wt[r][k], 3)}: waga od wejścia ${r + 1} do neuronu ${k + 1}, ta sama dla wszystkich 8 punktów`
          : `b[${k + 1}] = ${fx(L.b[k], 3)}: bias neuronu ${k + 1}, dodawany do całej kolumny Z`;
      }
    };
    sc.onmouseover = pokaz;
    sc.onclick = pokaz;
    sc.onmouseleave = () => { czysc(); };
  },
});

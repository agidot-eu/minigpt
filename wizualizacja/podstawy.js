// podstawy.js - fundamenty: tensory, mnożenie macierzy, neuron, aktywacja, softmax, strata, gradient, backprop, AdamW.
'use strict';

// GELU z GPT-2 i GPT-3, tylko do porównań w Fundamentach; MiniGPT używa silu z silnik.js.
// erf: przybliżenie Abramowitz-Stegun 7.1.26, błąd do 1,5e-7
function erf(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x < 0 ? -y : y;
}
const gelu = x => x * 0.5 * (1 + erf(x / Math.SQRT2));

const P = { mA: null, mB: null, mSel: [0, 0], krokT: 0, n: { x: [1, -0.5, 2], w: [0.8, -1.2, 0.5], b: 0.1, f: 'silu' }, ax: 1,
  sm: null, smT: 1, smMask: [], pS: 0.25, gw: -1.5, glr: 0.2, ghist: [], bp: { w: 0.8, b: 0.2 }, bpHist: [], adK: 25 };

strona({
  id: 'podstawy', t: 'Fundamenty', g: 'podstawy',
  r() {
    const lista = [
      ['wektory', 'Lista liczb, a na płaszczyźnie strzałka. Dodawanie, długość, iloczyn skalarny i podobieństwo.'],
      ['macierze', 'Tabela liczb. Dodawanie, transpozycja i mnożenie przez wektor i macierz, każde z rysunkiem.'],
      ['tensor', 'Tablica liczb z kształtem. Wszystko w modelu to tensory: tekst, wagi, wyniki.'],
      ['tensorop', 'Co robią view, transpose, cat, sum, softmax i broadcasting z kształtem i z każdą liczbą.'],
      ['funkcje', 'sum, mean, softmax, RMSNorm i reszta funkcji potrzebnych w LLM, każda narysowana na tabeli liczb.'],
      ['matmul', 'Najważniejsza operacja: prawie całe liczenie LLM to mnożenie macierzy.'],
      ['neuron', 'Suma ważona wejść plus bias, przepuszczona przez funkcję. Warstwa to wiele neuronów naraz.'],
      ['spojrzenia', 'Dwa sposoby czytania W @ e: przeniesienie punktu do innej przestrzeni albo zestaw filtrów.'],
      ['aktywacja', 'Nieliniowa funkcja po warstwie liniowej. Bez niej sieć byłaby jednym mnożeniem macierzy.'],
      ['siecwiel', 'Kilka warstw jedna po drugiej: każda to macierz, a wynik jednej jest wejściem następnej.'],
      ['softmax', 'Zamienia dowolne liczby na prawdopodobieństwa. W atencji i na wyjściu.'],
      ['strata', 'Jedna liczba mówiąca, jak bardzo model się myli. Trening ją zmniejsza.'],
      ['gradient', 'Kierunek, w którym strata rośnie najszybciej. Idziemy w przeciwną stronę.'],
      ['backprop', 'Jak policzyć gradient dla każdej wagi naraz: reguła łańcuchowa od końca.'],
      ['adam', 'Sposób robienia kroków: z pędem i osobną skalą dla każdej wagi.'],
    ];
    return `<h1>Fundamenty: sam dół</h1>
    <p class="lead">Wszystko, co dzieje się w MiniGPT, składa się z kilku operacji. Każda strona ma interaktywny przykład; liczby możesz zmieniać.</p>
    <ol class="drabina">${lista.map(([id, o]) => `<li><a href="#${id}"><b>${esc(STRONA[id].t)}</b></a>. ${esc(o)}</li>`).join('')}</ol>`;
  },
});

// ---------------- TENSOR ----------------
strona({
  id: 'tensor', t: 'Tensory i kształty', g: 'podstawy', rodzic: 'podstawy',
  r() {
    const d = dane('prefill'), T = d.T, Tt = 3, Cc = 8, Hh = 2, Dd = 4, k = P.krokT;
    const kom = (v) => `<span class="kom h${Math.floor((v % Cc) / Dd)}">${v}</span>`;
    let siatka;
    if (k === 0) siatka = `<div class="tsr"><p>[T=3, C=8]</p>${Array.from({ length: Tt }, (_, t) => `<div class="rz">${Array.from({ length: Cc }, (_, c) => kom(t * Cc + c)).join('')}</div>`).join('')}</div>`;
    else if (k === 1) siatka = `<div class="tsr"><p>[T=3, H=2, D=4]</p>${Array.from({ length: Tt }, (_, t) => `<div class="rz">${Array.from({ length: Hh }, (_, h) => `<span class="gr">${Array.from({ length: Dd }, (_, x) => kom(t * Cc + h * Dd + x)).join('')}</span>`).join('')}</div>`).join('')}</div>`;
    else siatka = `<div class="tsr dwa">${Array.from({ length: Hh }, (_, h) => `<div><p>głowa ${h}: [T=3, D=4]</p>${Array.from({ length: Tt }, (_, t) => `<div class="rz">${Array.from({ length: Dd }, (_, x) => kom(t * Cc + h * Dd + x)).join('')}</div>`).join('')}</div>`).join('')}</div>`;
    const opis = ['Wektory 3 tokenów po 8 liczb. Kolor mówi, do której głowy trafi liczba.',
      '<code>view(T, H, D)</code>: te same liczby w tej samej kolejności w pamięci, tylko inaczej podzielone. Nic się nie kopiuje.',
      '<code>transpose(0, 1)</code>: głowa staje się pierwszym wymiarem. Teraz każda głowa to osobna macierz [T, D] i można liczyć je równolegle.'];
    const tabela = [
      ['idx', 'id tokenów', `[1, ${T}]`, '[B, T]'], ['x', 'wektory tokenów', `[1, ${T}, ${C}]`, '[B, T, C]'],
      ['Wq(x)', 'pytania, jeszcze razem', `[1, ${T}, ${C}]`, '[B, T, C]'], ['q', 'pytania w głowach', `[1, ${NH}, ${T}, ${HD}]`, '[B, H, T, D]'],
      ['weights', 'wagi atencji', `[1, ${NH}, ${T}, ${T}]`, '[B, H, T, T]'], ['h', 'neurony MLP', `[1, ${T}, ${NM}]`, '[B, T, N]'],
      ['logits', 'logity', `[1, ${T}, ${V}]`, '[B, T, V]'], ['tok_emb', 'tabela embeddingów (waga)', `[${V}, ${C}]`, '[V, C]'],
    ];
    return `<h1>Tensory i kształty</h1>
    <p class="lead">Tensor to tablica liczb o dowolnej liczbie wymiarów. Liczba to tensor 0D, wektor 1D, macierz 2D. W LLM prawie wszystko ma 3 albo 4 wymiary.
    Kształt (<code>shape</code>) to lista długości wymiarów. Połowa błędów w kodzie modeli to złe kształty, więc warto je czytać jak zdania.</p>
    <h2>Tensory MiniGPT dla bieżącego promptu</h2>
    <div class="scroll"><table><thead><tr><th>nazwa</th><th>co to</th><th>kształt teraz</th><th>wymiary</th></tr></thead>
    <tbody>${tabela.map(r => `<tr>${r.map((c, j) => `<td>${j > 1 ? `<code>${c}</code>` : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p>B: ile tekstów naraz (batch). T: ile tokenów. C: wymiar wektora (${C}). H: głowy (${NH}). D: liczb na głowę (${HD}). N: neurony MLP (${NM}). V: słownik (${V}).</p>
    <h2>Podział na głowy krok po kroku</h2>
    <p>Tak model zamienia wektor ${C} liczb na ${NH} głowy po ${HD}. Tu mniejszy przykład: 3 tokeny, 8 liczb, 2 głowy po 4.</p>
    <div class="przelaczniki">${['[T, C]', 'view', 'transpose'].map((x, i) => `<button class="mini${i === k ? ' akt' : ''}" data-kt="${i}">${i + 1}. ${x}</button>`).join('')}</div>
    ${siatka}
    <p>${opis[k]}</p>
    <h2>Broadcasting</h2>
    <p>Wyniki atencji <code>scores</code> mają kształt [B, H, T, T], a maska tylko [T, T]. PyTorch dopasowuje kształty od prawej i brakujące wymiary B i H „powiela” bez kopiowania. Każda głowa w każdym tekście dostaje tę samą maskę. Tak samo tabela kątów <a href="#obrot">obrotu</a> [T, 8] pasuje do wszystkich głów naraz.</p>
    <h2>Batch</h2>
    <p>Wymiar B pozwala liczyć wiele tekstów naraz tymi samymi operacjami. W treningu B = 32; w generacji B = 1, ale serwery LLM łączą rozmowy wielu ludzi w jeden batch, bo GPU liczy 32 wektory prawie tak szybko jak jeden.</p>
    ${nizej(['tensorop', 'matmul', 'wektory', 'atencja'])}`;
  },
  po(el) { el.querySelectorAll('[data-kt]').forEach(b => b.onclick = () => { P.krokT = +b.dataset.kt; odswiez(); }); },
});

// ---------------- MATMUL ----------------
// Rysunek kształtów: A po lewej, B nad wynikiem, C na przecięciu.
// Wiersz A i kolumna B spotykają się w jednej komórce C; wspólny wymiar k znika.
Object.assign(P, { mk: { m: 3, kA: 4, kB: 4, n: 2 }, mkP: 'wlasne', mkT: 6, mkSel: [1, 0] });
const MK_PRESETY = [
  { id: 'wlasne', t: 'własne wymiary' },
  { id: 'wq', t: 'Wq', m: 'T', k: ['C', C], n: ['C', C], o: `Pytania Q: każdy z T wektorów mnożony przez tę samą macierz wag. Zmień T: rośnie tylko liczba wierszy wyniku, a macierz wag ${C}×${C} stoi w miejscu.` },
  { id: 'scores', t: 'Q · Kᵀ', m: 'T', k: ['D', HD], n: ['T', 'T'], o: `Wyniki atencji jednej głowy: Q [T, ${HD}] razy Kᵀ [${HD}, T]. Tu T jest w obu macierzach, więc wynik ma T × T liczb i rośnie z kwadratem długości tekstu.` },
  { id: 'wv', t: 'wagi · V', m: 'T', k: ['T', 'T'], n: ['D', HD], o: `Wagi atencji [T, T] razy V [T, ${HD}]. Znika wymiar T: każdy wiersz wyniku to średnia ważona T wektorów V.` },
  { id: 'w1', t: 'MLP W1', m: 'T', k: ['C', C], n: ['N', NM], o: `Bramki MLP: ${C} → ${NM}. Wynik jest szerszy niż wejście.` },
  { id: 'lm', t: 'lm_head', m: 'T', k: ['C', C], n: ['V', V], o: `Logity: dla każdej z T pozycji ${V} liczb, po jednej na token ze słownika. Przy T = 1 (decode) to wektor razy macierz.` },
  { id: 'dot', t: 'wektor · wektor', m: 1, k: ['k', 4], n: ['', 1], o: 'Iloczyn skalarny dwóch wektorów to mnożenie [1, k] @ [k, 1]. Zostaje [1, 1], czyli jedna liczba.' },
  { id: 'outer', t: 'iloczyn zewnętrzny', m: 3, k: ['', 1], n: ['n', 4], o: 'Odwrotnie: [m, 1] @ [1, n]. Wspólny wymiar ma długość 1, więc nic się nie sumuje, a każda para liczb daje jedną komórkę wyniku. Zwykłe mnożenie macierzy to suma k takich tabel.' },
];
function mkWymiary() {
  const p = MK_PRESETY.find(x => x.id === P.mkP) || MK_PRESETY[0];
  if (p.id === 'wlasne') return { ...P.mk, nm: 'm', nk: 'k', nn: 'n', p };
  const T = P.mkT, w = v => (v === 'T' ? T : v);
  return { m: w(p.m), kA: w(p.k[1]), kB: w(p.k[1]), n: w(p.n[1]), nm: typeof p.m === 'string' ? p.m : 'm', nk: p.k[0], nn: p.n[0], p };
}
function rysKsztalt(o) {
  const { m, kA, kB, n } = o, zle = kA !== kB;
  const Wmax = Math.min(640, Math.max(460, (window.innerWidth || 800) - 48));   // węższy ekran: przewijanie w poziomie
  const et = (nz, v) => (nz && nz !== String(v) ? `${nz} = ${v}` : String(v));
  // lewy margines na podpis wierszy A; o.gap: większy odstęp, gdy podpisy są długie (nazwy zamiast m, k, n)
  const L = Math.max(70, et(o.nm, m).length * 8 + 18), Tp = 34, G = o.gap || 14, R = 100, D = 40;
  const u = Math.max(1.2, Math.min(o.umax || 36, (Wmax - L - G - R) / (kA + n), 420 / (kB + m)));
  const na = o.na || 'A', nb = o.nb || 'B', nc = o.nc || 'C';   // nazwy macierzy na rysunku
  const ax = L, bx = L + kA * u + G, ay = Tp + kB * u + G;
  const cy = ay, W_ = bx + n * u + R, H_ = ay + m * u + D;
  const [si, sj] = [Math.min(o.sel[0], m - 1), Math.min(o.sel[1], n - 1)];
  const krawedz = (x1, y1, x2, y2, kl) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="mk-kr ${kl}"/>`;
  const siatka = (x, y, r, c) => (u >= 9 ? Array.from({ length: r - 1 }, (_, i) => `<line x1="${x}" x2="${x + c * u}" y1="${y + (i + 1) * u}" y2="${y + (i + 1) * u}" class="mk-s"/>`).join('') +
    Array.from({ length: c - 1 }, (_, j) => `<line y1="${y}" y2="${y + r * u}" x1="${x + (j + 1) * u}" x2="${x + (j + 1) * u}" class="mk-s"/>`).join('') : '');
  const kA_ = zle ? 'zle' : 'k', bY = Tp;
  let s = '';
  // A [m, kA]
  s += `<rect x="${ax}" y="${ay}" width="${kA * u}" height="${m * u}" class="mk-a"/>${siatka(ax, ay, m, kA)}`;
  // B [kB, n]
  s += `<rect x="${bx}" y="${bY}" width="${n * u}" height="${kB * u}" class="mk-b"/>${siatka(bx, bY, kB, n)}`;
  if (!zle) {
    // C [m, n] z pasami: wiersz A i kolumna B przechodzą przez C
    s += `<rect x="${bx}" y="${cy}" width="${n * u}" height="${m * u}" class="mk-c"/>`;
    s += `<rect x="${ax}" y="${ay + si * u}" width="${kA * u + G + n * u}" height="${u}" class="mk-pas"/>`;
    s += `<rect x="${bx + sj * u}" y="${bY}" width="${u}" height="${kB * u + G + m * u}" class="mk-pas"/>`;
    s += `<rect x="${ax}" y="${ay + si * u}" width="${kA * u}" height="${u}" class="mk-hl"/><rect x="${bx + sj * u}" y="${bY}" width="${u}" height="${kB * u}" class="mk-hl"/>`;
    s += `<rect x="${bx + sj * u}" y="${cy + si * u}" width="${u}" height="${u}" class="mk-hl mk-cel"/>`;
    s += siatka(bx, cy, m, n);
    s += `<rect x="${bx}" y="${cy}" width="${n * u}" height="${m * u}" class="mk-klik" data-mk-u="${u}" data-mk-x="${bx}" data-mk-y="${cy}"/>`;
  } else {
    s += `<rect x="${bx}" y="${cy}" width="${Math.max(n * u, 40)}" height="${Math.max(m * u, 24)}" class="mk-c zle"/><text x="${bx + Math.max(n * u, 40) / 2}" y="${cy + Math.max(m * u, 24) / 2 + 5}" text-anchor="middle" class="mk-t zle">?</text>`;
  }
  // krawędzie z wymiarami
  s += krawedz(ax, ay - 3, ax + kA * u, ay - 3, kA_) + `<text x="${ax + kA * u / 2}" y="${ay - 9}" text-anchor="middle" class="mk-t ${kA_}">${et(o.nk, kA)}</text>`;
  s += krawedz(ax - 3, ay, ax - 3, ay + m * u, 'm') + `<text x="${ax - 9}" y="${ay + m * u / 2 + 5}" text-anchor="end" class="mk-t m">${et(o.nm, m)}</text>`;
  s += krawedz(bx - 3, bY, bx - 3, bY + kB * u, kA_) + `<text x="${bx - 9}" y="${bY + kB * u / 2 + 5}" text-anchor="end" class="mk-t ${kA_}">${et(o.nkB || o.nk, kB)}</text>`;
  s += krawedz(bx, bY - 3, bx + n * u, bY - 3, 'n') + `<text x="${bx + n * u / 2}" y="${bY - 9}" text-anchor="middle" class="mk-t n">${et(o.nn, n)}</text>`;
  if (!zle) {
    s += krawedz(bx + n * u + 3, cy, bx + n * u + 3, cy + m * u, 'm') + `<text x="${bx + n * u + 9}" y="${cy + m * u / 2 + 5}" class="mk-t m">${et(o.nm, m)}</text>`;
    s += krawedz(bx, cy + m * u + 3, bx + n * u, cy + m * u + 3, 'n');
  }
  // nazwy macierzy
  s += kA * u < 110 ? `<text x="${ax + kA * u}" y="${ay + m * u + 22}" text-anchor="end" class="mk-n">${na} [${m}, ${kA}]</text>`   // wąskie A: nazwa do prawej krawędzi, żeby nie wchodziła pod C
    : `<text x="${ax}" y="${ay + m * u + 22}" class="mk-n">${na} [${m}, ${kA}]</text>`;
  s += `<text x="${bx + n * u + 9}" y="${bY + 14}" class="mk-n">${nb} [${kB}, ${n}]</text>`;
  s += zle ? `<text x="${bx}" y="${cy + Math.max(m * u, 24) + 22}" class="mk-n zle">błąd: ${kA} ≠ ${kB}</text>`
    : `<text x="${n * u >= 90 ? bx + n * u : bx}" y="${cy + m * u + 22}"${n * u >= 90 ? ' text-anchor="end"' : ''} class="mk-n">${nc} [${m}, ${n}]</text>`;
  return `<div class="scroll"><svg viewBox="0 0 ${W_} ${H_}" width="${W_}" height="${H_}" class="mk-svg" role="img" aria-label="Kształty: ${na} [${m}, ${kA}] razy ${nb} [${kB}, ${n}]${zle ? ', błąd' : ` daje ${nc} [${m}, ${n}]`}">${s}</svg></div>`;
}
// Mnożenie partiami: stosy płaszczyzn [P, r, c]
function rysStosy() {
  const u = 9, dx = 9, dy = -9;
  const stos = (x, y, P_, r, c, kl, nap, nad) => {
    const ile = Math.min(P_, 4);
    let g = '';
    for (let p = ile - 1; p >= 0; p--) g += `<rect x="${x + p * dx}" y="${y + p * dy}" width="${c * u}" height="${r * u}" class="${kl}"/>`;
    return g + `<text x="${x}" y="${y + (ile - 1) * dy - 8}" class="mk-m">${nad}</text><text x="${x}" y="${y + r * u + 18}" class="mk-n">${nap}</text>`;
  };
  const znak = (x, y, z) => `<text x="${x}" y="${y}" text-anchor="middle" class="mk-z">${z}</text>`;
  const T = 6, pl = n => (n === 1 ? '1 płyta' : n < 5 ? `${n} płyty` : `${n} płyt`);
  const r1 = stos(10, 60, NH, T, HD / 2, 'mk-a', `[H=${NH}, T, ${HD}]`, pl(NH)) + znak(112, 94, '@') + stos(132, 60, NH, HD / 2, T, 'mk-b', `[H=${NH}, ${HD}, T]`, pl(NH))
    + znak(216, 94, '=') + stos(236, 60, NH, T, T, 'mk-c', `[H=${NH}, T, T]`, pl(NH));
  const r2 = stos(10, 210, 32, T, C / 4, 'mk-a', '[B=32, T, 32]', 'widać 4 z 32 płyt') + znak(130, 244, '@') + stos(150, 210, 1, C / 4, 12, 'mk-b', '[32, 64]', 'jedna, wspólna')
    + znak(278, 244, '=') + stos(298, 210, 32, T, 12, 'mk-c', '[B=32, T, 64]', pl(32));
  return `<div class="scroll"><svg viewBox="0 0 450 300" width="450" height="300" class="mk-svg" role="img" aria-label="Mnożenie partiami: [H, T, 16] @ [H, 16, T] = [H, T, T] oraz [B, T, 32] @ [32, 64] = [B, T, 64]">${r1}${r2}</svg></div>`;
}

function losujMac() {
  const l = () => Math.floor(Math.random() * 7) - 3;
  P.mA = Array.from({ length: 3 }, () => Array.from({ length: 4 }, l));
  P.mB = Array.from({ length: 4 }, () => Array.from({ length: 2 }, l));
}
strona({
  id: 'matmul', t: 'Mnożenie macierzy', g: 'podstawy', rodzic: 'podstawy',
  r() {
    if (!P.mA) losujMac();
    const A = P.mA, B = P.mB, Cm = A.map(r => [0, 1].map(j => r.reduce((s, a, k) => s + a * B[k][j], 0)));
    const [si, sj] = P.mSel;
    const mac = (M, kl, f) => `<div class="mac ${kl}">${M.map((r, i) => `<div class="rz">${r.map((v, j) => `<span class="${f(i, j)}"${kl === 'mc' ? ` data-ij="${i},${j}" role="button" tabindex="0"` : ''}>${v}</span>`).join('')}</div>`).join('')}</div>`;
    const suma = A[si].map((a, k) => `${a}·${B[k][sj]}`).join(' + ');
    const lin = [
      ['Wq, Wk, Wv', `[T, ${C}] @ [${C}, ${C}]`, `[T, ${C}]`], ['scores', `[H, T, ${HD}] @ [H, ${HD}, T]`, '[H, T, T]'], ['weights @ V', `[H, T, T] @ [H, T, ${HD}]`, `[H, T, ${HD}]`],
      ['Wo', `[T, ${C}] @ [${C}, ${C}]`, `[T, ${C}]`], ['MLP W1, W3', `[T, ${C}] @ [${C}, ${NM}]`, `[T, ${NM}]`], ['MLP W2', `[T, ${NM}] @ [${NM}, ${C}]`, `[T, ${C}]`], ['lm_head', `[T, ${C}] @ [${C}, ${V}]`, `[T, ${V}]`],
    ];
    return `<h1>Mnożenie macierzy</h1>
    <p class="lead">Element C[i, j] to iloczyn skalarny wiersza i z A i kolumny j z B: mnożymy parami i sumujemy. Kliknij albo najedź na komórkę wyniku.</p>
    <div class="matmul">${mac(A, 'ma', (i) => (i === si ? 'hl' : ''))}<b>×</b>${mac(B, 'mb', (i, j) => (j === sj ? 'hl' : ''))}<b>=</b>${mac(Cm, 'mc', (i, j) => (i === si && j === sj ? 'hl' : ''))}</div>
    <p class="wzor">C[${si}, ${sj}] = ${suma} = <b>${Cm[si][sj]}</b></p>
    <p><button id="losuj-m">Losuj inne liczby</button></p>
    <h2>Zasada kształtów</h2>
    <p>[m, k] @ [k, n] = [m, n]. Wewnętrzne wymiary muszą być równe (k), bo każdy element wyniku zużywa k mnożeń. Wynik ma m·n elementów, więc całość to m·k·n mnożeń i tyle samo dodawań.</p>
    ${this.ksztalty()}
    <h2>Więcej wymiarów: mnożenie płaszczyznami</h2>
    <p>W modelu tensory mają 3 albo 4 wymiary. Operator <code>@</code> mnoży zawsze <b>dwa ostatnie</b> wymiary, a wymiary z przodu (batch B, głowy H) traktuje jak stos osobnych macierzy: każda płaszczyzna liczy się osobno i równolegle.</p>
    ${rysStosy()}
    <p>Górny rząd: obie głowy atencji liczą Q · Kᵀ naraz. Dolny: warstwa liniowa. Macierz wag nie ma wymiaru B, więc PyTorch używa tej samej macierzy dla każdej z 32 płaszczyzn (to <a href="#tensorop">broadcasting</a>), bez kopiowania.</p>
    <h2>Warstwa liniowa to mnożenie macierzy</h2>
    <p><code>nn.Linear(32, 64)</code> trzyma macierz W [64, 32] i bias b [64] i liczy <b>y = x Wᵀ + b</b>. W MiniGPT wszystkie warstwy mają <code>bias=False</code>, czyli samo y = x Wᵀ. Każdy wiersz W to wagi jednego neuronu, więc macierz można czytać jako <a href="#spojrzenia">zestaw filtrów albo przeniesienie do innej przestrzeni</a>. Gdy x ma więcej wymiarów, jak [B, T, 32], mnożenie dzieje się dla każdego wektora osobno.</p>
    <h2>Wszystkie mnożenia w jednym bloku MiniGPT</h2>
    <div class="scroll"><table><thead><tr><th>gdzie</th><th>kształty</th><th>wynik</th></tr></thead><tbody>${lin.map(r => `<tr><td>${r[0]}</td><td><code>${r[1]}</code></td><td><code>${r[2]}</code></td></tr>`).join('')}</tbody></table></div>
    <p>Na jeden token przypada około 2 × liczba wag operacji: MiniGPT ≈ ${tysiace(2 * SLAD.parametry)}, GPT-3 ≈ 350 miliardów. GPU ma tysiące rdzeni, które liczą takie sumy równolegle; dlatego LLM liczy się na kartach graficznych.</p>
    ${nizej(['macierze', 'funkcje', 'wektory', 'neuron', 'spojrzenia', 'atencja'])}`;
  },
  ksztalty() {
    const w = mkWymiary(), zle = w.kA !== w.kB, p = w.p;
    const suw = (id, et, v, kl) => `<label class="mk-suw ${kl}">${et} = <b>${v}</b><input type="range" id="${id}" min="1" max="8" step="1" value="${v}"></label>`;
    const ster = p.id === 'wlasne'
      ? `<div class="suwaki mk-suwaki">${suw('mk-m', 'm (wiersze A)', w.m, 'm')}${suw('mk-ka', 'k w A (kolumny)', w.kA, zle ? 'zle' : 'k')}${suw('mk-kb', 'k w B (wiersze)', w.kB, zle ? 'zle' : 'k')}${suw('mk-n', 'n (kolumny B)', w.n, 'n')}</div>`
      : (typeof p.m === 'string' || p.k[1] === 'T' ? `<label for="mk-t">T, liczba tokenów = <b>${P.mkT}</b>${P.mkT === 1 ? ' (decode: jeden token)' : ''}</label><input type="range" id="mk-t" min="1" max="${BLOK}" step="1" value="${P.mkT}">` : '');
    const [si, sj] = [Math.min(P.mkSel[0], w.m - 1), Math.min(P.mkSel[1], w.n - 1)];
    const wynik = zle
      ? `<p class="wzor mk-blad">RuntimeError: mat1 and mat2 shapes cannot be multiplied (${w.m}x${w.kA} and ${w.kB}x${w.n})</p>
         <p>Tak PyTorch zgłasza złe kształty. Wiersz A ma ${odm(w.kA, 'liczbę', 'liczby', 'liczb')}, kolumna B ma ${w.kB}: nie da się ich pomnożyć parami. Ustaw oba k na tę samą wartość.</p>`
      : `<p class="wzor"><span class="mk-z-m">[${w.m}</span>, <span class="mk-z-k">${w.kA}]</span> @ [<span class="mk-z-k">${w.kB}</span>, <span class="mk-z-n">${w.n}]</span> = [<span class="mk-z-m">${w.m}</span>, <span class="mk-z-n">${w.n}</span>]<br>C[${si}, ${sj}] = wiersz ${si} z A · kolumna ${sj} z B</p>
         <div class="liczby"><div><b>${tysiace(w.m * w.n)}</b><span>liczb w wyniku (m·n)</span></div><div><b>${tysiace(w.m * w.kA * w.n)}</b><span>mnożeń (m·k·n)</span></div><div><b>${w.kA}</b><span>par na jedną komórkę (k znika)</span></div></div>`;
    return `<p>Na rysunku A stoi po lewej, B nad wynikiem, a wynik C na ich przecięciu. Każda komórka C leży w wierszu A i w kolumnie B, z których powstaje. Najedź albo dotknij komórki C. Kolory: <span class="mk-z-m">m</span> przechodzi z A do wyniku, <span class="mk-z-n">n</span> przechodzi z B, a <span class="mk-z-k">k</span> znika.</p>
    <div class="przelaczniki">${MK_PRESETY.map(x => `<button class="mini${x.id === p.id ? ' akt' : ''}" data-mkp="${x.id}">${esc(x.t)}</button>`).join('')}</div>
    ${ster}
    ${rysKsztalt({ ...w, sel: [si, sj] })}
    ${wynik}
    ${p.o ? `<p>${p.o}</p>` : '<p>Przesuń suwaki. Gdy k w A i k w B się różnią, mnożenie jest niemożliwe.</p>'}`;
  },
  po(el) {
    el.querySelectorAll('[data-ij]').forEach(c => { const f = () => { P.mSel = c.dataset.ij.split(',').map(Number); odswiez(); }; c.onclick = f; c.onmouseenter = f; c.onfocus = f; });
    el.querySelector('#losuj-m').onclick = () => { losujMac(); odswiez(); };
    el.querySelectorAll('[data-mkp]').forEach(b => b.onclick = () => { P.mkP = b.dataset.mkp; odswiez(); });
    [['mk-m', 'm'], ['mk-ka', 'kA'], ['mk-kb', 'kB'], ['mk-n', 'n']].forEach(([id, k]) => {
      const r = el.querySelector('#' + id);
      if (r) r.oninput = () => { P.mk[k] = +r.value; odswiez(); };
    });
    const t = el.querySelector('#mk-t');
    if (t) t.oninput = () => { P.mkT = +t.value; odswiez(); };
    const kl = el.querySelector('.mk-klik');
    if (kl) {
      const f = e => {
        const svg = kl.ownerSVGElement, b = svg.getBoundingClientRect(), sk = svg.viewBox.baseVal.width / b.width;
        const u = +kl.dataset.mkU, x = (e.clientX - b.left) * sk - kl.dataset.mkX, y = (e.clientY - b.top) * sk - kl.dataset.mkY;
        const w = mkWymiary(), i = Math.min(w.m - 1, Math.max(0, Math.floor(y / u))), j = Math.min(w.n - 1, Math.max(0, Math.floor(x / u)));
        if (i !== P.mkSel[0] || j !== P.mkSel[1]) { P.mkSel = [i, j]; odswiez(); }
      };
      kl.onmousemove = f; kl.onclick = f;
    }
  },
});

// ---------------- NEURON ----------------
const FA = { brak: x => x, relu: x => Math.max(0, x), silu, gelu, tanh: Math.tanh };
strona({
  id: 'neuron', t: 'Neuron i warstwa', g: 'podstawy', rodzic: 'podstawy',
  r() {
    const n = P.n, z = n.x.reduce((s, x, i) => s + x * n.w[i], 0) + n.b, y = FA[n.f](z);
    const kol = v => (v >= 0 ? 'var(--pos)' : 'var(--neg)');
    const svg = `<svg viewBox="0 0 420 230" class="neuron-svg">
      ${n.x.map((x, i) => `<line x1="70" y1="${45 + i * 70}" x2="250" y2="115" stroke="${kol(n.w[i])}" stroke-width="${1 + Math.abs(n.w[i]) * 3}"/>
        <circle cx="50" cy="${45 + i * 70}" r="24" class="wezel"/><text x="50" y="${50 + i * 70}" text-anchor="middle">${fx(x, 1)}</text>
        <text x="150" y="${70 + i * 30}" class="w-et">w${i + 1} = ${fx(n.w[i], 1)}</text>`).join('')}
      <circle cx="270" cy="115" r="34" class="wezel gl"/><text x="270" y="110" text-anchor="middle">Σ + b</text><text x="270" y="130" text-anchor="middle">${fx(z, 2)}</text>
      <line x1="304" y1="115" x2="340" y2="115" class="strz"/><text x="322" y="100" text-anchor="middle" class="w-et">${n.f}</text>
      <circle cx="378" cy="115" r="28" class="wezel wy"/><text x="378" y="120" text-anchor="middle">${fx(y, 2)}</text></svg>`;
    const suw = (id, v, a, b) => `<input type="range" id="${id}" min="${a}" max="${b}" step="0.1" value="${v}">`;
    return `<h1>Neuron i warstwa</h1>
    <p class="lead">Neuron mnoży każde wejście przez wagę, sumuje, dodaje bias i przepuszcza wynik przez funkcję aktywacji. Uczenie to dobieranie wag i biasu.</p>
    ${svg}
    <div class="suwaki">
      ${n.x.map((x, i) => `<label>wejście x${i + 1}: <b>${fx(x, 1)}</b>${suw('nx' + i, x, -3, 3)}</label>`).join('')}
      ${n.w.map((w, i) => `<label>waga w${i + 1}: <b>${fx(w, 1)}</b>${suw('nw' + i, w, -2, 2)}</label>`).join('')}
      <label>bias b: <b>${fx(n.b, 1)}</b>${suw('nb', n.b, -2, 2)}</label>
      <label for="nf">funkcja aktywacji</label><select id="nf">${Object.keys(FA).map(f => `<option${f === n.f ? ' selected' : ''}>${f}</option>`).join('')}</select>
    </div>
    <p class="wzor">z = ${n.x.map((x, i) => `${fx(x, 1)}·${fx(n.w[i], 1)}`).join(' + ')} + ${fx(n.b, 1)} = ${fx(z, 2)};  y = ${n.f}(z) = ${fx(y, 2)}</p>
    <h2>Warstwa = wiele neuronów = macierz</h2>
    <p>MLP w MiniGPT ma ${NM} neurony, a każdy dwa zestawy po ${C} wagi: bramkę i cechę. Wagi bramek to wiersze macierzy <code>W1</code> [${NM}, ${C}], więc cała warstwa to jedno mnożenie wektora przez macierz. Grubość linii wyżej to wielkość wagi, kolor to znak.</p>
    ${nizej(['spojrzenia', 'aktywacja', 'siecwiel', 'matmul', 'mlp'])}`;
  },
  po(el) {
    const n = P.n;
    n.x.forEach((_, i) => { el.querySelector('#nx' + i).onchange = e => { n.x[i] = +e.target.value; odswiez(); }; el.querySelector('#nw' + i).onchange = e => { n.w[i] = +e.target.value; odswiez(); }; });
    el.querySelector('#nb').onchange = e => { n.b = +e.target.value; odswiez(); };
    el.querySelector('#nf').onchange = e => { n.f = e.target.value; odswiez(); };
    el.querySelectorAll('.suwaki input[type=range]').forEach(r => r.addEventListener('input', () => { r.parentElement.querySelector('b').textContent = fx(+r.value, 1); }));
  },
});

// ---------------- AKTYWACJA ----------------
strona({
  id: 'aktywacja', t: 'Funkcja aktywacji', g: 'podstawy', rodzic: 'podstawy',
  r() {
    const xs = Array.from({ length: 121 }, (_, i) => -4 + i * (8 / 120));
    const x = P.ax;
    const W1 = [[1, 2], [0, 1]], W2 = [[2, 0], [1, 1]];
    const mm = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, a, k) => s + a * B[k][j], 0)));
    const W21 = mm(W2, W1);
    return `<h1>Funkcja aktywacji</h1>
    <p class="lead">Po warstwie liniowej neuron przepuszcza wynik przez nieliniową funkcję. MiniGPT używa SiLU, tak jak nowe modele, na przykład Llama: dla dużych x przepuszcza x, dla ujemnych prawie zero, z gładkim przejściem. GPT-2 i GPT-3 używały bardzo podobnej funkcji GELU.</p>
    ${wykres([{ p: xs.map(v => [v, Math.max(0, v)]), kl: 'l-val', opis: 'ReLU' }, { p: xs.map(v => [v, Math.tanh(v)]), kl: 'l-lr', opis: 'tanh' }, { p: xs.map(v => [v, silu(v)]), kl: 'l-ink', opis: 'SiLU' }],
      { h: 260, ymin: -1.2, ymax: 4, xmin: -4, xmax: 4, fx: v => fx(v, 0), extra: (X, Y) => `<line x1="${X(x)}" x2="${X(x)}" y1="${Y(-1.2)}" y2="${Y(4)}" class="ref"/><circle cx="${X(x)}" cy="${Y(silu(x))}" r="5" class="l-zolty"/>` })}
    <label for="ax">x = <b>${fx(x, 2)}</b></label><input type="range" id="ax" min="-4" max="4" step="0.05" value="${x}">
    <div class="liczby"><div><b>${fx(silu(x), 3)}</b><span>SiLU(x)</span></div><div><b>${fx(gelu(x), 3)}</b><span>GELU(x)</span></div><div><b>${fx(Math.max(0, x), 3)}</b><span>ReLU(x)</span></div><div><b>${fx(Math.tanh(x), 3)}</b><span>tanh(x)</span></div></div>
    <h2>Po co nieliniowość</h2>
    <p>Dwie warstwy liniowe jedna po drugiej to wciąż jedna warstwa liniowa: W2 (W1 x) = (W2 W1) x. Przykład: W1 = [[1, 2], [0, 1]], W2 = [[2, 0], [1, 1]], ich iloczyn to [[${W21[0].join(', ')}], [${W21[1].join(', ')}]].
    Bez aktywacji 96 warstw GPT-3 dałoby się zastąpić jedną macierzą. Nieliniowość pozwala sieci budować z prostych kawałków dowolnie skomplikowane funkcje.</p>
    <p>SiLU(x) = x · σ(x), gdzie σ(x) = 1 / (1 + e⁻ˣ) to sigmoid, liczba od 0 do 1: x mnożone przez to, „jak bardzo warto je przepuścić”. GELU robi to samo, tylko zamiast sigmoidu bierze dystrybuantę rozkładu normalnego.</p>
    <p>W <a href="#mlp">MLP</a> MiniGPT SiLU nie stoi sama: jej wynik jest bramką, przez którą mnoży się drugą liczbę, cechę. Ten układ nazywa się SwiGLU.</p>
    ${nizej(['siecwiel', 'neuron', 'mlp'])}`;
  },
  po(el) { const r = el.querySelector('#ax'); r.onchange = () => { P.ax = +r.value; odswiez(); }; r.oninput = () => { r.previousElementSibling.querySelector('b').textContent = fx(+r.value, 2); }; },
});

// ---------------- SOFTMAX ----------------
const P_SM_TEKST = 'Ala ma kota. Kot śpi w domu. Gdzie jest kot? Kot jest w domu.\n';
strona({
  id: 'softmax', t: 'Softmax i temperatura', g: 'podstawy', rodzic: 'podstawy',
  r() {
    if (!P.sm) {
      const ids = koduj(P_SM_TEKST), R = forward(ids, null, 0), lg = wiersz(R.lm_head, ids.length - 1);
      P.sm = topk(lg, 5).map(([i, v]) => ({ id: i, v: Math.round(v * 10) / 10 }));
    }
    const T_ = P.smT, l = P.sm.map((x, i) => (P.smMask[i] ? -Infinity : x.v / T_));
    const m = Math.max(...l), e = l.map(v => (v === -Infinity ? 0 : Math.exp(v - m))), s = e.reduce((a, b) => a + b, 0), p = e.map(v => v / s);
    return `<h1>Softmax i temperatura</h1>
    <p class="lead">Softmax zamienia dowolne liczby (logity) na prawdopodobieństwa: każdą podnosi do potęgi e, potem dzieli przez sumę. Wynik jest dodatni i sumuje się do 1, a kolejność zostaje.
    Startowe logity to 5 najlepszych tokenów MiniGPT po tekście „${esc(P_SM_TEKST.replace('\n', '↵'))}”: zaczyna się nowa historia i model nie wie, od kogo.</p>
    <div class="scroll"><table class="sm"><thead><tr><th>token</th><th>logit</th><th>maska</th><th>logit / T</th><th>exp</th><th>p</th></tr></thead><tbody>
    ${P.sm.map((x, i) => `<tr><td><span class="chip">${esc(tt(x.id))}</span></td>
      <td><input type="range" id="sm${i}" min="-5" max="15" step="0.1" value="${x.v}" aria-label="logit ${i}"><b>${fx(x.v, 1)}</b></td>
      <td><input type="checkbox" id="smm${i}"${P.smMask[i] ? ' checked' : ''} aria-label="maska ${i}"></td>
      <td>${fx(l[i], 2)}</td><td>${l[i] === -Infinity ? '0' : fx(e[i], 3)}</td><td><b>${proc(p[i])}</b></td></tr>`).join('')}
    </tbody></table></div>
    <label for="smT">Temperatura T = <b>${fx(T_, 2)}</b></label><input type="range" id="smT" min="0.1" max="3" step="0.05" value="${T_}">
    ${slupki(P.sm.map((x, i) => ({ eh: `<span class="chip">${esc(tt(x.id))}</span>`, v: p[i], t: proc(p[i]) })), { max: 1 })}
    <p class="wzor">p_i = exp(z_i / T) / Σ_j exp(z_j / T)</p>
    <p>Przed potęgowaniem odejmujemy największy logit (tu ${fx(m, 2)}). Wynik się nie zmienia, a exp nie przepełnia liczb. <b>Maska</b> ustawia logit na −∞: exp(−∞) = 0, więc token znika. Tak działa maska przyczynowa w atencji i top-k w losowaniu.</p>
    <p>W MiniGPT softmax jest w dwóch miejscach: w atencji (wiersz wyników Q·K → wagi) i na wyjściu (logity → rozkład następnego tokenu).</p>
    ${nizej(['wyjscie', 'atencja', 'strata'])}`;
  },
  po(el) {
    P.sm.forEach((x, i) => {
      el.querySelector('#sm' + i).onchange = e => { x.v = +e.target.value; odswiez(); };
      el.querySelector('#sm' + i).oninput = e => { e.target.nextElementSibling.textContent = fx(+e.target.value, 1); };
      el.querySelector('#smm' + i).onchange = e => { P.smMask[i] = e.target.checked; odswiez(); };
    });
    const t = el.querySelector('#smT');
    t.onchange = () => { P.smT = +t.value; odswiez(); };
    t.oninput = () => { t.previousElementSibling.querySelector('b').textContent = fx(+t.value, 2); };
  },
});

// ---------------- STRATA ----------------
strona({
  id: 'strata', t: 'Entropia krzyżowa', g: 'podstawy', rodzic: 'podstawy',
  r() {
    const p = P.pS, xs = Array.from({ length: 100 }, (_, i) => 0.01 + i * 0.01);
    const tr = SLAD.trening, h = SLAD.historia, koniec = h.koniec.val;
    return `<h1>Strata: entropia krzyżowa</h1>
    <p class="lead">Model daje rozkład prawdopodobieństwa następnego tokenu. Strata na jednej pozycji to <b>−ln(p)</b>, gdzie p to prawdopodobieństwo, które model dał <b>poprawnemu</b> tokenowi.
    Pewna dobra odpowiedź (p = 1) kosztuje 0; pewna zła (p bliskie 0) kosztuje bardzo dużo.</p>
    ${wykres([{ p: xs.map(x => [x, -Math.log(x)]), kl: 'l-ink' }], { h: 240, ymin: 0, ymax: 4.7, xmin: 0, xmax: 1, fx: x => fx(x, 1),
      extra: (X, Y) => `<circle cx="${X(p)}" cy="${Y(Math.min(4.7, -Math.log(p)))}" r="6" class="l-zolty"/>` })}
    <label for="ps">p poprawnego tokenu = <b>${fx(p, 2)}</b></label><input type="range" id="ps" min="0.01" max="1" step="0.01" value="${p}">
    <div class="liczby"><div><b>${fx(-Math.log(p), 3)}</b><span>strata −ln p</span></div><div><b>${fx(1 / p, 1)}</b><span>perpleksja 1/p</span></div></div>
    <h2>Liczby z MiniGPT</h2>
    <p>Na starcie wszystkie ${V} tokenów są prawie równie prawdopodobne: p ≈ 1/${V}, strata ≈ ln ${V} = <b>${fx(Math.log(V), 2)}</b>. Krzywa treningu zaczęła się od ${fx(h.ewaluacje[0].val, 2)}.
    Na końcu średnia strata to <b>${fx(koniec, 2)}</b>, czyli perpleksja e^${fx(koniec, 2)} ≈ ${fx(Math.exp(koniec), 2)}: model waha się średnio tak, jakby wybierał spośród niecałych 1,5 tokenu.
    Reszta niepewności jest w samym tekście: imion i zwierząt na początku historii nie da się przewidzieć.</p>
    <p>W przykładzie treningowym strata na pozycjach waha się od ${fx(Math.min(...tr.strata_poz), 3)} do ${fx(Math.max(...tr.strata_poz), 2)}; średnia to ${fx(tr.strata, 3)}. ${nizej(['wyjscie'], 'Zobacz pozycje')}</p>
    <h2>Dlaczego logarytm</h2>
    <p>Prawdopodobieństwo całego tekstu to iloczyn prawdopodobieństw kolejnych tokenów. Logarytm zamienia iloczyn na sumę, więc stratę można liczyć i uśredniać po pozycjach. Minimalizowanie średniego −ln p to maksymalizowanie prawdopodobieństwa prawdziwego tekstu.</p>
    ${nizej(['gradient', 'softmax'])}`;
  },
  po(el) { const r = el.querySelector('#ps'); r.oninput = () => { P.pS = +r.value; odswiez(); }; },
});

// ---------------- GRADIENT ----------------
const fG = w => (w - 2) ** 2 + 0.5, dG = w => 2 * (w - 2);
strona({
  id: 'gradient', t: 'Pochodna i spadek gradientu', g: 'podstawy', rodzic: 'podstawy',
  r() {
    const w = P.gw, lr = P.glr, xs = Array.from({ length: 101 }, (_, i) => -2 + i * 0.08);
    const g = dG(w), hh = 1e-3, num = (fG(w + hh) - fG(w - hh)) / (2 * hh);
    const hist = P.ghist.concat([w]);
    return `<h1>Pochodna i spadek gradientu</h1>
    <p class="lead">Pochodna mówi, jak szybko rośnie funkcja, gdy trochę zwiększymy jej argument: to nachylenie stycznej. Żeby znaleźć minimum, robimy krok w przeciwną stronę: <b>w ← w − lr · f′(w)</b>.</p>
    ${wykres([{ p: xs.map(x => [x, fG(x)]), kl: 'l-ink' }, { p: hist.map(x => [x, fG(x)]), kl: 'l-tr', krop: true, r: 4 }], {
      h: 260, xmin: -2, xmax: 6, ymin: 0, ymax: 17, fx: x => fx(x, 0),
      extra: (X, Y) => `<line x1="${X(w - 1.2)}" y1="${Y(fG(w) - 1.2 * g)}" x2="${X(w + 1.2)}" y2="${Y(fG(w) + 1.2 * g)}" class="styczna"/><circle cx="${X(w)}" cy="${Y(fG(w))}" r="7" class="l-zolty"/>` })}
    <p class="wzor">f(w) = (w − 2)² + 0,5    f′(w) = 2(w − 2)</p>
    <div class="liczby"><div><b>${fx(w, 3)}</b><span>w</span></div><div><b>${fx(fG(w), 3)}</b><span>f(w), „strata”</span></div><div><b>${fx(g, 3)}</b><span>f′(w) wzorem</span></div><div><b>${fx(num, 3)}</b><span>f′(w) numerycznie</span></div></div>
    <label for="glr">krok uczenia lr = <b>${fx(lr, 2)}</b></label><input type="range" id="glr" min="0.02" max="1.1" step="0.02" value="${lr}">
    <p><button id="gkrok">Zrób krok</button> <button id="g10" class="drugi">10 kroków</button> <button id="greset" class="drugi">Od nowa</button></p>
    <p class="mala">Pochodna numerycznie: (f(w + 0,001) − f(w − 0,001)) / 0,002. Przy lr powyżej 1 kroki przeskakują minimum i rosną: trening „wybucha”. Przy bardzo małym lr idzie się wieki.</p>
    <h2>Od jednej wagi do ${tysiace(SLAD.parametry)}</h2>
    <p>Strata MiniGPT zależy od ${tysiace(SLAD.parametry)} wag. Pochodna po każdej z osobna (pochodna cząstkowa) mówi, jak zmiana tej jednej wagi zmienia stratę. Wszystkie razem to <b>gradient</b>: wektor ${tysiace(SLAD.parametry)} liczb, wskazujący kierunek najszybszego wzrostu straty.
    Krok treningu robi dokładnie to, co przycisk wyżej, tylko dla wszystkich wag naraz.</p>
    ${nizej(['backprop', 'adam'])}`;
  },
  po(el) {
    const krok = () => { P.ghist.push(P.gw); P.gw = Math.max(-50, Math.min(50, P.gw - P.glr * dG(P.gw))); };
    el.querySelector('#gkrok').onclick = () => { krok(); odswiez(); };
    el.querySelector('#g10').onclick = () => { for (let i = 0; i < 10; i++) krok(); odswiez(); };
    el.querySelector('#greset').onclick = () => { P.gw = -1.5; P.ghist = []; odswiez(); };
    const r = el.querySelector('#glr');
    r.onchange = () => { P.glr = +r.value; odswiez(); };
    r.oninput = () => { r.previousElementSibling.querySelector('b').textContent = fx(+r.value, 2); };
  },
});

// ---------------- BACKPROP ----------------
strona({
  id: 'backprop', t: 'Propagacja wsteczna', g: 'podstawy', rodzic: 'podstawy',
  r() {
    const x = 1.5, t = 4, { w, b } = P.bp;
    const z = w * x, y = z + b, e = y - t, L = e * e;
    const dL = 1, de = 2 * e, dy = de, dz = dy, db = dy, dw = dz * x;
    const hh = 1e-4, Lw = ww => (ww * x + b - t) ** 2, num = (Lw(w + hh) - Lw(w - hh)) / (2 * hh);
    const wez = (cx, cy, n, v, g, kl = '') => `<g class="bpw ${kl}"><rect x="${cx - 46}" y="${cy - 30}" width="92" height="60" rx="8"/>
      <text x="${cx}" y="${cy - 10}" text-anchor="middle" class="n">${n}</text><text x="${cx}" y="${cy + 8}" text-anchor="middle">${fx(v, 3)}</text>
      ${g == null ? '' : `<text x="${cx}" y="${cy + 24}" text-anchor="middle" class="g">grad ${fx(g, 3)}</text>`}</g>`;
    const str = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="strz"/>`;
    return `<h1>Propagacja wsteczna</h1>
    <p class="lead">Jak policzyć gradient dla tysięcy wag naraz? Model to łańcuch prostych operacji. Pochodną każdej znamy, a <b>reguła łańcuchowa</b> mówi, że pochodne w łańcuchu się mnoży.
    Wystarczy przejść graf raz od straty do wag. Tu najmniejsza sieć: jeden neuron bez aktywacji.</p>
    <div class="scroll"><svg viewBox="0 0 760 240" class="bp-svg">
      ${str(96, 35, 154, 92)}${str(96, 110, 154, 108)}${str(246, 100, 304, 100)}${str(396, 100, 444, 100)}${str(536, 100, 584, 100)}${str(96, 190, 304, 118)}
      ${wez(50, 35, 'w', w, dw, 'par')}${wez(50, 110, 'x', x, null)}${wez(50, 195, 'b', b, db, 'par')}
      ${wez(200, 100, 'z = w·x', z, dz)}${wez(350, 100, 'y = z + b', y, dy)}${wez(490, 100, 'e = y − t', e, de)}${wez(630, 100, 'L = e²', L, dL, 'strata')}
      <text x="490" y="160" text-anchor="middle" class="m">t = ${t} (cel)</text>
    </svg></div>
    <h2>Forward: od wejścia do straty</h2>
    <p class="wzor">z = ${fx(w, 2)} · ${fx(x, 1)} = ${fx(z, 3)};  y = z + ${fx(b, 2)} = ${fx(y, 3)};  e = y − ${t} = ${fx(e, 3)};  L = e² = ${fx(L, 3)}</p>
    <h2>Backward: od straty do wag</h2>
    <ol class="lancuch">
      <li>∂L/∂L = 1 (start)</li>
      <li>∂L/∂e = 2e = <b>${fx(de, 3)}</b> (pochodna kwadratu)</li>
      <li>∂L/∂y = ∂L/∂e · ∂e/∂y = ${fx(de, 3)} · 1 = <b>${fx(dy, 3)}</b></li>
      <li>∂L/∂b = ∂L/∂y · ∂y/∂b = ${fx(dy, 3)} · 1 = <b>${fx(db, 3)}</b></li>
      <li>∂L/∂z = ∂L/∂y · 1 = <b>${fx(dz, 3)}</b></li>
      <li>∂L/∂w = ∂L/∂z · ∂z/∂w = ${fx(dz, 3)} · x = ${fx(dz, 3)} · ${fx(x, 1)} = <b>${fx(dw, 3)}</b></li>
    </ol>
    <p class="zgodnosc">Sprawdzenie numeryczne: (L(w + 0,0001) − L(w − 0,0001)) / 0,0002 = ${fx(num, 3)}.</p>
    <p><button id="bpkrok">Krok spadku gradientu (lr = 0,05)</button> <button id="bpreset" class="drugi">Od nowa</button></p>
    <p class="mala">Po kroku: w ← w − 0,05 · ∂L/∂w, b ← b − 0,05 · ∂L/∂b. Strata kolejnych kroków: ${P.bpHist.concat([L]).map(v => fx(v, 3)).join(' → ')}</p>
    <h2>To samo w PyTorchu</h2>
    <pre class="kod-wycinek">w = torch.tensor(${fx(w, 2).replace(',', '.')}, requires_grad=True)
b = torch.tensor(${fx(b, 2).replace(',', '.')}, requires_grad=True)
L = (w * 1.5 + b - 4) ** 2      # forward: PyTorch zapisuje graf operacji
L.backward()                    # backward: reguła łańcuchowa od L do w i b
print(w.grad, b.grad)           # ${fx(dw, 3)}, ${fx(db, 3)}</pre>
    <p>W MiniGPT graf ma tysiące operacji (mnożenia macierzy, softmax, RMSNorm, SiLU), ale zasada jest ta sama. Autograd zna pochodną każdej operacji i w <code>loss.backward()</code> przechodzi graf wstecz, mnożąc i sumując. Gradient wagi używanej w kilku miejscach to suma gradientów ze wszystkich miejsc. Tak jest z każdą macierzą w bloku: ta sama <code>Wq</code> liczy pytania wszystkich tokenów.</p>
    ${nizej(['gradient', 'adam', 'trening'])}`;
  },
  po(el) {
    el.querySelector('#bpkrok').onclick = () => {
      const x = 1.5, t = 4, { w, b } = P.bp, e = w * x + b - t;
      P.bpHist.push(e * e); P.bp = { w: w - 0.05 * 2 * e * x, b: b - 0.05 * 2 * e }; odswiez();
    };
    el.querySelector('#bpreset').onclick = () => { P.bp = { w: 0.8, b: 0.2 }; P.bpHist = []; odswiez(); };
  },
});

// ---------------- ADAM ----------------
function sciezka(metoda, kroki) {
  const gr = ([x, y]) => [x, 16 * y];      // f = 0,5 x² + 8 y²
  let p = [-4, 1.2], m = [0, 0], v = [0, 0];
  const out = [p.slice()];
  for (let t = 1; t <= kroki; t++) {
    const g = gr(p);
    if (metoda === 'sgd') p = p.map((x, i) => x - 0.11 * g[i]);
    else {
      m = m.map((x, i) => 0.9 * x + 0.1 * g[i]);
      v = v.map((x, i) => 0.99 * x + 0.01 * g[i] ** 2);
      p = p.map((x, i) => x - 0.3 * (m[i] / (1 - 0.9 ** t)) / (Math.sqrt(v[i] / (1 - 0.99 ** t)) + 1e-8));
    }
    out.push(p.slice());
  }
  return out;
}
strona({
  id: 'adam', t: 'Optymalizator AdamW', g: 'podstawy', rodzic: 'podstawy',
  r() {
    const K = P.adK, sgd = sciezka('sgd', K), ad = sciezka('adam', K);
    const X = x => 210 + x * 40, Y = y => 120 - y * 70;
    const elip = [0.5, 2, 4.5, 8].map(c => `<ellipse cx="${X(0)}" cy="${Y(0)}" rx="${Math.sqrt(2 * c) * 40}" ry="${Math.sqrt(c / 8) * 70}" class="poziomica"/>`).join('');
    const linia = (pts, kl) => `<polyline points="${pts.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ')}" class="${kl}" fill="none"/>` +
      pts.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="2.5" class="${kl}"/>`).join('');
    const h = SLAD.historia;
    return `<h1>Optymalizator AdamW</h1>
    <p class="lead">Zwykły spadek gradientu robi krok lr · gradient dla każdej wagi. Adam robi dwie poprawki: pamięta średnią z ostatnich gradientów (<b>pęd</b>) i dzieli krok przez typową wielkość gradientu tej wagi (<b>osobna skala dla każdej wagi</b>).</p>
    <div class="scroll"><svg viewBox="0 0 420 240" class="adam-svg">${elip}${linia(sgd, 'l-val')}${linia(ad, 'l-tr')}
      <circle cx="${X(0)}" cy="${Y(0)}" r="4" class="l-zolty"/><text x="12" y="20" class="l-val et">SGD, lr 0,11</text><text x="12" y="38" class="l-tr et">Adam, lr 0,3</text></svg></div>
    <label for="adk">kroków: <b>${K}</b></label><input type="range" id="adk" min="1" max="80" step="1" value="${K}">
    <p>Dolina f = 0,5 x² + 8 y² jest stroma w pionie i płaska w poziomie, jak wiele kierunków w sieci neuronowej. SGD skacze w pionie i pełznie w poziomie. Adam w każdym kierunku robi kroki podobnej wielkości, więc idzie prosto do minimum.</p>
    <p class="wzor">m ← β₁ m + (1 − β₁) g     v ← β₂ v + (1 − β₂) g²     w ← w − lr · m̂ / (√v̂ + ε) − lr · λ · w</p>
    <p>m̂ i v̂ to m i v poprawione na start (na początku są zaniżone, bo zaczynają od zera). Ostatni człon to <b>weight decay</b> w wersji AdamW: każda waga jest lekko ściągana do zera, osobno od gradientu.</p>
    <h2>Ustawienia w MiniGPT</h2>
    <div class="liczby"><div><b>${fx(h.lr * 1000, 1)}·10⁻³</b><span>lr maksymalny</span></div><div><b>0,9 / 0,99</b><span>β₁ / β₂</span></div><div><b>0,01</b><span>weight decay λ</span></div><div><b>100</b><span>kroków rozgrzewki</span></div></div>
    <p>Adam trzyma dla każdej wagi dwie dodatkowe liczby (m i v), więc w treningu zajmuje 3 razy więcej pamięci niż same wagi. Dla 175 mld wag GPT-3 to jeden z głównych powodów, dla których trenuje się na setkach kart naraz.</p>
    ${nizej(['gradient', 'trening'])}`;
  },
  po(el) { const r = el.querySelector('#adk'); r.oninput = () => { P.adK = +r.value; odswiez(); }; },
});

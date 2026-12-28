// Część 4: jak uczy się cała sieć 2 -> 4 -> 3 -> 2. Gradient wraca przez trzy macierze, jeden punkt naraz (bez batcha).
// Wagi startowe są losowe, zaokrąglone do jednego miejsca. Wektory są wierszami, więc wstecz liczy się dz @ W3, bez obracania macierzy.
const WAGI = {
  W1: [[-0.8, -0.4], [-1.4, 1.4], [0.8, -1.1], [0.8, 1]], b1: [-0.1, 0.9, 0.6, 0.1],
  W2: [[1.3, -0.4, -0.1, -0.3], [-0.6, 0.7, 0.9, 1.2], [1, -0.3, 0.4, 1.5]], b2: [-0.4, -0.2, -0.4],
  W3: [[-0.6, 0.7, 0.1], [0.1, 0.4, -0.3]], b3: [-0.7, -0.6],
};
const WAGI2 = {                                                              // wagi z części 2, już po nauce
  W1: [[2.2, -1.3], [0.6, 1.5], [-2.2, -0.9], [0.3, 2.6]], b1: [-0.1, 3.3, -0.5, 0.8],
  W2: [[2.1, -0.6, 1.3, 1.5], [-0.2, 0.5, -0.4, -0.1], [-1.1, 1.9, -1.6, -2.4]], b2: [-0.7, 0.5, 1],
  W3: [[2.3, -0.3, -2.9], [-1.7, 0.3, 3]], b3: [0.7, -0.7],
};
const NAZWY = ['W1', 'b1', 'W2', 'b2', 'W3', 'b3'], KLASY = ['poza kółkiem', 'w kółku'], WE = [null, 'x', 'h1', 'h2'], ROZ = [2, 4, 3, 2], RUND = 60;
const GR = [null, 'ds1', 'ds2', 'dz'], SU = [null, 's1', 's2', 'z'];         // gradient i wynik warstwy przed relu
const KOL = ['dz', 'dW3', 'db3', 'dh2', 'ds2', 'dW2', 'db2', 'dh1', 'ds1', 'dW1', 'db1'];      // kolejność drogi wstecz
const lb = (n, a, b, c) => `${n} ${n === 1 ? a : n < 5 ? b : c}`, zero = v => Math.abs(v) < 1e-9;
const wKolku = x => Math.hypot(...x) < 1.2, odpow = x => (wKolku(x) ? [0, 1] : [1, 0]);
const razyW = (W, x) => W.map(r => r.reduce((s, v, j) => s + v * x[j], 0)), razyL = (g, W) => W[0].map((_, j) => g.reduce((s, v, i) => s + v * W[i][j], 0));
const zewn = (a, b) => a.map(v => b.map(u => v * u)), dodaj = (a, b) => a.map((v, i) => v + b[i]), relu = v => v.map(a => Math.max(0, a));
function przod(P, x) {
  const l = { x };
  l.m1 = razyW(P.W1, x); l.s1 = dodaj(l.m1, P.b1); l.h1 = relu(l.s1); l.m2 = razyW(P.W2, l.h1); l.s2 = dodaj(l.m2, P.b2); l.h2 = relu(l.s2); l.m3 = razyW(P.W3, l.h2); l.z = dodaj(l.m3, P.b3);
  l.e = l.z.map(Math.exp); l.suma = [l.e[0] + l.e[1]]; l.p = l.e.map(v => v / l.suma[0]); return l;
}
function doTylu(P, l, t) {
  l.dz = l.p.map((v, i) => v - t[i]); l.dW3 = zewn(l.dz, l.h2); l.db3 = l.dz;
  l.dh2 = razyL(l.dz, P.W3); l.ds2 = l.dh2.map((v, i) => (l.s2[i] > 0 ? v : 0)); l.dW2 = zewn(l.ds2, l.h1); l.db2 = l.ds2;
  l.dh1 = razyL(l.ds2, P.W2); l.ds1 = l.dh1.map((v, i) => (l.s1[i] > 0 ? v : 0)); l.dW1 = zewn(l.ds1, l.x); l.db1 = l.ds1; return l;
}
const popraw = (P, l, lr) => Object.fromEntries(NAZWY.map(n => [n, P[n].map((r, i) => (Array.isArray(r) ? r.map((v, j) => v - lr * l['d' + n][i][j]) : r - lr * l['d' + n][i]))]));
const strata = (P, x) => -Math.log(przod(P, x).p[+wKolku(x)]);
const zaokr = P => Object.fromEntries(NAZWY.map(q => [q, P[q].map(r => (Array.isArray(r) ? r.map(v => zao(v, 4)) : zao(r, 4)))]));      // 4 miejsca, żeby kod pokazywał dokładnie te liczby
const PUNKTY = (() => { const a = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) a.push([i / 2, j / 2]); return a.map((_, k) => a[k * 37 % 121]); })();
const trafienia = P => PUNKTY.filter(x => (przod(P, x).p[1] > .5) === wKolku(x)).length;
let TOR_;                                                                    // wagi, średni błąd i trafienia po każdej rundzie
const TOR = () => (TOR_ ??= (() => {
  let P = WAGI; const stan = () => ({ P, blad: PUNKTY.reduce((s, x) => s + strata(P, x), 0) / 121, traf: trafienia(P) }), o = [stan()];
  for (let r = 0; r < RUND; r++) { for (const x of PUNKTY) P = popraw(P, doTylu(P, przod(P, x), odpow(x)), 0.1); o.push(stan()); }
  return o;
})());

const CZ = {
  start: { x: [1, 0.5], ...structuredClone(WAGI), lr: 0.1, hist: [], n: 0, dr: [3, 0] },
  licz(s) {
    const l = przod(s, s.x); for (const n of NAZWY) l[n] = s[n];
    l.t = odpow(s.x); l.lr = [s.lr]; l.lp = l.p.map(v => -Math.log(v)); l.il = l.lp.map((v, i) => (l.t[i] ? v : 0)); l.blad = [l.il[0] + l.il[1]];
    doTylu(s, l, l.t); for (const k of [1, 2]) l['g' + k] = l['s' + k].map(v => +(v > 0));
    const N = popraw(s, l, s.lr); for (const n of NAZWY) l['n' + n] = N[n];
    const l2 = przod(N, s.x); l.p2 = l2.p; l.blad2 = [strata(N, s.x)]; return l;
  },
  wymiary: (() => {
    const d2 = ['Dwie, bo są dwie odpowiedzi: numer 0 „poza kółkiem” i numer 1 „w kółku”.'], o = { x: { co: 'Jeden punkt.', d: [[2, ['Dwie współrzędne.']]] }, t: { co: 'Prawidłowa odpowiedź.', d: [[2, d2]] }, z: { co: 'Oceny.', d: [[2, d2]] }, e: { co: 'Potęgi ocen.', d: [[2, d2]] }, p: { co: 'Prawdopodobieństwa.', d: [[2, d2]] }, lp: { co: 'Minus logarytm prawdopodobieństw.', d: [[2, d2]] }, il: { co: 'Kara za każdą odpowiedź.', d: [[2, d2]] }, dz: { co: 'Gradient ocen.', d: [[2, d2]] } };
    for (const k of [1, 2, 3]) {
      const R = ROZ[k], K = ROZ[k - 1], wier = [`Tyle neuronów ma warstwa ${k}, a jeden neuron to jeden wiersz.`], ko = [`Tyle liczb wchodzi do warstwy ${k}, czyli tyle wag ma każdy jej neuron.`], jak = n => [`Tyle samo co w {${n}}. Gradient zawsze ma kształt tego, co poprawia.`], na = [`Po jednej liczbie na neuron, a warstwa ${k} ma ${lb(R, 'neuron', 'neurony', 'neuronów')}.`];
      Object.assign(o, { ['W' + k]: { co: `Wagi warstwy ${k}.`, d: [[R, wier], [K, ko]] }, ['b' + k]: { co: `Przesunięcia warstwy ${k}.`, d: [[R, na]] }, ['m' + k]: { co: `Wynik mnożenia W${k} @ ${WE[k]}.`, d: [[R, na]] },
        ['dW' + k]: { co: `Gradient wag warstwy ${k}.`, d: [[R, jak('W' + k)], [K, jak('W' + k)]] }, ['db' + k]: { co: `Gradient przesunięć warstwy ${k}.`, d: [[R, jak('b' + k)]] }, ['nW' + k]: { co: `Wagi warstwy ${k} po poprawce.`, d: [[R, wier], [K, ko]] }, ['nb' + k]: { co: `Przesunięcia warstwy ${k} po poprawce.`, d: [[R, na]] } });
      if (k < 3) Object.assign(o, { ['s' + k]: { co: `Wyniki neuronów warstwy ${k} przed relu.`, d: [[R, na]] }, ['h' + k]: { co: `Wynik warstwy ${k}.`, d: [[R, na]] }, ['dh' + k]: { co: `Gradient wyniku warstwy ${k}.`, d: [[R, na]] }, ['ds' + k]: { co: `Gradient warstwy ${k} przed relu.`, d: [[R, na]] }, ['g' + k]: { co: `Które neurony warstwy ${k} są włączone.`, d: [[R, na]] } });
    }
    return o;
  })(),
  kod() {
    const T = '{torch}{kropka|.}', l = []; let nr = 0;
    const d = (k = '', n, id) => l.push([++nr, k && id ? `<b data-k="n">${k}</b>` : k, n ? kszH(n) : '', id]), kom = t => d(`<span class="kom2">${t}</span>`);
    const wek = (n, v, id) => d(`{${n}} {rowna|=} ${T}{tensor}{nawias|(}{lista|[}${v.map((a, i) => `{@${n}:${i}|${kod(a)}}`).join(', ')}{lista|]}{nawias|)}`, n, id);
    d('{import|import} {torch}'); d(); wek('x', S.x, 'x'); wek('t', L.t, 't'); d();
    for (const k of [1, 2, 3]) {
      const W = S['W' + k], sz = W[0].map((_, j) => Math.max(...W.map(r => kod(r[j]).length)));
      W.forEach((r, i) => d(`${i ? ' '.repeat(19) : `{W${k}} {rowna|=} ${T}{tensor}{nawias|(}{lista2|[}`}{lista2|[}${r.map((a, j) => ' '.repeat(sz[j] - kod(a).length) + `{@W${k}:${i},${j}|${kod(a)}}`).join(', ')}{lista2|]}${i === W.length - 1 ? '{lista2|]}{nawias|)}' : ','}`, i ? '' : 'W' + k, 'W'));
      wek('b' + k, S['b' + k], 'W');
    }
    d(`{lr} {rowna|=} {@lr:0|${kod(S.lr)}}`, '', 'lr'); d(); kom('# w przód: odpowiedź i błąd');
    for (const k of [1, 2]) { d(`{s${k}} {rowna|=} {W${k}} {malpa|@} {${WE[k]}} {plus|+} {b${k}}`, 's' + k, 's' + k); d(`{h${k}} {rowna|=} ${T}{relu}{nawias|(}{s${k}}{nawias|)}`, 'h' + k, 'h' + k); }
    d('{z} {rowna|=} {W3} {malpa|@} {h2} {plus|+} {b3}', 'z', 'z'); d(`{p} {rowna|=} ${T}{softmax}{nawias|(}{z}, {dim}{rownaP|=}{dim0|0}{nawias|)}`, 'p', 'p');
    d(`{blad} {rowna|=} {minusL|-}{nawiasG|(}{t} {pole|*} ${T}{log}{nawias|(}{p}{nawias|)}{nawiasG|)}{sum|.sum()}`, '', 'blad'); l.at(-1)[2] = h('skal', '[ ]');
    d(); kom('# wstecz: gradient, od błędu do wag'); d('{dz} {rowna|=} {p} {minusT|-} {t}', 'dz', 'dz');
    for (const k of [3, 2, 1]) {
      if (k < 3) { d(`{dh${k}} {rowna|=} {${GR[k + 1]}} {malpaL|@} {W${k + 1}}`, 'dh' + k, 'dh' + k); d(`{ds${k}} {rowna|=} {dh${k}} {pole|*} {nawiasG|(}{s${k}} {wieksze|>} {zeroP|0}{nawiasG|)}`, 'ds' + k, 'ds' + k); }
      d(`{dW${k}} {rowna|=} ${T}{outer}{nawias|(}{${GR[k]}}, {${WE[k]}}{nawias|)}`, 'dW' + k, 'dW' + k); d(`{db${k}} {rowna|=} {${GR[k]}}`, 'db' + k, 'db' + k);
    }
    d(); kom('# poprawka');
    for (const k of [3, 2, 1]) for (const n of ['W' + k, 'b' + k]) d(`{n${n}|${n}} {rowna|=} {${n}} {minusG|-} {lr} {razyL|*} {d${n}}`, 'n' + n, 'n' + k);
    return l;
  },
  warstwaLinii: l => (l === 'z' || l === 'dz' ? 3 : /\d$/.test(l ?? '') ? +l.at(-1) : null),
  sledzone(n) { const l = KR.l, k = this.warstwaLinii(l); return ['p', 'blad', 'dz'].includes(l) ? ['z', 'p', 't', 'e', 'lp', 'il', 'dz'].includes(n) : l?.startsWith('dh') ? n === l : !!k && ['W', 'b', 'm', 's', 'g', 'dW', 'db', 'nW', 'nb', 'ds', 'dh', 'h'].map(a => a + k).concat(k === 3 ? ['z', 'dz'] : []).includes(n); },

  kroki: (() => {
    const wyl = k => { const a = L['s' + k].flatMap((v, i) => (v > 0 ? [] : [i])); return a.length ? `Teraz ${a.length === 1 ? 'wyłączony jest neuron' : 'wyłączone są neurony'} ${a.join(', ')}.` : 'Teraz wszystkie są włączone.'; };
    const prawda = () => +wKolku(S.x), pr = () => `{@p:${prawda()}|${fx(L.p[prawda()] * 100, 1)}%}`;
    return [
      { t: () => 'To samo co w części 3, tylko przez trzy macierze', h: () => `Sieć z części 2, ale z losowymi wagami. Na prawidłową odpowiedź „${KLASY[prawda()]}” daje teraz ${pr()}. W przód liczymy odpowiedź i {blad|błąd}. Potem wracamy: {gradient} idzie od błędu przez {W3}, {W2} i {W1}, a każda waga dowiaduje się, ile zawiniła. Każda warstwa robi wstecz te same trzy ruchy, więc wystarczy zrozumieć jedną.` },
      { l: 'x', t: () => 'x: jeden punkt', h: () => 'Dwie liczby, jak wszędzie dotąd. Przeciągnij punkt na płaszczyźnie, a wszystko policzy się od nowa, także prawidłowa odpowiedź.' },
      { l: 't', t: () => 't: prawidłowa odpowiedź jako dwie liczby', h: () => `Sieć oddaje dwa prawdopodobieństwa, więc prawidłowa odpowiedź też ma dwie liczby: jedynkę przy tej dobrej i zero przy drugiej. Punkt leży ${KLASY[prawda()]}, więc jedynka stoi na pozycji {@t:${prawda()}|${prawda()}}. Idealna sieć oddałaby dokładnie {t}.` },
      { l: 'W', t: () => 'Trzydzieści pięć liczb na start', h: () => 'Trzy macierze i trzy wektory przesunięć, w tych samych kształtach co w części 2. Na początku to losowe liczby, sieć niczego jeszcze nie umie. To je wszystkie poprawia nauka, a poza nimi nie zmienia się nic.' },
      { l: 'lr', t: () => 'lr: jak duży krok', h: () => `Ta sama rola co w części 3: przez tę liczbę mnożymy gradient przed odjęciem. Teraz {@lr:0|${fx(S.lr)}}, jedna dla całej sieci.` },
      { l: 's1', e: 2, t: () => 's1: warstwa 1 przed relu', h: () => 'Znane z części 2: wiersz macierzy razy {x}, plus przesunięcie. Nowe jest tylko to, że wynik sprzed {relu} dostaje własną nazwę {s1}. Przyda się w drodze powrotnej, bo po nim poznamy, który neuron jest włączony.' },
      { l: 'h1', e: 3, t: () => 'h1: warstwa 1 po relu', h: () => `Ujemne na zero. ${wyl(1)} Zapamiętujemy {h1}, bo też będzie potrzebne wstecz.` },
      { l: 's2', e: 2, t: () => 's2: warstwa 2 przed relu', h: () => 'Trzy neurony patrzą na cztery liczby z warstwy 1.' },
      { l: 'h2', e: 3, t: () => 'h2: warstwa 2 po relu', h: () => wyl(2) },
      { l: 'z', e: 2, t: () => 'z: dwie oceny', h: () => `Ostatnia warstwa, bez relu. Ocena „poza kółkiem” to {@z:0|${fx(L.z[0], 3)}}, a „w kółku” {@z:1|${fx(L.z[1], 3)}}.` },
      { l: 'p', t: () => 'p: prawdopodobieństwa', h: () => `{softmax} zamienia oceny na liczby, które razem dają 1. Na prawidłową odpowiedź sieć daje ${pr()}.` },
      { l: 'blad', t: () => 'blad: kara za małe prawdopodobieństwo', h: () => `Liczy się tylko prawdopodobieństwo dobrej odpowiedzi, bo {t} zeruje resztę. {log|Logarytm} z minusem zamienia je na karę: dla 100% wynosi zero, dla 50% około 0,69, a im bliżej zera, tym szybciej rośnie. Teraz {@blad:0|${fx(L.blad[0], 4)}}.` },
      { l: 'dz', t: () => 'dz: jak błąd zależy od ocen', h: () => `Zaczynamy od końca. Softmax i logarytm liczone razem mają bardzo prosty gradient: {minusT|to, co jest, minus to, co powinno być}. Ocena „${KLASY[prawda()]}” ma gradient ujemny, {@dz:${prawda()}|${fx(L.dz[prawda()], 4)}}, czyli trzeba ją podnieść, a drugą obniżyć o tyle samo.` },
      { l: 'dW3', t: () => 'dW3: ile zawiniła każda waga warstwy 3', h: () => 'Jak w części 3: gradient wagi to gradient neuronu razy jej wejście. Neurony są dwa, wejścia trzy, więc {outer} mnoży każdy z każdym i od razu wychodzi tabela w kształcie {W3}. Wiersz to neuron, kolumna to wejście.' },
      { l: 'db3', t: () => 'db3: przesunięcia warstwy 3', h: () => 'Przesunięcie dodaje się bez mnożenia, więc dostaje gradient swojego neuronu bez zmian.' },
      { l: 'dh2', t: () => 'dh2: gradient przechodzi przez W3', h: () => `Tego nie było przy jednym neuronie. Wynik {h2} też wpływa na błąd, ale jego nie poprawiamy, tylko przekazujemy winę dalej. Każda liczba z h2 trafiła do obu ocen, więc zbiera winę z obu: {${GR[3]}} razy kolumna macierzy {W3}. Ta sama macierz, którą liczby szły w przód, teraz niesie gradient wstecz. Rachunek biegnie {malpaL|z góry na dół}, po kolumnach.` },
      { l: 'ds2', t: () => 'ds2: gradient przechodzi przez relu', h: () => `Włączony neuron przepuszcza gradient bez zmian, wyłączony go zatrzymuje. ${wyl(2)} ${L.s2.some(v => v <= 0) ? 'Przez taki neuron gradient dalej nie pójdzie.' : ''}` },
      { l: 'dW2', t: () => 'dW2: ile zawiniła każda waga warstwy 2', h: () => 'Dokładnie ten sam ruch co przy {dW3}: gradient neuronów razy ich wejścia, każdy z każdym. Zera w wierszu oznaczają wyłączony neuron, zera w kolumnie wejście równe zero.' },
      { l: 'db2', t: () => 'db2: przesunięcia warstwy 2', h: () => 'Znowu gradient neuronu bez zmian.' },
      { l: 'dh1', t: () => 'dh1: gradient przechodzi przez W2', h: () => 'Ten sam ruch co przy {dh2}. Każdy z czterech neuronów warstwy 1 zbiera winę od trzech neuronów warstwy 2, każdą pomnożoną przez wagę, która ich łączy.' },
      { l: 'ds1', t: () => 'ds1: gradient przechodzi przez relu', h: () => `Wyłączone neurony dostają zero. ${wyl(1)}` },
      { l: 'dW1', t: () => 'dW1: ile zawiniła każda waga warstwy 1', h: () => 'Koniec drogi. Wejściem jest sam punkt {x}. Dalej wstecz nie idziemy, bo punktu nie poprawiamy. Te wagi są najdalej od błędu, a i tak każda ma swój gradient.' },
      { l: 'db1', t: () => 'db1: przesunięcia warstwy 1', h: () => 'Komplet: 35 gradientów na 35 liczb. Policzyły się jednym przejściem wstecz, mniej więcej tyle samo pracy co w przód.' },
      { l: 'n3', t: () => 'Poprawka warstwy 3', h: () => `Teraz wzór z części 3, tylko na całej macierzy naraz: odejmij gradient pomnożony przez {lr}. Pole po polu, więc kształt {W3} się nie zmienia.` },
      { l: 'n2', t: () => 'Poprawka warstwy 2', h: () => 'To samo. Wagi z zerowym gradientem zostają takie, jakie były.' },
      { l: 'n1', t: () => 'Poprawka warstwy 1', h: () => 'I ostatnia macierz. Wszystkie gradienty policzyliśmy na starych wagach, dlatego poprawki stoją na samym końcu.' },
      { t: () => 'Czy pomogło?', h: () => `Z nowymi wagami sieć daje prawidłowej odpowiedzi {@p2:${prawda()}|${fx(L.p2[prawda()] * 100, 1)}%} zamiast ${pr()}. Błąd był {@blad:0|${fx(L.blad[0], 4)}}, a jest {@blad2:0|${fx(L.blad2[0], 4)}}. Kliknij „Powtórz z nowymi wagami”: poprawione liczby trafią do kodu i wszystko policzy się od nowa.` },
    ];
  })(),

  opisy: (() => {
    const o = {
      x: () => ['wektor, dane', 'x', [`Jeden punkt: [${S.x.map(v => fx(v)).join('; ')}]. Nauka go nie zmienia.`]],
      t: () => ['wektor, dane', 't', [`Prawidłowa odpowiedź: [${L.t.join('; ')}]. Jedynka stoi przy „${KLASY[+wKolku(S.x)]}”. Taki zapis nazywa się one-hot.`]],
      lr: () => ['liczba, wybiera ją człowiek', 'lr', [`Learning rate, wielkość kroku: ${fx(S.lr)}.`]],
      z: () => ['wektor, wynik warstwy 3', 'z', ['Dwie oceny: numer 0 dla „poza kółkiem”, numer 1 dla „w kółku”. Mogą być ujemne.']],
      p: () => ['wektor, odpowiedź sieci', 'p', [`Dwa prawdopodobieństwa: poza kółkiem ${fx(L.p[0] * 100, 1)}%, w kółku ${fx(L.p[1] * 100, 1)}%.`]],
      e: () => ['wektor, w środku softmax', 'exp(z)', ['Liczba e ≈ 2,718 podniesiona do potęgi każdej oceny. W kodzie jej nie widać, bo {softmax} liczy ją w środku.']],
      lp: () => ['wektor, w środku linii', '−log(p)', ['Kara, jaką dostałaby sieć, gdyby prawidłowa była ta odpowiedź.']],
      il: () => ['wektor, w środku linii', 't × −log(p)', ['Po pomnożeniu przez {t} zostaje tylko kara za prawidłową odpowiedź.']],
      blad: () => ['liczba, wynik', 'blad', [`Jedna liczba, która mówi, jak źle jest: ${fx(L.blad[0], 4)}. Zero znaczyłoby 100% na dobrą odpowiedź.`, 'Ten sposób liczenia nazywa się entropią krzyżową, po angielsku cross-entropy. Używa się go także w modelach językowych.']],
      gradient: () => ['pojęcie', 'gradient', ['Liczba, która mówi, jak szybko zmienia się błąd, gdy odrobinę zwiększymy daną wielkość. Ujemny: większa wartość zmniejszy błąd. Dodatni: powiększy.', 'Gradient macierzy to macierz tego samego kształtu: po jednej takiej liczbie na wagę.']],
      dz: () => ['wektor, gradient', 'dz', [`Gradient błędu względem ocen {z}: [${L.dz.map(v => fx(v, 4)).join('; ')}]. Obie liczby zawsze mają przeciwne znaki i tę samą wielkość.`]],
      skal: () => ['kształt tensora', '[ ]', ['Puste nawiasy: brak wymiarów, czyli {skalar|jedna liczba}.']],
      malpa: () => ['działanie', '@', ['{macierz|Macierz} razy {wektor}. Każdy wiersz macierzy mnoży się parami z wektorem, a iloczyny się dodaje. Kształty: [wiersze, kolumny] @ [kolumny] daje [wiersze].']],
      malpaL: () => ['działanie', '@', ['Tu wektor stoi po lewej, przed macierzą. Liczy się więc nie wierszami, tylko kolumnami: każda kolumna macierzy mnoży się parami z wektorem, a iloczyny się dodaje. Kształty: [wiersze] @ [wiersze, kolumny] daje [kolumny].', 'W przód macierz zbierała z wejść do neuronów. Wstecz ta sama macierz zbiera z neuronów do wejść.']],
      plus: () => ['działanie', '+', ['Dodawanie pole po polu: każdy neuron dostaje swoje przesunięcie.']],
      relu: () => ['funkcja', 'relu', ['Dodatnią liczbę zostawia, zamiast ujemnej daje 0. Działa na każdą liczbę osobno.']],
      softmax: () => ['funkcja', 'softmax', ['Zamienia oceny na prawdopodobieństwa: liczba e do potęgi każdej oceny, a potem dzielenie przez sumę.', `Teraz: {@e:0|${fx(L.e[0], 4)}} i {@e:1|${fx(L.e[1], 4)}}, razem {@suma:0|${fx(L.suma[0], 4)}}.`]],
      dim: () => ['parametr funkcji', 'dim', ['Wymiar, wzdłuż którego liczby mają się sumować do 1.']], dim0: () => ['wartość parametru', '0', ['Numer wymiaru. {z} ma tylko jeden, więc ma on numer 0.']],
      rownaP: () => ['składnia Pythona', '=', ['W nawiasie funkcji ten znak mówi, który parametr ustawiamy.']],
      log: () => ['funkcja', 'log', ['Logarytm naturalny: do jakiej potęgi trzeba podnieść e ≈ 2,718, żeby wyszła ta liczba. Dla 1 daje 0, dla liczb między 0 a 1 jest ujemny.', 'Dlatego przed nawiasem stoi minus: kara ma być dodatnia.']],
      minusL: () => ['znak', '−', ['Logarytm prawdopodobieństwa jest ujemny albo zero. Minus robi z niego dodatnią karę.']],
      pole: () => ['działanie na wektorach', '*', ['Mnożenie pole po polu: pozycja 0 z pozycją 0, pozycja 1 z pozycją 1. Kształt się nie zmienia.']],
      sum: () => ['metoda tensora', '.sum()', ['Dodaje wszystkie liczby tensora do jednej. Tu wszystkie poza jedną są zerami.']],
      nawiasG: () => ['grupowanie', '( )', ['Najpierw policz to, co w środku.']],
      minusT: () => { const H = 1e-3, f = v => { const e = v.map(Math.exp); return -Math.log(e[+wKolku(S.x)] / (e[0] + e[1])); }, q = (f([L.z[0] + H, L.z[1]]) - f([L.z[0] - H, L.z[1]])) / (2 * H); return ['działanie', 'p − t', ['Pole po polu: prawdopodobieństwo minus prawidłowa odpowiedź. Ten prosty wzór wychodzi, gdy błąd liczy się logarytmem po softmaxie.', `Sprawdzenie szturchnięciem: zmieniam ocenę z[0] o 0,001 w górę i w dół, liczę błąd od nowa i dzielę różnicę przez 0,002. Wychodzi ${fx(q, 4)}, a wzór daje {@dz:0|${fx(L.dz[0], 4)}}.`]]; },
      wieksze: () => ['porównanie', '>', ['Sprawdza każdy neuron osobno: czy jego wynik przed relu był dodatni. Tak liczy się w mnożeniu jako 1, nie jako 0.']],
      zeroP: () => ['stała', '0', ['Próg, na którym {relu} się zagina.']],
      outer: () => ['funkcja', 'torch.outer', ['Mnoży każdą liczbę pierwszego wektora przez każdą liczbę drugiego. Z wektorów [a] i [b] robi tabelę [a, b]. Niczego nie dodaje.', 'Po polsku iloczyn zewnętrzny. To przeciwieństwo {malpa|@} dla dwóch wektorów, które wszystko sumuje do jednej liczby.']],
      razyL: () => ['działanie', '*', ['Jedna liczba razy cały tensor: mnoży każde pole osobno. Kształt się nie zmienia.']],
      minusG: () => ['działanie', '−', ['Gradient pokazuje, gdzie błąd rośnie, a my chcemy, żeby malał, więc odejmujemy. Pole po polu.']],
      strz: () => ['graf', 'strzałka', ['Wynik jednego działania wchodzi do następnego.']],
      kazdy: () => ['działanie', '×', ['Każdy z każdym: liczba z lewej razy liczba z góry. Wynik stoi na przecięciu wiersza i kolumny.']],
      przepisz: () => ['przypisanie', '=', ['Bez rachunku: przesunięcie ma gradient swojego neuronu.']],
      tlo: () => ['płaszczyzna', 'odpowiedź sieci w każdym miejscu', ['Zielony: sieć z obecnymi wagami mówi „w kółku”. Pomarańczowy: „poza kółkiem”. Im mocniejszy kolor, tym pewniej.', 'Po „Powtórz” kolory się zmieniają, bo zmieniły się wagi.']],
      kolko: () => ['płaszczyzna', 'prawdziwe kółko', ['Promień 1,2. Z niego bierze się prawidłowa odpowiedź {t}.']],
      histOs: () => ['wykres', 'błąd po kolejnych poprawkach', ['Każda kropka to błąd po kolejnej poprawce na tym samym punkcie. Zmiana punktu albo lr zaczyna wykres od nowa.']],
    };
    for (const k of [1, 2, 3]) {
      const g = GR[k];
      o['W' + k] = () => ['macierz, parametr, uczy się', 'W' + k, [`Wagi warstwy ${k} przed poprawką, kształt {@ks:W${k}|[${ROZ[k]}, ${ROZ[k - 1]}]}. Wiersz to neuron, kolumna to wejście.`]];
      o['b' + k] = () => ['wektor, parametr, uczy się', 'b' + k, [`Przesunięcia warstwy ${k} przed poprawką, po jednym na neuron.`]];
      o['m' + k] = () => ['wynik pośredni', `W${k} @ ${WE[k]}`, ['Suma iloczynów dla każdego neuronu, jeszcze bez przesunięcia. W kodzie nie ma własnej nazwy.']];
      o['dW' + k] = () => ['macierz, gradient', 'dW' + k, [`Gradient wag warstwy ${k}, kształt {@ks:dW${k}|[${ROZ[k]}, ${ROZ[k - 1]}]}, taki sam jak {W${k}}. Każde pole mówi, co zrobić z wagą, która stoi w tym samym miejscu.`]];
      o['db' + k] = () => ['wektor, gradient', 'db' + k, [`Gradient przesunięć warstwy ${k}. Równy {${g}}.`]];
      o['nW' + k] = () => ['macierz, wynik poprawki', 'W' + k, [`Nowe wagi warstwy ${k}. Nazwa ta sama, więc stare liczby znikają.`]];
      o['nb' + k] = () => ['wektor, wynik poprawki', 'b' + k, [`Nowe przesunięcia warstwy ${k}, pod tą samą nazwą.`]];
      if (k < 3) {
        o['s' + k] = () => ['wektor, wynik pośredni', 's' + k, [`Wyniki neuronów warstwy ${k} przed {relu}. Litera s od słowa suma. Wstecz mówią, które neurony są włączone.`]];
        o['h' + k] = () => ['wektor, wynik warstwy', 'h' + k, [`Wynik warstwy ${k} po {relu}, wejście warstwy ${k + 1}. Zapamiętany, bo z niego robi się {dW${k + 1}}.`]];
        o['dh' + k] = () => ['wektor, gradient', 'dh' + k, [`Gradient błędu względem {h${k}}: jak zmieni się błąd, gdy neuron warstwy ${k} odda trochę więcej. h${k} nie jest wagą, więc niczego nim nie poprawiamy, tylko idziemy dalej wstecz.`]];
        o['ds' + k] = () => ['wektor, gradient', 'ds' + k, [`Gradient błędu względem {s${k}}, czyli po cofnięciu się przez {relu}. Z niego powstają {dW${k}} i {db${k}}${k > 1 ? `, a przez {W${k}} idzie jeszcze dalej, do {dh${k - 1}}` : ''}.`]];
        o['g' + k] = () => ['wektor zer i jedynek', `s${k} > 0`, ['Jedynka: neuron włączony, gradient przechodzi. Zero: neuron wyłączony, gradient się zatrzymuje.']];
      }
    }
    return o;
  })(),
  komorka(n, a) {
    const [i, j] = a, m = n.match(/^([a-z]?)([Wbsmhg])([123])$/), c = (t, q, v, na = 1) => `{@${t}:${q}|${na ? nw(v) : fx(v, 4)}}`;
    const kier = v => (zero(v) ? 'Zero: ta liczba w tym kroku się nie zmieni.' : v < 0 ? 'Ujemny, więc poprawka powiększy tę liczbę.' : 'Dodatni, więc poprawka zmniejszy tę liczbę.');
    if (m && m[2] !== 'g') {
      const [, r, T, k_] = m, k = +k_, we = WE[k], g = GR[k], su = SU[k];
      if (!r && T === 'W') return ['waga, uczy się', `${n}[${i}, ${j}] = ${fx(S[n][i][j], 4)}`, [`Łączy wejście {@${we}:${j}|${we}[${j}]} z neuronem ${i} warstwy ${k}. Jej gradient to {@d${n}:${i},${j}|${fx(L['d' + n][i][j], 4)}}, a po poprawce będzie {@n${n}:${i},${j}|${fx(L['n' + n][i][j], 4)}}.`]];
      if (!r && T === 'b') return ['przesunięcie, uczy się', `${n}[${i}] = ${fx(S[n][i], 4)}`, [`Należy do neuronu ${i} warstwy ${k}. Jego gradient to {@d${n}:${i}|${fx(L['d' + n][i], 4)}}, a po poprawce będzie {@n${n}:${i}|${fx(L['n' + n][i], 4)}}.`]];
      if (!r && T === 'm') return [`W${k} @ ${we}, neuron ${i}`, fx(L[n][i], 4), [this.iloczyn(k, i)]];
      if (!r && T === 's') return [`neuron ${i} warstwy ${k} przed relu`, `${n}[${i}] ${row(L[n][i])}`, [`${c('m' + k, i, L['m' + k][i], 0)} + ${c('b' + k, i, S['b' + k][i])} ${row(L[n][i])}`, L[n][i] > 0 ? 'Dodatnie, neuron jest włączony.' : 'Nie jest dodatnie, neuron jest wyłączony.']];
      if (!r && T === 'h') return [`wynik neuronu ${i} warstwy ${k}`, `${n}[${i}] ${row(L[n][i])}`, [`relu({@s${k}:${i}|${fx(L['s' + k][i], 4)}}) ${row(L[n][i])}`]];
      if (r === 'd' && T === 'W') return [`gradient wagi W${k}[${i}, ${j}]`, fx(L[n][i][j], 4), [`${g}[${i}] × ${we}[${j}] = ${c(g, i, L[g][i])} × ${c(we, j, L[we][j])} ${row(L[n][i][j])}`, zero(L[n][i][j]) ? (zero(L[g][i]) ? 'Zero, bo do tego neuronu nie dotarł gradient.' : 'Zero, bo wejście tej wagi jest zerem.') : kier(L[n][i][j])]];
      if (r === 'd' && T === 'b') return [`gradient przesunięcia b${k}[${i}]`, fx(L[n][i], 4), [`Równy {@${g}:${i}|${g}[${i}]}.`, kier(L[n][i])]];
      if (r === 'd' && T === 'h') { const G = GR[k + 1], W = 'W' + (k + 1); return [`gradient wyniku h${k}[${i}]`, fx(L[n][i], 4), [`${this.kolumna(k, i)}`, `Wina zebrana od ${ROZ[k + 1] === 2 ? 'obu ocen' : 'trzech neuronów warstwy 3'.replace('warstwy 3', 'warstwy ' + (k + 1))}, każda razy waga połączenia z kolumny ${i} macierzy {${W}}.`]]; }
      if (r === 'd' && T === 's') return [`gradient neuronu ${i} warstwy ${k}`, fx(L[n][i], 4), [`${c('dh' + k, i, L['dh' + k][i])} × {@g${k}:${i}|${L['g' + k][i]}} ${row(L[n][i])}`, L['g' + k][i] ? 'Neuron jest włączony, gradient przechodzi bez zmian.' : 'Neuron jest wyłączony, gradient się tu zatrzymuje.']];
      if (r === 'n') { const T2 = T + k, v = T === 'W' ? L[n][i][j] : L[n][i], st = T === 'W' ? S[T2][i][j] : S[T2][i], gr = T === 'W' ? L['d' + T2][i][j] : L['d' + T2][i], q = a.join(','); return ['po poprawce', `${T2}[${a.join(', ')}] ${row(v)}`, [`{@${T2}:${q}|${fx(st, 4)}} − {@lr:0|${fx(S.lr)}} × {@d${T2}:${q}|${nw(gr)}} ${row(v)}`]]; }
    }
    if (m) return ['czy neuron jest włączony', String(L[n][i]), [`{@s${m[3]}:${i}|${fx(L['s' + m[3]][i], 4)}} ${L[n][i] ? 'jest większe od zera, więc 1.' : 'nie jest większe od zera, więc 0.'}`]];
    switch (n) {
      case 'neu': return [`warstwa ${i}`, i === 3 ? `ocena „${KLASY[j]}”` : `neuron ${j}`, [`Wiersz ${j} macierzy {W${i}}. Jego wynik przed relu to {@${SU[i]}:${j}|${SU[i]}[${j}]}, a gradient to {@${GR[i]}:${j}|${fx(L[GR[i]][j], 4)}}.`.replace(i === 3 ? ' przed relu' : '\0', '')]];
      case 'x': return [`wejście numer ${i}`, `x[${i}] = ${fx(S.x[i])}`, [`Współrzędna punktu ${i ? 'w pionie' : 'w poziomie'}. Wstecz mnoży gradient każdej wagi z kolumny ${i} macierzy {W1}.`]];
      case 't': return [`prawidłowa odpowiedź, „${KLASY[i]}”`, `t[${i}] = ${L.t[i]}`, [L.t[i] ? 'Tak, to jest prawidłowa odpowiedź dla tego punktu.' : 'Nie, dla tego punktu prawidłowa jest druga odpowiedź.']];
      case 'lr': return ['wielkość kroku', `lr = ${fx(S.lr)}`, ['Wybiera ją człowiek przed nauką. Ta sama dla wszystkich 35 liczb.']];
      case 'z': return [`ocena „${KLASY[i]}”`, `z[${i}] ${row(L.z[i])}`, [`${c('m3', i, L.m3[i], 0)} + ${c('b3', i, S.b3[i])} ${row(L.z[i])}`]];
      case 'e': return ['w środku softmax', fx(L.e[i], 4), [`e do potęgi ${c('z', i, L.z[i], 0)} ${row(L.e[i])}`]];
      case 'suma': return ['w środku softmax', fx(L.suma[0], 4), [`${c('e', 0, L.e[0])} + ${c('e', 1, L.e[1])} ${row(L.suma[0])}`]];
      case 'p': return [`prawdopodobieństwo „${KLASY[i]}”`, `p[${i}] ${row(L.p[i])}`, [`${c('e', i, L.e[i])} ÷ ${c('suma', 0, L.suma[0])} ${row(L.p[i])}`]];
      case 'lp': return [`kara za „${KLASY[i]}”`, fx(L.lp[i], 4), [`−log(${c('p', i, L.p[i], 0)}) ${row(L.lp[i])}`]];
      case 'il': return ['kara, która się liczy', fx(L.il[i], 4), [`${c('t', i, L.t[i])} × ${c('lp', i, L.lp[i])} ${row(L.il[i])}`]];
      case 'blad': return ['błąd', fx(L.blad[0], 4), [`${c('il', 0, L.il[0])} + ${c('il', 1, L.il[1])} ${row(L.blad[0])}`]];
      case 'dz': return [`gradient oceny „${KLASY[i]}”`, `dz[${i}] ${row(L.dz[i])}`, [`${c('p', i, L.p[i], 0)} − ${c('t', i, L.t[i])} ${row(L.dz[i])}`, L.dz[i] < 0 ? 'Ujemny: wyższa ocena zmniejszy błąd.' : 'Dodatni: wyższa ocena powiększy błąd.']];
      case 'p2': return [`po poprawce, „${KLASY[i]}”`, fx(L.p2[i], 4), ['Ten sam punkt policzony liniami od s1 do p, ale z nowymi wagami.']];
      case 'blad2': return ['błąd po poprawce', fx(L.blad2[0], 4), ['Ten sam punkt i ta sama prawidłowa odpowiedź, ale nowe wagi.']];
      case 'his': return ['błąd', fx([...S.hist, L.blad[0]][i], 4), [i ? `Błąd po poprawce numer ${i}.` : 'Błąd na początku, przed pierwszą poprawką.']];
      case 'dr': { const [q, r] = S.dr; return ['jedna droga', fx(this.drogi()[i * 2 + j].v, 4), [`Waga W1[${q}, ${r}] zmienia neuron ${q} warstwy 1, on neuron ${i} warstwy 2, a ten ocenę „${KLASY[j]}”. Wszystkie liczby po drodze się mnoży. Zero w jednym miejscu zamyka całą drogę.`]]; }
      case 'szt': { const [q, r] = S.dr; return ['szturchnięcie', fx(this.szturch(), 4), [`Błąd z W1[${q}, ${r}] większym o 0,001 minus błąd z mniejszym o 0,001, podzielone przez 0,002. Cała sieć policzona dwa razy w przód, bez żadnego gradientu.`]]; }
      case 'ue': return [`średni błąd po rundzie ${S.n}`, fx(TOR()[S.n].blad, 4), ['Błędy 121 punktów dodane i podzielone przez 121.']];
      case 'ut': return [`trafienia po rundzie ${S.n}`, `${TOR()[S.n].traf} z 121`, ['Tyle punktów siatki sieć zalicza dobrze.']];
      case 'um': return ['mapa neuronu', i === 3 ? 'p[1]' : `h${i}[${j}]`, [`Wynik ${i === 3 ? 'całej sieci, prawdopodobieństwo „w kółku”,' : `neuronu ${j} warstwy ${i}`} w każdym miejscu płaszczyzny po rundzie ${S.n}. Tym ciemniej, im większy. Pusto: neuron wyłączony.`]];
    }
  },
  iloczyn(k, i) { return S['W' + k][i].map((v, j) => `{@W${k}:${i},${j}|${nw(v)}} × {@${WE[k]}:${j}|${nw(L[WE[k]][j])}}`).join(' + ') + ` ${rowK(`@m${k}:${i}`, L['m' + k][i])}`; },
  kolumna(k, j) { const g = GR[k + 1], W = 'W' + (k + 1); return L[g].map((v, i) => `{@${g}:${i}|${nw(v)}} × {@${W}:${i},${j}|${nw(S[W][i][j])}}`).join(' + ') + ` ${rowK(`@dh${k}:${j}`, L['dh' + k][j])}`; },
  rachunek() {
    const l = KR.l, k = this.warstwaLinii(l), i = Math.min(S.i, l?.startsWith('dh') ? ROZ[k] - 1 : ROZ[k ?? 3] - 1), c = (t, q, v) => `{@${t}:${q}|${nw(v)}}`, pr = +wKolku(S.x), neu = k ? `{@neu:${k},${i}|${k === 3 ? KLASY[i] : `neuron ${i}`}}: ` : '';
    if (!l || ['x', 't', 'W', 'lr'].includes(l)) return `prawidłowa odpowiedź „${KLASY[pr]}”: {@p:${pr}|${fx(L.p[pr] * 100, 1)}%}, błąd {@blad:0|${fx(L.blad[0], 4)}}; po poprawce {@p2:${pr}|${fx(L.p2[pr] * 100, 1)}%}, błąd {@blad2:0|${fx(L.blad2[0], 4)}}`;
    if (l === 'p') return `${KLASY[i]}: ${c('e', i, L.e[i])} ÷ ${c('suma', 0, L.suma[0])} ${rowK(`@p:${i}`, L.p[i])}`;
    if (l === 'blad') return `−log(${c('p', pr, L.p[pr])}) ${rowK('@blad:0', L.blad[0])}`;
    if (l === 'dz') return `${KLASY[i]}: ${c('p', i, L.p[i])} − ${c('t', i, L.t[i])} ${rowK(`@dz:${i}`, L.dz[i])}`;
    if (l[0] === 's' || l === 'z') return `${neu}${this.iloczyn(k, i)}; ${c('m' + k, i, L['m' + k][i])} + ${c('b' + k, i, S['b' + k][i])} ${rowK(`@${SU[k]}:${i}`, L[SU[k]][i])}`;
    if (l[0] === 'h') return `${neu}relu({@s${k}:${i}|${fx(L['s' + k][i], 4)}}) ${rowK(`@h${k}:${i}`, L['h' + k][i])}`;
    if (l.startsWith('dW')) return `${neu}${c(GR[k], i, L[GR[k]][i])} × [${L[WE[k]].map((v, j) => `{@${WE[k]}:${j}|${fx(v, 4)}}`).join('; ')}] ${L['dW' + k][i].every(v => zero(v - zao(v, 4))) ? '=' : '≈'} [${L['dW' + k][i].map((v, j) => `{@dW${k}:${i},${j}|${fx(v, 4)}}`).join('; ')}]`;
    if (l.startsWith('db')) return `${neu}db${k}[${i}] = ${GR[k]}[${i}] ${rowK(`@db${k}:${i}`, L['db' + k][i])}`;
    if (l.startsWith('dh')) return `dh${k}[${i}]: ${this.kolumna(k, i)}`;
    if (l.startsWith('ds')) return `${neu}${c('dh' + k, i, L['dh' + k][i])} × {@g${k}:${i}|${L['g' + k][i]}} ${rowK(`@ds${k}:${i}`, L['ds' + k][i])}`;
    return `W${k}[${i}, 0]: ${c('W' + k, i + ',0', S['W' + k][i][0])} − {@lr:0|${fx(S.lr)}} × ${c('dW' + k, i + ',0', L['dW' + k][i][0])} ${rowK(`@nW${k}:${i},0`, L['nW' + k][i][0])}`;
  },

  // ---------- rysunki ----------
  rysuj() {
    this.rysSiec(); this.rysPlansza(); this.rysHist(); this.rysDroga(); this.rysWzory(); this.rysUczenie();
    const l = KR.l, k = this.warstwaLinii(l), p = l?.slice(0, 2);
    if (l !== this.przewiniete && ['dW', 'db', 'dh', 'ds'].includes(p)) S.i = Math.max(0, L[l].findIndex(r => [r].flat().some(v => !zero(v))));      // zaczynamy od wiersza, w którym coś się dzieje
    const [tytul, rys] = !l || ['x', 't', 'W', 'lr'].includes(l) ? ['Każda liczba w przód ma swój gradient wstecz', this.rysPary()]
      : l === 'p' ? ['softmax', this.rysKol([['z'], ['exp', 'softmax', 50], ['e', 'exp(z)'], ['÷ suma', '@suma:0', 84], ['p']])]
      : l === 'blad' ? ['Kara za prawidłową odpowiedź', this.rysKol([['p'], ['−log', 'log', 60], ['lp', '−log(p)'], ['×', 'pole', 36], ['t'], ['=', 'rowna', 36], ['il', 'razem'], ['suma', 'sum', 56], ['blad']])]
      : l === 'dz' ? ['Ile jest minus ile powinno być', this.rysKol([['p'], ['−', 'minusT', 36], ['t'], ['=', 'rowna', 36], ['dz']])]
      : p === 'dW' ? [`Każdy z każdym: ${GR[k]} razy ${WE[k]}`, this.rysZewn(k)]
      : p === 'db' ? ['Przepisany gradient neuronów', this.rysKol([[GR[k]], ['=', 'przepisz', 36], ['db' + k]])]
      : p === 'dh' ? [`Gradient wraca przez W${k + 1}: każda kolumna daje jedną liczbę`, this.rysPowrot(k)]
      : p === 'ds' ? ['Relu przepuszcza albo zatrzymuje', this.rysKol([['s' + k], ['> 0', 'wieksze', 50], ['g' + k, `s${k} > 0`], ['×', 'pole', 36], ['dh' + k], ['=', 'rowna', 36], ['ds' + k]])]
      : l[0] === 'n' ? [`Warstwa ${k}: stare wagi, gradient, nowe wagi`, this.rysPoprawka(k)]
      : [`Warstwa ${k}: graf działań z liczbami`, rysWarstwa({ nr: k, x: WE[k], W: 'W' + k, b: 'b' + k, m: 'm' + k, s: SU[k], h: k < 3 ? 'h' + k : null, e: KR.e, nazwy: k === 3 ? KLASY : null, podpis: { ['m' + k]: `W${k} @ ${WE[k]}` } })];
    $('#tytul-rys').textContent = tytul; $('#rys').innerHTML = rys;
    const K = $('#kod'), akt = K.querySelectorAll('.akt');                  // kod przewija się tylko we własnym oknie
    if (akt.length && KR.l !== this.przewiniete) { const a = akt[0].offsetTop - K.offsetTop, b = akt[akt.length - 1].offsetTop - K.offsetTop + 23; if (a < K.scrollTop + 40 || b > K.scrollTop + K.clientHeight - 60) K.scrollTop = a - Math.max(40, (K.clientHeight - (b - a)) / 3); }
    if (!akt.length && this.przewiniete !== undefined && S.k === 0) K.scrollTop = 0;
    this.przewiniete = KR.l;
  },
  rysSiec() {
    const X = [66, 208, 350, 478], Y = (l, i) => 130 + (i - (ROZ[l] - 1) / 2) * 50, l = KR.l, q = KOL.indexOf(l), wst = q >= 0 || l?.[0] === 'n' || (!l && S.k > 0), et = q >= 0 ? q : 99, a = this.warstwaLinii(l);
    const jestW = k => et >= KOL.indexOf('dW' + k), mxG = Math.max(1e-9, ...[1, 2, 3].flatMap(k => L['dW' + k].flat().map(Math.abs)));
    const kolej = ['x', 's1', 'h1', 's2', 'h2', 'z', 'p', 'blad'], do_ = !l || ['W', 'lr', 't'].includes(l) ? 3 : [0, 0, 1, 1, 2, 2, 3, 3][kolej.indexOf(l)] ?? 3;
    let t = '';
    for (let k = 1; k <= 3; k++) {
      let g = ''; const M = L[(wst ? 'dW' : 'W') + k];
      M.forEach((r, i) => r.forEach((v, j) => { const d = `M${X[k - 1]} ${Y(k - 1, j)}L${X[k]} ${Y(k, i)}`; g += `<g class="w drutg" data-w="@${wst && jestW(k) ? 'dW' : 'W'}${k}:${i},${j}"><path class="traf" d="${d}"/><path class="drut ${wst && zero(v) ? 'zero' : v < 0 ? 'n' : 'p'}" d="${d}" style="stroke-width:${(wst ? (zero(v) ? 1.2 : 1 + Math.abs(v) / mxG * 6) : .6 + Math.min(3, Math.abs(v)) * 1.6).toFixed(1)}"/></g>`; }));
      t += `<g class="${wst && !jestW(k) ? 'niema' : ''} war ${wst ? 'akt' : !a || a === k ? 'akt' : ''}">${g}</g>`;
    }
    for (let q_ = 0; q_ < 4; q_++) {
      const wez = !wst ? ['x', 'h1', 'h2', 'p'][q_] : q_ === 0 ? 'x' : q_ === 3 ? 'dz' : et >= KOL.indexOf('ds' + q_) ? 'ds' + q_ : et >= KOL.indexOf('dh' + q_) ? 'dh' + q_ : null, jest = wst ? !!wez : q_ <= do_, n = wez ?? 'h' + q_, mx = Math.max(1e-9, ...L[n].map(Math.abs)), szary = wst && q_ === 0;
      L[n].forEach((v, i) => { t += `<g class="w wez ${jest && !szary ? '' : 'zgas'}" data-w="@${n}:${i}"><circle cx="${X[q_]}" cy="${Y(q_, i)}" r="21" style="fill:color-mix(in srgb, var(${v < 0 ? '--neg' : '--pos'}) ${jest && !szary && !zero(v) ? Math.round(Math.sqrt(Math.abs(v) / mx) * 46) : 0}%, var(--bg))"/>${txt(X[q_], Y(q_, i) + 4, jest ? fx(v) : '?')}</g>`; });
      t += tyt(X[q_], 18, n, null, 'text-anchor="middle"');
    }
    [0, 1].forEach(i => { t += w(`@x:${i}`, txt(36, Y(0, i) + 4, `x[${i}]`, 'os', 'text-anchor="end"')) + w(`@t:${i}`, txt(505, Y(3, i) + 4, ['poza', 'w kółku'][i], 'os')); });
    [1, 2, 3].forEach(k => { const n = (wst && jestW(k) ? 'dW' : 'W') + k; t += w(n, txt((X[k - 1] + X[k]) / 2, 250, n, 'os', 'text-anchor="middle"')); });
    $('#tytul-siec').textContent = wst ? 'Wstecz: gradient idzie od błędu w lewo' : 'W przód: liczby idą w prawo';
    $('#siec').innerHTML = svg(566, 258, t, wst ? 'Sieć z gradientami na neuronach i połączeniach' : 'Sieć z liczbami na neuronach i wagami na połączeniach');
  },
  mapaSieci(P, N) { return tlo((a, b) => { const p = przod(P, [a, b]).p[1], c = p > .5 ? [0, 150, 125] : [215, 120, 50]; return [...c, Math.abs(p - .5) * 340]; }, N); },
  rysPlansza() {
    const kl = JSON.stringify(NAZWY.map(n => S[n])); if (this.klTla !== kl) { this.klTla = kl; this.tlo = this.mapaSieci(S, 60); }
    $('#plansza').innerHTML = rysPlaszczyzna(this.tlo, w('kolko', '<circle class="traf" fill="none" cx="125" cy="125" r="60"/><circle class="granica" cx="125" cy="125" r="60"/>'), 'tlo');
  },
  // kolumny: ['tensor', napis?] albo ['napis działania', klucz, szerokość]
  rysKol(opis_) {
    const R = L[opis_[0][0]].length, Y = 44, kw = 78, k = this.warstwaLinii(KR.l), nazwy = ['p', 'blad', 'dz', 'db3'].includes(KR.l) ? KLASY : L[opis_[0][0]].map((_, i) => `neuron ${i}`); let x = 128, t = '';
    nazwy.forEach((n, i) => { t += w(['p', 'blad'].includes(KR.l) ? `@t:${i}` : `@neu:${k},${i}`, txt(116, Y + (i + .5) * KH + 5, n, 'os', 'text-anchor="end"')); });
    const sr = Y + R * KH / 2; let koniec = 0;
    for (const [n, a, sz] of opis_) {
      if (sz) { t += w('strz', `<path class="strz" d="M${x + 2} ${sr}H${x + 8}"/>`) + owal(x + 8, sr, sz, n, a) + strz(`M${x + 8 + sz} ${sr}H${x + sz + 24}`); x += sz + 26; continue; }
      const M = L[n], r = M.length, y = sr - r * KH / 2;
      t += tyt(x + kw / 2, y - 12, n, a, 'text-anchor="middle"') + tens({ n, M: kol(M), x, y, os: 'p', kw, cyfr: 3 }); x += kw; if (r === R) koniec = x; x += 2;
    }
    return svg(Math.max(792, x + 6), Y + R * KH + 14, t + (KR.l === 'blad' ? '' : `<rect id="pasmo" data-y="${Y}" x="125" width="${koniec - 122}" height="${KH}"/>`), 'Rachunek kolumna po kolumnie');
  },
  rysZewn(k) {
    const g = GR[k], we = WE[k], n = 'dW' + k, R = ROZ[k], K = ROZ[k - 1], Y = 92, kw = 74, X = 320; let t = '';
    t += tyt(X - 10, 32, we, null, 'text-anchor="end"') + tens({ n: we, M: [L[we]], x: X, y: 10, os: 'r', kw, cyfr: 3 });
    for (let j = 0; j < K; j++) t += strz(`M${X + (j + .5) * kw} ${12 + KH}V${Y - 3}`, 'lekka');
    for (let i = 0; i < R; i++) t += w(`@neu:${k},${i}`, txt(116, Y + (i + .5) * KH + 5, k === 3 ? KLASY[i] : `neuron ${i}`, 'os', 'text-anchor="end"')) + strz(`M206 ${Y + (i + .5) * KH}H${X - 4}`, 'lekka');
    t += tyt(165, Y - 12, g, null, 'text-anchor="middle"') + tens({ n: g, M: kol(L[g]), x: 128, y: Y, os: 'p', kw, cyfr: 3 }) + tens({ n, M: L[n], x: X, y: Y, kw, cyfr: 3 }) + tyt(X + K * kw + 14, Y + R * KH / 2 + 5, n) + owal(238, Y + R * KH / 2, 40, '×', 'kazdy');
    return svg(792, Y + R * KH + 14, t + `<rect id="pasmo" data-y="${Y}" x="125" width="${X + K * kw - 122}" height="${KH}"/>`, `Tabela ${n}: każda liczba z ${g} razy każda liczba z ${we}`);
  },
  rysPowrot(k) {
    const g = GR[k + 1], W = 'W' + (k + 1), n = 'dh' + k, R = ROZ[k + 1], K = ROZ[k], Y = 36, kw = 74, X = 320, D = Y + R * KH; let t = '';
    for (let i = 0; i < R; i++) t += w(`@neu:${k + 1},${i}`, txt(116, Y + (i + .5) * KH + 5, k === 2 ? KLASY[i] : `neuron ${i}`, 'os', 'text-anchor="end"')) + strz(`M206 ${Y + (i + .5) * KH}H${X - 4}`, 'lekka');
    t += tyt(165, Y - 12, g, null, 'text-anchor="middle"') + tens({ n: g, M: kol(L[g]), x: 128, y: Y, os: 'p', kw, cyfr: 3 }) + tyt(X + K * kw / 2, Y - 12, W, null, 'text-anchor="middle"') + tens({ n: W, M: L[W], x: X, y: Y, kw, cyfr: 3 }) + owal(238, Y + R * KH / 2, 40, '@', 'malpaL');
    for (let j = 0; j < K; j++) t += strz(`M${X + (j + .5) * kw} ${D + 3}V${D + 33}`, 'lekka') + `<rect class="kolw" data-wiersz="${j}" data-war="${k}" x="${X + j * kw}" y="${Y - 3}" width="${kw}" height="${R * KH + KH + 42}"/>`;
    t += tyt(X - 10, D + 58, n, null, 'text-anchor="end"') + tens({ n, M: [L[n]], x: X, y: D + 36, os: 'r', kw, cyfr: 3 });
    return svg(792, D + KH + 46, t, `${g} razy kolumny macierzy ${W} daje ${n}`);
  },
  rysPoprawka(k) {
    const R = ROZ[k], K = ROZ[k - 1], Y = 40, kw = 50, sz = (K + 1) * kw + 8, sr = Y + R * KH / 2; let t = '', x = 12;
    for (const [p, op, klucz] of [['', `− ${fx(S.lr)} ×`, 'minusG'], ['d', '=', 'rowna'], ['n', null]]) {
      t += tyt(x + K * kw / 2, Y - 12, p + 'W' + k, p === 'n' ? 'nowe W' + k : null, 'text-anchor="middle"') + w(p + 'b' + k, txt(x + K * kw + 8 + kw / 2, Y - 12, p === 'n' ? 'b' + k : p + 'b' + k, 'tyt', 'text-anchor="middle"')) + tens({ n: p + 'W' + k, M: L[p + 'W' + k], x, y: Y, kw }) + tens({ n: p + 'b' + k, M: kol(L[p + 'b' + k]), x: x + K * kw + 8, y: Y, os: 'p', kw });
      x += sz + 6; if (op) { const s = op.length > 2 ? 78 : 36; t += owal(x, sr, s, op, klucz); x += s + 6; }
    }
    return svg(Math.max(792, x + 6), Y + R * KH + 14, t + `<rect id="pasmo" data-y="${Y}" x="9" width="${x - 12}" height="${KH}"/>`, `Poprawka warstwy ${k}`);
  },
  rysPary() {
    const X = [44, 214, 384, 554, 724], K = 72, sr = 104, d = 288; let t = w('strz', txt(4, 16, 'w przód →', 'os')) + w('gradient', txt(4, 200, '← wstecz', 'os'));
    ['x', 'h1', 'h2', 'z', 'p'].forEach((n, q) => {
      const M = L[n], y = sr - M.length * KH / 2 + 10;
      t += tyt(X[q] + K / 2, y - 10, n, null, 'text-anchor="middle"') + tens({ n, M: kol(M), x: X[q], y, os: 'p', kw: K });
      if (q < 4) t += strz(`M${X[q] + K} ${sr + 10}H${X[q] + K + 12}`) + owal(X[q] + K + 14, sr + 10, 68, q < 3 ? 'W' + (q + 1) : 'softmax', q < 3 ? 'W' + (q + 1) : 'softmax') + strz(`M${X[q] + K + 82} ${sr + 10}H${X[q] + K + 96}`);
      const g = [null, 'ds1', 'ds2', 'dz'][q]; if (!g) return;
      const G = L[g], gy = d - G.length * KH / 2 + 10; t += tyt(X[q] + K / 2, gy - 10, g, null, 'text-anchor="middle"') + tens({ n: g, M: kol(G), x: X[q], y: gy, os: 'p', kw: K });
      t += strz(`M${X[q]} ${d + 10}H${X[q] - 14}`) + owal(X[q] - 84, d + 10, 68, 'dW' + q, 'dW' + q); if (q > 1) t += strz(`M${X[q] - 84} ${d + 10}H${X[q] - 96}`);
    });
    t += strz(`M${X[4] + K / 2} ${sr + 10 + KH + 2}V${d + 10}H${X[3] + K + 4}`) + w('minusT', txt(X[3] + K + 48, d, 'p − t', 'os', 'text-anchor="middle"'));
    return svg(808, 372, t, 'U góry liczby w przód, na dole gradienty tych samych neuronów');
  },
  rysHist() {
    const H = [...S.hist, L.blad[0]], od = Math.max(0, H.length - 41), P = H.slice(od), A = 40, B = 288, G = 26, D = 96, mx = Math.max(...P, 0.01), dl = Math.max(10, P.length - 1), xx = i => A + i / dl * (B - A), yy = v => D - v / mx * (D - G);
    $('#hist').innerHTML = svg(300, 114, w('histOs', txt(8, 13, 'błąd po kolejnych poprawkach', 'os') + `<path class="siatka" d="M${A} ${G - 4}V${D}H${B}"/>` + txt(A - 9, G + 5, fx(mx), 'osm', 'text-anchor="end"') + txt(A - 5, D + 4, '0', 'osm', 'text-anchor="end"') + txt(A, D + 14, od, 'osm', 'text-anchor="middle"') + txt(B, D + 14, od + dl, 'osm', 'text-anchor="middle"')) + `<path class="wek cienka" d="M${P.map((v, i) => `${xx(i)} ${yy(v)}`).join('L')}"/>` + P.map((v, i) => w(`@his:${od + i}`, `<circle class="pkt" cx="${xx(i)}" cy="${yy(v)}" r="${i === P.length - 1 ? 6 : 4}"/>`)).join(''), 'Błąd po kolejnych poprawkach');
  },

  // ---------- jedna waga, wszystkie drogi ----------
  drogi() { const [i, j] = S.dr, o = []; for (let k = 0; k < 3; k++) for (let q = 0; q < 2; q++) { const cz = [S.x[j], L.g1[i], S.W2[k][i], L.g2[k], S.W3[q][k], L.dz[q]]; o.push({ k, q, cz, v: cz.reduce((a, b) => a * b, 1) }); } return o; },
  szturch() { const [i, j] = S.dr, H = 1e-3, e = s => { const P = { ...S, W1: structuredClone(S.W1) }; P.W1[i][j] += s; return strata(P, S.x); }; return (e(H) - e(-H)) / (2 * H); },
  rysDroga() {
    const [i, j] = S.dr, D = this.drogi(), g = L.dW1[i][j], q = this.szturch(), c = (k, v) => `<td class="k">${h(k, fx(v, 4))}</td>`, R = '<td class="znak">×</td>';
    $('#droga').innerHTML = `<h2>Jedna waga, sześć dróg do błędu</h2><p class="tekst">${zn(`Skąd waga z warstwy 1 wie, ile zawiniła, skoro do błędu ma dwie warstwy? Jej zmiana dociera tam sześcioma drogami: przez trzy neurony warstwy 2 i z każdego do dwóch ocen. Na jednej drodze liczby się {lancuch|mnoży}, a drogi na końcu dodaje. Wybierz wagę:`)}</p>
      <div class="wybor">${[0, 1, 2, 3].flatMap(a => [0, 1].map(b => `<button type="button" class="jasny" data-dr="${a},${b}" aria-pressed="${a === i && b === j}">W1[${a}, ${b}]</button>`)).join('')}</div>
      <div class="przewin"><table><thead><tr><th>Droga</th><th>${zn(`{x|x}[${j}]`)}</th><th></th><th>${zn(`{g1|włączony ${i}?}`)}</th><th></th><th>${zn('{W2}')}</th><th></th><th>${zn('{g2|włączony?}')}</th><th></th><th>${zn('{W3}')}</th><th></th><th>${zn('{dz}')}</th><th></th><th>razem</th></tr></thead><tbody>
      ${D.map(d => `<tr class="${zero(d.v) ? 'zgas' : ''}"><td>przez neuron ${d.k} do „${KLASY[d.q]}”</td>${c(`@x:${j}`, d.cz[0])}${R}${c(`@g1:${i}`, d.cz[1])}${R}${c(`@W2:${d.k},${i}`, d.cz[2])}${R}${c(`@g2:${d.k}`, d.cz[3])}${R}${c(`@W3:${d.q},${d.k}`, d.cz[4])}${R}${c(`@dz:${d.q}`, d.cz[5])}<td class="znak">=</td>${c(`@dr:${d.k},${d.q}`, d.v)}</tr>`).join('')}</tbody>
      <tfoot><tr><td>suma sześciu dróg</td><td colspan="12"></td>${c(`@dW1:${i},${j}`, D.reduce((s, d) => s + d.v, 0))}</tr></tfoot></table></div>
      <p class="tekst" style="margin-top:12px">${zn(`To dokładnie {@dW1:${i},${j}|dW1[${i}, ${j}]} z linii ${this.nrLinii('dW1')}. Sprawdzenie bez żadnych wzorów, przez szturchnięcie tej wagi o 0,001: {@szt:0|${fx(q, 4)}}.${Math.abs(q - g) > 2e-3 ? ' Teraz wynik jest inny, bo jakiś neuron stoi na samym zagięciu relu i szturchnięcie przeskakuje na drugą stronę.' : ''} Przejście wstecz nie liczy dróg osobno: {ds2} i {dh1} trzymają sumy, z których korzystają wszystkie wagi naraz. Dlatego 35 gradientów kosztuje tyle, co jedno przejście.`)}</p>`;
  },
  nrLinii(id) { return this.kod().find(l => l[3] === id)[0]; },

  // ---------- równania ----------
  rysWzory() {
    const R = mw('rownaM', mo('=')), P = mw('plus', mo('+')), M = mw('minusM', mo('−')), ODS = '<mspace width="0.22em"/>', I = mi('i'), J = mi('j'), LR = mw('lr', mi('lr')), STR = mw('strzM', mo('←'));
    const naz = n => mi(n[0]) + (n[1] ? mn(n[1]) : ''), wek = n => mw(n + 'M', mWek(n)), T = (t, k = 'transp') => `<msup>${t}${mw(k, '<mi mathvariant="normal">T</mi>')}</msup>`, naw = t => `<mrow>${mo('(')}${t}${mo(')')}</mrow>`, rl = t => mw('relu', '<mi>relu</mi>') + naw(t);
    const poch = (n, dol) => mw(n, `<mfrac><mrow>${mo('∂')}${mi('blad')}</mrow><mrow>${mo('∂')}${dol ?? mWek(n.slice(1))}</mrow></mfrac>`), el = (n, ind) => `<msub><mrow>${naz(n)}</mrow>${ind}</msub>`;
    const l = (n, q, v) => mw(`@${n}:${q}`, mn(fx(v, 3))), wier = n => mMac([L[n].map((v, i) => l(n, i, v))]), mac = n => mMac(L[n].map((r, i) => r.map((v, j) => l(n, `${i},${j}`, v)))), kolu = n => mMac(L[n].map((v, i) => [l(n, i, v)])), macT = n => mMac(L[n][0].map((_, j) => L[n].map((r, i) => l(n, `${i},${j}`, r[j])))), OK = mw('okolo', mo('≈'));
    const r = (a, c, k) => `<tr><td>${math(a, 1)}</td><td><div>${math(c, 1)}</div></td><td class="k">${zn(k)}</td></tr>`, grupa = t => `<tr class="grupa"><th colspan="3">${t}</th></tr>`, tr = '{torch}{kropka|.}';
    let t = grupa('W przód');
    for (const k of [1, 2]) t += r(wek('s' + k) + R + wek(WE[k]) + ODS + T(wek('W' + k)) + P + wek('b' + k), wek('s' + k) + OK + wier(WE[k]) + macT('W' + k) + P + wier('b' + k) + OK + wier('s' + k), `{W${k}} {malpa|@} {${WE[k]}} {plus|+} {b${k}}`) + r(wek('h' + k) + R + rl(wek('s' + k)), wek('h' + k) + OK + wier('h' + k), `${tr}{relu}{nawias|(}{s${k}}{nawias|)}`);
    t += r(wek('z') + R + wek('h2') + ODS + T(wek('W3')) + P + wek('b3'), wek('z') + OK + wier('h2') + macT('W3') + P + wier('b3') + OK + wier('z'), '{W3} {malpa|@} {h2} {plus|+} {b3}');
    t += r(mw('blad', mi('blad')) + R + mw('minusL', mo('−')) + `<munder>${mw('sigma', mo('∑'))}${mw('iM', I)}</munder>` + mw('ti', el('t', I)) + ODS + mw('log', '<mi>ln</mi>') + ODS + mw('pi', el('p', I)), mw('blad', mi('blad')) + R + mw('minusL', mo('−')) + mw('log', '<mi>ln</mi>') + ODS + l('p', +wKolku(S.x), L.p[+wKolku(S.x)]) + OK + l('blad', 0, L.blad[0]), `{minusL|-}{nawiasG|(}{t} {pole|*} ${tr}{log}{nawias|(}{p}{nawias|)}{nawiasG|)}{sum|.sum()}`);
    t += grupa('Wstecz') + r(poch('dz') + R + wek('p') + M + wek('t'), poch('dz') + OK + wier('p') + M + wier('t') + OK + wier('dz'), '{p} {minusT|-} {t}');
    for (const k of [3, 2, 1]) {
      const g = GR[k], we = WE[k], dW = 'dW' + k;
      if (k < 3) t += grupa(`Przejście przez W${k + 1} do warstwy ${k}`) + r(poch('dh' + k) + R + poch(GR[k + 1]) + ODS + wek('W' + (k + 1)), poch('dh' + k) + OK + wier(GR[k + 1]) + mac('W' + (k + 1)) + OK + wier('dh' + k), `{${GR[k + 1]}} {malpaL|@} {W${k + 1}}`)
        + r(poch('ds' + k) + R + poch('dh' + k) + mw('kropkaH', mo('⊙')) + mw('g' + k, `<mrow><mo stretchy="false">[</mo>${mWek('s' + k)}<mo>&gt;</mo>${mn(0)}<mo stretchy="false">]</mo></mrow>`), poch('ds' + k) + OK + wier('dh' + k) + mw('kropkaH', mo('⊙')) + wier('g' + k) + OK + wier('ds' + k), `{dh${k}} {pole|*} {nawiasG|(}{s${k}} {wieksze|>} {zeroP|0}{nawiasG|)}`);
      t += r(poch(dW) + R + T(poch(g), 'transpG') + ODS + wek(we), poch(dW) + OK + kolu(g) + wier(we) + OK + mac(dW), `${tr}{outer}{nawias|(}{${g}}, {${we}}{nawias|)}`);
      if (k === 3) t += r(poch('dW3', `<msub><mrow>${naz('W3')}</mrow><mrow>${I}${J}</mrow></msub>`) + R + poch('dz', `<msub>${mi('z')}${I}</msub>`) + ODS + mw('h2j', el('h2', J)), poch('@dW3:0,1', `<msub><mrow>${naz('W3')}</mrow><mrow>${mn(0)}${mn(1)}</mrow></msub>`) + OK + l('dz', 0, L.dz[0]) + mw('mnozM', mo('×')) + l('h2', 1, L.h2[1]) + OK + l('dW3', '0,1', L.dW3[0][1]), '{dz}{indeks|[}{iM|i}{indeks|]} {razyS|*} {h2}{indeks|[}{jM|j}{indeks|]}');
      t += r(poch('db' + k) + R + poch(g), poch('db' + k) + OK + wier('db' + k), `{${g}}`);
    }
    t += grupa('Poprawka, tak samo w każdej warstwie') + [1, 2, 3].map(k => r(wek('W' + k) + STR + wek('W' + k) + M + LR + ODS + poch('dW' + k), wek('W' + k) + STR + mac('nW' + k), `{W${k}} {minusG|-} {lr} {razyL|*} {dW${k}}`)).join('');
    $('#wzory').innerHTML = `<h2>Zapis matematyczny</h2><p class="tekst">Wektory są wierszami, nazwy jak w kodzie, liczby zaokrąglone do trzech miejsc. Zapis ${math(poch('dW3'))} to ${zn('{dW3}')}: macierz tego samego kształtu co ${math(wek('W3'))}, po jednej liczbie na wagę.</p>
      <div class="przewin"><table class="wzory szer"><tr class="naglowek"><th>Równanie</th><th>Z obecnymi liczbami</th><th>W kodzie</th></tr>${t}</table></div>
      <p class="tekst">Porównaj dwa kierunki. W przód wiersz mnoży się przez macierz obróconą: ${math(wek('h2') + ODS + T(wek('W3')))}. Wstecz przez tę samą macierz bez obracania: ${math(poch('dz') + ODS + wek('W3'))}. Kształty mówią dlaczego: ${zn('{ksztP|w przód [1, 3] razy [3, 2] daje [1, 2]}')}, a ${zn('{ksztW|wstecz [1, 2] razy [2, 3] daje [1, 3]}')}.</p>`;
  },

  // ---------- inne zapisy ----------
  zapisy: [
    ['dW2', '{dW2|dW2}: każdy z każdym', [
      [`{torch}{kropka|.}{outer}{nawias|(}{ds2}, {h1}{nawias|)}`, '{@ks:ds2|[3]}, {@ks:h1|[4]} {strzK|→} {@ks:dW2|[3, 4]}', 'Gotowa funkcja.'],
      ['{ds2}{nowyW|[:, None]} {rozciag|*} {h1}', '{kol31|[3, 1]}, {@ks:h1|[4]} {strzK|→} {@ks:dW2|[3, 4]}', 'ds2 staje się kolumną, a mnożenie pole po polu samo powiela ją na cztery kolumny.'],
      ['{ds2}{nowyW|[:, None]} {malpaM|@} {h1}{nowyP|[None, :]}', '{kol31|[3, 1]}, {wier14|[1, 4]} {strzK|→} {@ks:dW2|[3, 4]}', 'Kolumna razy wiersz, zwykłe mnożenie macierzy. Tak wygląda to w równaniu.']]],
    ['dh2', '{dh2|dh2}: zbieranie winy po kolumnach', [
      ['{dz} {malpaL|@} {W3}', '{@ks:dz|[2]}, {@ks:W3|[2, 3]} {strzK|→} {@ks:dh2|[3]}', 'Wektor z lewej strony macierzy.'],
      ['{W3}{Tk|.T} {malpa|@} {dz}', '{wym32|[3, 2]}, {@ks:dz|[2]} {strzK|→} {@ks:dh2|[3]}', 'Macierz obrócona, a wektor z prawej. Tak piszą często podręczniki, w których wektory są kolumnami.'],
      ['{nawiasG|(}{dz}{nowyW|[:, None]} {rozciag|*} {W3}{nawiasG|)}{sumD|.sum(dim=0)}', '{kol21|[2, 1]}, {@ks:W3|[2, 3]} {strzK|→} {@ks:W3|[2, 3]} {strzK|→} {@ks:dh2|[3]}', 'Osobno mnożenie i osobno dodawanie wzdłuż kolumn.']]],
  ],
  auto: ['{pFor|for} {vA|v} {pFor|in} {lista|[}{W1}, {b1}, {W2}, {b2}, {W3}, {b3}{lista|]}{pFor|:}', '    {vA|v}{reqG|.requires_grad_()}', '{h1} {rowna|=} {torch}{kropka|.}{relu}{nawias|(}{W1} {malpa|@} {x} {plus|+} {b1}{nawias|)}', '{h2} {rowna|=} {torch}{kropka|.}{relu}{nawias|(}{W2} {malpa|@} {h1} {plus|+} {b2}{nawias|)}', '{p} {rowna|=} {torch}{kropka|.}{softmax}{nawias|(}{W3} {malpa|@} {h2} {plus|+} {b3}, {dim}{rownaP|=}{dim0|0}{nawias|)}', '{blad} {rowna|=} {minusL|-}{nawiasG|(}{t} {pole|*} {torch}{kropka|.}{log}{nawias|(}{p}{nawias|)}{nawiasG|)}{sum|.sum()}', '{blad}{backward|.backward()}', '{dW1} {rowna|=} {W1}{grad|.grad}'],
  petla: ['{dW2} {rowna|=} {lista|[}{lista|[}{zeroS|0.0}{lista|]} {powiel|*} {cztery|4} {pFor|for} {pI|i} {pFor|in} {range}{nawias|(}{trzy|3}{nawias|)}{lista|]}', '{dh1} {rowna|=} {lista|[}{zeroS|0.0}{lista|]} {powiel|*} {cztery|4}', '{pFor|for} {pI|i} {pFor|in} {range}{nawias|(}{trzy|3}{nawias|)}{pFor|:}', '    {pFor|for} {pJ|j} {pFor|in} {range}{nawias|(}{cztery|4}{nawias|)}{pFor|:}',
    '        {dW2}{indeks|[}{pI|i}{indeks|]}{indeks|[}{pJ|j}{indeks|]} {rowna|=} {ds2}{indeks|[}{pI|i}{indeks|]} {razyS|*} {h1}{indeks|[}{pJ|j}{indeks|]}', '        {dh1}{indeks|[}{pJ|j}{indeks|]} {rowna|=} {dh1}{indeks|[}{pJ|j}{indeks|]} {plusP|+} {ds2}{indeks|[}{pI|i}{indeks|]} {razyS|*} {W2}{indeks|[}{pI|i}{indeks|]}{indeks|[}{pJ|j}{indeks|]}'],

  // ---------- cała nauka ----------
  uczKod: ['{uX|X} {rowna|=} {lista2|[}{lista|[}{ua|a} {dzielK|/} {dwaS|2}, {ub|b} {dzielK|/} {dwaS|2}{lista|]} {pFor|for} {ua|a} {pFor|in} {range}{nawias|(}{m5|-5}, {p6|6}{nawias|)} {pFor|for} {ub|b} {pFor|in} {range}{nawias|(}{m5|-5}, {p6|6}{nawias|)}{lista2|]}', '{uX|X} {rowna|=} {torch}{kropka|.}{tensor}{nawias|(}{lista|[}{uX|X}{indeks|[}{uk|k} {razyS|*} {s37|37} {reszta|%} {s121|121}{indeks|]} {pFor|for} {uk|k} {pFor|in} {range}{nawias|(}{s121|121}{nawias|)}{lista|]}{nawias|)}',
    '{wk|w_kolku} {rowna|=} {uX|X}{norm|.norm(dim=1)} {mniejsze|<} {prom|1.2}', '{uT|T} {rowna|=} {torch}{kropka|.}{stack}{nawias|(}{lista|[}{nieT|~}{wk|w_kolku}, {wk|w_kolku}{lista|]}, {dim}{rownaP|=}{dim1|1}{nawias|)}{float|.float()}', '',
    '{pFor|for} {runda} {pFor|in} {range}{nawias|(}{s60|60}{nawias|)}{pFor|:}', '    {pFor|for} {ux|x}, {ut|t} {pFor|in} {zip}{nawias|(}{uX|X}, {uT|T}{nawias|)}{pFor|:}', '        {cialo|...}'],
  rysUczenie() {
    const n = S.n, o = TOR()[n], P = o.P; $('#runda').value = n; $('#ucz-runda').innerHTML = `${h('runda', 'po rundzie')} <b>${n}</b>, dobrze: ${h('@ut:0', `${o.traf} z 121`)}, średni błąd: ${h('@ue:0', fx(o.blad, 3))}`;
    if (this.uczN === n) return; this.uczN = n;                            // te rysunki zależą tylko od rundy
    let t = w('utlo', `<image href="${this.mapaSieci(P, 60)}" width="250" height="250" preserveAspectRatio="none"/>`) + w('kolko', '<circle class="traf" fill="none" cx="125" cy="125" r="60"/><circle class="granica" cx="125" cy="125" r="60"/>');
    t += w('upunkty', PUNKTY.map(x => { const zle = (przod(P, x).p[1] > .5) !== wKolku(x); return `<circle cx="${pX(x[0])}" cy="${pY(x[1])}" r="${zle ? 5 : 3}" class="${zle ? 'pkt' : 'dobry'}"/>`; }).join(''));
    $('#ucz-plansza').innerHTML = `<svg viewBox="-6 -6 262 262" class="plansza" role="img" aria-label="121 punktów siatki i odpowiedź sieci">${t}<rect x="0" y="0" width="250" height="250" class="ramka"/></svg>`;
    const A = 44, B = 290, G = 34, D = 200, mx = TOR()[0].blad, xx = i => A + i / RUND * (B - A), yy = v => D - Math.min(1, v / mx) * (D - G);
    $('#ucz-blad').innerHTML = svg(300, 226, w('ukrzywa', txt(8, 16, 'średni błąd', 'os') + `<path class="siatka" d="M${A} ${G - 6}V${D}H${B}"/>` + txt(A - 9, G + 5, fx(mx), 'osm', 'text-anchor="end"') + txt(A - 5, D + 4, '0', 'osm', 'text-anchor="end"') + [0, 30, 60].map(v => txt(xx(v), D + 16, v, 'osm', 'text-anchor="middle"')).join('') + `<path class="wek cienka" d="M${TOR().map((q, i) => `${xx(i).toFixed(1)} ${yy(q.blad).toFixed(1)}`).join('L')}"/>`) + w('@ue:0', `<circle class="pkt" cx="${xx(n)}" cy="${yy(o.blad)}" r="6"/>`), 'Średni błąd po kolejnych rundach');
    const mapa = (k, i) => { const v = (a, b) => { const q = przod(P, [a, b]); return k < 3 ? q['h' + k][i] : q.p[1]; }; let mw_ = 1e-9; for (let a = -24; a <= 24; a += 4) for (let b = -24; b <= 24; b += 4) mw_ = Math.max(mw_, v(a / 10, b / 10)); return `<figure class="mapa w" tabindex="0" data-w="@um:${k},${i}"><img alt="" src="${tlo((a, b) => [225, 80, 65, Math.min(255, v(a, b) / mw_ * 235)], 30)}"><figcaption>${k < 3 ? `h${k}[${i}]` : 'p[1]'}</figcaption></figure>`; };
    $('#ucz-mapy').innerHTML = `<div class="mapy ciasne">${[1, 2, 3].map(k => `<div><h3>${k < 3 ? `Warstwa ${k}` : 'Odpowiedź'}</h3><div>${(k < 3 ? [...Array(ROZ[k]).keys()] : [0]).map(i => mapa(k, i)).join('')}</div></div>`).join('')}</div>`;
  },

  proby: [
    ['Punkt poza kółkiem', s => { s.x = [2, -1]; }, () => `Prawidłowa jest teraz druga odpowiedź, więc oba znaki w dz się odwróciły. Kolory na połączeniach też mówią co innego: ten punkt ciągnie wagi w inną stronę niż poprzedni.`],
    ['Wyzeruj x[1]', s => { s.x = [1, 0]; }, () => 'Cała kolumna 1 w dW1 to zera. Te wagi mnożyły zero, więc na tym punkcie niczego się nie nauczą.'],
    ['Wyłącz całą warstwę 2', s => { s.b2 = [-20, -20, -20]; }, () => 'Wszystkie trzy neurony warstwy 2 są wyłączone, więc gradient nie ma którędy przejść: dW2 i dW1 to same zera. Wejścia warstwy 3 też są zerami, więc uczy się tylko b3.'],
    ['Wagi z części 2', s => { Object.assign(s, structuredClone(WAGI2)); }, () => `Ta sieć jest już po nauce i daje dobrej odpowiedzi ${fx(L.p[1] * 100, 1)}%. Mały błąd daje małe dz: ${fx(L.dz[1], 3)}. Dalej gradient potrafi znowu urosnąć, bo po drodze mnoży się przez duże wagi tej sieci. Widać to w dW1.`],
    ['Dziesięć poprawek na jednym punkcie', s => { for (let i = 0; i < 10; i++) { const l = doTylu(s, przod(s, s.x), odpow(s.x)); s.hist.push(strata(s, s.x)); Object.assign(s, zaokr(popraw(s, l, s.lr))); } }, () => `Błąd spadł z ${fx(S.hist[0], 2)} do ${fx(L.blad[0], 2)}, ale spójrz na płaszczyznę: sieć mówi teraz „w kółku” wszędzie. Z siatki 121 punktów trafia ${trafienia(S)}, a przed nauką trafiała ${trafienia(WAGI)}. Uczyła się jednego punktu, więc nauczyła się jednej odpowiedzi. Dlatego na dole strony ogląda ich 121.`],
  ],
  stanyTestu: [{ x: [2, -1], n: 1 }, { x: [-1, 1], dr: [0, 1], n: 7 }, { b2: [-20, -20, -20], dr: [1, 0] }, { ...structuredClone(WAGI2), x: [-0.9, -0.7], n: 60, hist: Array(60).fill(1.2345) }, { x: [0, 0], lr: 1 }],
  gotowe() {
    const ksz = (t, o) => () => ['kształt', t, [o]];
    Object.assign(this.opisy, {
      lancuch: () => ['pojęcie', 'reguła łańcuchowa', ['Skutki kolejnych działań się mnoży, tak jak w części 3. Nowe jest to, że dróg jest kilka, a ich skutki się dodaje.']],
      minusM: () => ['działanie', '−', ['Odejmowanie pole po polu.']], mnozM: () => ['działanie', '×', ['Zwykłe mnożenie dwóch liczb.']], razyS: () => ['działanie', '*', ['Zwykłe mnożenie dwóch liczb.']],
      strzK: () => ['kształty', '→', ['Przed strzałką kształty, które wchodzą, za strzałką ten, który wychodzi.']],
      strzM: () => ['przypisanie', '←', ['Policz prawą stronę i wstaw pod nazwę z lewej. Stara macierz znika.']],
      transp: () => ['działanie', 'T', ['Transpozycja: zamienia wiersze z kolumnami. Potrzebna, bo wektory są tu wierszami, a w kodzie jeden neuron to wiersz macierzy.']],
      transpG: () => ['działanie', 'T', ['Transpozycja: gradient zapisany w wierszu staje się kolumną. Kolumna razy wiersz daje tabelę, każdy z każdym. W kodzie robi to {outer}.']],
      kropkaH: () => ['działanie', '⊙', ['Mnożenie pole po polu, bez dodawania. W kodzie zwykła gwiazdka między dwoma wektorami.']],
      sigma: () => ['działanie', '∑', ['Dodaje to, co stoi dalej, dla każdej odpowiedzi i, czyli dla 0 i 1. Tylko przy jednej z nich t nie jest zerem.']],
      iM: () => ['indeks', 'i', ['Numer neuronu, czyli wiersza macierzy. W sumie to numer odpowiedzi.']], jM: () => ['indeks', 'j', ['Numer wejścia, czyli kolumny macierzy.']],
      ti: () => ['jedna liczba z wektora', 'tᵢ = t[i]', ['Prawidłowa odpowiedź na pozycji i: 0 albo 1.']], pi: () => ['jedna liczba z wektora', 'pᵢ = p[i]', ['Prawdopodobieństwo odpowiedzi numer i.']], h2j: () => ['jedna liczba z wektora', 'h2[j]', ['Wejście numer j warstwy 3.']],
      ksztP: ksz('[1, 3] razy [3, 2]', 'Środkowe liczby, 3 i 3, się zgadzają: tyle jest par. Zostają skrajne: jeden wiersz, dwie oceny.'), ksztW: ksz('[1, 2] razy [2, 3]', 'Teraz środkowe to 2 i 2, czyli oceny. Zostaje jeden wiersz i trzy liczby, po jednej na neuron warstwy 2. Żeby wrócić, macierzy nie trzeba obracać.'),
      kol31: ksz('[3, 1]', 'Trzy wiersze, jedna kolumna: ds2 postawione pionowo.'), wier14: ksz('[1, 4]', 'Jeden wiersz, cztery kolumny: h1 zapisane poziomo.'), kol21: ksz('[2, 1]', 'Dwa wiersze, jedna kolumna: dz postawione pionowo.'), wym32: ksz('[3, 2]', 'W3 po obróceniu: trzy wiersze, dwie kolumny.'),
      nowyW: () => ['wybór i nowy wymiar', '[:, None]', ['Dwukropek bierze wszystkie liczby, a None dokłada za nimi wymiar długości 1. Wektor staje się kolumną.']], nowyP: () => ['wybór i nowy wymiar', '[None, :]', ['None dokłada wymiar długości 1 z przodu. Wektor staje się wierszem.']],
      rozciag: () => ['działanie', '*', ['Mnożenie pole po polu. Gdy jeden wymiar ma długość 1, PyTorch powiela go do rozmiaru drugiego. To powielanie nazywa się broadcasting.']],
      malpaM: () => ['działanie', '@', ['Macierz razy macierz. Kolumna [3, 1] razy wiersz [1, 4]: w każdym polu jest tylko jedna para, więc niczego się nie dodaje.']],
      Tk: () => ['pole tensora', '.T', ['Macierz obrócona: wiersze stają się kolumnami.']], sumD: () => ['metoda tensora', '.sum(dim=0)', ['Dodaje wzdłuż wymiaru 0, czyli po wierszach. Z każdej kolumny zostaje jedna liczba.']],
      vA: () => ['zmienna pętli', 'v', ['Po kolei każda z sześciu rzeczy, które się uczą.']], reqG: () => ['metoda tensora', '.requires_grad_()', ['Mówi PyTorchowi: zapamiętuj działania na tym tensorze, bo potem zapytam o jego gradient.']],
      backward: () => ['metoda tensora', '.backward()', ['Przechodzi zapamiętane działania od błędu wstecz. W środku robi to samo co linie od dz do db1.']], grad: () => ['pole tensora', '.grad', ['Tu .backward() zapisuje gradient, w kształcie samego tensora.']],
      zeroS: () => ['wartość', '0.0', ['Suma zaczyna od zera.']], powiel: () => ['działanie na liście', '*', ['Lista razy liczba powtarza jej zawartość. [0.0] * 4 to cztery zera.']], cztery: () => ['stała', '4', ['Liczba neuronów warstwy 1, czyli kolumn {W2}.']], trzy: () => ['stała', '3', ['Liczba neuronów warstwy 2, czyli wierszy {W2}.']],
      pI: () => ['zmienna pętli', 'i', ['Numer neuronu warstwy 2: 0, 1, 2.']], pJ: () => ['zmienna pętli', 'j', ['Numer neuronu warstwy 1: 0, 1, 2, 3.']], plusP: () => ['działanie', '+', ['Dokłada kolejną część winy do tego, co już się zebrało.']],
      range: () => ['funkcja', 'range', ['Daje kolejne liczby całkowite. range(3) to 0, 1, 2, a range(-5, 6) to liczby od −5 do 5.']],
      uX: () => ['dane', 'X', ['121 punktów siatki, co 0,5 od −2,5 do 2,5. Druga linia miesza ich kolejność i robi z listy tensor [121, 2].']], uT: () => ['macierz, dane', 'T', ['Prawidłowe odpowiedzi, kształt [121, 2]. Jeden wiersz to jedno {t}.']],
      ua: () => ['zmienna pętli', 'a', ['Numer kolumny siatki, od −5 do 5.']], ub: () => ['zmienna pętli', 'b', ['Numer wiersza siatki, od −5 do 5.']], uk: () => ['zmienna pętli', 'k', ['Kolejny numer punktu, od 0 do 120.']],
      dzielK: () => ['działanie', '/', ['Dzielenie.']], dwaS: () => ['stała', '2', ['Dzieli numer na pół, więc punkty stoją co 0,5.']], m5: () => ['stała', '-5', ['Pierwszy numer. −5 podzielone przez 2 to −2,5.']], p6: () => ['stała', '6', ['range zatrzymuje się przed tą liczbą, więc ostatni numer to 5.']],
      s37: () => ['stała', '37', ['Skok po liście. Dzięki niemu sąsiednie punkty nie idą jeden po drugim. 37 i 121 nie mają wspólnego dzielnika, więc każdy punkt trafi się dokładnie raz.']], s121: () => ['stała', '121', ['Liczba punktów: 11 × 11.']], reszta: () => ['działanie', '%', ['Reszta z dzielenia. Gdy numer wyjdzie poza 120, wraca na początek listy.']],
      wk: () => ['wektor prawda/fałsz', 'w_kolku', ['Dla każdego punktu: czy leży w kółku.']], norm: () => ['metoda tensora', '.norm(dim=1)', ['Odległość każdego punktu od środka: pierwiastek z sumy kwadratów, liczony osobno w każdym wierszu.']], mniejsze: () => ['porównanie', '<', ['Czy odległość jest mniejsza od promienia. Wynik to prawda albo fałsz dla każdego punktu.']], prom: () => ['stała', '1.2', ['Promień kółka.']],
      stack: () => ['funkcja', 'torch.stack', ['Składa dwa wektory w macierz. Z dim=1 stają się jej kolumnami.']], nieT: () => ['działanie', '~', ['Zaprzeczenie: prawda zamienia się w fałsz i odwrotnie. To kolumna „poza kółkiem”.']], dim1: () => ['wartość parametru', '1', ['Wymiar numer 1, czyli kolumny.']], float: () => ['metoda tensora', '.float()', ['Zamienia prawdę na 1.0, a fałsz na 0.0.']],
      runda: () => ['zmienna pętli', 'runda', ['Jedno przejście przez wszystkie 121 punktów. Po angielsku epoch.']], s60: () => ['stała', '60', ['Liczba rund. Razem 60 × 121 = 7260 poprawek.']], zip: () => ['funkcja', 'zip', ['Łączy w pary: wiersz 0 z {uX|X} z wierszem 0 z {uT|T} i tak dalej.']],
      ux: () => ['zmienna pętli, wektor', 'x', ['Jeden punkt, wiersz z {uX|X}.']], ut: () => ['zmienna pętli, wektor', 't', ['Prawidłowa odpowiedź do tego punktu, wiersz z {uT|T}.']],
      cialo: () => ['wnętrze pętli', '...', [`Tu stoją bez zmian linie od ${CZ.nrLinii('s1')} do ${CZ.nrLinii('n1') + 1} z góry strony: w przód, wstecz, poprawka. Cały program bez skrótu jest w pliku kod/wstecz_petla.py.`]],
      utlo: () => ['płaszczyzna', 'odpowiedź sieci', ['Zielony: sieć po tej rundzie mówi „w kółku”. Pomarańczowy: „poza kółkiem”.']], upunkty: () => ['płaszczyzna', 'punkty nauki', ['121 punktów, na których sieć się uczy. Małe ciemne kropki to dobre odpowiedzi, duże żółte to pomyłki.']],
      ukrzywa: () => ['wykres', 'średni błąd', [`Średnia ze 121 punktów po każdej rundzie. Na początku ${fx(TOR()[0].blad, 3)}, po 60 rundach ${fx(TOR()[RUND].blad, 3)}. Linia czasem podskakuje, bo każda poprawka patrzy tylko na jeden punkt.`]],
    });
    for (const n of ['x', 't', 'p', 'z', ...[1, 2, 3].flatMap(k => ['s' + k, 'h' + k, 'b' + k, 'W' + k])]) if (this.wymiary[n]) this.opisy[n + 'M'] = () => { const d = this.wymiary[n].d.map(x => x[0]); return [d.length > 1 ? 'macierz' : 'wektor wierszowy', n, [`${this.wymiary[n].co} ${d.length > 1 ? `Kształt [${d.join(', ')}], jak w kodzie.` : `Na papierze jeden wiersz, [1, ${d[0]}].`} W kodzie to {${n}}.`]]; };
    const zmien = f => v => { f(v); S.hist = []; };
    przeciaganie($('#plansza'));
    suwaki($('#suwaki'), [...[0, 1].map(i => [`@x:${i}`, `x[${i}]`, () => S.x[i], zmien(v => { S.x = S.x.map((u, j) => (j === i ? v : u)); }), -2.5, 2.5]), ['@lr:0', 'lr', () => S.lr, zmien(v => { S.lr = v; }), 0, 1]]);
    $('#plansza').addEventListener('pointerdown', () => { S.hist = []; }, true);
    const razy = n => { for (let i = 0; i < n; i++) { L = this.licz(S); S.hist.push(L.blad[0]); Object.assign(S, zaokr(popraw(S, L, S.lr))); } odswiez(); };
    const od = () => { const { n, dr } = S, k = S.k, i = S.i; Object.assign(S, structuredClone(this.start), { n, dr, k, i }); };
    $('#powtorz').onclick = () => razy(1); $('#powtorz10').onclick = () => razy(10); $('#odnowa').onclick = () => { od(); $('#proba').textContent = ''; odswiez(); };
    $('#proby').innerHTML = this.proby.map(([t], i) => `<button type="button" class="jasny" data-proba="${i}">${esc(t)}</button>`).join('');
    $('#proby').onclick = e => { const b = e.target.closest('[data-proba]'); if (!b) return; od(); const [, f, op] = this.proby[b.dataset.proba]; f(S); odswiez(); $('#proba').textContent = op(); };
    $('#droga').onclick = e => { const b = e.target.closest('[data-dr]'); if (!b) return; S.dr = b.dataset.dr.split(',').map(Number); odswiez(); $(`[data-dr="${b.dataset.dr}"]`).focus({ preventScroll: true }); };
    $('#zapisy').innerHTML = `<h2>Trzy zapisy tego samego</h2><p class="tekst">Cała droga wstecz to dwa powtarzane działania. Każde można zapisać na kilka sposobów, a wynik jest ten sam.</p>` + this.zapisy.map(([, t, w_]) => `<h3>${zn(t)}</h3><div class="przewin"><table class="wzory"><tr><th>Kod</th><th>Kształty po drodze</th><th>Co się dzieje</th></tr>${w_.map(([a, b, c]) => `<tr><td class="k">${zn(a)}</td><td class="k">${zn(b)}</td><td>${esc(c)}</td></tr>`).join('')}</table></div>`).join('')
      + `<h3>Automat PyTorcha</h3><p class="tekst">Nikt nie pisze drogi wstecz ręcznie. Wystarczy droga w przód, a .backward() zrobi resztę i da te same 35 liczb.</p><div class="kod2">${this.auto.map(zn).join('\n')}</div>`;
    $('#petla').innerHTML = `<h2>Warstwa 2 wstecz, bez PyTorcha</h2><p class="tekst">Zwykły Python na listach. Jedna podwójna pętla robi obie rzeczy naraz: gradient wag i to, co idzie dalej do warstwy 1.</p><div class="kod2" id="zwykly">${this.petla.map(zn).join('\n')}</div>`;
    $('#ucz-wstep').innerHTML = zn('Jedna poprawka pomaga jednemu punktowi, ale może zaszkodzić innym. Dlatego sieć ogląda po kolei punkty z całej płaszczyzny i po każdym robi poprawkę, dokładnie tę z góry strony. Zaczyna od tych samych losowych wag. Przesuwaj {runda|rundy}: z plamy robi się kółko, a neurony ustawiają swoje cięcia.');
    $('#ucz-kod').innerHTML = this.uczKod.map(zn).join('\n');
    $('#ucz-wniosek').textContent = 'Po 60 rundach sieć zalicza wszystkie 121 punktów. Na 200 tysiącach nowych, których nie widziała, odpowiada dobrze w 97,3% przypadków, a przed nauką w 68,9%. Gdyby zawsze mówiła „poza kółkiem”, miałaby 81,9%. Sieć z części 2 (98,1%) uczyła się na tej samej zasadzie, tylko na większej liczbie punktów naraz i z krokiem dobieranym osobno dla każdej wagi.';
    $('#runda').oninput = e => { S.n = +e.target.value; odswiez(); };
  },
};
start();

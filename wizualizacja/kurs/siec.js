// Część 2: sieć 2 -> 4 -> 3 -> 2 na macierzach, jeden punkt naraz (bez batcha).
// Wagi z kod/ucz_siec.py (sieć 332), zaokrąglone do jednego miejsca, neurony 0 i 1 warstwy 1 zamienione miejscami. Neuron 0 warstwy 1 to neuron z części 1.
const P = {
  W1: [[2.2, -1.3], [0.6, 1.5], [-2.2, -0.9], [0.3, 2.6]], b1: [-0.1, 3.3, -0.5, 0.8],
  W2: [[2.1, -0.6, 1.3, 1.5], [-0.2, 0.5, -0.4, -0.1], [-1.1, 1.9, -1.6, -2.4]], b2: [-0.7, 0.5, 1],
  W3: [[2.3, -0.3, -2.9], [-1.7, 0.3, 3]], b3: [0.7, -0.7],
};
const KLASY = ['poza kółkiem', 'w kółku'], WE = [null, 'x', 'h1', 'h2'], WY = [null, 'h1', 'h2', 'z'], ROZ = [2, 4, 3, 2];
const razy = (W, x) => W.map(wr => wr.reduce((s, v, j) => s + v * x[j], 0)), dodaj = (a, b) => a.map((v, i) => v + b[i]), relu = v => v.map(a => Math.max(0, a));
const SKAD = ['', 'współrzędna punktu', 'wynik neuronu {j} z warstwy 1', 'wynik neuronu {j} z warstwy 2'];
const lb = (n, a, b, c) => `${n} ${n === 1 ? a : n < 5 ? b : c}`;

const CZ = {
  start: { x: [1, 0.5] },
  licz(s) {
    const l = { ...P, x: s.x };
    l.m1 = razy(P.W1, s.x); l.s1 = dodaj(l.m1, P.b1); l.h1 = relu(l.s1);
    l.m2 = razy(P.W2, l.h1); l.s2 = dodaj(l.m2, P.b2); l.h2 = relu(l.s2);
    l.m3 = razy(P.W3, l.h2); l.z = dodaj(l.m3, P.b3);
    l.e = l.z.map(Math.exp); l.suma = [l.e[0] + l.e[1]]; l.p = l.e.map(v => v / l.suma[0]);
    return l;
  },
  wymiary: (() => {
    const o = { x: { co: 'Wejście sieci: jeden punkt.', d: [[2, ['Dwie współrzędne punktu. Tyle liczb przyjmuje sieć i tyle kolumn musi mieć {W1}.']]] } };
    for (let k = 1; k <= 3; k++) {
      const we = ROZ[k - 1], wy = ROZ[k], n = [`${wy}: tyle neuronów ma warstwa ${k}${k === 3 ? ', po jednym na każdą odpowiedź' : '. Tę liczbę wybrał autor sieci'}.`];
      o['W' + k] = { co: `Wagi warstwy ${k}.`, d: [[wy, [`Liczba wierszy. Jeden wiersz to wagi jednego neuronu, a warstwa ${k} ma ${lb(wy, 'neuron', 'neurony', 'neuronów')}. Tyle liczb wyjdzie z mnożenia.`]], [we, [`Liczba kolumn. Jedna kolumna to jedno wejście, a do warstwy ${k} wchodzi {${WE[k]}}, czyli ${lb(we, 'liczba', 'liczby', 'liczb')}. Te dwie długości muszą być równe, bo każda waga musi mieć swoją parę.`]]] };
      o['b' + k] = { co: `Przesunięcia warstwy ${k}.`, d: [[wy, [`Po jednym przesunięciu na neuron, a neuronów jest ${wy}.`]]] };
      o['m' + k] = { co: `Wynik mnożenia W${k} @ ${WE[k]}.`, d: [[wy, [`Po jednej liczbie na neuron, czyli tyle, ile wierszy ma {W${k}}.`]]] };
      o[k < 3 ? 's' + k : 'z'] = { co: k < 3 ? `Wyniki neuronów warstwy ${k} przed relu.` : 'Dwie oceny, po jednej na odpowiedź.', d: [[wy, n]] };
      if (k < 3) o['h' + k] = { co: `Wynik warstwy ${k}.`, d: [[wy, [`Po jednej liczbie od każdego z ${wy} neuronów warstwy ${k}. Tyle samo kolumn musi mieć {W${k + 1}}.`]]] };
    }
    o.e = { co: 'Oceny po zamianie na liczby dodatnie.', d: [[2, ['Po jednej na odpowiedź.']]] };
    o.p = { co: 'Prawdopodobieństwa.', d: [[2, ['Dwie odpowiedzi: poza kółkiem i w kółku.']]] };
    return o;
  })(),
  kod() {
    const T = '{torch}{kropka|.}', wek = (n, v) => `<b data-k="n">{${n}} {rowna|=} ${T}{tensor}{nawias|(}{lista|[}${v.map((a, i) => `{@${n}:${i}|${kod(a)}}`).join(', ')}{lista|]}{nawias|)}</b>`;
    const l = []; let nr = 0;
    const d = (k = '', ks = '', id) => l.push([++nr, k, ks, id]), kom = t => d(`<span class="kom2">${t}</span>`);
    d('{import|import} {torch}'); d();
    d(wek('x', S.x), kszH('x'), 'x');
    for (let k = 1; k <= 3; k++) {
      d(); kom(`# warstwa ${k}: ${['', '2 liczby na 4', '4 liczby na 3', '3 liczby na 2'][k]}`);
      const W = P['W' + k], sz = W[0].map((_, j) => Math.max(...W.map(r => kod(r[j]).length)));
      W.forEach((r, i) => {
        const w_ = r.map((a, j) => ' '.repeat(sz[j] - kod(a).length) + `{@W${k}:${i},${j}|${kod(a)}}`).join(', ');
        d(`${i ? ' '.repeat(19) : ''}<b data-k="n">${i ? '' : `{W${k}} {rowna|=} ${T}{tensor}{nawias|(}{lista2|[}`}{lista2|[}${w_}{lista2|]}${i === W.length - 1 ? '{lista2|]}{nawias|)}' : ','}</b>`, i ? '' : kszH('W' + k), 'W' + k);
      });
      d(wek('b' + k, P['b' + k]), kszH('b' + k), 'b' + k);
      const r = `<b data-k="m">{W${k}} {malpa|@} {${WE[k]}}</b><b data-k="b"> {plus|+} {b${k}}</b>`;
      d(k < 3 ? `{h${k}} {rowna|=} <b data-k="r">${T}{relu}{nawias|(}</b>${r}<b data-k="r">{nawias|)}</b>` : `{z}  {rowna|=} ${r}`, kszH(WY[k]), WY[k]);
    }
    d(); d(`<b data-k="s">{p}  {rowna|=} ${T}{softmax}{nawias|(}{z}, {dim}{rownaP|=}{dim0|0}{nawias|)}</b>`, kszH('p'), 'p');
    return l;
  },
  warstwaLinii: l => ({ W1: 1, b1: 1, h1: 1, W2: 2, b2: 2, h2: 2, W3: 3, b3: 3, z: 3 })[l] ?? null,
  sledzone(n) { const k = this.warstwaLinii(KR.l); return KR.l === 'p' ? ['z', 'e', 'p'].includes(n) : k && ['W' + k, 'b' + k, 'm' + k, 's' + k, WY[k]].includes(n); },

  kroki: (() => {
    const warWag = (k, h_) => ({ l: 'W' + k, k: 'n', e: 0, t: () => `W${k}: wagi warstwy ${k}`, h: h_ }), warB = (k, h_) => ({ l: 'b' + k, k: 'n', e: 0, t: () => `b${k}: przesunięcia`, h: h_ });
    const odp = () => (L.p[1] > .5 ? 'w kółku' : 'poza kółkiem');
    return [
      { i: null, t: () => 'Co robi cała sieć', h: () => `Dostaje punkt {x} i odpowiada, czy leży w kółku o promieniu 1,2. Teraz mówi: „${odp()}”, z prawdopodobieństwem {@p:${+(L.p[1] > .5)}|${fx(L.p[+(L.p[1] > .5)] * 100, 1)}%}. Liczby idą przez trzy warstwy i za każdym razem dzieje się to samo co w pierwszej części: razy wagi, plus przesunięcie, {relu}. Nowe jest tylko to, że wiele neuronów liczy się naraz, jednym mnożeniem {macierz|macierzy}.` },
      { l: 'x', k: 'n', e: 0, i: null, t: () => 'x: jeden punkt', h: () => `{wektor|Wektor} z dwiema liczbami, jak w pierwszej części. Liczymy tylko jeden punkt naraz. Przeciągnij go na płaszczyźnie, a zobaczysz, jak zmienia się każda liczba w sieci.` },
      warWag(1, () => `Cztery neurony, każdy ma dwie wagi. Zamiast czterech osobnych wektorów układamy je w {macierz} {@ks:W1|[4, 2]}: jeden wiersz to jeden neuron. Wiersz 0 to dokładnie neuron z pierwszej części. Najedź na wiersz, a na rysunku sieci zostaną tylko połączenia tego neuronu.`),
      warB(1, () => `Każdy neuron ma własne przesunięcie, więc jest ich {@d:b1,0|cztery}. Liczba numer 1 należy do neuronu numer 1, czyli do wiersza 1 w {W1}.`),
      ...[0, 1, 2, 3].map(i => ({ l: 'h1', k: 'm', e: 1, do: i, i, t: () => `W1 @ x: neuron ${i}`, h: () => [
        `Znak {malpa|@} bierze pierwszy wiersz macierzy i robi z nim to samo co w pierwszej części: mnoży pary i dodaje. Wejście {x} leży nad kolumnami, więc każda waga ma swoją parę dokładnie nad sobą. Wychodzi {@m1:0|${fx(L.m1[0], 4)}}.`,
        `Teraz drugi wiersz. {x} jest to samo, zmieniły się tylko wagi. Każdy neuron patrzy na ten sam punkt po swojemu.`,
        `Trzeci wiersz. Kolejność nie ma znaczenia: wiersze nic o sobie nie wiedzą, więc komputer może policzyć je wszystkie jednocześnie.`,
        `Ostatni wiersz. Z macierzy {@ks:W1|[4, 2]} i wektora {@ks:x|[2]} wyszedł wektor {@ks:m1|[4]}: po jednej liczbie na wiersz. Dwójka zniknęła, bo pary zostały dodane.`][i] })),
      { l: 'h1', k: 'b', e: 2, t: () => '+ b1: każdy dostaje swoje przesunięcie', h: () => `Dwa wektory o tym samym kształcie dodaje się pole po polu: wiersz 0 do wiersza 0, wiersz 1 do wiersza 1. Kształt się nie zmienia, dalej jest {@ks:s1|[4]}.` },
      { l: 'h1', k: 'r', e: 3, t: () => 'relu, i wynik dostaje nazwę h1', h: () => `{relu|Relu} działa na każdą liczbę osobno: ujemne zamienia na zero. ${L.s1.some(v => v < 0) ? `Teraz wyłączone: ${L.s1.flatMap((v, i) => (v < 0 ? [`neuron ${i}`] : [])).join(', ')}.` : 'Teraz wszystkie neurony są włączone.'} Punkt był opisany dwiema liczbami, a teraz opisują go cztery. To jest wynik warstwy 1.` },
      warWag(2, () => `Trzy neurony, a każdy ma cztery wagi, bo tyle liczb daje warstwa 1. Stąd kształt {@ks:W2|[3, 4]}. Te neurony nie widzą już punktu, tylko odpowiedzi czterech poprzednich.`),
      warB(2, () => `{@d:b2,0|Trzy} neurony, trzy przesunięcia.`),
      { l: 'h2', k: 'm', e: 1, t: () => 'W2 @ h1: trzy neurony naraz', h: () => `To samo działanie, inne liczby. Każdy wiersz {W2} spotyka się z całym {h1}: cztery pary, cztery iloczyny, jedna suma. Najedź na wiersz, a pod rysunkiem zobaczysz jego rachunek. {@ks:W2|[3, 4]} razy {@ks:h1|[4]} daje {@ks:m2|[3]}.` },
      { l: 'h2', k: 'b', e: 2, t: () => '+ b2', h: () => 'Znowu dodawanie pole po polu: każdy neuron dostaje swoje przesunięcie z {b2}.' },
      { l: 'h2', k: 'r', e: 3, t: () => 'relu, i wynik dostaje nazwę h2', h: () => `Ujemne na zero, reszta bez zmian. {h2} to wynik warstwy 2. Warstwa 1 umie tylko ciąć płaszczyznę liniami prostymi. Warstwa 2 łączy te cięcia, więc jej neurony mogą mieć granice łamane. Widać to niżej, na mapach neuronów.` },
      warWag(3, () => `Ostatnia warstwa ma dwa neurony, bo są dwie możliwe odpowiedzi: wiersz 0 ocenia „poza kółkiem”, wiersz 1 „w kółku”. Każdy ma trzy wagi, po jednej na liczbę z {h2}.`),
      warB(3, () => '{@d:b3,0|Dwa} neurony, dwa przesunięcia.'),
      { l: 'z', k: 'm', e: 1, t: () => 'W3 @ h2: dwie oceny', h: () => `{@ks:W3|[2, 3]} razy {@ks:h2|[3]} daje {@ks:m3|[2]}. Trójka znika, dwójka zostaje: zawsze zostaje liczba wierszy macierzy.` },
      { l: 'z', k: 'b', e: 2, t: () => '+ b3, i wynik dostaje nazwę z', h: () => `Tu nie ma relu. To oceny, a ocena może być ujemna. Większa wygrywa: teraz {@z:${+(L.z[1] > L.z[0])}|${fx(Math.max(...L.z), 3)}}, czyli „${odp()}”. Takie oceny nazywa się logitami.` },
      { l: 'p', k: 's', e: 1, t: () => 'softmax: najpierw liczby dodatnie', h: () => `Z ocen chcemy zrobić prawdopodobieństwa: dodatnie i razem równe 1. {softmax} zaczyna od podniesienia {liczbaE|liczby e} do potęgi każdej oceny. Wynik jest zawsze dodatni, nawet dla ujemnej oceny, a większa ocena dalej daje większą liczbę.` },
      { l: 'p', k: 's', e: 2, i: null, t: () => 'softmax: suma', h: () => `Potem dodaje te dwie liczby: {@suma:0|${fx(L.suma[0], 3)}}. Przez nią zaraz podzieli.` },
      { l: 'p', k: 's', e: 3, t: () => 'softmax: dzielenie, i wynik dostaje nazwę p', h: () => `Każda liczba podzielona przez sumę mówi, jaka to część całości. Razem wychodzi zawsze 1, czyli 100%. Sieć odpowiada: „${odp()}”, {@p:${+(L.p[1] > .5)}|${fx(L.p[+(L.p[1] > .5)] * 100, 1)}%}. Naprawdę punkt jest ${Math.hypot(...S.x) < 1.2 ? 'w kółku' : 'poza kółkiem'}.` },
    ];
  })(),

  opisy: (() => {
    const o = {
      x: () => ['wektor, dane', 'x', [`Jeden punkt: [${S.x.map(v => fx(v)).join('; ')}]. To jedyna rzecz, która zmienia się między pytaniami do sieci. Wszystkie wagi zostają takie same.`]],
      z: () => ['wektor, wynik warstwy 3', 'z', ['Dwie oceny: numer 0 dla „poza kółkiem”, numer 1 dla „w kółku”. Nie są jeszcze prawdopodobieństwami: mogą być ujemne i nie sumują się do 1.']],
      p: () => ['wektor, odpowiedź sieci', 'p', [`Dwa prawdopodobieństwa: poza kółkiem ${fx(L.p[0] * 100, 1)}%, w kółku ${fx(L.p[1] * 100, 1)}%. Razem 100%.`]],
      e: () => ['wektor, w środku softmax', 'exp(z)', ['{liczbaE|Liczba e} podniesiona do potęgi każdej oceny. Tych liczb nie widać w kodzie, bo {softmax} liczy je w środku.']],
      suma: () => ['działanie', 'suma', [`Dodaje obie liczby: ${fx(L.e[0], 3)} + ${fx(L.e[1], 3)} ${row(L.suma[0], 3)}.`]],
      expo: () => ['działanie', 'exp', ['exp(z) to {liczbaE|liczba e} do potęgi z. Dla z = 0 daje 1, dla dodatnich więcej niż 1, dla ujemnych ułamek między 0 a 1.']],
      liczbaE: () => ['stała matematyczna', 'e ≈ 2,718', ['Liczba znana z logarytmów naturalnych. Tutaj ważne jest tylko to, że potęga liczby dodatniej zawsze jest dodatnia i rośnie razem z wykładnikiem.']],
      dziel: () => ['działanie', '÷', ['Każda liczba dzielona przez tę samą sumę. Dzięki temu wyniki razem dają 1.']],
      malpa: () => ['działanie', '@', ['Macierz razy wektor. Każdy wiersz macierzy mnoży się parami z wektorem, a iloczyny dodają się do jednej liczby. Ile wierszy, tyle liczb w wyniku.', 'Reguła kształtów: [wiersze, kolumny] @ [kolumny] → [wiersze]. Gdy liczba kolumn nie zgadza się z długością wektora, PyTorch zgłasza błąd.']],
      plus: () => ['działanie', '+', ['Dodawanie pole po polu. Oba wektory mają ten sam kształt, więc każda liczba ma swoją parę. Najpierw liczy się {malpa|@}, potem +.']],
      relu: () => ['funkcja', 'relu', ['Działa na każdą liczbę osobno: dodatnią zostawia, zamiast ujemnej daje 0. Kształt się nie zmienia.', 'Bez niej trzy warstwy dałoby się zastąpić jedną macierzą i jednym przesunięciem, a wtedy sieć umiałaby tylko cięcie po prostej. Kółka by nie narysowała.']],
      softmax: () => ['funkcja', 'softmax', ['Zamienia oceny na prawdopodobieństwa w trzech ruchach: {expo|exp} każdej liczby, {suma}, {dziel|dzielenie} przez sumę. Kolejność się nie zmienia: największa ocena daje największe prawdopodobieństwo.']],
      dim: () => ['parametr funkcji', 'dim', ['Po angielsku dimension, czyli wymiar. Mówi, wzdłuż którego wymiaru liczby mają się sumować do 1.']],
      dim0: () => ['wartość parametru', '0', ['Numer wymiaru. {z} ma tylko jeden wymiar, więc ma on numer 0. {strona0|Liczymy od zera}.']],
      rownaP: () => ['składnia Pythona', '=', ['W nawiasie funkcji ten znak mówi, który parametr ustawiamy. Nie tworzy nowej nazwy.']],
      tlo: () => ['płaszczyzna', 'odpowiedź sieci w każdym miejscu', ['Zielony: sieć mówi „w kółku”. Pomarańczowy: „poza kółkiem”. Im mocniejszy kolor, tym pewniejsza odpowiedź.', 'Na 20 tysiącach nowych punktów sieć odpowiada dobrze w 98% przypadków. Gdyby zawsze mówiła „poza kółkiem”, miałaby 82%.']],
      kolko: () => ['płaszczyzna', 'prawdziwe kółko', ['Promień 1,2. Sieć nigdy nie dostała tego wzoru. Widziała tylko punkty z podpisem „w kółku” albo „poza kółkiem”.']],
      strz: () => ['graf', 'strzałka', ['Wynik jednego działania wchodzi do następnego.']],
      sumaW: () => ['zmienna', 'suma', ['Tu zbiera się wynik jednego neuronu. Zaczyna od jego przesunięcia, a potem dochodzą iloczyny. Kolejność dodawania nie zmienia wyniku.']],
      pI: () => ['zmienna pętli', 'i', ['Numer neuronu, czyli wiersza: 0, 1, 2, 3.']], pJ: () => ['zmienna pętli', 'j', ['Numer wejścia, czyli kolumny: 0, 1.']],
      range: () => ['funkcja', 'range', ['Daje kolejne liczby od zera. range(4) to 0, 1, 2, 3.']], cztery: () => ['stała', '4', ['Liczba neuronów warstwy 1, czyli liczba wierszy {W1}.']], dwa: () => ['stała', '2', ['Liczba wejść, czyli długość {x} i liczba kolumn {W1}.']],
      pusta: () => ['nowa lista', '[]', ['Pusta lista na wyniki neuronów.']], append: () => ['metoda listy', '.append( )', ['Dokłada wynik neuronu na koniec listy {h1}.']], plusP: () => ['działanie', '+', ['Dokłada kolejny iloczyn do sumy.']], zeroRelu: () => ['wartość', '0.0', ['Najmniejsze, co neuron może oddać.']],
    };
    // pojęcia z równań
    Object.assign(o, {
      iM: () => ['indeks', 'i', ['Numer neuronu, czyli wiersza macierzy. W softmaxie to numer odpowiedzi. {strona0|Liczymy od zera}.']],
      odM: () => ['początek sumy', 'j = 0', ['Pierwszy numer wejścia. {strona0|Liczymy od zera}, tak jak Python.']],
      transp: () => ['działanie', 'T', ['Transpozycja: zamienia wiersze z kolumnami. W kodzie jeden neuron to wiersz macierzy, a po obróceniu to kolumna.', 'W mnożeniu macierzy wiersz z lewej spotyka się z każdą kolumną z prawej, czyli wejście z wagami każdego neuronu.']],
      ksztM: () => ['kształty', '[1, 2] razy [2, 4]', ['Środkowe liczby, 2 i 2, muszą być równe: tyle jest par. Zostają skrajne: 1 wiersz i 4 kolumny, po jednej na neuron.']],
      plusM: () => ['działanie', '+', ['Zwykłe dodawanie dwóch liczb.']], mnozM: () => ['działanie', '×', ['Zwykłe mnożenie dwóch liczb.']],
      pole: () => ['działanie na wektorach', '*', ['Mnożenie pole po polu: waga numer 0 z wejściem numer 0 i tak dalej. Niczego nie dodaje.']],
      sum: () => ['metoda tensora', '.sum()', ['Dodaje wszystkie liczby tensora. Z wektora robi się jedna liczba.']],
      torchExp: () => ['funkcja', 'torch.exp', ['{liczbaE|Liczba e} do potęgi każdej liczby z nawiasu. To samo co {expo|exp} na rysunku softmaxu.']],
      dzielK: () => ['działanie', '/', ['Dzielenie. W równaniu to samo robi kreska ułamkowa.']],
      sigmaP: () => ['działanie', '∑', [`Dodaje {expo|potęgi} wszystkich ocen: {@e:0|${fx(L.e[0], 4)}} + {@e:1|${fx(L.e[1], 4)}} ${rowK('@suma:0', L.suma[0])}. Litera j, a nie i, bo suma przechodzi przez wszystkie odpowiedzi, a i to ta jedna, którą liczymy.`]],
      zi: () => ['jedna liczba z wektora', 'zᵢ = z[i]', [`Ocena odpowiedzi numer i: {@z:0|${fx(L.z[0], 4)}} albo {@z:1|${fx(L.z[1], 4)}}.`]],
      zj: () => ['jedna liczba z wektora', 'zⱼ = z[j]', ['Ocena odpowiedzi numer j. W sumie j przyjmuje po kolei 0 i 1.']],
      pi: () => ['jedna liczba z wektora', 'pᵢ = p[i]', [`Prawdopodobieństwo odpowiedzi numer i: {@p:0|${fx(L.p[0], 4)}} albo {@p:1|${fx(L.p[1], 4)}}.`]],
      xM: () => ['wektor wierszowy', 'x', [`Punkt zapisany w jednym wierszu: {@x:0|${fx(S.x[0])}} i {@x:1|${fx(S.x[1])}}. Na papierze to macierz [1, 2]: jeden wiersz, dwie kolumny.`]],
      zM: () => ['wektor wierszowy', 'z', ['Dwie oceny w jednym wierszu, na papierze [1, 2]. W kodzie to {z}.']], pM: () => ['wektor wierszowy', 'p', ['Dwa prawdopodobieństwa w jednym wierszu, na papierze [1, 2]. W kodzie to {p}.']],
      xj: () => ['jedna liczba z wektora', 'xⱼ = x[j]', ['Wejście numer j. Stoi tuż za wagą, bez znaku: w matematyce to znaczy mnożenie.']],
    });
    for (const n of [1, 2, 3]) o['do' + n] = () => ['koniec sumy', String(n), [`Ostatni numer, jeszcze wliczany. Składników jest ${n + 1}, a liczymy od zera, więc ostatni ma numer ${n}.`]];
    for (const k of [1, 2, 3]) {
      const we = WE[k], wy = WY[k];
      o[`W${k}ij`] = () => ['jedna liczba z macierzy', `W${k}[i, j]`, [`Waga z wiersza i i kolumny j macierzy {W${k}}: najpierw numer neuronu, potem numer wejścia, w tej samej kolejności co w kodzie.`, `Na przykład dla i = 0, j = 1 to {@W${k}:0,1|${fx(P['W' + k][0][1])}}.`]];
      o[`b${k}i`] = () => ['jedna liczba z wektora', `b${k}[i]`, [`Przesunięcie neuronu numer i. Dla i = 0 to {@b${k}:0|${fx(P['b' + k][0])}}. Stoi poza sumą, więc dodaje się je raz.`]];
      o['sigma' + k] = () => ['działanie', '∑', [`Znak sumy: pomnóż wagę przez wejście dla każdego j od 0 do ${ROZ[k - 1] - 1}, a wyniki dodaj. To robi jeden wiersz w {malpa|@}.`, `Dla neuronu 0: ${CZ.iloczyn(k, 0)}.`]];
      o[`W${k}M`] = () => ['macierz', 'W' + k, [`Wagi warstwy ${k}, kształt [${ROZ[k]}, ${ROZ[k - 1]}]. W równaniu jest {transp|obrócona}, więc ma [${ROZ[k - 1]}, ${ROZ[k]}]: kolumna to neuron, wiersz to wejście.`]];
      o[`b${k}M`] = () => ['wektor wierszowy', 'b' + k, [`Przesunięcia warstwy ${k} w jednym wierszu, na papierze [1, ${ROZ[k]}]. W kodzie to {b${k}}.`]];
      if (k < 3) {
        o[`h${k}M`] = () => ['wektor wierszowy', 'h' + k, [`Wynik warstwy ${k} w jednym wierszu, na papierze [1, ${ROZ[k]}]. W kodzie to {h${k}}.`]];
        o[`h${k}i`] = () => ['jedna liczba z wektora', `h${k}[i]`, [`Wynik neuronu numer i z warstwy ${k}. Dla i = 0 to {@h${k}:0|${fx(L['h' + k][0], 4)}}.`]];
        o[`h${k}j`] = () => ['jedna liczba z wektora', `h${k}[j]`, [`Wynik neuronu numer j z warstwy ${k}. Tutaj jest wejściem warstwy ${k + 1}. Stoi tuż za wagą, bez znaku: w matematyce to znaczy mnożenie.`]];
      }
    }
    for (const k of [1, 2, 3]) {
      o['W' + k] = () => ['macierz, parametr, uczy się', 'W' + k, [`Wagi warstwy ${k}, kształt {@ks:W${k}|[${ROZ[k]}, ${ROZ[k - 1]}]}. Wiersz to neuron, kolumna to wejście.`, 'Sieć dobrała te liczby podczas nauki. Potem już się nie zmieniają, dla każdego punktu są takie same.']];
      o['b' + k] = () => ['wektor, parametr, uczy się', 'b' + k, [`Przesunięcia warstwy ${k}, po jednym na neuron: {@ks:b${k}|[${ROZ[k]}]}.`]];
      o['m' + k] = () => ['wynik pośredni', `W${k} @ ${WE[k]}`, ['Suma iloczynów dla każdego neuronu, jeszcze bez przesunięcia. W kodzie nie ma własnej nazwy.']];
      o['w' + k] = () => ['warstwa', `warstwa ${k}`, [`{W${k}} {malpa|@} {${WE[k]}} {plus|+} {b${k}}${k < 3 ? ', potem {relu}' : ', bez relu'}. Zamienia ${ROZ[k - 1]} liczby na ${ROZ[k]}.`]];
      if (k < 3) {
        o['s' + k] = () => ['wynik pośredni', `W${k} @ ${WE[k]} + b${k}`, ['Wyniki neuronów przed {relu}. W kodzie nie mają własnej nazwy.']];
        o['h' + k] = () => ['wektor, wynik warstwy', 'h' + k, [`${ROZ[k]} liczby: po jednej od każdego neuronu warstwy ${k}. Wchodzą do warstwy ${k + 1}.`, 'Litera h pochodzi od angielskiego hidden, czyli ukryta: tych liczb nie widać ani na wejściu, ani na wyjściu sieci.']];
      }
    }
    return o;
  })(),
  komorka(n, [i, j]) {
    const k = +n.at(-1), T = n[0], we = WE[k], c = (t, q, v) => `{@${t}:${q}|${v}}`;
    if (n === 'mapa') { const nz = ['', `h1[${j}]`, `h2[${j}]`, 'p[1]'][i]; return ['mapa neuronu', nz, [i === 3 ? 'Odpowiedź całej sieci: tym ciemniej, im większe prawdopodobieństwo „w kółku”.' : `Wartość {@h${i}:${j}|h${i}[${j}]} w każdym miejscu płaszczyzny: tym ciemniej, im większa. Tam, gdzie pusto, neuron jest wyłączony.`]]; }
    if (n === 'neu') return [`warstwa ${i}, wiersz ${j}`, `neuron ${j}`, [`Jego wagi to wiersz ${j} macierzy {W${i}}, przesunięcie to {@b${i}:${j}|b${i}[${j}]}, a wynik to {@${WY[i]}:${j}|${WY[i]}[${j}]}.${i === 3 ? ` Ocenia odpowiedź „${KLASY[j]}”.` : ''}${i === 1 && j === 0 ? ' To neuron z pierwszej części.' : ''}`]];
    if (n === 'x') return [`wejście numer ${i}`, `x[${i}] = ${fx(S.x[i])}`, [`Współrzędna punktu ${i ? 'w pionie' : 'w poziomie'}. Dostaje ją każdy z czterech neuronów warstwy 1.`]];
    if (n === 'z') return [`ocena „${KLASY[i]}”`, `z[${i}] ${row(L.z[i])}`, [`{@m3:${i}|${fx(L.m3[i], 4)}} + {@b3:${i}|${nw(P.b3[i])}} ${row(L.z[i])}`]];
    if (n === 'e') return ['w środku softmax', fx(L.e[i], 4), [`exp({@z:${i}|${fx(L.z[i], 4)}}) ${row(L.e[i])}. Zawsze dodatnie.`]];
    if (n === 'suma') return ['w środku softmax', fx(L.suma[0], 4), [`{@e:0|${fx(L.e[0], 4)}} + {@e:1|${fx(L.e[1], 4)}} ${row(L.suma[0])}`]];
    if (n === 'p') return [`prawdopodobieństwo „${KLASY[i]}”`, `p[${i}] ${row(L.p[i])}`, [`{@e:${i}|${fx(L.e[i], 4)}} ÷ {@suma:0|${fx(L.suma[0], 4)}} ${row(L.p[i])}, czyli ${fx(L.p[i] * 100, 1)}%.`]];
    if (T === 'W') { const v = P[n][i][j], x = L[we][j]; return ['waga, uczy się', `${n}[${i}, ${j}] = ${fx(v)}`, [`Wiersz ${i}: neuron ${i} warstwy ${k}. Kolumna ${j}: wejście {@${we}:${j}|${we}[${j}]}, czyli ${SKAD[k].replace('{j}', j)}.`, `Teraz wnosi do sumy ${nw(v)} × ${nw(x)} ${row(v * x)}.${x === 0 ? ' Wejście jest zerem, więc ta waga nic teraz nie zmienia.' : ''}`]]; }
    if (T === 'b') return ['przesunięcie, uczy się', `${n}[${i}] = ${fx(P[n][i])}`, [`Należy do neuronu ${i} warstwy ${k}. Dodawane do jego sumy przy każdym punkcie.`]];
    if (T === 'm') return [`W${k} @ ${we}, neuron ${i}`, fx(L[n][i], 4), [this.iloczyn(k, i)]];
    if (T === 's') return [`neuron ${i} przed relu`, fx(L[n][i], 4), [`{@m${k}:${i}|${fx(L['m' + k][i], 4)}} + {@b${k}:${i}|${nw(P['b' + k][i])}} ${row(L[n][i])}`]];
    if (T === 'h') { const s_ = L['s' + k][i]; return [`wynik neuronu ${i} warstwy ${k}`, `${n}[${i}] ${row(L[n][i])}`, [s_ > 0 ? `Przed relu było {@s${k}:${i}|${fx(s_, 4)}}. Dodatnie, więc przeszło bez zmian. Neuron jest włączony.` : `Przed relu było {@s${k}:${i}|${fx(s_, 4)}}. Nie jest dodatnie, więc {relu} dało 0. Neuron jest wyłączony.`]]; }
  },
  iloczyn(k, i) { return P['W' + k][i].map((v, j) => `{@W${k}:${i},${j}|${nw(v)}} × {@${WE[k]}:${j}|${nw(L[WE[k]][j])}}`).join(' + ') + ` ${rowK(`@m${k}:${i}`, L['m' + k][i])}`; },
  rachunek() {
    const k = this.warstwaLinii(KR.l), i = S.i, e = KR.e, ozn = `{@neu:${k},${i}|neuron ${i}}: `;
    if (KR.l === 'p') return e === 1 ? `exp({@z:${i}|${fx(L.z[i], 4)}}) ${rowK(`@e:${i}`, L.e[i])}` : e === 2 ? `{@e:0|${fx(L.e[0], 4)}} + {@e:1|${fx(L.e[1], 4)}} ${rowK('@suma:0', L.suma[0])}` : `${KLASY[i]}: {@e:${i}|${fx(L.e[i], 4)}} ÷ {@suma:0|${fx(L.suma[0], 4)}} ${rowK(`@p:${i}`, L.p[i])}`;
    if (!k) return KR.l === 'x' ? `x = [{@x:0|${fx(S.x[0])}}; {@x:1|${fx(S.x[1])}}]` : `poza kółkiem {@p:0|${fx(L.p[0] * 100, 1)}%}, w kółku {@p:1|${fx(L.p[1] * 100, 1)}%}`;
    if (e === 0) return `${ozn}wagi [${P['W' + k][i].map((v, j) => `{@W${k}:${i},${j}|${fx(v)}}`).join('; ')}], przesunięcie {@b${k}:${i}|${fx(P['b' + k][i])}}`;
    if (e === 1) return ozn + this.iloczyn(k, i);
    const s_ = k < 3 ? 's' + k : 'z';
    return e === 2 ? `${ozn}{@m${k}:${i}|${fx(L['m' + k][i], 4)}} + {@b${k}:${i}|${nw(P['b' + k][i])}} ${rowK(`@${s_}:${i}`, L[s_][i])}` : `${ozn}relu({@${s_}:${i}|${fx(L[s_][i], 4)}}) = {@h${k}:${i}|${fx(L['h' + k][i], 4)}}`;
  },

  // ---------- rysunki ----------
  rysuj() {
    this.rysSiec(); this.rysWzory();
    const k = this.warstwaLinii(KR.l), nr = k ?? 1;
    $('#tytul-rys').textContent = KR.l === 'p' ? 'softmax: graf działań z liczbami' : !KR.l ? 'Droga jednego punktu przez sieć' : `Warstwa ${nr}: graf działań z liczbami`;
    $('#rys').innerHTML = KR.l === 'p' ? this.rysSoft() : !KR.l ? this.rysLancuch()
      : rysWarstwa({ nr, x: WE[nr], W: 'W' + nr, b: 'b' + nr, m: 'm' + nr, s: nr < 3 ? 's' + nr : 'z', h: nr < 3 ? 'h' + nr : null, e: KR.e, do: KR.do, nazwy: nr === 3 ? KLASY : null, podpis: { ['m' + nr]: `W${nr} @ ${WE[nr]}`, ['s' + nr]: 'przed relu' } });
    this.tlo ??= tlo((a, b) => { const p = this.licz({ x: [a, b] }).p[1], c = p > .5 ? [0, 150, 125] : [215, 120, 50]; return [...c, Math.abs(p - .5) * 340]; }, 90);
    $('#plansza').innerHTML = rysPlaszczyzna(this.tlo, w('kolko', '<circle class="traf" fill="none" cx="125" cy="125" r="60"/><circle class="granica" cx="125" cy="125" r="60"/>'), 'tlo');
  },
  rysSiec() {
    const X = [66, 208, 350, 478], Y = (l, i) => 130 + (i - (ROZ[l] - 1) / 2) * 50, war = ['x', 'h1', 'h2', 'p'], a = KR.l === 'p' ? 3 : this.warstwaLinii(KR.l);
    const dokad = !KR.l ? 3 : KR.l === 'x' ? 0 : KR.l === 'p' ? 3 : KR.l[0] === 'h' && KR.e === 3 ? a : a - 1;
    let t = '';
    for (let k = 1; k <= 3; k++) {
      let g = ''; const W = P['W' + k];
      W.forEach((r, i) => r.forEach((v, j) => { const d = `M${X[k - 1]} ${Y(k - 1, j)}L${X[k]} ${Y(k, i)}`; g += `<g class="w drutg" data-w="@W${k}:${i},${j}" data-wiersz="${i}" data-war="${k}"><path class="traf" d="${d}"/><path class="drut ${v < 0 ? 'n' : 'p'}" d="${d}" style="stroke-width:${(.6 + Math.abs(v) * 1.3).toFixed(1)}"/></g>`; }));
      t += `<g class="war ${!KR.l || a === k ? 'akt' : ''} ${a && KR.l !== 'p' ? 'jeden' : ''}">${g}</g>`;
    }
    war.forEach((n, l) => {
      const mx = Math.max(1e-9, ...L[n].map(Math.abs)), jest = l <= dokad;
      L[n].forEach((v, i) => { t += `<g class="w wez ${jest ? '' : 'zgas'}" data-w="@${n}:${i}" ${l ? `data-wiersz="${i}" data-war="${l}"` : ''}><circle cx="${X[l]}" cy="${Y(l, i)}" r="21" style="fill:color-mix(in srgb, var(${v < 0 ? '--neg' : '--pos'}) ${jest && v ? Math.round(Math.sqrt(Math.abs(v) / mx) * 46) : 0}%, var(--bg))"/>${txt(X[l], Y(l, i) + 4, jest ? fx(v) : '?')}</g>`; });
      t += tyt(X[l], 18, n, null, 'text-anchor="middle"') + w(l ? 'w' + l : 'x', txt(X[l], 250, ['wejście', 'warstwa 1', 'warstwa 2', 'warstwa 3'][l], 'os', 'text-anchor="middle"'));
    });
    [0, 1].forEach(i => { t += w(`@x:${i}`, txt(36, Y(0, i) + 4, `x[${i}]`, 'os', 'text-anchor="end"')) + w(`@p:${i}`, txt(505, Y(3, i) + 4, ['poza', 'w kółku'][i], 'os')); });
    $('#siec').innerHTML = svg(566, 258, t, 'Sieć: 2 wejścia, 4 neurony, 3 neurony, 2 wyjścia');
  },
  rysLancuch() {
    const n = ['x', 'h1', 'h2', 'z', 'p'], K = 62; let t = '', x = 10;
    n.forEach((a, k) => {
      t += tyt(x + K / 2, 16, a, null, 'text-anchor="middle"') + tens({ n: a, M: kol(L[a]), x, y: 98 - L[a].length * KH / 2, os: 'p', kw: K });
      if (k < 4) t += strz(`M${x + K} 98H${x + K + 14}`) + owal(x + K + 16, 98, 90, k < 3 ? `warstwa ${k + 1}` : 'softmax', k < 3 ? 'w' + (k + 1) : 'softmax') + strz(`M${x + K + 106} 98H${x + K + 120}`);
      x += K + 122;
    });
    [0, 1].forEach(i => { t += w(`@p:${i}`, txt(x - 114, 98 - KH + (i + .5) * KH + 5, ['poza', 'w kółku'][i], 'os')); });
    return svg(880, 176, t, 'Wektory po kolei: x, h1, h2, z, p');
  },
  rysSoft() {
    const e = KR.e, Y = 60, sr = Y + KH, k = (n, x, od, napis) => tyt(x + 40, Y - 12, n, napis, 'text-anchor="middle"') + tens({ n, M: kol(L[n]), x, y: Y, os: 'p', kw: 80, cyfr: 3, jest: () => e >= od });
    let t = '', ow = '';
    [0, 1].forEach(i => { t += w(`@neu:3,${i}`, txt(112, Y + (i + .5) * KH + 5, KLASY[i], 'os', 'text-anchor="end"')); });
    t += k('z', 120, 0) + strz(`M200 ${sr}H216`) + strz(`M268 ${sr}H284`) + k('e', 286, 1, 'exp(z)');
    t += strz(`M366 ${sr}H382`) + strz(`M440 ${sr}H456`);
    ow = owal(218, sr, 50, 'exp', 'expo', e === 1 ? 'akt' : '') + owal(384, sr, 56, 'suma', 'suma', e === 2 ? 'akt' : '') + owal(576, sr, 34, '÷', 'dziel', e === 3 ? 'akt' : '') + tens({ n: 'suma', M: [L.suma], x: 458, y: sr - KH / 2, os: 'p', kw: 80, cyfr: 3, jest: () => e >= 2 });
    t += strz(`M538 ${sr}H574`) + strz(`M326 ${Y + 2 * KH}V${Y + 2 * KH + 22}H593V${sr + 20}`, 'lekka') + strz(`M610 ${sr}H626`) + k('p', 628, 3);
    if (e !== 2) t += `<rect id="pasmo" data-y="${Y}" x="117" width="${e === 1 ? 252 : 594}" height="${KH}"/>`;
    return svg(792, 160, t + ow, 'softmax: potęga, suma, dzielenie');
  },
  // Wektory są wierszami, więc cała warstwa to x W1ᵀ + b1; kod liczy to samo jako W1 @ x + b1.
  rysWzory() {
    const R = mw('rownaM', mo('=')), P1 = mw('plusM', mo('+')), PW = mw('plus', mo('+')), Q = mw('mnozM', mo('×')), I = mi('i'), J = mi('j'), ODS = '<mspace width="0.22em"/>';
    const naz = n => mi(n[0]) + (n[1] ? mn(n[1]) : ''), el = (n, ind) => `<msub><mrow>${naz(n)}</mrow>${ind}</msub>`, wek = n => mw(n + 'M', mWek(n));
    const naw = t => `<mrow>${mo('(')}${t}${mo(')')}</mrow>`, rl = t => mw('relu', '<mi>relu</mi>') + naw(t), T = n => `<msup>${wek(n)}${mw('transp', '<mi mathvariant="normal">T</mi>')}</msup>`;
    const l = (n, i, naw_ = 0) => mw(`@${n}:${i}`, mn(naw_ ? nw(L[n][i]) : fx(L[n][i], 4))), wiersz = n => mMac([L[n].map((_, i) => l(n, i))]);
    const suma = (do_, klucz) => `<munderover>${mw(klucz, mo('∑'))}${mw('odM', J + mo('=') + mn(0))}${mw('do' + do_, mn(do_))}</munderover>`;
    const rowne = v => (v.every(a => Math.abs(a - zao(a, 4)) < 1e-9) ? R : mw('okolo', mo('≈')));
    const r = (a, c, k) => `<tr><td>${math(a, 1)}</td><td>${[c].flat().map(t => `<div>${math(t, 1)}</div>`).join('')}</td><td class="k">${zn(k)}</td></tr>`, grupa = t => `<tr class="grupa"><th colspan="3">${t}</th></tr>`;
    let t = '';
    for (const k of [1, 2, 3]) {
      const we = WE[k], wy = WY[k], h_ = k < 3, s_ = h_ ? 's' + k : 'z', f = h_ ? rl : x => x, W = P['W' + k], wyn = mw(`@${wy}:0`, el(wy, mn(0)));
      const lewa = mw(wy + 'i', el(wy, I)), srodek = suma(ROZ[k - 1] - 1, 'sigma' + k) + mw(`W${k}ij`, el('W' + k, `<mrow>${I}${J}</mrow>`)) + ODS + mw(we + 'j', el(we, J)) + P1 + mw(`b${k}i`, el('b' + k, I));
      const liczby = W[0].map((v, j) => mw(`@W${k}:0,${j}`, mn(nw(v))) + Q + l(we, j, 1)).join(P1) + P1 + l('b' + k, 0, 1);
      const mac = mMac(W[0].map((_, j) => W.map((w_, i) => mw(`@W${k}:${i},${j}`, mn(fx(w_[j]))))));
      const kodI = `({W${k}}{indeks|[}{iM|i}{indeks|]} {pole|*} {${we}}){sum|.sum()} {plusM|+} {b${k}}{indeks|[}{iM|i}{indeks|]}`, kodW = `{W${k}} {malpa|@} {${we}} {plus|+} {b${k}}`, wT = c => (h_ ? `{torch}{kropka|.}{relu}{nawias|(}${c}{nawias|)}` : c);
      t += grupa(`Warstwa ${k}`) + r(lewa + R + f(srodek), wyn + R + f(liczby) + mWynik(`@${wy}:0`, L[wy][0]), wT(kodI));
      const kon = rowne(L[wy]) + wiersz(wy);
      t += r(wek(wy) + R + f(wek(we) + ODS + T('W' + k) + PW + wek('b' + k)), [wek(wy) + R + f(wiersz(we) + mac + PW + wiersz('b' + k)), h_ ? rowne(L[s_]) + rl(wiersz(s_)) + kon : kon], wT(kodW));
    }
    const pot = x => `<msup>${mw('expo', mi('e'))}${x}</msup>`, ulamek = (a, b) => `<mfrac><mrow>${a}</mrow><mrow>${b}</mrow></mfrac>`;
    const rowneP = L.p[0] === .5 ? R : mw('okolo', mo('≈'));     // softmax nigdy nie daje dokładnie 0 ani 1
    const pl = i => mw(`@p:${i}`, el('p', mn(i))) + R + ulamek(pot(l('z', i)), pot(l('z', 0)) + P1 + pot(l('z', 1))) + mw('okolo', mo('≈')) + ulamek(l('e', i), l('suma', 0)) + rowneP + l('p', i);
    t += grupa('Softmax') + r(mw('pi', el('p', I)) + R + ulamek(pot(mw('zi', el('z', I))), suma(1, 'sigmaP') + pot(mw('zj', el('z', J)))), [pl(0), pl(1)], '{torchExp|torch.exp}{nawias|(}{z}{indeks|[}{iM|i}{indeks|]}{nawias|)} {dzielK|/} {torchExp|torch.exp}{nawias|(}{z}{nawias|)}{sum|.sum()}');
    t += r(wek('p') + R + mw('softmax', '<mi>softmax</mi>') + naw(wek('z')), wek('p') + R + mw('softmax', '<mi>softmax</mi>') + naw(wiersz('z')) + rowneP + wiersz('p'), '{torch}{kropka|.}{softmax}{nawias|(}{z}, {dim}{rownaP|=}{dim0|0}{nawias|)}');
    const m = (k, x) => math(mw(k, x));
    $('#wzory').innerHTML = `<h2>Zapis matematyczny</h2><p class="tekst">Te same warstwy i softmax jako równania. Nazwy są takie jak w kodzie: jedynka w ${math(wek('h1'))} to numer warstwy i część nazwy. Mały indeks na dole to numer z nawiasu kwadratowego, liczony od zera: ${m('h1i', el('h1', I))} to ${zn('{h1i|h1[i]}')}, a ${m('W1ij', el('W1', `<mrow>${I}${J}</mrow>`))} to ${zn('{W1ij|W1[i, j]}')}.</p>
      <p class="tekst">Każda warstwa ma dwa równania. Pierwsze liczy jeden neuron, a obok podstawiony jest neuron 0. Drugie liczy całą warstwę naraz.</p>
      <div class="przewin"><table class="wzory szer"><tr class="naglowek"><th>Równanie</th><th>Z obecnymi liczbami</th><th>W kodzie</th></tr>${t}</table></div>
      <p class="tekst">W równaniach całych warstw macierz stoi za wektorem i jest obrócona, a w kodzie stoi przed nim. Powód jest jeden: wektory są tu wierszami. ${math(wek('x'))} ma na papierze kształt [1, 2], a obrócona ${math(wek('W1'))} ma [2, 4]. Mnożenie ${zn('{ksztM|[1, 2] razy [2, 4] daje [1, 4]}')}, czyli znowu wiersz, gotowy dla następnej warstwy. Liczby są te same co z ${zn('{W1} {malpa|@} {x}')}. Tak samo opisuje to dokumentacja PyTorcha dla gotowej warstwy nn.Linear.</p>
      <p class="tekst">W części 1 było ${math(mWek('w') + `<msup>${mWek('x')}<mi mathvariant="normal">T</mi></msup>`)}. Tam wychodziła jedna liczba, a wtedy ${math(mWek('x') + `<msup>${mWek('w')}<mi mathvariant="normal">T</mi></msup>`)} daje to samo.</p>`;
  },
  petla: ['{h1} {rowna|=} {pusta|[]}', '{pFor|for} {pI|i} {pFor|in} {range}{nawias|(}{cztery|4}{nawias|)}{pFor|:}', '    {sumaW|suma} {rowna|=} {b1}{indeks|[}{pI|i}{indeks|]}', '    {pFor|for} {pJ|j} {pFor|in} {range}{nawias|(}{dwa|2}{nawias|)}{pFor|:}',
    '        {sumaW|suma} {rowna|=} {sumaW|suma} {plusP|+} {W1}{indeks|[}{pI|i}{indeks|]}{indeks|[}{pJ|j}{indeks|]} {razy|*} {x}{indeks|[}{pJ|j}{indeks|]}', '    {h1}{append|.append(}{max}{nawias|(}{zeroRelu|0.0}, {sumaW|suma}{nawias|)}{append|)}'],
  gotowe() {
    przeciaganie($('#plansza'));
    suwaki($('#suwaki'), [0, 1].map(i => [`@x:${i}`, `x[${i}]`, () => S.x[i], v => { S.x[i] = v; }, -2.5, 2.5]));
    $('#suwaki').style.gridTemplateColumns = '1fr 1fr';
    const wr = k => `<tr><td class="k">${zn(k < 3 ? `{h${k}} = relu({W${k}} {malpa|@} {${WE[k]}} + {b${k}})` : '{z} = {W3} {malpa|@} {h2} + {b3}')}</td><td class="k">${kszH('W' + k)} @ ${kszH(WE[k])} → ${kszH('m' + k)}</td><td>${ROZ[k] * ROZ[k - 1]} + ${ROZ[k]} = ${ROZ[k] * ROZ[k - 1] + ROZ[k]}</td></tr>`;
    $('#ksztalty').innerHTML = `<h2>Kształty pasują jak klocki</h2><p class="tekst">${zn('Druga liczba macierzy musi być równa długości wektora, który do niej wchodzi. W wyniku zostaje pierwsza. Wynik jednej warstwy jest wejściem następnej, więc cała sieć to łańcuch: 2 → 4 → 3 → 2.')}</p>
      <div class="przewin"><table><tr><th>Warstwa</th><th>Kształty</th><th>Liczb do nauczenia: wagi + przesunięcia</th></tr>${[1, 2, 3].map(wr).join('')}<tr><td>Razem</td><td></td><td>35</td></tr></table></div>`;
    const mapa = (k, i) => { const v = (a, b) => { const l = this.licz({ x: [a, b] }); return k < 3 ? l['h' + k][i] : l.p[1]; }; let mx = 0; for (let a = -25; a <= 25; a += 2) for (let b = -25; b <= 25; b += 2) mx = Math.max(mx, v(a / 10, b / 10));
      return `<figure class="mapa w" tabindex="0" data-w="@mapa:${k},${i}"><img alt="" src="${tlo((a, b) => [225, 80, 65, Math.min(255, v(a, b) / mx * 235)])}"><figcaption>${k < 3 ? `h${k}[${i}]` : 'p[1]'}</figcaption></figure>`; };
    $('#mapy').innerHTML = `<h2>Co widzi każdy neuron</h2><p class="tekst">Każdy kwadrat to ta sama płaszczyzna. Kolor pokazuje, jak duży wynik daje neuron, gdy punkt leży w danym miejscu. Warstwa 1 tnie po prostej, warstwa 2 łączy te cięcia, a na końcu wychodzi prawie kółko.</p>
      <div class="mapy">${[1, 2, 3].map(k => `<div><h3>${k < 3 ? `Warstwa ${k}` : 'Odpowiedź „w kółku”'}</h3><div>${(k < 3 ? [...Array(ROZ[k]).keys()] : [0]).map(i => mapa(k, i)).join('')}</div></div>`).join('')}</div>`;
    $('#petla').innerHTML = `<h2>Warstwa 1 bez PyTorcha</h2><p class="tekst">Dwie pętle: zewnętrzna idzie po neuronach, czyli wierszach, wewnętrzna po wejściach, czyli kolumnach. Pozostałe warstwy wyglądają tak samo, zmieniają się tylko nazwy i liczby.</p><div class="kod2" id="zwykly">${this.petla.map(zn).join('\n')}</div>`;
  },
};
start();

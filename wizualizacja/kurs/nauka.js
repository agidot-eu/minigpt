// Część 3: jak uczy się jeden neuron. Prawidłowe odpowiedzi podaje neuron z części 1, a nasz zaczyna od innych wag.
const WZOR = { x: [1, 0.5], t: 1.45, w: [0.5, 0.5], b: 0.2, lr: 0.1, hist: [] };
const CEL = { w: [2.2, -1.3], b: -0.1 };                                    // neuron z części 1
const X4 = [[1, 0.5], [1, -1], [-1, 0.5], [0, -1]], T4 = [1.45, 3.4, 0, 1.2], RUND = 100;
const neuronY = (w_, b, x) => Math.max(0, w_[0] * x[0] + w_[1] * x[1] + b);
const TOR = (() => {                                                        // wagi i średni błąd po każdej rundzie
  let w_ = [0.5, 0.5], b = 0.2; const srBlad = () => X4.reduce((s, x, i) => s + (neuronY(w_, b, x) - T4[i]) ** 2, 0) / 4, o = [{ w: w_, b, blad: srBlad() }];
  for (let r = 0; r < RUND; r++) {
    X4.forEach((x, i) => { const z = w_[0] * x[0] + w_[1] * x[1] + b, dz = z > 0 ? 2 * (z - T4[i]) : 0; w_ = w_.map((v, j) => v - 0.1 * dz * x[j]); b -= 0.1 * dz; });
    o.push({ w: w_, b, blad: srBlad() });
  }
  return o;
})();
const zero = v => Math.abs(v) < 1e-9;
const kierunek = (v, n) => (zero(v) ? `Wynosi zero, więc mała zmiana ${n} nie zmienia błędu i poprawka niczego tu nie ruszy.` : v < 0 ? `Jest ujemny: większe ${n} daje mniejszy błąd. Dlatego poprawka powiększy ${n}.` : `Jest dodatni: większe ${n} daje większy błąd. Dlatego poprawka zmniejszy ${n}.`);
const porownaj = (a, b) => (zero(a - b) ? 'taki sam' : b < a ? 'mniejszy' : 'większy');

const CZ = {
  start: { ...structuredClone(WZOR), n: 0 },
  licz(s) {
    const il = s.x.map((v, j) => s.w[j] * v), z = il[0] + il[1] + s.b, y = Math.max(0, z), dy = 2 * (y - s.t), dz = z > 0 ? dy : 0;
    const dw = s.x.map(v => dz * v), kw = dw.map(v => s.lr * v), kb = s.lr * dz, w2 = s.w.map((v, j) => v - kw[j]), b2 = s.b - kb, y2 = neuronY(w2, b2, s.x);
    const E = (w_, b) => (neuronY(w_, b, s.x) - s.t) ** 2, H = 0.001;
    const sz = [[E([s.w[0] + H, s.w[1]], s.b), E([s.w[0] - H, s.w[1]], s.b)], [E([s.w[0], s.w[1] + H], s.b), E([s.w[0], s.w[1] - H], s.b)], [E(s.w, s.b + H), E(s.w, s.b - H)]].map(([p, m]) => (p - m) / (2 * H));
    return { x: s.x, t: [s.t], w: s.w, b: [s.b], lr: [s.lr], il, z: [z], y: [y], r: [y - s.t], blad: [(y - s.t) ** 2], dy: [dy], dz: [dz], dw, db: [dz], kw, kb: [kb], w2, b2: [b2], y2: [y2], blad2: [(y2 - s.t) ** 2], sz };
  },
  wymiary: {
    x: { co: 'Wejście neuronu.', d: [[2, ['Dwa wejścia: x[0] i x[1].']]] },
    w: { co: 'Wagi neuronu przed poprawką.', d: [[2, ['Dwie wagi, po jednej na wejście.']]] },
    dw: { co: 'Gradient wag.', d: [[2, ['Tyle samo liczb co w {w}: każda waga ma swój własny gradient.']]] },
    w2: { co: 'Wagi po poprawce.', d: [[2, ['Poprawka zmienia liczby, a kształt zostaje ten sam.']]] },
    X: { co: 'Wszystkie przykłady.', d: [[4, ['Cztery przykłady, po jednym w wierszu.']], [2, ['Każdy przykład ma dwie liczby, bo neuron ma dwa wejścia.']]] },
    T: { co: 'Prawidłowe odpowiedzi.', d: [[4, ['Cztery odpowiedzi, po jednej na przykład.']]] },
  },
  kod() {
    const sk = h('skal', '[ ]'), T_ = '{torch}{kropka|.}{tensor}{nawias|(}', b = (k, t) => `<b data-k="${k}">${t}</b>`, wek = n => `{lista|[}{@${n}:0|${kod(S[n][0])}}, {@${n}:1|${kod(S[n][1])}}{lista|]}`;
    return [
      [1, '{import|import} {torch}', ''], [2, '', ''],
      [3, b('x', `{x} {rowna|=} ${T_}${wek('x')}{nawias|)}`), kszH('x'), 'x'],
      [4, b('t', `{t} {rowna|=} ${T_}{@t:0|${kod(S.t)}}{nawias|)}`), sk, 't'],
      [5, b('w', `{w} {rowna|=} ${T_}${wek('w')}{nawias|)}`), kszH('w'), 'w'],
      [6, b('b', `{b} {rowna|=} ${T_}{@b:0|${kod(S.b)}}{nawias|)}`), sk, 'b'],
      [7, b('lr', `{lr} {rowna|=} {@lr:0|${kod(S.lr)}}`), '', 'lr'], [8, '', ''],
      [9, '<span class="kom2"># w przód: odpowiedź i błąd</span>', ''],
      [10, b('z', '{z} {rowna|=} {w} {malpa|@} {x} {plus|+} {b}'), sk, 'z'],
      [11, b('y', '{y} {rowna|=} {torch}{kropka|.}{relu}{nawias|(}{z}{nawias|)}'), sk, 'y'],
      [12, b('blad', '{blad} {rowna|=} {nawiasG|(}{y} {minusT|-} {t}{nawiasG|)} {kwadrat|**} {kwadrat|2}'), sk, 'blad'], [13, '', ''],
      [14, '<span class="kom2"># wstecz: gradient, czyli kto ile zawinił</span>', ''],
      [15, b('dy', '{dy} {rowna|=} {dwojka|2} {razy|*} {nawiasG|(}{y} {minusT|-} {t}{nawiasG|)}'), sk, 'dy'],
      [16, b('dz', '{dz} {rowna|=} {dy} {razy|*} {nawiasG|(}{z} {wieksze|>} {zeroP|0}{nawiasG|)}'), sk, 'dz'],
      [17, b('dw', '{dw} {rowna|=} {dz} {razyW|*} {x}'), kszH('dw'), 'dw'],
      [18, b('db', '{db} {rowna|=} {dz}'), sk, 'db'], [19, '', ''],
      [20, '<span class="kom2"># poprawka</span>', ''],
      [21, b('w2', '{w2|w} {rowna|=} {w} {minusG|-} {lr} {razyW|*} {dw}'), kszH('w2'), 'w2'],
      [22, b('b2', '{b2|b} {rowna|=} {b} {minusG|-} {lr} {razy|*} {db}'), sk, 'b2'],
    ];
  },
  kroki: [
    { e: 99, t: () => 'Cztery ruchy, w kółko', h: () => 'Neuron dostaje przykład i prawidłową odpowiedź. Liczy swoją, mierzy {blad|błąd}, sprawdza, w którą stronę ruszyć każdą wagę ({gradient}), i lekko ją poprawia. Powtórzone wiele razy, to jest cała nauka, także w dużych modelach. Klikaj „Dalej”, a na końcu „Powtórz z nowymi wagami”.' },
    { l: 'x', k: 'x', e: 0, t: () => 'x: przykład', h: () => `Ten sam punkt co w części 1: {@x:0|${fx(S.x[0])}} i {@x:1|${fx(S.x[1])}}. To dane, więc nauka ich nie zmienia.` },
    { l: 't', k: 't', e: 0, t: () => 't: prawidłowa odpowiedź', h: () => `Do tego punktu ktoś zna dobrą odpowiedź: {@t:0|${fx(S.t)}}. ${S.t === 1.45 && String(S.x) === '1,0.5' ? 'Tyle oddawał neuron z części 1. Udajemy, że jego wag nie znamy, widzimy tylko odpowiedź.' : 'To ją neuron ma trafić.'} Bez takich odpowiedzi neuron nie wiedziałby, czy się myli.` },
    { l: 'w', k: 'w', e: 0, t: () => 'w: wagi, z którymi zaczynamy', h: () => `Od czegoś trzeba zacząć, więc obie wagi dostały zwykłe liczby bez żadnej wiedzy. Zwykle losuje je komputer. Teraz to {@w:0|${fx(S.w[0], 4)}} i {@w:1|${fx(S.w[1], 4)}}. To te liczby będą się zmieniać.` },
    { l: 'b', k: 'b', e: 0, t: () => 'b: przesunięcie na start', h: () => `Też się uczy, tak samo jak wagi. Teraz {@b:0|${fx(S.b, 4)}}. Neuron ma więc trzy liczby do poprawiania.` },
    { l: 'lr', k: 'lr', e: 0, t: () => 'lr: jak duży krok', h: () => `Learning rate, czyli jaką część gradientu odejmujemy przy poprawce. Tej liczby neuron się nie uczy, wybiera ją człowiek. Za mała: nauka się wlecze. Za duża: neuron przeskakuje dobrą odpowiedź. Teraz {@lr:0|${fx(S.lr)}}.` },
    { l: 'z', k: 'z', e: 1, t: () => 'z: suma ważona', h: () => `Dokładnie linia z części 1: pary wag i wejść, suma, a potem przesunięcie. Wychodzi {@z:0|${fx(L.z[0], 4)}}.` },
    { l: 'y', k: 'y', e: 2, t: () => 'y: odpowiedź neuronu', h: () => `{relu|Relu} ${L.z[0] > 0 ? 'przepuszcza liczbę dodatnią bez zmian' : 'zamienia liczbę ujemną na zero'}. Neuron odpowiada {@y:0|${fx(L.y[0], 4)}}, a powinien {@t:0|${fx(S.t)}}. ${zero(L.r[0]) ? 'Trafił.' : L.r[0] < 0 ? 'To za mało.' : 'To za dużo.'}` },
    { l: 'blad', k: 'blad', e: 3, t: () => 'blad: jedna liczba, która mówi, jak źle jest', h: () => `Różnica {@r:0|${fx(L.r[0], 4)}} podniesiona do kwadratu daje {@blad:0|${fx(L.blad[0], 4)}}. {kwadrat|Kwadrat} sprawia, że błąd nigdy nie jest ujemny, a duża pomyłka liczy się dużo mocniej niż mała. Cała nauka to zmniejszanie tej jednej liczby.` },
    { l: 'dy', k: 'dy', e: 4, t: () => 'dy: gdyby odpowiedź była trochę większa', h: () => `Zaczynamy od końca. dy mówi, jak szybko zmienia się błąd, gdy rośnie {y}. Dla kwadratu to zawsze {dwojka|2} razy różnica, czyli {@dy:0|${fx(L.dy[0], 4)}}. ${zero(L.dy[0]) ? 'Zero, bo odpowiedź jest trafiona.' : L.dy[0] < 0 ? 'Minus znaczy: większe y zmniejszy błąd.' : 'Plus znaczy: większe y powiększy błąd.'}` },
    { l: 'dz', k: 'dz', e: 5, t: () => 'dz: cofamy się przez relu', h: () => `${L.z[0] > 0 ? '{z} jest dodatnie, więc {relu} oddało je bez zmian: gdy z rośnie, y rośnie tak samo. Mnożymy przez 1' : '{z} nie jest dodatnie, więc {relu} oddaje zero. Mała zmiana z nic nie da, dlatego mnożymy przez 0'} i wychodzi {@dz:0|${fx(L.dz[0], 4)}}.${L.z[0] > 0 ? '' : ' Wyłączony neuron nie dowie się, co poprawić, i z tego przykładu niczego się nie nauczy.'}` },
    { l: 'dw', k: 'dw', e: 6, t: () => 'dw: ile zawiniła każda waga', h: () => `Waga działa na wynik przez swoje wejście, więc {dz} mnożymy przez {x}. Dla w[0] wychodzi {@dw:0|${fx(L.dw[0], 4)}}, dla w[1] {@dw:1|${fx(L.dw[1], 4)}}. Im większe było wejście, tym większy udział wagi w błędzie. Na wykresach to {styczna|nachylenie krzywej} w miejscu żółtej kropki.` },
    { l: 'db', k: 'db', e: 7, t: () => 'db: ile zawiniło przesunięcie', h: () => `{b} dodaje się do z wprost, bez mnożenia, więc jego gradient to po prostu {dz}: {@db:0|${fx(L.db[0], 4)}}.` },
    { l: 'w2', k: 'w2', e: 8, t: () => 'w: poprawione wagi', h: () => `Gradient pokazuje, gdzie błąd rośnie, więc idziemy {minusG|w przeciwną stronę}: odejmujemy go, pomnożony przez {lr}. Pierwsza waga zmienia się z {@w:0|${fx(S.w[0], 4)}} na {@w2:0|${fx(L.w2[0], 4)}}, druga z {@w:1|${fx(S.w[1], 4)}} na {@w2:1|${fx(L.w2[1], 4)}}. Nowe liczby zastępują stare pod tą samą nazwą.` },
    { l: 'b2', k: 'b2', e: 9, t: () => 'b: poprawione przesunięcie', h: () => `To samo dla {b}: {@b:0|${fx(S.b, 4)}} zmienia się na {@b2:0|${fx(L.b2[0], 4)}}. Wszystkie trzy liczby są poprawione, jeden krok nauki za nami.` },
    { e: 99, t: () => 'Czy pomogło?', h: () => `Z nowymi liczbami neuron dla tego samego punktu odda {@y2:0|${fx(L.y2[0], 4)}} zamiast {@y:0|${fx(L.y[0], 4)}}. Błąd był {@blad:0|${fx(L.blad[0], 4)}}, a jest {@blad2:0|${fx(L.blad2[0], 4)}}, czyli ${porownaj(L.blad[0], L.blad2[0])}. Jeden krok zwykle nie wystarcza. Kliknij „Powtórz z nowymi wagami”: poprawione liczby trafią do linii 5 i 6, a wszystko policzy się od nowa.` },
  ],
  opisy: {
    x: () => ['wektor, dane', 'x', [`Wejście neuronu: [${S.x.map(v => fx(v)).join('; ')}]. Nauka go nie zmienia.`]],
    t: () => ['liczba, dane', 't', [`Prawidłowa odpowiedź dla tego punktu: ${fx(S.t)}. Litera t od angielskiego target, czyli cel.`]],
    w: () => ['wektor, parametr, uczy się', 'w', [`Wagi przed poprawką: [${S.w.map(v => fx(v, 4)).join('; ')}]. Po jednej na każde wejście.`]],
    b: () => ['liczba, parametr, uczy się', 'b', [`Przesunięcie przed poprawką: ${fx(S.b, 4)}. Dodawane do każdego wyniku.`]],
    lr: () => ['liczba, wybiera ją człowiek', 'lr', [`Learning rate, wielkość kroku: ${fx(S.lr)}. Przez tę liczbę mnoży się gradient przed odjęciem.`, 'W książkach często oznacza ją grecka litera η.']],
    z: () => ['liczba, wynik', 'z', [`Suma ważona wejść plus przesunięcie: ${fx(L.z[0], 4)}, jeszcze przed {relu}.`]],
    y: () => ['liczba, odpowiedź neuronu', 'y', [`To oddaje neuron: ${fx(L.y[0], 4)}. Powinien oddać {t}, czyli ${fx(S.t)}.`]],
    blad: () => ['liczba, wynik', 'blad', [`Jak bardzo neuron się pomylił: ${fx(L.blad[0], 4)}. Zero znaczy trafienie, im więcej, tym gorzej.`, 'W kodzie bez polskich liter. Po angielsku loss, czyli strata.']],
    gradient: () => ['pojęcie', 'gradient', ['Liczba, która mówi, jak szybko zmienia się błąd, gdy odrobinę zwiększymy daną wagę. Znak podaje kierunek, a wielkość to, jak mocno błąd reaguje.', 'Każda poprawiana liczba ma swój gradient. Razem mają ten sam kształt co to, co poprawiamy.']],
    dy: () => ['liczba, gradient', 'dy', [`Gradient błędu względem {y}: ${fx(L.dy[0], 4)}. Litera d oznacza tu „jak zmienia się błąd, gdy zmieniam to, co stoi za d”.`, zero(L.dy[0]) ? 'Zero: odpowiedź jest trafiona.' : L.dy[0] < 0 ? 'Jest ujemny: większe y daje mniejszy błąd.' : 'Jest dodatni: większe y daje większy błąd.']],
    dz: () => ['liczba, gradient', 'dz', [`Gradient błędu względem {z}: ${fx(L.dz[0], 4)}. Powstaje z {dy} po cofnięciu się przez {relu}.`]],
    dw: () => ['wektor, gradient', 'dw', [`Gradient błędu względem wag: [${L.dw.map(v => fx(v, 4)).join('; ')}]. Ma kształt {@ks:dw|[2]}, taki sam jak {w}, bo każda waga ma swój.`]],
    db: () => ['liczba, gradient', 'db', [`Gradient błędu względem {b}: ${fx(L.db[0], 4)}. Równy {dz}, bo b dodaje się do z bez mnożenia.`]],
    w2: () => ['wektor, wynik poprawki', 'w', [`Nowe wagi: [${L.w2.map(v => fx(v, 4)).join('; ')}]. Nazwa jest ta sama co przedtem, więc stare liczby znikają.`]],
    b2: () => ['liczba, wynik poprawki', 'b', [`Nowe przesunięcie: ${fx(L.b2[0], 4)}. Zastępuje stare pod tą samą nazwą.`]],
    skal: () => ['kształt tensora', '[ ]', ['Puste nawiasy: brak wymiarów, czyli {skalar|jedna liczba}, a nie lista.']],
    malpa: () => ['działanie', '@', ['Dla dwóch {wektor|wektorów}: mnoży pary o tych samych numerach i dodaje iloczyny. Wynikiem jest jedna liczba.', `Teraz: ${nw(S.w[0])} × ${nw(S.x[0])} + ${nw(S.w[1])} × ${nw(S.x[1])} ${row(L.il[0] + L.il[1])}.`]],
    plus: () => ['działanie', '+', [`Dodaje przesunięcie: ${fx(L.il[0] + L.il[1], 4)} + ${nw(S.b)} ${row(L.z[0])}.`]],
    relu: () => ['funkcja', 'relu', ['Liczbę dodatnią oddaje bez zmian, a zamiast ujemnej daje 0.', `Teraz: relu(${fx(L.z[0], 4)}) = ${fx(L.y[0], 4)}.`]],
    nawiasG: () => ['grupowanie', '( )', ['Zwykły nawias z matematyki: najpierw policz to, co w środku.']],
    minusT: () => ['działanie', '−', [`Odpowiedź minus prawidłowa odpowiedź: ${fx(L.y[0], 4)} − ${nw(S.t)} ${row(L.r[0])}. ${zero(L.r[0]) ? 'Zero, czyli trafienie.' : L.r[0] < 0 ? 'Minus znaczy, że neuron dał za mało.' : 'Plus znaczy, że neuron dał za dużo.'}`]],
    kwadrat: () => ['działanie', '** 2', [`Podniesienie do kwadratu, czyli liczba razy ona sama: ${nw(L.r[0])} × ${nw(L.r[0])} ${row(L.blad[0])}.`, 'Dwie gwiazdki to w Pythonie potęga. Dzięki kwadratowi błąd nigdy nie jest ujemny.']],
    dwojka: () => { const H = 0.001, p = (L.r[0] + H) ** 2; return ['stała', '2', ['Bierze się z kwadratu. Gdy podnosimy do kwadratu liczbę i odrobinę ją zwiększymy, wynik zmienia się 2 razy ta liczba razy szybciej.', `Sprawdzenie: y większe o 0,001 daje błąd ${fx(p, 6)} zamiast ${fx(L.blad[0], 6)}. Zmiana podzielona przez 0,001 to około ${fx((p - L.blad[0]) / H, 2)}, a wzór daje ${fx(L.dy[0], 4)}.`]]; },
    wieksze: () => ['porównanie', '>', [`Pyta, czy z jest większe od zera. Teraz: ${L.z[0] > 0 ? 'tak' : 'nie'}. Odpowiedź to True albo False, a w mnożeniu True liczy się jako 1, False jako 0.`]],
    zeroP: () => ['stała', '0', ['Próg, na którym {relu} się zagina: powyżej przepuszcza, poniżej daje zero.']],
    razyW: () => ['działanie na wektorze', '*', ['Jedna liczba razy {wektor}: mnoży każdą liczbę wektora osobno. Kształt się nie zmienia.']],
    minusG: () => ['działanie', '−', ['Minus, bo gradient pokazuje, w którą stronę błąd rośnie, a my chcemy, żeby malał.', 'Gradient ujemny odjęty powiększa liczbę, a dodatni ją zmniejsza.']],
    sprzod: () => ['kierunek rachunku', 'w przód', ['Od danych do błędu, linie 10 do 12. Każde działanie bierze wynik poprzedniego.']],
    swstecz: () => ['kierunek rachunku', 'wstecz', ['Od błędu z powrotem do wag, linie 15 do 18. Każde działanie z góry ma na dole swój odpowiednik, tylko w odwrotnej kolejności. Po angielsku: backpropagation.']],
    strz: () => ['graf', 'strzałka', ['Wynik jednego działania wchodzi do następnego.']],
    krzywa: () => ['wykres', 'krzywa błędu', ['Dla każdej wartości tej jednej liczby: jaki byłby błąd, gdyby wszystko inne zostało bez zmian. Najniższe miejsce to najlepsza wartość.', 'Płaski kawałek to miejsce, w którym {relu} daje zero. Krzywa cała płaska oznacza, że ta liczba na nic tu nie wpływa.']],
    styczna: () => ['wykres', 'nachylenie krzywej', ['Prosta, która dotyka krzywej w miejscu żółtej kropki. Jej nachylenie to właśnie {gradient}: o ile zmienia się błąd, gdy przesuwamy się o 1 w prawo wzdłuż tej prostej.', 'W dół w prawo: gradient ujemny. W górę w prawo: dodatni. Im bardziej stromo, tym większy krok.']],
    osW: () => ['oś wykresu', 'wartość', ['Oś pozioma: wartość poprawianej liczby. Okno wykresu przesuwa się razem z nią.']],
    osE: () => ['oś wykresu', 'błąd', ['Oś pionowa: błąd. Na dole zero, czyli trafienie.']],
    wTeraz: () => ['wiersz', 'teraz', ['Trzy liczby, które neuron ma w tej chwili, z linii 5 i 6.']],
    wGrad: () => ['wiersz', 'gradient', ['Wynik linii 17 i 18. Pod każdą liczbą stoi jej własny {gradient}.']],
    wKrok: () => ['wiersz', 'lr × gradient', ['Krok: gradient pomnożony przez {lr}. To odejmujemy.']],
    wPo: () => ['wiersz', 'po poprawce', ['Górny wiersz minus krok. Te liczby zastąpią stare.']],
    histOs: () => ['wykres', 'błąd po kolejnych poprawkach', ['Każda kropka to błąd po kolejnej poprawce na tym samym przykładzie. Numer 0 to początek. Zmiana suwaka zaczyna wykres od nowa.']],
  },
  komorka(n, [i, j]) {
    const s = S, lit = ['w[0]', 'w[1]', 'b'];
    switch (n) {
      case 'x': return [`wejście numer ${i}`, `x[${i}] = ${fx(s.x[i])}`, [`Neuron mnoży je przez wagę {@w:${i}|w[${i}]}. Przez nie też przechodzi gradient tej wagi.`]];
      case 't': return ['prawidłowa odpowiedź', `t = ${fx(s.t)}`, ['Tyle neuron powinien oddać dla tego punktu.']];
      case 'w': return ['waga przed poprawką', `w[${i}] = ${fx(s.w[i], 4)}`, [`Waga wejścia {@x:${i}|x[${i}]}. Po poprawce będzie {@w2:${i}|${fx(L.w2[i], 4)}}.`]];
      case 'b': return ['przesunięcie przed poprawką', `b = ${fx(s.b, 4)}`, [`Po poprawce będzie {@b2:0|${fx(L.b2[0], 4)}}.`]];
      case 'lr': return ['wielkość kroku', `lr = ${fx(s.lr)}`, ['Wybiera ją człowiek przed nauką. To zwykła liczba Pythona: PyTorch umie pomnożyć przez nią tensor.']];
      case 'z': return ['z, przed relu', fx(L.z[0], 4), [`{@w:0|${nw(s.w[0])}} × {@x:0|${nw(s.x[0])}} + {@w:1|${nw(s.w[1])}} × {@x:1|${nw(s.x[1])}} + {@b:0|${nw(s.b)}} ${row(L.z[0])}`]];
      case 'y': return ['y, odpowiedź neuronu', fx(L.y[0], 4), [`relu({@z:0|${fx(L.z[0], 4)}}) = ${fx(L.y[0], 4)}`]];
      case 'r': return ['różnica', fx(L.r[0], 4), [`y − t = {@y:0|${fx(L.y[0], 4)}} − {@t:0|${nw(s.t)}} ${row(L.r[0])}`]];
      case 'blad': return ['błąd', fx(L.blad[0], 4), [`Różnica do kwadratu: {@r:0|${nw(L.r[0])}} × {@r:0|${nw(L.r[0])}} ${row(L.blad[0])}`]];
      case 'dy': return ['gradient względem y', fx(L.dy[0], 4), [`2 × {@r:0|${nw(L.r[0])}} ${row(L.dy[0])}`, zero(L.dy[0]) ? 'Zero: odpowiedź jest trafiona, nie ma czego poprawiać.' : L.dy[0] < 0 ? 'Ujemny: większe y daje mniejszy błąd.' : 'Dodatni: większe y daje większy błąd.']];
      case 'dz': return ['gradient względem z', fx(L.dz[0], 4), [`{@dy:0|${nw(L.dy[0])}} × ${L.z[0] > 0 ? 1 : 0} ${row(L.dz[0])}`, L.z[0] > 0 ? 'Razy 1, bo z jest dodatnie i {relu} je przepuszcza.' : 'Razy 0, bo z nie jest dodatnie i {relu} niczego nie przepuszcza.']];
      case 'dw': return [`gradient wagi w[${i}]`, fx(L.dw[i], 4), [`dz × x[${i}] = {@dz:0|${nw(L.dz[0])}} × {@x:${i}|${nw(s.x[i])}} ${row(L.dw[i])}`, kierunek(L.dw[i], `w[${i}]`)]];
      case 'db': return ['gradient przesunięcia b', fx(L.db[0], 4), [`Równy dz, czyli {@dz:0|${fx(L.dz[0], 4)}}.`, kierunek(L.db[0], 'b')]];
      case 'kw': return [`krok dla w[${i}]`, fx(L.kw[i], 4), [`lr × dw[${i}] = {@lr:0|${fx(s.lr)}} × {@dw:${i}|${nw(L.dw[i])}} ${row(L.kw[i])}`, 'Tyle odejmujemy od wagi.']];
      case 'kb': return ['krok dla b', fx(L.kb[0], 4), [`lr × db = {@lr:0|${fx(s.lr)}} × {@db:0|${nw(L.db[0])}} ${row(L.kb[0])}`, 'Tyle odejmujemy od przesunięcia.']];
      case 'w2': return ['waga po poprawce', `w[${i}] ${row(L.w2[i])}`, [`{@w:${i}|${fx(s.w[i], 4)}} − {@kw:${i}|${nw(L.kw[i])}} ${row(L.w2[i])}`]];
      case 'b2': return ['przesunięcie po poprawce', `b ${row(L.b2[0])}`, [`{@b:0|${fx(s.b, 4)}} − {@kb:0|${nw(L.kb[0])}} ${row(L.b2[0])}`]];
      case 'y2': return ['odpowiedź po poprawce', fx(L.y2[0], 4), [`Ten sam rachunek co w liniach 10 i 11, tylko z nowymi liczbami: {@w2:0|${nw(L.w2[0])}} × {@x:0|${nw(s.x[0])}} + {@w2:1|${nw(L.w2[1])}} × {@x:1|${nw(s.x[1])}} + {@b2:0|${nw(L.b2[0])}}, a potem {relu}.`]];
      case 'blad2': return ['błąd po poprawce', fx(L.blad2[0], 4), [`Różnica {@y2:0|${fx(L.y2[0], 4)}} − {@t:0|${nw(s.t)}}, podniesiona do kwadratu. Jest ${porownaj(L.blad[0], L.blad2[0])} niż przed poprawką.`.replace('taki sam niż', 'taki sam jak')]];
      case 'sz': return ['gradient ze szturchnięcia', fx(L.sz[i], 4), [`O tyle zmienia się błąd na jednostkę zmiany ${lit[i]}, zmierzone bez żadnego wzoru. Wzór daje ${i < 2 ? `{@dw:${i}|${fx(L.dw[i], 4)}}` : `{@db:0|${fx(L.db[0], 4)}}`}.`]];
      case 'kul': return ['wykres', `teraz: ${lit[i]} = ${fx([...s.w, s.b][i], 4)}`, [`Tu jesteśmy. Błąd wynosi {@blad:0|${fx(L.blad[0], 4)}}.`]];
      case 'nowe': { const v = [...L.w2, L.b2[0]][i], e = this.bladDla(i, v); return ['wykres', `po poprawce: ${lit[i]} ${row(v)}`, [`Gdyby zmieniła się tylko ta jedna liczba, błąd wyniósłby ${fx(e, 4)}. Naprawdę zmieniają się wszystkie trzy naraz i błąd wynosi {@blad2:0|${fx(L.blad2[0], 4)}}.`]]; }
      case 'his': return ['błąd', fx([...s.hist, L.blad[0]][i], 4), [i ? `Błąd po poprawce numer ${i}.` : 'Błąd na początku, przed pierwszą poprawką.']];
      // sekcja „Wiele przykładów”
      case 'X': return [`przykład ${i}, wejście ${j}`, `X[${i}, ${j}] = ${fx(X4[i][j])}`, [`Współrzędna ${j ? 'pionowa' : 'pozioma'} punktu numer ${i}. Prawidłowa odpowiedź dla tego punktu to {@T:${i}|${fx(T4[i])}}.`]];
      case 'T': return [`odpowiedź do przykładu ${i}`, `T[${i}] = ${fx(T4[i])}`, [`Tyle oddaje neuron z części 1 dla punktu ({@X:${i},0|${fx(X4[i][0])}}; {@X:${i},1|${fx(X4[i][1])}}).`, i === 2 ? 'Tu jego z jest ujemne, więc relu daje zero.' : `2,2 × ${nw(X4[i][0])} + (−1,3) × ${nw(X4[i][1])} − 0,1 = ${fx(T4[i])}`]];
      case 'uw': return [`waga po rundzie ${s.n}`, `w[${i}] ${row(TOR[s.n].w[i])}`, [`Szukana waga z części 1 to {@cel:${i}|${fx(CEL.w[i])}}.`]];
      case 'ub': return [`przesunięcie po rundzie ${s.n}`, `b ${row(TOR[s.n].b)}`, [`Szukane przesunięcie z części 1 to {@cel:2|${fx(CEL.b)}}.`]];
      case 'cel': return ['neuron z części 1', `${lit[i]} = ${fx([...CEL.w, CEL.b][i])}`, ['Nasz neuron nigdy nie widzi tej liczby. Dostaje tylko punkty i odpowiedzi.']];
      case 'uy': return [`odpowiedź na przykład ${i}`, fx(neuronY(TOR[s.n].w, TOR[s.n].b, X4[i]), 4), [`Tyle nasz neuron oddaje po rundzie ${s.n}. Powinien {@T:${i}|${fx(T4[i])}}.`]];
      case 'ue': return [`średni błąd po rundzie ${s.n}`, fx(TOR[s.n].blad, 4), ['Błędy wszystkich czterech przykładów dodane i podzielone przez 4.']];
      case 'pw': return ['stała', fx(0.5), [`Od tej wartości zaczyna w[${i}]. Taka sama jak w linii 5 na górze strony.`]];
    }
  },
  rachunek() {
    const e = KR.e, a = k => `{@${k}:0|${nw(L[k][0])}}`, r = (k, n = 4) => rowK(`@${k}:0`, L[k][0], n);
    const wi = i => `w[${i}]: {@w:${i}|${nw(S.w[i])}} − {@lr:0|${fx(S.lr)}} × {@dw:${i}|${nw(L.dw[i])}} ${rowK(`@w2:${i}`, L.w2[i])}`;
    if (e === 0) return `x = [{@x:0|${fx(S.x[0])}}; {@x:1|${fx(S.x[1])}}]   t = {@t:0|${fx(S.t)}}   w = [{@w:0|${fx(S.w[0], 4)}}; {@w:1|${fx(S.w[1], 4)}}]   b = {@b:0|${fx(S.b, 4)}}   lr = {@lr:0|${fx(S.lr)}}`;
    if (e === 1) return [0, 1].map(i => `{@w:${i}|${nw(S.w[i])}} × {@x:${i}|${nw(S.x[i])}}`).join(' + ') + ` + ${a('b')} ${r('z')}`;
    if (e === 2) return `relu({@z:0|${fx(L.z[0], 4)}}) = {@y:0|${fx(L.y[0], 4)}}`;
    if (e === 3) return `(${a('y')} − ${a('t')})² = ${a('r')}² ${r('blad')}`;
    if (e === 4) return `2 × (${a('y')} − ${a('t')}) = 2 × ${a('r')} ${r('dy')}`;
    if (e === 5) return `${a('dy')} × {wieksze|${L.z[0] > 0 ? 1 : 0}} ${r('dz')}`;
    if (e === 6) return [0, 1].map(i => `${a('dz')} × {@x:${i}|${nw(S.x[i])}} ${rowK(`@dw:${i}`, L.dw[i])}`).join('; ');
    if (e === 7) return `db = dz = {@db:0|${fx(L.db[0], 4)}}`;
    if (e === 8) return wi(0) + '; ' + wi(1);
    if (e === 9) return `b: ${a('b')} − {@lr:0|${fx(S.lr)}} × ${a('db')} ${r('b2')}`;
    return `błąd przed poprawką: {@blad:0|${fx(L.blad[0], 4)}}, po poprawce: {@blad2:0|${fx(L.blad2[0], 4)}}`;
  },

  // ---------- rysunki ----------
  rysuj() { this.rysGraf(); this.rysWykresy(); this.rysLiczby(); this.rysSposoby(); this.rysWzory(); this.rysUczenie(); },
  rysGraf() {
    const e = KR.e, ci = od => (e < od ? 'cien' : ''), liczba = (n, i = 0) => `<tspan class="w" data-w="@${n}:${i}">${esc(fx(L[n][i]))}</tspan>`;
    const D = (n, x, y, sz, od, akt) => w(n, `<rect x="${x}" y="${y - 16}" width="${sz}" height="32" rx="2"/><text x="${x + sz / 2}" y="${y + 5}">${L[n].length > 1 ? `${liczba(n)}; ${liczba(n, 1)}` : liczba(n)}</text>`, `dane ${akt ? 'akt' : ''} ${ci(od)}`) + w(n, txt(x, y - 21, n, 'os'), ci(od));
    const O = (k, x, y, sz, t, od, akt) => owal(x, y, sz, t, k, `${akt ? 'akt' : ''} ${ci(od)}`), s = (d, od) => w('strz', strz(d, ci(od)));
    const g = 96, d = 222; let t = '';
    t += s(`M120 38C140 38 140 66 158 66`, 1) + s(`M120 ${g}C140 ${g} 140 68 158 68`, 1) + s(`M206 67C222 67 218 ${g} 236 ${g}`, 1) + s(`M120 154C190 154 200 ${g} 236 ${g}`, 1) + s(`M274 ${g}H290`, 1);
    t += D('w', 8, 38, 112, 0, KR.l === 'w') + D('x', 8, g, 112, 0, KR.l === 'x') + D('b', 8, 154, 112, 0, KR.l === 'b') + O('malpa', 160, 67, 46, '@', 1, e === 1) + O('plus', 238, g, 36, '+', 1, e === 1);
    t += D('z', 292, g, 62, 1, e === 1) + s(`M354 ${g}H372`, 2) + O('relu', 374, g, 56, 'relu', 2, e === 2) + s(`M430 ${g}H448`, 2) + D('y', 450, g, 62, 2, e === 2);
    t += s(`M512 ${g}H530`, 3) + O('blad', 532, g, 88, '(y − t)²', 3, e === 3) + D('t', 545, 38, 62, 0, KR.l === 't') + s('M576 54V78', 3) + s(`M620 ${g}H638`, 3) + D('blad', 640, g, 74, 3, e === 3);
    t += w('sprzod', txt(292, 42, 'w przód →', 'os')) + w('swstecz', txt(374, 178, '← wstecz', 'os'), ci(4));
    t += s(`M677 112V${d}H622`, 4) + O('dy', 532, d, 88, '2(y − t)', 4, e === 4) + s(`M532 ${d}H514`, 4) + D('dy', 450, d, 62, 4, e === 4);
    t += s(`M450 ${d}H434`, 5) + O('wieksze', 368, d, 64, L.z[0] > 0 ? '× 1' : '× 0', 5, e === 5) + s(`M368 ${d}H356`, 5) + D('dz', 292, d, 62, 5, e === 5);
    t += s(`M292 ${d}H234`, 6) + O('razyW', 176, d, 56, '× x', 6, e === 6) + s(`M176 ${d}H122`, 6) + D('dw', 8, d, 112, 6, e === 6);
    t += s(`M323 ${d + 16}V278H122`, 7) + D('db', 8, 278, 112, 7, e === 7);
    $('#graf').innerHTML = svg(724, 298, t, 'Graf: w przód od wag do błędu, wstecz od błędu do gradientów wag');
  },
  bladDla(i, v) { const w_ = [...S.w]; let b = S.b; if (i < 2) w_[i] = v; else b = v; return (neuronY(w_, b, S.x) - S.t) ** 2; },
  rysWykresy() {
    const e = KR.e, gr = [...L.dw, L.db[0]], teraz = [...S.w, S.b], po = [...L.w2, L.b2[0]], naz = ['w[0]', 'w[1]', 'b'], SZ = 196, G = 30, D_ = 140, mxE = Math.max(1.5, L.blad[0] * 1.5);
    let t = '';
    teraz.forEach((v0, i) => {
      const X = 34 + i * 236, c = Math.round(v0 * 2) / 2, xx = v => X + (v - c + 1.25) / 2.5 * SZ, yy = E => D_ - E / mxE * (D_ - G), stGr = e >= (i < 2 ? 6 : 7), stN = e >= (i < 2 ? 8 : 9), klucz = i < 2 ? `@w:${i}` : '@b:0', kg = i < 2 ? `@dw:${i}` : '@db:0';
      const pkt = Array.from({ length: 81 }, (_, k) => c - 1.25 + k * 2.5 / 80).map(v => `${xx(v).toFixed(1)} ${yy(this.bladDla(i, v)).toFixed(1)}`).join('L'), E0 = L.blad[0], E = v => E0 + gr[i] * (v - v0);
      t += `<clipPath id="wyc${i}"><rect x="${X}" y="${G - 4}" width="${SZ}" height="${D_ - G + 5}"/></clipPath>`;
      t += w('osE', `<path class="siatka" d="M${X} ${G - 4}V${D_}"/>` + txt(X - 5, G + 6, fx(mxE, 1), 'osm', 'text-anchor="end"') + txt(X - 5, D_ + 4, '0', 'osm', 'text-anchor="end"')) + w('osW', `<path class="siatka" d="M${X} ${D_}H${X + SZ}"/>` + [-1, 0, 1].map(q => txt(xx(c + q), D_ + 15, fx(c + q), 'osm', 'text-anchor="middle"')).join(''));
      t += w(klucz, txt(X, 14, `${naz[i]} = ${fx(v0)}`)) + (stGr ? w(kg, txt(X + SZ, 14, `${i < 2 ? `dw[${i}]` : 'db'} = ${fx(gr[i])}`, 'os', 'text-anchor="end"')) : '');
      t += `<g clip-path="url(#wyc${i})">` + w('krzywa', `<path class="traf" fill="none" d="M${pkt}"/><path class="wek" d="M${pkt}"/>`) + (stGr ? w('styczna', `<path class="traf" d="M${xx(v0 - 0.6)} ${yy(E(v0 - 0.6))}L${xx(v0 + 0.6)} ${yy(E(v0 + 0.6))}"/><path class="styczna" d="M${xx(v0 - 0.6)} ${yy(E(v0 - 0.6))}L${xx(v0 + 0.6)} ${yy(E(v0 + 0.6))}"/>`) : '') + '</g>';
      t += w(`@kul:${i}`, `<circle class="pkt" cx="${xx(v0)}" cy="${yy(E0)}" r="6"/>`);
      if (stN && Math.abs(po[i] - c) < 1.25 && this.bladDla(i, po[i]) < mxE) t += w(`@nowe:${i}`, `<circle class="pkt2" cx="${xx(po[i])}" cy="${yy(this.bladDla(i, po[i]))}" r="5"/>`);
    });
    $('#wykresy').innerHTML = svg(724, 160, t, 'Trzy wykresy: błąd zależnie od w[0], w[1] i b, z nachyleniem w obecnym miejscu');
  },
  rysLiczby() {
    const e = KR.e, X = 128, K = 78, wiersz = (y, nw_, nb, napis, klucz, od, odB) => w(klucz, txt(X - 12, y + 22, napis, 'os', 'text-anchor="end"')) + tens({ n: nw_, M: [L[nw_]], x: X, y, os: 'r', kw: K, cyfr: 3, jest: () => e >= od }) + tens({ n: nb, M: [L[nb]], x: X + 2 * K, y, os: 'p', kw: K, cyfr: 3, jest: () => e >= odB });
    let t = ['w[0]', 'w[1]', 'b'].map((n, i) => w(i < 2 ? `@w:${i}` : '@b:0', txt(X + (i + .5) * K, 14, n, 'tyt', 'text-anchor="middle"'))).join('');
    t += wiersz(22, 'w', 'b', 'teraz', 'wTeraz', 0, 0) + wiersz(64, 'dw', 'db', 'gradient', 'wGrad', 6, 7) + wiersz(106, 'kw', 'kb', '− lr × gradient', 'wKrok', 8, 9) + wiersz(148, 'w2', 'b2', '= po poprawce', 'wPo', 8, 9);
    // błąd po kolejnych poprawkach
    const H = [...S.hist, L.blad[0]], od = Math.max(0, H.length - 41), P = H.slice(od), A = 440, B = 706, G = 34, D_ = 164, mx = Math.max(...P, 0.01), dl = Math.max(10, P.length - 1), xx = i => A + i / dl * (B - A), yy = v => D_ - v / mx * (D_ - G);
    t += w('histOs', txt(A - 26, 14, 'błąd po kolejnych poprawkach', 'os') + `<path class="siatka" d="M${A} ${G - 6}V${D_}H${B}"/>` + txt(A - 5, G + 5, fx(mx), 'osm', 'text-anchor="end"') + txt(A - 5, D_ + 4, '0', 'osm', 'text-anchor="end"') + txt(A, D_ + 15, od, 'osm', 'text-anchor="middle"') + txt(B, D_ + 15, od + dl, 'osm', 'text-anchor="middle"'));
    t += `<path class="wek cienka" d="M${P.map((v, i) => `${xx(i)} ${yy(v)}`).join('L')}"/>` + P.map((v, i) => w(`@his:${od + i}`, `<circle class="pkt" cx="${xx(i)}" cy="${yy(v)}" r="${i === P.length - 1 ? 6 : 4}"/>`)).join('');
    $('#rys').innerHTML = svg(724, 186, t, 'Poprawka: obecne liczby minus lr razy gradient, obok błąd po kolejnych poprawkach');
  },
  sposoby: [
    ['Wzorem, tak jak wyżej', ['{dw} {rowna|=} {dz} {razyW|*} {x}', '{db} {rowna|=} {dz}'], () => [...L.dw, L.db[0]], ['@dw:0', '@dw:1', '@db:0'], () => 'Najszybciej, ale wzór trzeba najpierw wyprowadzić.'],
    ['Szturchnięciem', ['{def|def} {policz}{nawiasF|(}{argW|w}, {argB|b}{nawiasF|)}{dwukropek|:}', '    {return|return} {nawiasG|(}{torch}{kropka|.}{relu}{nawias|(}{argW|w} {malpa|@} {x} {plus|+} {argB|b}{nawias|)} {minusT|-} {t}{nawiasG|)} {kwadrat|**} {kwadrat|2}', '', '{h} {rowna|=} {torch}{kropka|.}{tensor}{nawias|(}{lista|[}{h0|0.001}, {h1|0.0}{lista|]}{nawias|)}', '{dw0} {rowna|=} {nawiasG|(}{policz}{nawias|(}{w} {plusH|+} {h}, {b}{nawias|)} {minusH|-} {policz}{nawias|(}{w} {minusH2|-} {h}, {b}{nawias|)}{nawiasG|)} {dzielH|/} {h2|0.002}'], () => L.sz, ['@sz:0', '@sz:1', '@sz:2'],
      () => (Math.abs(L.z[0]) < 0.0011 * Math.max(1, ...S.x.map(Math.abs)) ? 'Teraz z leży na samym zagięciu relu. Szturchnięcie w jedną stronę trafia na płaski kawałek, a w drugą na pochyły, więc wynik wychodzi inny niż ze wzoru.' : 'Bez wzoru: zmień w[0] o odrobinę w górę i w dół, za każdym razem policz błąd od nowa i zobacz, o ile się różnią. Wynik się zgadza, ale każda waga wymaga dwóch osobnych rachunków.')],
    ['Automatem PyTorcha', ['{w} {rowna|=} {torch}{kropka|.}{tensor}{nawias|(}{lista|[}{@w:0|W0}, {@w:1|W1}{lista|]}, {reqGrad|requires_grad}{rownaP|=}{true|True}{nawias|)}', '{b} {rowna|=} {torch}{kropka|.}{tensor}{nawias|(}{@b:0|B0}, {reqGrad|requires_grad}{rownaP|=}{true|True}{nawias|)}', '{blad} {rowna|=} {nawiasG|(}{torch}{kropka|.}{relu}{nawias|(}{w} {malpa|@} {x} {plus|+} {b}{nawias|)} {minusT|-} {t}{nawiasG|)} {kwadrat|**} {kwadrat|2}', '{blad}{backward|.backward()}', '{dw}, {db} {rowna|=} {w}{grad|.grad}, {b}{grad|.grad}'], () => [...L.dw, L.db[0]], ['@dw:0', '@dw:1', '@db:0'], () => 'PyTorch pamięta działania z drogi w przód i sam przechodzi je wstecz, tak jak linie 15 do 18. Dla neuronu to drobiazg, dla modelu z miliardem wag jedyna rozsądna droga.'],
  ],
  kodSposobu(i) { return this.sposoby[i][1].map(l => l.replace('|W0}', `|${kod(S.w[0])}}`).replace('|W1}', `|${kod(S.w[1])}}`).replace('|B0}', `|${kod(S.b)}}`)).join('\n'); },
  rysSposoby() {
    $('#sposoby').innerHTML = `<h2>Trzy sposoby na ten sam gradient</h2><p class="tekst">Każdy odpowiada na to samo pytanie: jak zmieni się błąd, gdy odrobinę zwiększę tę liczbę?</p>` + this.sposoby.map(([t, , v, k, op], i) => {
      const w3 = v();
      return `<div class="sposob"><div><h3>${i + 1}. ${t}</h3><div class="kod2">${zn(this.kodSposobu(i))}</div></div><div><p class="tekst">${zn(op())}</p><p class="wynik">${['w[0]', 'w[1]', 'b'].map((n, j) => `${n}: ${h(k[j], fx(w3[j], 4))}`).join('<br>')}</p></div></div>`;
    }).join('');
  },
  rysWzory() {
    const R = mw('rownaM', mo('=')), P = mw('plusM', mo('+')), M = mw('minusM', mo('−')), Q = mw('mnozM', mo('×')), ODS = '<mspace width="0.25em"/>', I = mi('i');
    const Z = mw('z', mi('z')), Y = mw('y', mi('y')), T = mw('t', mi('t')), B = mw('b', mi('b')), LR = mw('lr', mi('lr')), E = mw('blad', mi('blad')), W = mw('wM', mWek('w')), X = mw('xM', mWek('x')), STR = mw('strzM', mo('←'));
    const naw = t => `<mrow>${mo('(')}${t}${mo(')')}</mrow>`, wi = mw('wi', `<msub>${mi('w')}${I}</msub>`), xi = mw('xi', `<msub>${mi('x')}${I}</msub>`), w0 = (kl, n) => mw(kl, `<msub>${mi(n)}${mn(0)}</msub>`);
    const poch = (kl, gora, dol) => mw(kl, `<mfrac><mrow>${mo('∂')}${gora}</mrow><mrow>${mo('∂')}${dol}</mrow></mfrac>`), dY = poch('dy', mi('blad'), mi('y')), dZ = poch('dz', mi('blad'), mi('z')), dWi = poch('dwi', mi('blad'), `<msub>${mi('w')}${I}</msub>`), dW0 = poch('@dw:0', mi('blad'), `<msub>${mi('w')}${mn(0)}</msub>`), dW = poch('dw', mi('blad'), mWek('w')), dB = poch('db', mi('blad'), mi('b'));
    const l = (n, i = 0, nawias = 1) => mw(`@${n}:${i}`, mn(nawias ? nw(L[n][i]) : fx(L[n][i], 4))), wyn = (n, i = 0) => mWynik(`@${n}:${i}`, L[n][i]), wiersz = n => mMac([L[n].map((_, i) => l(n, i, 0))]), rowne = v => (v.every(a => zero(a - zao(a, 4))) ? R : mw('okolo', mo('≈')));
    const war = mw('nawIv', '<mo stretchy="false">[</mo>') + Z + mw('wieksze', mo('>')) + mw('zeroP', mn(0)) + mw('nawIv', '<mo stretchy="false">]</mo>'), jest = mw('wieksze', mn(L.z[0] > 0 ? 1 : 0)), dwa = mw('dwojka', mn(2));
    const r = (a, c, k) => `<tr><td>${math(a, 1)}</td><td><div>${math(c, 1)}</div></td><td class="k">${zn(k)}</td></tr>`, grupa = t => `<tr class="grupa"><th colspan="3">${t}</th></tr>`;
    const t = grupa('W przód')
      + r(Z + R + W + `<msup>${X}${mw('transp', '<mi mathvariant="normal">T</mi>')}</msup>` + P + B, Z + R + l('w', 0) + Q + l('x', 0) + P + l('w', 1) + Q + l('x', 1) + P + l('b') + wyn('z'), '{w} {malpa|@} {x} {plus|+} {b}')
      + r(Y + R + mw('maxM', '<mi>max</mi>') + mo('(') + mw('zeroP', mn(0)) + mo(';') + Z + mo(')'), Y + R + mw('maxM', '<mi>max</mi>') + mo('(') + mw('zeroP', mn(0)) + mo(';') + l('z', 0, 0) + mo(')') + R + l('y', 0, 0), '{torch}{kropka|.}{relu}{nawias|(}{z}{nawias|)}')
      + r(E + R + `<msup>${naw(Y + M + T)}${mw('kwadrat', mn(2))}</msup>`, E + R + `<msup>${naw(l('y') + M + l('t'))}${mw('kwadrat', mn(2))}</msup>` + wyn('blad'), '{nawiasG|(}{y} {minusT|-} {t}{nawiasG|)} {kwadrat|**} {kwadrat|2}')
      + grupa('Wstecz')
      + r(dY + R + dwa + naw(Y + M + T), dY + R + dwa + Q + naw(l('y') + M + l('t')) + wyn('dy'), '{dy} {rowna|=} {dwojka|2} {razy|*} {nawiasG|(}{y} {minusT|-} {t}{nawiasG|)}')
      + r(dZ + R + dY + ODS + war, dZ + R + l('dy') + Q + jest + wyn('dz'), '{dz} {rowna|=} {dy} {razy|*} {nawiasG|(}{z} {wieksze|>} {zeroP|0}{nawiasG|)}')
      + r(dWi + R + dZ + ODS + xi, dW0 + R + l('dz') + Q + l('x', 0) + wyn('dw', 0), '{dz} {razy|*} {x}{indeks|[}{iM|i}{indeks|]}')
      + r(dW + R + dZ + ODS + X, dW + R + l('dz') + ODS + wiersz('x') + rowne(L.dw) + wiersz('dw'), '{dw} {rowna|=} {dz} {razyW|*} {x}')
      + r(dB + R + dZ, dB + wyn('db'), '{db} {rowna|=} {dz}')
      + grupa('Poprawka')
      + r(wi + STR + wi + M + LR + ODS + dWi, w0('@w2:0', 'w') + STR + l('w', 0) + M + l('lr') + Q + l('dw', 0) + wyn('w2', 0), '{w}{indeks|[}{iM|i}{indeks|]} {minusG|-} {lr} {razy|*} {dw}{indeks|[}{iM|i}{indeks|]}')
      + r(W + STR + W + M + LR + ODS + dW, W + STR + wiersz('w') + M + l('lr') + ODS + wiersz('dw') + rowne(L.w2) + wiersz('w2'), '{w2|w} {rowna|=} {w} {minusG|-} {lr} {razyW|*} {dw}')
      + r(B + STR + B + M + LR + ODS + dB, B + STR + l('b') + M + l('lr') + Q + l('db') + wyn('b2'), '{b2|b} {rowna|=} {b} {minusG|-} {lr} {razy|*} {db}');
    const dYZ = poch('dyz', mi('y'), mi('z')), dZW = poch('dzw', mi('z'), `<msub>${mi('w')}${I}</msub>`);
    $('#wzory').innerHTML = `<h2>Zapis matematyczny</h2><p class="tekst">Wektory są wierszami, a indeksy liczą od zera, jak w częściach 1 i 2. Nowy jest znak ${math(mw('del', mo('∂')))}. Zapis ${math(dWi)} to ${zn('{dwi|dw[i]}')} z kodu i czyta się „jak zmienia się błąd, gdy zmienia się ${math(wi)}”. To nie jest dzielenie, tylko jedna nazwa.</p>
      <div class="przewin"><table class="wzory szer"><tr class="naglowek"><th>Równanie</th><th>Z obecnymi liczbami</th><th>W kodzie</th></tr>${t}</table></div>
      <p class="tekst">Trzy równania „wstecz” złożone w jedno to ${zn('{lancuch|reguła łańcuchowa}')}. Każdy ułamek to jedno działanie z drogi w przód:</p>
      <div class="przewin lancuch">${math(dWi + R + dY + Q + dYZ + Q + dZW + R + dwa + naw(Y + M + T) + Q + war + Q + xi, 1)}</div>`;
  },
  petla: ['{z} {rowna|=} {w}{indeks|[}{p0|0}{indeks|]} {razy|*} {x}{indeks|[}{p0|0}{indeks|]} {plusP|+} {w}{indeks|[}{p1|1}{indeks|]} {razy|*} {x}{indeks|[}{p1|1}{indeks|]} {plusP|+} {b}', '{y} {rowna|=} {max}{nawias|(}{zeroRelu|0.0}, {z}{nawias|)}', '{dz} {rowna|=} {dwojka|2} {razy|*} {nawiasG|(}{y} {minusT|-} {t}{nawiasG|)} {ifelse|if} {z} {wieksze|>} {zeroP|0} {ifelse|else} {zeroElse|0.0}',
    '{pFor|for} {pI|i} {pFor|in} {range}{nawias|(}{dwaW|2}{nawias|)}{pFor|:}', '    {w}{indeks|[}{pI|i}{indeks|]} {rowna|=} {w}{indeks|[}{pI|i}{indeks|]} {minusG|-} {lr} {razy|*} {dz} {razy|*} {x}{indeks|[}{pI|i}{indeks|]}', '{b2|b} {rowna|=} {b} {minusG|-} {lr} {razy|*} {dz}'],
  uczKod: ['{import|import} {torch}', '', '{uX|X} {rowna|=} {torch}{kropka|.}{tensor}{nawias|(}{lista2|[}{lista|[}{@X:0,0|1.0}, {@X:0,1|0.5}{lista|]},', '                  {lista|[}{@X:1,0|1.0}, {@X:1,1|-1.0}{lista|]},', '                  {lista|[}{@X:2,0|-1.0}, {@X:2,1|0.5}{lista|]},', '                  {lista|[}{@X:3,0|0.0}, {@X:3,1|-1.0}{lista|]}{lista2|]}{nawias|)}',
    '{uT|T} {rowna|=} {torch}{kropka|.}{tensor}{nawias|(}{lista|[}{@T:0|1.45}, {@T:1|3.4}, {@T:2|0.0}, {@T:3|1.2}{lista|]}{nawias|)}', '{uwN|w} {rowna|=} {torch}{kropka|.}{tensor}{nawias|(}{lista|[}{@pw:0|0.5}, {@pw:1|0.5}{lista|]}{nawias|)}', '{ubN|b} {rowna|=} {torch}{kropka|.}{tensor}{nawias|(}{pb|0.2}{nawias|)}', '{ulr|lr} {rowna|=} {ulr|0.1}', '',
    '{pFor|for} {runda} {pFor|in} {range}{nawias|(}{sto|100}{nawias|)}{pFor|:}', '    {pFor|for} {ux|x}, {ut|t} {pFor|in} {zip}{nawias|(}{uX|X}, {uT|T}{nawias|)}{pFor|:}', '        {uz|z} {rowna|=} {uwN|w} {umalpa|@} {ux|x} {uplus|+} {ubN|b}', '        {uyN|y} {rowna|=} {torch}{kropka|.}{urelu|relu}{nawias|(}{uz|z}{nawias|)}', '        {udz|dz} {rowna|=} {udwa|2} {razy|*} {nawiasG|(}{uyN|y} {uminus|-} {ut|t}{nawiasG|)} {razy|*} {nawiasG|(}{uz|z} {uwieksze|>} {zeroP|0}{nawiasG|)}',
    '        {uwN|w} {rowna|=} {uwN|w} {minusG|-} {ulr|lr} {razy|*} {udz|dz} {razyW|*} {ux|x}', '        {ubN|b} {rowna|=} {ubN|b} {minusG|-} {ulr|lr} {razy|*} {udz|dz}'],
  rysUczenie() {
    const n = S.n, { w: W, b, blad } = TOR[n];
    $('#runda').value = n; $('#ucz-runda').innerHTML = `${h('runda', 'po rundzie')} <b>${n}</b>`;
    const granica = (a, c, d, kl, kw) => { const dl = Math.hypot(a, c); if (dl < 0.01) return ''; const px = -d * a / dl ** 2, py = -d * c / dl ** 2, P = z => `${pX(px - c / dl * z)} ${pY(py + a / dl * z)}`; return w(kw, `<path class="traf" d="M${P(-9)}L${P(9)}"/><path class="${kl}" d="M${P(-9)}L${P(9)}"/>`); };
    let t = w('utlo', `<image href="${tlo((p, q) => [225, 80, 65, Math.min(190, neuronY(W, b, [p, q]) * 32)])}" width="250" height="250" preserveAspectRatio="none"/>`) + w('uosie', '<path class="siatka" d="M0 125H250M125 0V250"/>');
    t += granica(...CEL.w, CEL.b, 'granicaCel', 'ugrCel') + granica(...W, b, 'granica', 'ugr') + X4.map((x, i) => w(`@T:${i}`, `<circle class="pkt" cx="${pX(x[0])}" cy="${pY(x[1])}" r="6"/>` + txt(pX(x[0]) + (i === 3 ? -9 : 9), pY(x[1]) + 4, fx(T4[i]), 'osp', i === 3 ? 'text-anchor="end"' : ''))).join('');
    $('#ucz-plansza').innerHTML = `<svg viewBox="0 0 250 250" class="plansza" role="img" aria-label="Cztery przykłady, granica naszego neuronu i neuronu z części 1">${t}<rect x=".5" y=".5" width="249" height="249" class="ramka"/></svg>`;
    const A = 44, B = 290, G = 34, D_ = 200, mx = TOR[0].blad, xx = i => A + i / RUND * (B - A), yy = v => D_ - Math.min(1, v / mx) * (D_ - G);
    $('#ucz-blad').innerHTML = svg(300, 226, w('ukrzywa', txt(8, 16, 'średni błąd', 'os') + `<path class="siatka" d="M${A} ${G - 6}V${D_}H${B}"/>` + txt(A - 5, G + 5, fx(mx), 'osm', 'text-anchor="end"') + txt(A - 5, D_ + 4, '0', 'osm', 'text-anchor="end"') + [0, 50, 100].map(v => txt(xx(v), D_ + 16, v, 'osm', 'text-anchor="middle"')).join('') + `<path class="wek cienka" d="M${TOR.map((o, i) => `${xx(i).toFixed(1)} ${yy(o.blad).toFixed(1)}`).join('L')}"/>`) + w('@ue:0', `<circle class="pkt" cx="${xx(n)}" cy="${yy(blad)}" r="6"/>`), 'Średni błąd po kolejnych rundach');
    const k = (kl, v, m = 2) => `<td class="k">${h(kl, fx(v, m))}</td>`;
    $('#ucz-tabela').innerHTML = `<table><tr><th></th><th>w[0]</th><th>w[1]</th><th>b</th></tr><tr><td>nasz neuron</td>${k('@uw:0', W[0])}${k('@uw:1', W[1])}${k('@ub:0', b)}</tr><tr><td>neuron z części 1</td>${k('@cel:0', CEL.w[0])}${k('@cel:1', CEL.w[1])}${k('@cel:2', CEL.b)}</tr></table>
      <table class="odp"><tr><th>przykład</th>${X4.map(x => `<th>(${fx(x[0])}; ${fx(x[1])})</th>`).join('')}</tr><tr><td>powinno być</td>${T4.map((v, i) => k(`@T:${i}`, v)).join('')}</tr><tr><td>neuron oddaje</td>${X4.map((x, i) => k(`@uy:${i}`, neuronY(W, b, x))).join('')}</tr></table>`;
  },
  proby: [
    ['Krok 0,3', s => { s.lr = 0.3; }, 'Większy krok przeskakuje dobrą odpowiedź: przedtem było za mało, teraz będzie za dużo. Klikaj „Powtórz”: neuron skacze raz na jedną, raz na drugą stronę, ale błąd maleje.'],
    ['Krok 0,5', s => { s.lr = 0.5; }, 'Za dużo. Każdy skok ląduje dalej od celu niż poprzedni i błąd rośnie. Kliknij „10 razy”: po kilku skokach z robi się ujemne, neuron się wyłącza i przestaje się uczyć.'],
    ['Wyłącz neuron: b = −2', s => { s.b = -2; }, 'z jest ujemne, więc relu daje zero, a mała zmiana wag niczego nie zmienia. Wszystkie gradienty są równe zero i mimo dużego błędu neuron stoi w miejscu.'],
    ['Wyzeruj drugie wejście', s => { s.x = [1, 0]; }, 'Drugi wykres zrobił się płaski: waga w[1] mnoży zero, więc nie ma wpływu na wynik i jej gradient to zero. Ten przykład niczego jej nie nauczy.'],
    ['Trafiona odpowiedź', s => { s.w = [0.7, 0.9]; s.b = 0.3; }, 'Neuron oddaje dokładnie to, co trzeba. Kropki leżą na dnie krzywych, nachylenie wynosi zero, więc poprawka niczego nie rusza.'],
  ],
  gotowe() {
    Object.assign(this.opisy, {
      plusP: () => ['działanie', '+', ['Zwykłe dodawanie dwóch liczb.']],
      plusM: () => ['działanie', '+', ['Zwykłe dodawanie dwóch liczb.']],
      minusM: () => ['działanie', '−', ['Zwykłe odejmowanie.']],
      mnozM: () => ['działanie', '×', ['Zwykłe mnożenie dwóch liczb. W kodzie pisze się je gwiazdką.']],
      maxM: () => ['funkcja', 'max', ['Większa z dwóch liczb. Gdy {z} jest ujemne, wygrywa zero. To jest cała {relu}.']],
      strzM: () => ['przypisanie', '←', ['Policz prawą stronę i wstaw wynik pod nazwę z lewej. W kodzie robi to zwykłe {rowna|=}, ale w matematyce znak równości kłamałby tutaj: stare i nowe w to różne liczby.']],
      nawIv: () => ['warunek jako liczba', '[ z > 0 ]', ['Nawias kwadratowy wokół warunku: 1, gdy warunek jest prawdziwy, i 0, gdy nie jest. To samo robi w kodzie {wieksze|(z > 0)} w mnożeniu.']],
      del: () => ['znak', '∂', ['Czyta się „de”. Oznacza bardzo małą zmianę. Zaokrąglone ∂ zamiast zwykłego d przypomina, że zmieniamy tylko jedną liczbę, a pozostałe stoją w miejscu.']],
      dwi: () => ['jedna liczba z gradientu', 'dw[i]', [`Gradient wagi numer i. Dla i = 0 to {@dw:0|${fx(L.dw[0], 4)}}, dla i = 1 to {@dw:1|${fx(L.dw[1], 4)}}.`]],
      dyz: () => ['jedno ogniwo', '∂y / ∂z', [`Jak zmienia się {y}, gdy zmienia się {z}. Dla {relu} to 1, gdy z jest dodatnie, albo 0. Teraz: ${L.z[0] > 0 ? 1 : 0}.`]],
      dzw: () => ['jedno ogniwo', '∂z / ∂wᵢ', [`Jak zmienia się {z}, gdy zmienia się waga numer i. W z waga stoi pomnożona przez {xi|xᵢ}, więc to właśnie xᵢ. Dla i = 0: {@x:0|${fx(S.x[0])}}.`]],
      lancuch: () => ['pojęcie', 'reguła łańcuchowa', ['Gdy zmiana przechodzi przez kilka działań po kolei, jej skutki się mnoży. Waga zmienia z, z zmienia y, a y zmienia błąd: trzy ogniwa, trzy czynniki.', `Dla w[0]: {@dy:0|${nw(L.dy[0])}} × ${L.z[0] > 0 ? 1 : 0} × {@x:0|${nw(S.x[0])}} ${rowK('@dw:0', L.dw[0])}.`]],
      xM: () => ['wektor wierszowy', 'x', [`Punkt zapisany w jednym wierszu: {@x:0|${fx(S.x[0])}} i {@x:1|${fx(S.x[1])}}. Na papierze to macierz [1, 2].`]],
      wM: () => ['wektor wierszowy', 'w', [`Wagi w jednym wierszu: {@w:0|${fx(S.w[0], 4)}} i {@w:1|${fx(S.w[1], 4)}}, na papierze macierz [1, 2]. Za strzałką {strzM|←} to stare liczby, przed nią nowe.`]],
      wi: () => ['jedna liczba z wektora', 'wᵢ = w[i]', [`Waga numer i. Dla i = 0 to {@w:0|${fx(S.w[0], 4)}}, dla i = 1 to {@w:1|${fx(S.w[1], 4)}}.`]],
      xi: () => ['jedna liczba z wektora', 'xᵢ = x[i]', [`Wejście numer i. Dla i = 0 to {@x:0|${fx(S.x[0])}}, dla i = 1 to {@x:1|${fx(S.x[1])}}.`]],
      iM: () => ['numer', 'i', ['Numer wagi i jej wejścia: 0 albo 1.']],
      transp: () => ['działanie', 'T', ['Transpozycja: leżący wiersz [1, 2] staje się kolumną [2, 1]. Dopiero wtedy wiersz razy kolumna daje jedną liczbę.']],
      def: () => ['składnia Pythona', 'def', ['Tworzy własną funkcję, czyli rachunek, który można potem uruchomić wiele razy z różnymi liczbami.']],
      policz: () => ['nasza funkcja', 'policz(w, b)', ['Dla podanych wag i przesunięcia liczy błąd. W środku są linie 10 do 12 zapisane w jednej.']],
      argW: () => ['argument funkcji', 'w', ['Wagi, które ktoś poda przy uruchomieniu. Nie muszą to być nasze {w}, mogą być lekko zmienione.']],
      argB: () => ['argument funkcji', 'b', ['Przesunięcie podane przy uruchomieniu.']],
      nawiasF: () => ['argumenty funkcji', '( )', ['W nawiasie są nazwy liczb, które funkcja dostaje.']],
      dwukropek: () => ['składnia Pythona', ':', ['Kończy nagłówek funkcji. Wcięta linia pod spodem to jej środek.']],
      return: () => ['składnia Pythona', 'return', ['Oddaje wynik temu, kto uruchomił funkcję.']],
      h: () => ['wektor', 'h', ['Szturchnięcie: 0,001 dla pierwszej wagi i 0 dla drugiej. Drugą wagę bada się tak samo, z liczbami zamienionymi miejscami, a przesunięcie przez zmianę b.']],
      h0: () => ['stała', '0.001', ['O tyle zmieniamy w[0]. Mało, bo pytamy o nachylenie dokładnie w tym miejscu.']],
      h1: () => ['stała', '0.0', ['Wagi w[1] nie ruszamy. Inaczej nie byłoby wiadomo, która zmieniła błąd.']],
      h2: () => ['stała', '0.002', ['Odległość między dwiema próbami: 0,001 w górę i 0,001 w dół.']],
      dw0: () => ['liczba, wynik', 'dw0', ['Gradient pierwszej wagi. Powinien się zgadzać z {@dw:0|dw[0]}.']],
      plusH: () => ['działanie', '+', ['Pierwsza próba: w[0] odrobinę większe.']], minusH2: () => ['działanie', '−', ['Druga próba: w[0] odrobinę mniejsze.']],
      minusH: () => ['działanie', '−', ['Różnica dwóch błędów: o ile błąd urósł między drugą a pierwszą próbą.']],
      dzielH: () => ['działanie', '/', ['Dzielenie: zmiana błędu przypadająca na jednostkę zmiany wagi.']],
      reqGrad: () => ['ustawienie', 'requires_grad', ['Po angielsku „wymaga gradientu”. Mówi PyTorchowi: zapamiętuj działania na tej liczbie, bo potem zapytam o jej gradient.']],
      rownaP: () => ['ustawienie', '=', ['W nawiasie funkcji znak = podaje wartość ustawienia o tej nazwie.']],
      true: () => ['wartość', 'True', ['Prawda, czyli ustawienie włączone.']],
      backward: () => ['metoda tensora', '.backward()', ['Przechodzi zapamiętane działania od błędu wstecz i liczy gradient każdej liczby, która miała requires_grad.']],
      grad: () => ['pole tensora', '.grad', ['Tu .backward() zapisuje gradient. Ma taki sam kształt jak tensor, do którego należy.']],
      p0: () => ['numer', '0', ['Pierwsza pozycja, bo {strona0|liczymy od zera}.']], p1: () => ['numer', '1', ['Druga pozycja.']],
      pI: () => ['zmienna pętli', 'i', ['Numer wagi: najpierw 0, potem 1.']],
      range: () => ['funkcja', 'range', ['Daje kolejne liczby od zera. range(2) to 0 i 1.']],
      dwaW: () => ['stała', '2', ['Liczba wag.']],
      zeroRelu: () => ['wartość', '0.0', ['Najmniejsze, co neuron może oddać.']], zeroElse: () => ['wartość', '0.0', ['Gradient wyłączonego neuronu.']],
      ifelse: () => ['składnia Pythona', '… if … else …', ['Gdy warunek w środku jest prawdziwy, wynikiem jest lewa strona. W przeciwnym razie to, co stoi za else.']],
      // sekcja „Wiele przykładów”
      uX: () => ['macierz, dane', 'X', ['Cztery punkty, po jednym w wierszu. Kształt {@ks:X|[4, 2]}. Duża litera, bo to wiele przykładów x naraz.']],
      uT: () => ['wektor, dane', 'T', ['Prawidłowe odpowiedzi do czterech punktów, kształt {@ks:T|[4]}. Policzył je neuron z części 1.']],
      uwN: () => ['wektor, parametr, uczy się', 'w', [`Wagi. Zaczynają od 0,5 i 0,5, a po rundzie ${S.n} to {@uw:0|${fx(TOR[S.n].w[0], 4)}} i {@uw:1|${fx(TOR[S.n].w[1], 4)}}.`]],
      ubN: () => ['liczba, parametr, uczy się', 'b', [`Przesunięcie. Zaczyna od 0,2, a po rundzie ${S.n} to {@ub:0|${fx(TOR[S.n].b, 4)}}.`]],
      pb: () => ['stała', '0.2', ['Przesunięcie na start, takie samo jak w linii 6 na górze strony.']],
      ulr: () => ['liczba, wybiera ją człowiek', 'lr = 0,1', ['Wielkość kroku.']],
      runda: () => ['zmienna pętli', 'runda', ['Jedna runda to jedno przejście przez wszystkie cztery przykłady. Po angielsku epoch.']],
      sto: () => ['stała', '100', ['Liczba rund. Razem 100 × 4 = 400 poprawek.']],
      zip: () => ['funkcja', 'zip', ['Łączy dwie listy w pary: wiersz 0 z odpowiedzią 0, wiersz 1 z odpowiedzią 1 i tak dalej.']],
      ux: () => ['zmienna pętli, wektor', 'x', ['Jeden wiersz {uX|X}, czyli jeden punkt. Kształt [2], jak na górze strony.']],
      ut: () => ['zmienna pętli, liczba', 't', ['Prawidłowa odpowiedź do tego punktu, jedna liczba z {uT|T}.']],
      uz: () => ['liczba, wynik', 'z', ['Suma ważona dla obecnego przykładu, jak w linii 10.']],
      uyN: () => ['liczba, odpowiedź neuronu', 'y', ['Odpowiedź na obecny przykład, jak w linii 11.']],
      udz: () => ['liczba, gradient', 'dz', ['Linie 15 i 16 zapisane w jednej: 2 razy różnica, a potem razy 1 albo 0 od relu.']],
      umalpa: () => ['działanie', '@', ['Mnoży pary wag i wejść, a iloczyny dodaje do jednej liczby.']], uplus: () => ['działanie', '+', ['Dodaje przesunięcie.']], uminus: () => ['działanie', '−', ['Odpowiedź minus prawidłowa odpowiedź.']],
      urelu: () => ['funkcja', 'relu', ['Liczbę dodatnią oddaje bez zmian, a zamiast ujemnej daje 0.']], udwa: () => ['stała', '2', ['Bierze się z kwadratu w błędzie, tak samo jak w linii 15.']], uwieksze: () => ['porównanie', '>', ['Czy neuron jest włączony. Tak liczy się jako 1, nie jako 0.']],
      utlo: () => ['płaszczyzna', 'wynik naszego neuronu', ['Kolor pokazuje, co nasz neuron oddałby w tym miejscu po tej rundzie. Bez koloru oddaje zero.']],
      uosie: () => ['płaszczyzna', 'osie', ['Pozioma to x[0], pionowa to x[1], obie od −2,5 do 2,5.']],
      ugr: () => ['płaszczyzna', 'granica naszego neuronu', ['Linia przerywana: tu nasz z wynosi zero. Z rundy na rundę obraca się i przesuwa.']],
      ugrCel: () => ['płaszczyzna', 'granica neuronu z części 1', ['Linia ciągła: tak przecina płaszczyznę neuron, który podał odpowiedzi. Nasz neuron jej nie widzi.']],
      ukrzywa: () => ['wykres', 'średni błąd', [`Oś pozioma to numer rundy, pionowa to średni błąd czterech przykładów. Na początku ${fx(TOR[0].blad, 4)}, po 100 rundach ${TOR[RUND].blad < 5e-5 ? 'mniej niż 0,0001' : fx(TOR[RUND].blad, 4)}.`]],
    });
    const zmien = f => v => { f(v); S.hist = []; }, o = (t, i) => [`@${t}:${i}`, `${t}[${i}]`, () => S[t][i], zmien(v => { S[t][i] = v; }), -2.5, 2.5];
    suwaki($('#suwaki'), [o('x', 0), o('x', 1), ['@t:0', 't', () => S.t, zmien(v => { S.t = v; }), 0, 4], o('w', 0), o('w', 1), ['@b:0', 'b', () => S.b, zmien(v => { S.b = v; }), -4, 4], ['@lr:0', 'lr', () => S.lr, zmien(v => { S.lr = v; }), 0, 0.6]]);
    const razy = n => { for (let i = 0; i < n; i++) { L = this.licz(S); S.hist.push(L.blad[0]); S.w = L.w2.map(v => zao(v, 4)); S.b = zao(L.b2[0], 4); } odswiez(); };      // 4 miejsca, żeby kod pokazywał dokładnie te liczby
    const od = () => { Object.assign(S, structuredClone(WZOR)); };
    $('#powtorz').onclick = () => razy(1); $('#powtorz10').onclick = () => razy(10); $('#odnowa').onclick = () => { od(); $('#proba').textContent = ''; odswiez(); };
    $('#proby').innerHTML = this.proby.map(([t], i) => `<button type="button" class="jasny" data-proba="${i}">${esc(t)}</button>`).join('');
    $('#proby').onclick = e => { const b = e.target.closest('[data-proba]'); if (!b) return; od(); this.proby[b.dataset.proba][1](S); $('#proba').textContent = this.proby[b.dataset.proba][2]; odswiez(); };
    $('#petla').innerHTML = `<h2>Jedna poprawka bez PyTorcha</h2><p class="tekst">Zwykły Python. x i w to tutaj listy, a t, b i lr zwykłe liczby.</p><div class="kod2" id="zwykly">${this.petla.map(zn).join('\n')}</div>`;
    $('#ucz-wstep').innerHTML = zn('Jeden przykład nie wystarczy: neuron trafi tę jedną odpowiedź, ale na wiele różnych sposobów, więc jego wagi nie muszą być takie jak w części 1. Dlatego dajemy mu cztery punkty z odpowiedziami tamtego neuronu i powtarzamy te same poprawki przykład po przykładzie. Przesuwaj {runda|rundy} i patrz, jak przerywana granica dochodzi do ciągłej.');
    $('#ucz-kod').innerHTML = this.uczKod.map(zn).join('\n');
    $('#ucz-wniosek').textContent = 'Po stu rundach neuron ma, z dokładnością do dwóch miejsc po przecinku, wagi 2,2 i −1,3 oraz przesunięcie −0,1. To liczby z części 1, choć nikt mu ich nie pokazał. Sieć z części 2 dostała swoje 35 liczb na tej samej zasadzie: odpowiedź, błąd, gradient, poprawka. Inaczej liczyło się tam tylko sam błąd i wielkość kroku.';
    $('#runda').oninput = e => { S.n = +e.target.value; odswiez(); };
  },
};
start();

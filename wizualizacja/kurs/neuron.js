// Część 1: jeden neuron. Liczby to neuron 0 z pierwszej warstwy sieci z części 2.
const WZOR = { x: [1, 0.5], w: [2.2, -1.3], b: -0.1 };
const LICZEBNIK = ['pierwsze', 'drugie'];
const znakWagi = (v, j) => (v > 0 ? `Jest dodatnia: im większe x[${j}], tym większy wynik.` : v < 0 ? `Jest ujemna: im większe x[${j}], tym mniejszy wynik.` : `Jest równa zero, więc x[${j}] nie ma żadnego wpływu na wynik.`);

const CZ = {
  start: structuredClone(WZOR),
  licz(s) {
    const il = s.x.map((v, j) => s.w[j] * v), m = il[0] + il[1], z = m + s.b;
    return { x: s.x, w: s.w, b: [s.b], il, m: [m], z: [z], y: [Math.max(0, z)] };
  },
  wymiary: {
    x: { co: 'Wejście neuronu.', d: [[2, ['Dwa wejścia: x[0] i x[1]. Tyle samo musi być wag, bo każde wejście ma swoją.']]] },
    w: { co: 'Wagi neuronu.', d: [[2, ['Dwie wagi, po jednej na wejście. Neuron z tysiącem wejść miałby tu 1000.']]] },
    il: { co: 'Iloczyny wag i wejść.', d: [[2, ['Dwa iloczyny, po jednym na parę. Mnożenie pole po polu nie zmienia kształtu.']]] },
  },
  kod: () => [
    [1, '{import|import} {torch}', ''],
    [2, '', ''],
    [3, `<b data-k="x">{x} {rowna|=} {torch}{kropka|.}{tensor}{nawias|(}{lista|[}{@x:0|${kod(S.x[0])}}, {@x:1|${kod(S.x[1])}}{lista|]}{nawias|)}</b>`, kszH('x'), 'x'],
    [4, `<b data-k="w">{w} {rowna|=} {torch}{kropka|.}{tensor}{nawias|(}{lista|[}{@w:0|${kod(S.w[0])}}, {@w:1|${kod(S.w[1])}}{lista|]}{nawias|)}</b>`, kszH('w'), 'w'],
    [5, `<b data-k="b">{b} {rowna|=} {torch}{kropka|.}{tensor}{nawias|(}{@b:0|${kod(S.b)}}{nawias|)}</b>`, h('skal', '[ ]'), 'b'],
    [6, '', ''],
    [7, `<b data-k="n">{z} {rowna|=} </b><b data-k="m">{w} {malpa|@} {x}</b><b data-k="b"> {plus|+} {b}</b>`, h('skal', '[ ]'), 'z'],
    [8, `<b data-k="n">{y} {rowna|=} </b><b data-k="r">{torch}{kropka|.}{relu}{nawias|(}{z}{nawias|)}</b>`, h('skal', '[ ]'), 'y'],
  ],
  kroki: [
    { t: () => 'Co robi neuron', h: () => 'Bierze kilka liczb i oddaje jedną. Każde wejście {x} mnoży przez jego wagę {w}, dodaje wszystko razem, dorzuca stałą {b}, a na końcu {relu} zamienia wynik ujemny na zero. Z takich rachunków, powtórzonych bardzo wiele razy, składa się prawie cała sieć, także duży model językowy. Klikaj „Dalej” albo wybierz linię kodu.', e: 9 },
    { l: 'x', k: 'x', e: 0, t: () => 'x: to, co wchodzi', h: () => `{wektor|Wektor} z dwiema liczbami. Tutaj opisują punkt na płaszczyźnie: {@x:0|${fx(S.x[0])}} na osi poziomej i {@x:1|${fx(S.x[1])}} na pionowej. To dane, a nie część neuronu: dla każdego punktu są inne. Przeciągnij punkt albo użyj suwaków, a wszystko policzy się od nowa.` },
    { l: 'w', k: 'w', e: 0, t: () => 'w: wagi, po jednej na wejście', h: () => `Waga mówi, jak mocno neuron reaguje na swoje wejście i w którą stronę. {@w:0|${fx(S.w[0])}} należy do x[0], a {@w:1|${fx(S.w[1])}} do x[1]. Wag nie wpisuje człowiek: sieć dobiera je podczas nauki. Potem są takie same dla każdego punktu.` },
    { l: 'b', k: 'b', e: 0, t: () => 'b: przesunięcie', h: () => `Jedna liczba, dodawana zawsze, bez względu na wejście. Po angielsku bias. Ustala, jak łatwo neuron się włącza: duże b sprawia, że wynik jest dodatni nawet przy małych wejściach. Sieć uczy się jej tak samo jak wag. Tutaj wynosi {@b:0|${fx(S.b)}}.` },
    { l: 'z', k: 'm', e: 1, do: 0, t: () => 'w @ x: mnożenie pierwszej pary', h: () => `Znak {malpa|@} każe policzyć dwie rzeczy: pomnożyć pary i dodać wyniki. Zaczynamy od pary numer 0: waga {@w:0|${fx(S.w[0])}} razy wejście {@x:0|${fx(S.x[0])}} daje {@il:0|${fx(L.il[0])}}. Na rysunku wejście stoi dokładnie nad swoją wagą.` },
    { l: 'z', k: 'm', e: 1, do: 1, t: () => 'w @ x: mnożenie drugiej pary', h: () => `Para numer 1: waga {@w:1|${fx(S.w[1])}} razy wejście {@x:1|${fx(S.x[1])}} daje {@il:1|${fx(L.il[1])}}. Pary się nie mieszają: waga numer 1 nigdy nie spotyka wejścia numer 0.` },
    { l: 'z', k: 'm', e: 2, t: () => 'w @ x: suma', h: () => `Oba iloczyny dodane do siebie dają jedną liczbę: {@m:0|${fx(L.m[0], 4)}}. Weszły dwa {wektor|wektory}, po dwie liczby, a wyszedł {skalar}. Tę liczbę nazywa się iloczynem skalarnym. Mówi, jak bardzo wejście pasuje do wag.` },
    { l: 'z', k: 'b', e: 3, t: () => '+ b, i wynik dostaje nazwę z', h: () => `Do sumy dochodzi przesunięcie {@b:0|${fx(S.b)}}. Wynik {@z:0|${fx(L.z[0], 4)}} dostaje nazwę {z}. Tam, gdzie z jest równe zero, biegnie przerywana granica na płaszczyźnie. Zawsze jest linią prostą.` },
    { l: 'y', k: 'r', e: 4, t: () => 'relu: ujemne zamienia na zero', h: () => `{relu|Relu} przepuszcza liczbę dodatnią bez zmian, a zamiast ujemnej daje zero. Teraz z ${L.z[0] > 0 ? 'jest dodatnie, więc przechodzi: neuron jest włączony' : L.z[0] < 0 ? 'jest ujemne, więc wychodzi zero: neuron jest wyłączony' : 'jest równe zero, więc wychodzi zero'}. Wynik {@y:0|${fx(L.y[0], 4)}} dostaje nazwę {y} i to on idzie dalej, do następnych neuronów.` },
  ],
  opisy: {
    x: () => ['wektor, dane', 'x', [`Wejście neuronu: [${S.x.map(v => fx(v)).join('; ')}]. {@d:x,0|Dwie} liczby, tutaj współrzędne punktu.`, 'Nazwa x to zwyczaj: tak oznacza się dane.']],
    w: () => ['wektor, parametr, uczy się', 'w', [`Wagi (po angielsku weights): [${S.w.map(v => fx(v)).join('; ')}]. Po jednej na każde wejście.`, 'Na płaszczyźnie w jest strzałką: pokazuje kierunek, w którym wynik rośnie najszybciej. Granica włączania zawsze jest do niej prostopadła.']],
    b: () => ['liczba, parametr, uczy się', 'b', [`Przesunięcie (bias): ${fx(S.b)}. Dodawane do każdego wyniku.`, 'Na płaszczyźnie przesuwa granicę równolegle, bez obracania. Przy b = 0 granica przechodzi przez środek.']],
    z: () => ['liczba, wynik', 'z', [`Wynik linii 7: ${fx(L.z[0], 4)}. Suma ważona wejść plus {b}, jeszcze przed {relu}. Może być ujemna.`]],
    y: () => ['liczba, wynik neuronu', 'y', [`To oddaje neuron: ${fx(L.y[0], 4)}. Nigdy nie jest ujemne, bo przeszło przez {relu}.`, 'W dużej sieci ta liczba byłaby jednym z wejść następnych neuronów.']],
    skal: () => ['kształt tensora', '[ ]', ['Puste nawiasy: brak wymiarów, czyli {skalar|jedna liczba}, a nie lista.']],
    malpa: () => ['działanie', '@', ['Dla dwóch {wektor|wektorów}: mnoży pary o tych samych numerach i dodaje iloczyny. Wynikiem jest jedna liczba.', `Teraz: ${nw(S.w[0])} × ${nw(S.x[0])} + ${nw(S.w[1])} × ${nw(S.x[1])} ${row(L.m[0])}.`, 'Oba wektory muszą mieć tyle samo liczb. Inaczej jakaś liczba nie miałaby pary i PyTorch zgłosiłby błąd.']],
    plus: () => ['działanie', '+', [`Zwykłe dodawanie dwóch liczb: ${fx(L.m[0], 4)} + ${nw(S.b)} ${row(L.z[0])}. Najpierw liczy się {malpa|@}, potem +, tak jak mnożenie przed dodawaniem.`]],
    relu: () => ['funkcja', 'relu', ['Gdy liczba jest dodatnia, oddaje ją bez zmian. Gdy jest ujemna, oddaje 0. To samo co większa z dwóch liczb: 0 i z.', 'Bez niej sieć nie potrafiłaby się wygiąć: kilka warstw samych mnożeń i dodawań dałoby się zastąpić jedną warstwą.']],
    suma: () => ['działanie', 'suma', [`Dodaje iloczyny: ${fx(L.il[0], 4)} + ${nw(L.il[1])} ${row(L.m[0])}. To druga połowa pracy znaku {malpa|@}.`]],
    mnoz: () => ['działanie', '×', ['Mnożenie pary: wejście z góry razy waga pod nim. To pierwsza połowa pracy znaku {malpa|@}.']],
    tlo: () => ['płaszczyzna', 'wynik y w każdym miejscu', ['Kolor pokazuje, co neuron oddałby dla punktu w tym miejscu. Im mocniejszy, tym większe {y}. Bez koloru y wynosi zero.']],
    granica: () => ['płaszczyzna', 'granica z = 0', ['Punkty, dla których {z} wychodzi dokładnie zero. Po jednej stronie neuron jest włączony, po drugiej wyłączony. Jeden neuron umie tylko przeciąć płaszczyznę linią prostą.']],
    wektorW: () => ['płaszczyzna', 'strzałka w', ['Kierunek wag. W tę stronę wynik rośnie najszybciej. Rysunek pokazuje tylko kierunek, długość jest stała.']],
    wykres: () => ['wykres', 'relu', ['Oś pozioma to {z}, pionowa to {y}. Po lewej płasko, bo ujemne dają zero. Po prawej wynik jest równy wejściu.']],
    strz: () => ['graf', 'strzałka', ['Wynik jednego działania wchodzi do następnego.']],
    pI: () => ['zmienna pętli', 'i', ['Numer pary: najpierw 0, potem 1.']],
    range: () => ['funkcja', 'range', ['range(2) daje kolejno 0 i 1. Dwie liczby, bo są dwa wejścia.']],
    dwa: () => ['stała', '2', ['Liczba wejść, czyli długość {x} i {w}.']],
    zeroStart: () => ['wartość', '0.0', ['Suma zaczyna od zera, zanim coś do niej dodamy.']],
    pole: () => ['działanie na wektorach', '*', ['Mnożenie pole po polu: para numer 0, para numer 1. Z dwóch wektorów [2] wychodzi wektor {@ks:il|[2]}. Niczego nie dodaje.']],
    sum: () => ['metoda tensora', '.sum()', ['Dodaje wszystkie liczby tensora. Z wektora robi się jedna liczba.']],
  },
  komorka(n, [i]) {
    const s = S;
    switch (n) {
      case 'x': return [`wejście numer ${i}`, `x[${i}] = ${fx(s.x[i])}`, [`Współrzędna punktu ${i ? 'w pionie' : 'w poziomie'}. Neuron mnoży ją przez wagę {@w:${i}|w[${i}]}.`]];
      case 'w': return ['waga, uczy się', `w[${i}] = ${fx(s.w[i])}`, [`Waga wejścia {@x:${i}|x[${i}]}. ${znakWagi(s.w[i], i)}`]];
      case 'b': return ['przesunięcie, uczy się', `b = ${fx(s.b)}`, ['Dodawane na końcu, niezależnie od wejścia.']];
      case 'il': return [`iloczyn pary ${i}`, fx(L.il[i], 4), [`w[${i}] × x[${i}] = {@w:${i}|${nw(s.w[i])}} × {@x:${i}|${nw(s.x[i])}} ${row(L.il[i])}`, `Tyle do wyniku wnosi ${LICZEBNIK[i]} wejście.`]];
      case 'm': return ['wynik w @ x', fx(L.m[0], 4), [`{@il:0|${fx(L.il[0], 4)}} + {@il:1|${nw(L.il[1])}} ${row(L.m[0])}`]];
      case 'z': return ['z, przed relu', fx(L.z[0], 4), [`{@m:0|${fx(L.m[0], 4)}} + {@b:0|${nw(s.b)}} ${row(L.z[0])}`]];
      case 'y': return ['y, wynik neuronu', fx(L.y[0], 4), [L.z[0] > 0 ? `z = {@z:0|${fx(L.z[0], 4)}} jest dodatnie, więc {relu} zostawia je bez zmian.` : `z = {@z:0|${fx(L.z[0], 4)}} nie jest dodatnie, więc {relu} daje 0.`]];
    }
  },
  rachunek() {
    const e = KR.e, p = j => `{@w:${j}|${nw(S.w[j])}} × {@x:${j}|${nw(S.x[j])}}`;
    if (e === 0) return `x = [{@x:0|${fx(S.x[0])}}; {@x:1|${fx(S.x[1])}}]   w = [{@w:0|${fx(S.w[0])}}; {@w:1|${fx(S.w[1])}}]   b = {@b:0|${fx(S.b)}}`;
    if (e === 1) return `${p(KR.do)} ${rowK(`@il:${KR.do}`, L.il[KR.do])}`;
    if (e === 2) return `${p(0)} + ${p(1)} ${rowK('@m:0', L.m[0])}`;
    if (e === 4) return `relu({@z:0|${fx(L.z[0], 4)}}) = {@y:0|${fx(L.y[0], 4)}}`;
    return `${p(0)} + ${p(1)} + {@b:0|${nw(S.b)}} ${rowK('@z:0', L.z[0])}${e === 9 ? `,   relu → {@y:0|${fx(L.y[0], 4)}}` : ''}`;
  },

  // ---------- rysunki ----------
  rysuj() {
    this.rysGraf(); this.rysNeuron(); this.rysPlansza(); this.rysLiczby(); this.rysZapisy(); this.rysWzory();
  },
  rysGraf() {
    const e = KR.e, l = KR.l, cale = e === 9;
    const D = (k, x, y, t, akt, od) => w(k, `<rect x="${x}" y="${y - 16}" width="50" height="32" rx="2"/>${txt(x + 25, y + 5, t)}`, `dane ${akt ? 'akt' : ''} ${!cale && e < od ? 'cien' : ''}`);
    const O = (k, x, y, t, akt, od, sz = 44) => owal(x, y, sz, t, k, `${akt ? 'akt' : ''} ${!cale && e < od ? 'cien' : ''}`);
    const s = (d, od) => w('strz', strz(d, !cale && e < od ? 'cien' : ''));
    let t = s('M52 24C80 24 80 50 106 50', 1) + s('M52 76C80 76 80 50 106 50', 1) + s('M152 50H188', 2) + s('M240 50H276', 3) + s('M298 82V68', 3) + s('M322 50H358', 3) + s('M410 50H446', 4) + s('M504 50H540', 4);
    t += D('w', 2, 24, 'w', l === 'w', 0) + D('x', 2, 76, 'x', l === 'x', 0) + O('malpa', 108, 50, '@', l === 'z' && e < 3, 1);
    t += D('@m:0', 190, 50, fx(L.m[0]), e === 2, 2) + O('plus', 278, 50, '+', e === 3, 3) + D('b', 273, 98, 'b', l === 'b', 0);
    t += D('z', 360, 50, 'z', e === 3, 3) + O('relu', 448, 50, 'relu', e === 4, 4, 56) + D('y', 542, 50, 'y', e === 4, 4);
    $('#graf').innerHTML = svg(596, 118, t, 'Graf działań: w i x wchodzą do @, dochodzi b, potem relu');
  },
  rysNeuron() {
    const e = KR.e, c = e === 9, y0 = [44, 150], kolor = v => `style="fill:color-mix(in srgb, var(${v < 0 ? '--neg' : '--pos'}) ${zao(v, 3) ? 40 : 0}%, var(--bg))"`;
    let t = '';
    for (const j of [0, 1]) {
      const v = S.w[j], on = c || e >= 2 || (e === 1 && KR.do === j) || KR.l === 'w';
      t += w(`@w:${j}`, `<path class="traf" d="M72 ${y0[j]}L226 97"/><path class="drut ${v > 0 ? 'p' : v < 0 ? 'n' : 'z'}" style="stroke-width:${(1 + Math.abs(v) * 2.2).toFixed(1)}" d="M72 ${y0[j]}L226 97"/>${txt(178, j ? 146 : 56, `w[${j}] = ${fx(v)}`, 'os', 'text-anchor="middle"')}`, on ? '' : 'cien');
      t += w(`@x:${j}`, `<circle cx="48" cy="${y0[j]}" r="24" ${kolor(S.x[j])}/>${txt(48, y0[j] + 5, fx(S.x[j]))}`, 'wez') + w(`@x:${j}`, txt(14, y0[j] - 28, `x[${j}]`, 'os'));
    }
    t += w('@b:0', `<path class="drut z" style="stroke-width:2" d="M256 172V130"/>${txt(256, 190, `b = ${fx(S.b)}`, 'os', 'text-anchor="middle"')}`, c || e >= 3 || KR.l === 'b' ? '' : 'cien');
    t += w('@z:0', `<circle cx="256" cy="97" r="32" ${kolor(c || e >= 3 ? L.z[0] : 0)}/>${txt(256, 102, c || e >= 3 ? fx(L.z[0]) : '?')}`, 'wez') + w('z', txt(256, 56, 'z', 'os', 'text-anchor="middle"'));
    t += w('relu', strz('M290 97H358') + txt(324, 88, 'relu', 'os', 'text-anchor="middle"'), c || e >= 4 ? '' : 'cien');
    t += w('@y:0', `<circle cx="386" cy="97" r="26" ${kolor(c || e >= 4 ? L.y[0] : 0)}/>${txt(386, 102, c || e >= 4 ? fx(L.y[0]) : '?')}`, 'wez') + w('y', txt(386, 62, 'y', 'os', 'text-anchor="middle"'));
    $('#neuron').innerHTML = svg(424, 200, t, 'Neuron: dwa wejścia, dwie wagi, przesunięcie, relu i wynik');
  },
  rysPlansza() {
    const { w: [a, c], b } = S, dl = Math.hypot(a, c);
    const obraz = tlo((p, q) => { const v = Math.max(0, a * p + c * q + b); return [225, 80, 65, Math.min(190, v * 32)]; });
    let d = '';
    if (dl > 0.01) {
      const px = -b * a / dl ** 2, py = -b * c / dl ** 2, u = [-c / dl, a / dl], P = z => `${pX(px + u[0] * z)} ${pY(py + u[1] * z)}`;
      d += w('granica', `<path class="traf" d="M${P(-9)}L${P(9)}"/><path class="granica" d="M${P(-9)}L${P(9)}"/>`);
      d += w('wektorW', `<path class="traf" d="M125 125L${pX(a / dl)} ${pY(c / dl)}"/><path class="wek" marker-end="url(#g)" d="M125 125L${pX(a / dl)} ${pY(c / dl)}"/>`);
    }
    $('#plansza').innerHTML = rysPlaszczyzna(obraz, d, 'tlo');
  },
  rysLiczby() {
    const e = KR.e, c = e === 9, jestIl = (_, j) => c || e >= 2 || (e === 1 && j <= KR.do), X = 96;
    let t = tyt(X - 12, 28, 'x', null, 'text-anchor="end"') + tens({ n: 'x', M: [S.x], x: X, y: 6, os: 'r', kw: 72 });
    t += tyt(X - 12, 94, 'w', null, 'text-anchor="end"') + tens({ n: 'w', M: [S.w], x: X, y: 72, os: 'r', kw: 72 });
    for (const j of [0, 1]) t += w('mnoz', txt(X + 36 + j * 72, 61, '×', '', 'text-anchor="middle"')) + strz(`M${X + 36 + j * 72} 108V134`, jestIl(0, j) ? '' : 'cien');
    t += w('@ks:il', txt(X - 12, 160, 'iloczyny', 'os', 'text-anchor="end"')) + tens({ n: 'il', M: [L.il], x: X, y: 138, os: 'r', kw: 72, jest: jestIl });
    t += strz('M242 155H258') + owal(260, 155, 56, 'suma', 'suma', e === 2 ? 'akt' : '') + strz('M316 155H332');
    const kom = (n, x, od, napis) => tyt(x + 30, 128, n === 'm' ? '@m:0' : n, napis, 'text-anchor="middle"') + tens({ n, M: [L[n]], x, y: 138, os: 'p', kw: 60, jest: () => c || e >= od, cyfr: 3 });
    t += kom('m', 334, 2, 'w @ x') + owal(400, 155, 34, '+', 'plus', e === 3 ? 'akt' : '') + kom('b', 440, 0) + strz('M500 155H518') + kom('z', 520, 3) + strz('M580 155H596') + owal(598, 155, 56, 'relu', 'relu', e === 4 ? 'akt' : '') + strz('M654 155H670') + kom('y', 672, 4);
    // wykres relu
    const wx = v => 610 + v * 24, wy = v => 78 - v * 14, zz = Math.max(-4.6, Math.min(4.6, L.z[0]));
    t += w('wykres', `<rect x="494" y="0" width="234" height="96" fill="transparent"/><path class="siatka" d="M500 78H722M610 6V88"/><path class="wek" d="M500 78H610L${wx(4.6)} ${wy(4.6)}"/>${txt(722, 92, 'z', 'os', 'text-anchor="end"')}${txt(602, 16, 'y', 'os', 'text-anchor="end"')}${txt(510, 70, 'relu', 'os')}`) + w('@y:0', `<circle class="pkt" cx="${wx(zz)}" cy="${wy(Math.max(0, zz))}" r="6"/>`);
    $('#rys').innerHTML = svg(736, 180, t, 'Rachunek neuronu: wejścia nad wagami, iloczyny, suma, przesunięcie, relu');
  },
  rysZapisy() {
    const r = (kod_, ksz, op) => `<tr><td class="k">${zn(kod_)}</td><td class="k">${zn(ksz)}</td><td>${zn(op)}</td></tr>`;
    const v = fx(L.z[0], 4), I = i => `{@w:${i}|w[${i}]} {razy|*} {@x:${i}|x[${i}]}`;
    $('#zapisy').innerHTML = `<h2>Trzy zapisy tego samego</h2><p class="tekst">Każdy daje ${zn(`{@z:0|${v}}`)}. Ostatni jest najkrótszy i nie zmienia się, gdy wejść jest nie dwa, tylko tysiąc.</p><div class="przewin"><table><tr><th>Kod</th><th>Kształty po drodze</th><th>Co się dzieje</th></tr>
      ${r(`${I(0)} {plus|+} ${I(1)} {plus|+} {b}`, '{skal|same liczby}', 'Każda para wypisana ręcznie.')}
      ${r('({w} {pole|*} {x}){sum|.sum()} {plus|+} {b}', '{@ks:w|[2]}, {@ks:x|[2]} → {@ks:il|[2]} → {skal|[ ]}', 'Najpierw mnożenie pole po polu, potem suma wszystkich pól.')}
      ${r('{w} {malpa|@} {x} {plus|+} {b}', '{@ks:w|[2]}, {@ks:x|[2]} → {skal|[ ]}', 'Mnożenie i suma w jednym znaku.')}</table></div>`;
  },
  rysWzory() {
    const R = mw('rownaM', mo('=')), P = mw('plusM', mo('+')), X = mw('xM', mWek('x')), W = mw('wM', mWek('w')), B = mw('b', mi('b')), Z = mw('z', mi('z')), Y = mw('y', mi('y')), Q = mw('mnozM', mo('×'));
    const ind = (n, i) => mw(`@${n}:${i}`, `<msub>${mi(n)}${mn(i)}</msub>`), licz = (n, i) => mw(`@${n}:${i}`, mn(nw(S[n][i]))), b = mw('@b:0', mn(nw(S.b)));
    const suma = `<munderover>${mw('sigma', mo('∑'))}${mw('odM', mi('i') + mo('=') + mn(0))}${mw('doM', mn(1))}</munderover>`, wyn = mWynik('@z:0', L.z[0]);
    const r = (a, c, k) => `<tr><td>${math(a, 1)}</td><td>${math(c, 1)}</td><td class="k">${zn(k)}</td></tr>`;
    const wiersz = (n, V) => r(V + R + mMac([[ind(n, 0), ind(n, 1)]]), V + R + mMac([[0, 1].map(i => mw(`@${n}:${i}`, mn(fx(S[n][i]))))]), `{${n}}`);
    $('#wzory').innerHTML = `<h2>Zapis matematyczny</h2><p class="tekst">Te same działania jako równania. Wektory są wierszami, a indeksy liczą od zera, więc ${math(mw('wi', '<msub><mi>w</mi><mi>i</mi></msub>'))} to po prostu ${h('wi', '<code>w[i]</code>')}. Litera pogrubiona to cały wektor, a pochylona to jedna liczba.</p>
      <div class="przewin"><table class="wzory"><tr><th>Równanie</th><th>Z obecnymi liczbami</th><th>W kodzie</th></tr>
      ${wiersz('x', X)}${wiersz('w', W)}
      ${r(Z + R + suma + mw('wi', '<msub><mi>w</mi><mi>i</mi></msub>') + mw('xi', '<msub><mi>x</mi><mi>i</mi></msub>') + P + B, Z + R + licz('w', 0) + Q + licz('x', 0) + P + licz('w', 1) + Q + licz('x', 1) + P + b + wyn, '({w} {pole|*} {x}){sum|.sum()} {plus|+} {b}')}
      ${r(Z + R + W + `<msup>${X}${mw('transp', '<mi mathvariant="normal">T</mi>')}</msup>` + P + B, Z + R + mMac([[0, 1].map(i => mw(`@w:${i}`, mn(fx(S.w[i]))))]) + mMac([0, 1].map(i => [mw(`@x:${i}`, mn(fx(S.x[i])))])) + P + b + wyn, '{w} {malpa|@} {x} {plus|+} {b}')}
      ${r(Y + R + mw('maxM', '<mi>max</mi>') + mo('(') + mw('zeroRelu', mn(0)) + mo(';') + Z + mo(')'), Y + R + mw('maxM', '<mi>max</mi>') + mo('(') + mw('zeroRelu', mn(0)) + mo(';') + mw('@z:0', mn(fx(L.z[0], 4))) + mo(')') + R + mw('@y:0', mn(fx(L.y[0], 4))), '{torch}{kropka|.}{relu}{nawias|(}{z}{nawias|)}')}</table></div>
      <p class="tekst">Jedyna różnica to ${math(mw('transp', '<mi mathvariant="normal">T</mi>'))}. Na papierze wiersz razy wiersz się nie mnoży, więc ${math(X)} trzeba postawić pionowo: ${h('ksztM', '[1, 2] razy [2, 1] daje [1, 1]')}, czyli jedną liczbę. W PyTorchu ${zn('{x}')} ma kształt ${zn('{@ks:x|[2]}')}, bez podziału na wiersz i kolumnę, więc ${zn('{malpa|@}')} niczego nie wymaga obracać.</p>`;
  },
  petla: ['{z} {rowna|=} {zeroStart|0.0}', '{pFor|for} {pI|i} {pFor|in} {range}{nawias|(}{dwa|2}{nawias|)}{pFor|:}', '    {z} {rowna|=} {z} {plusP|+} {w}{indeks|[}{pI|i}{indeks|]} {razy|*} {x}{indeks|[}{pI|i}{indeks|]}', '{z} {rowna|=} {z} {plus|+} {b}', '{y} {rowna|=} {max}{nawias|(}{zeroRelu|0.0}, {z}{nawias|)}'],
  proby: [
    ['Wyzeruj drugą wagę', s => { s.w = [2.2, 0]; }, 'Drugie wejście przestało się liczyć. Granica jest pionowa: ruch punktu w górę i w dół niczego nie zmienia.'],
    ['Zwiększ b do 2', s => { s.b = 2; }, 'Granica przesunęła się równolegle, jej kąt został taki sam. Neuron włącza się teraz na większym obszarze.'],
    ['Odwróć znaki w i b', s => { s.w = s.w.map(v => zao(-v, 1)); s.b = zao(-s.b, 1); }, 'Granica stoi w miejscu, ale neuron włącza się po drugiej stronie.'],
    ['Przenieś punkt za granicę', s => { s.x = [-1, 1]; }, 'z wyszło ujemne, więc relu dało zero. Dla następnych neuronów ten neuron jest teraz wyłączony.'],
  ],
  gotowe() {
    Object.assign(this.opisy, {
      plusP: () => ['działanie', '+', ['Dokłada kolejny iloczyn do tego, co już się uzbierało w {z}.']],
      xM: () => ['wektor wierszowy', 'x', [`Wejścia zapisane w jednym wierszu: {@x:0|${fx(S.x[0])}} i {@x:1|${fx(S.x[1])}}. Na papierze to macierz [1, 2]: jeden wiersz, dwie kolumny.`]],
      wM: () => ['wektor wierszowy', 'w', [`Wagi zapisane w jednym wierszu: {@w:0|${fx(S.w[0])}} i {@w:1|${fx(S.w[1])}}. Tyle samo kolumn co w {xM|x}.`]],
      wi: () => ['jedna liczba z wektora', 'wᵢ = w[i]', ['Waga numer i. Mały indeks na dole to to samo co numer w nawiasie kwadratowym w kodzie.', `Dla i = 0 to {@w:0|${fx(S.w[0])}}, dla i = 1 to {@w:1|${fx(S.w[1])}}.`]],
      xi: () => ['jedna liczba z wektora', 'xᵢ = x[i]', ['Wejście numer i. Stoi tuż za wagą, bez znaku: w matematyce to znaczy mnożenie.', `Dla i = 0 to {@x:0|${fx(S.x[0])}}, dla i = 1 to {@x:1|${fx(S.x[1])}}.`]],
      sigma: () => ['działanie', '∑', ['Znak sumy: policz to, co stoi za nim, dla każdego i, a wyniki dodaj. Dokładnie to robi {sum|.sum()} i pętla for niżej.', `Teraz: {@il:0|${fx(L.il[0], 4)}} + {@il:1|${nw(L.il[1])}} ${rowK('@m:0', L.m[0])}. Przesunięcie b jest już poza sumą, dodaje się je raz.`]],
      odM: () => ['początek sumy', 'i = 0', ['Pierwszy numer. W książkach często jest tu 1, ale my {strona0|liczymy od zera}, tak jak Python.']],
      doM: () => ['koniec sumy', '1', ['Ostatni numer, jeszcze wliczany. Są dwa wejścia, więc numery to 0 i 1. W kodzie to samo zapisuje {range|range(2)}, które zatrzymuje się przed dwójką.']],
      transp: () => ['działanie', 'T', ['Transpozycja: zamienia wiersze z kolumnami. Leżący wiersz [1, 2] staje się stojącą kolumną [2, 1].', 'W mnożeniu macierzy wiersz z lewej spotyka się z kolumną z prawej, para po parze. Bez T nie byłoby kolumny.']],
      ksztM: () => ['kształty', '[1, 2] razy [2, 1]', ['Środkowe liczby, 2 i 2, muszą być równe: tyle jest par. Zostają skrajne: 1 i 1, czyli jeden wiersz i jedna kolumna.']],
      plusM: () => ['działanie', '+', ['Zwykłe dodawanie dwóch liczb.']],
      mnozM: () => ['działanie', '×', ['Zwykłe mnożenie dwóch liczb. W kodzie pisze się je gwiazdką.']],
      maxM: () => ['funkcja', 'max', ['Większa z dwóch liczb. Gdy {z} jest ujemne, wygrywa zero. To jest cała {relu}.']],
      zeroRelu: () => ['wartość', '0.0', ['Najmniejsze, co neuron może oddać.']],
    });
    przeciaganie($('#plansza'));
    const o = (t, i) => [`${t}[${i}]`, () => S[t][i], v => { S[t][i] = v; }, -2.5, 2.5];
    suwaki($('#suwaki'), [['@x:0', ...o('x', 0)], ['@x:1', ...o('x', 1)], ['@w:0', ...o('w', 0)], ['@w:1', ...o('w', 1)], ['@b:0', 'b', () => S.b, v => { S.b = v; }, -4, 4]]);
    $('#petla').innerHTML = `<h2>To samo bez PyTorcha</h2><p class="tekst">Zwykły Python. Tu widać, że @ to pętla: mnożenie i dodawanie, para po parze.</p><div class="kod2" id="zwykly">${this.petla.map(zn).join('\n')}</div>`;
    $('#proby').innerHTML = this.proby.map(([t], i) => `<button type="button" class="jasny" data-proba="${i}">${esc(t)}</button>`).join('') + '<button type="button" id="przywroc">Przywróć liczby</button>';
    const od = () => { const k = S.k; Object.assign(S, structuredClone(WZOR)); S.k = k; };
    $('#proby').onclick = e => { const b = e.target.closest('[data-proba]'); od(); if (b) this.proby[b.dataset.proba][1](S); $('#proba').textContent = b ? this.proby[b.dataset.proba][2] : ''; odswiez(); };
  },
};
start();

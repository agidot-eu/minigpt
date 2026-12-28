// Część 8: program bierze wszystkie tokeny naraz. Ich embeddingi uśrednia .mean (zapis 0) albo mnożenie przez macierz A (zapis 1), a jedna warstwa robi z tego siedem ocen.
// Liczby na górze strony pochodzą z nauki pokazanej niżej (TOR), zaokrąglone do jednego miejsca. E0 to torch.randn(7, 2) po torch.manual_seed(205), jak w części 7.
ZP = 7; KRESKI = [-6, -4, -2, 2, 4, 6];
const RUND = 3000, CO = 10, KROK = 0.05, ZIARNO = 205, OBR = 10;
const E0 = [[-1.3739723, -1.1948953], [0.1125555, 0.791656], [-0.5862316, -0.0562079], [-0.5038948, -0.2625324], [0.0675738, 1.3209265], [0.6836169, -0.8017591], [0.175084, 0.2881578]];
const ZDN = ZDANIA.map(z => z.split(' ').map(s => SL.indexOf(s)));
const PRZYK = ZDN.flatMap(z => z.map((c, i) => [[0, ...z.slice(0, i)], c]));                 // przykłady do nauki: cały początek zdania i to, co stoi dalej
const srednia = (E, t) => [0, 1].map(k => t.reduce((s, i) => s + E[i][k], 0) / t.length), ocenyS = (x, W, b) => W.map((r, j) => r[0] * x[0] + r[1] * x[1] + b[j]), pS = (M, t) => soft(ocenyS(srednia(M.E, t), M.W, M.b));
const poprawkaS = (M, t, cel) => { const x = srednia(M.E, t), p = soft(ocenyS(x, M.W, M.b)), dz = p.map((v, j) => v - (j === cel)); return { x, p, dz, dx: [0, 1].map(k => dz.reduce((s, v, j) => s + v * M.W[j][k], 0)) }; };
const bladS = M => PRZYK.reduce((s, [t, c]) => s - Math.log(pS(M, t)[c]), 0) / PRZYK.length;
const szansaS = f => ZDN.reduce((a, z) => a + z.reduce((q, c, i) => q * f([0, ...z.slice(0, i)])[c], 1), 0);
const NAJS = PRZYK.reduce((s, [t, c]) => { const w_ = PRZYK.filter(q => q[0] + '' === t + ''); return s - Math.log(w_.filter(q => q[1] === c).length / w_.length); }, 0) / PRZYK.length;      // najmniejszy możliwy błąd
const TOR = (() => {                                                                         // stan co 10 rund: TOR[r / CO]
  const M = { E: E0.map(r => [...r]), W: SL.map(() => [0, 0]), b: SL.map(() => 0) }, o = [], stan = () => o.push({ ...structuredClone(M), blad: bladS(M), sz: szansaS(t => pS(M, t)) }); stan();
  for (let r = 1; r <= RUND; r++) {
    for (const [t, cel] of PRZYK) { const { x, dz, dx } = poprawkaS(M, t, cel); M.W.forEach((w_, j) => { w_[0] -= KROK * dz[j] * x[0]; w_[1] -= KROK * dz[j] * x[1]; M.b[j] -= KROK * dz[j]; }); for (const i of t) { M.E[i][0] -= KROK * dx[0] / t.length; M.E[i][1] -= KROK * dx[1] / t.length; } }
    if (r % CO === 0) stan();
  }
  return o;
})();
const jedno = v => (Array.isArray(v) ? v.map(jedno) : zao(v, 1)), poR = r => TOR[r / CO], WAGI = { E: jedno(poR(RUND).E), W: jedno(poR(RUND).W), b: jedno(poR(RUND).b) };
const OKNO3 = {      // nauczony program z części 7, okno na trzy słowa (kod/okno3.py)
  E: [[-0.5, -0.6], [2.2, -0.4], [-2.3, 0.6], [0.1, -0.5], [0.9, 1.9], [0.9, -1.0], [2.0, 2.0]],
  W: [[2.0, 2.2, -1.4, 0.6, 0.5, -0.5], [-0.7, -0.9, -0.8, -1.5, -1.5, -2.0], [-1.1, -1.4, 0.9, 0.7, 2.4, 2.0], [1.7, -1.0, 2.8, -0.3, -0.9, 0.3], [-0.7, -0.9, -0.8, -1.5, -1.4, -2.0], [-1.4, 1.9, 0.1, 3.0, -1.5, 0.2], [0.2, 0.1, -0.9, -1.1, 2.4, 2.0]],
  b: [0.2, 0.1, 0.1, -0.3, 0.2, -0.1, -0.1],
};
const pOkno3 = t => { const x = [0, 0, ...t].slice(-3).flatMap(i => OKNO3.E[i]); return soft(OKNO3.W.map((r, j) => r.reduce((s, v, k) => s + v * x[k], OKNO3.b[j]))); };
const slowa_ = o => `„${o.map(t => SL[t]).join(' ')}”`, pc = (v, n = 1) => `${fx(v * 100, n)}%`, ks = n => `{@ks:${n}|[${CZ.wymiary[n].d.map(x => x[0]).join(', ')}]}`;
const odm = (n, a, b, c) => (n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c), ile = (n, a, b, c) => `${n} ${odm(n, a, b, c)}`;
const bezK = t => (t.length > 1 ? slowa_(t.slice(1)) : 'kropce'), dolicz = n => [0, 1, ...Array(n).fill(6), 2], dolicz4 = n => [0, 4, ...Array(n).fill(6), 2];

const CZ = {
  ...TEKSTOWE,
  start: { wer: 0, tekst: [0, 1, 6, 2], los: 0.37, q: 1, ...structuredClone(WAGI), n: RUND },
  licz(s) {
    const t = s.tekst, T = t.length, l = { E: s.E, W: s.W, b: s.b, T: [T], krok: [T - 1], los: [s.los], tekst: t, token: [t.at(-1)], Et: t.map(i => s.E[i]) };
    l.sumaE = [0, 1].map(k => l.Et.reduce((a, r) => a + r[k], 0)); l.x = l.sumaE.map(v => v / T);
    l.J = t.map((_, i) => t.map((_, j) => +(j <= i))); l.sw = t.map((_, i) => i + 1); l.A = l.J.map((r, i) => r.map(v => v / l.sw[i])); l.X = l.A.map(r => [0, 1].map(k => r.reduce((a, v, j) => a + v * l.Et[j][k], 0)));
    l.m = s.W.map(r => r[0] * l.x[0] + r[1] * l.x[1]); l.z = l.m.map((v, j) => v + s.b[j]); l.ex = l.z.map(Math.exp); l.suma = [l.ex.reduce((a, b) => a + b, 0)]; l.p = l.ex.map(v => v / l.suma[0]);
    l.WT = [0, 1].map(k => s.W.map(r => r[k])); l.Z = l.X.map(x => ocenyS(x, s.W, s.b)); l.PP = l.Z.map(soft);
    const c = narast(l.p); l.nowy = [c.filter((v, j) => j < 6 && v < s.los).length]; l.po = [...t, l.nowy[0]]; l.szansa = [szansaS(q => pS(s, q))];
    return l;
  },
  get wymiary() {
    const T = S.tekst.length, c = (this.wymC ??= {}); if (c[T]) return c[T];
    const s7 = ['Siedem, bo tyle tokenów ma słownik. Po jednej liczbie na każdy token, który może być następny.'], dt = [`${T}, bo tyle tokenów ma teraz tekst. W następnym obrocie będzie ${T + 1}.`], dwie = ['Dwie liczby na token, jak w częściach 6 i 7. To wybór człowieka.'], v = co => ({ co, d: [[7, s7]] }), nast = ['Siedem: po jednym na każdy token, który może być następny.'];
    return (c[T] = { E: { co: 'Tabela embeddingów.', d: [[7, ['Siedem wierszy: po jednym na każdy token słownika.']], [2, dwie]] }, Et: { co: 'Wiersze tabeli E wybrane przez cały tekst.', d: [[T, dt], [2, dwie]] }, W: { co: 'Wagi warstwy.', d: [[7, nast], [2, ['Dwie, bo x ma zawsze dwie liczby. Długość tekstu nie ma tu znaczenia.']]] }, WT: { co: 'Wagi z zamienionymi wierszami i kolumnami.', d: [[2, ['Dwa wiersze, bo x ma dwie liczby.']], [7, nast]] },
      J: { co: 'Jedynki pod przekątną, przed dzieleniem.', d: [[T, dt], [T, dt]] }, A: { co: 'Udziały tokenów w średnich.', d: [[T, ['Wiersze: po jednym na każde miejsce, w którym można coś przewidzieć.', ...dt]], [T, ['Kolumny: po jednej na każdy token, z którego bierzemy.', ...dt]]] }, sw: { co: 'Sumy wierszy.', d: [[T, dt], [1, ['Jedna kolumna. Bez keepdim=True tego wymiaru by nie było.']]] }, aw: { co: 'Jeden wiersz macierzy A.', d: [[T, dt]] },
      X: { co: 'Średnia po każdym słowie.', d: [[T, dt], [2, dwie]] }, Z: { co: 'Oceny po każdym słowie.', d: [[T, dt], [7, nast]] }, T1: { co: 'Numery wierszy ustawione w kolumnę.', d: [[T, dt], [1, ['Jedna kolumna.']]] },
      b: v('Przesunięcia.'), x: { co: 'Średnia embeddingów tekstu.', d: [[2, ['Dwie liczby, tyle samo co jeden embedding. Tak jest przy każdej długości tekstu.']]] }, m: v('Wynik mnożenia.'), z: v('Oceny następnych tokenów.'), ex: v('Potęgi ocen.'), p: v('Prawdopodobieństwa następnych tokenów.') });
  },
  kodX: '{E}{wierszeT|[}{tekst}{wierszeT|]}',
  kod() {
    const T = '{torch}{kropka|.}', l = []; let nr = 0;
    const d = (k = '', n, id) => l.push([++nr, k, n ? kszH(n) : '', id]);
    const mac = (n, M) => { const sz = M[0].map((_, j) => Math.max(...M.map(r => kod(r[j]).length))); M.forEach((r, i) => d(`${i ? ' '.repeat(18) : `{${n}} {rowna|=} ${T}{tensor}{nawias|(}{lista2|[}`}{lista2|[}${r.map((a, j) => ' '.repeat(sz[j] - kod(a).length) + `{@${n}:${i},${j}|${kod(a)}}`).join(', ')}{lista2|]}${i === 6 ? '{lista2|]}{nawias|)}' : ','}  <span class="kom2">{@sl:${i}|# ${SL[i]}}</span>`, i ? '' : n, n)); };
    d('{import|import} {torch}'); d();
    d(`{slownik} {rowna|=} {listaS|[}${SL.map((s, i) => `{@sl:${i}|"${s}"}`).join(', ')}{listaS|]}`, '', 'slownik'); d();
    mac('E', S.E); d(); mac('W', S.W);
    d(`{b} {rowna|=} ${T}{tensor}{nawias|(}{lista|[}${S.b.map((a, i) => `{@b:${i}|${kod(a)}}`).join(', ')}{lista|]}{nawias|)}`, 'b', 'b'); d();
    d('{tekst} {rowna|=} {listaT|[}{zeroT|0}{listaT|]}', '', 'tekst'); d();
    d(`{pFor|for} {krok} {pFor|in} {range}{nawias|(}{s10|${OBR}}{nawias|)}{pFor|:}`, '', 'petla');
    if (S.wer) {
      d('    {T} {rowna|=} {len}{nawias|(}{tekst}{nawias|)}', '', 'T');
      d(`    {A} {rowna|=} ${T}{tril}{nawias|(}${T}{ones}{nawias|(}{T}, {T}{nawias|)}{nawias|)}`, 'A', 'A1');
      d('    {A} {rowna|=} {A} {dziel|/} {A}{sum|.sum}{nawias|(}{dimS|dim}{rownaP|=}{dim1|1}, {keepdim}{rownaP|=}{prawda|True}{nawias|)}', 'A', 'A2');
      d(`    {X} {rowna|=} {A} {malpaA|@} ${this.kodX}`, 'X', 'X');
      d('    {Z} {rowna|=} {X} {malpaX|@} {W}{transp|.T} {plusZ|+} {b}', 'Z', 'Z');
      d(`    {p} {rowna|=} ${T}{softmax}{nawias|(}{Z}{ostatniW|[-1]}, {dim}{rownaP|=}{dim0|0}{nawias|)}`, 'p', 'p');
    } else {
      d(`    {x} {rowna|=} <b data-k="e">${this.kodX}</b><b data-k="s">{mean|.mean}{nawias|(}{dimS|dim}{rownaP|=}{dimW|0}{nawias|)}</b>`, 'x', 'x');
      d('    {z} {rowna|=} <b data-k="m">{W} {malpa|@} {x}</b><b data-k="b"> {plus|+} {b}</b>', 'z', 'z');
      d(`    {p} {rowna|=} ${T}{softmax}{nawias|(}{z}, {dim}{rownaP|=}{dim0|0}{nawias|)}`, 'p', 'p');
    }
    d(`    {nowy} {rowna|=} {int}{nawias|(}${T}{multi|multinomial}{nawias|(}{p}, {jedenL|1}{nawias|)}{nawias|)}`, '', 'nowy');
    d('    {tekst}{append|.append}{nawias|(}{nowy}{nawias|)}', '', 'dodaj');
    d('    {jesli|if} {nowy} {rowne|==} {zeroK|0}{jesli|:}', '', 'stop'); d('        {break}', '', 'stop'); d();
    d('{print}{nawias|(}{spacja|" "}{join|.join}{nawias|(}{slownik}{indeks|[}{tPetli|t}{indeks|]} {pForG|for} {tPetli|t} {pForG|in} {tekst}{wycinek|[}{od1|1}{wycinek|:]}{nawias|)}{nawias|)}', '', 'druk');
    return l;
  },
  warstwaLinii: l => (l === 'z' ? 1 : l),
  sledzone(n) { return ({ slownik: ['sl'], W: ['W'], b: ['b'], z: ['W', 'm', 'b', 'z'], p: ['z', 'ex', 'p'], nowy: ['p'], A1: ['J', 'sw'], A2: ['A'], X: ['A', 'X'], Z: ['X', 'Z'] }[KR.l] ?? []).includes(n); },
  wierszem: () => ['A1', 'A2', 'X', 'Z'].includes(KR.l),          // w tych liniach śledzony wiersz to miejsce w tekście, w pozostałych następca

  get kroki() { return S.wer ? this.krokiA : this.krokiS; },
  poczatekK: () => {
    const T = () => S.tekst.length;
    return [
      { t: () => (S.wer ? 'To samo jako mnożenie macierzy' : 'Program bierze cały tekst'), h: () => (S.wer ? `Ten program daje dokładnie te same prawdopodobieństwa co zapis z {mean|.mean}. Średnią liczy jednak macierz {A}, i to od razu po każdym słowie, a nie tylko po ostatnim. Tak samo zbudowana jest uwaga w dużych modelach, tylko liczby w {A} bierze skądinąd.` : `W części 7 okno miało sztywny rozmiar, a każde miejsce własne wagi. Teraz embeddingi wszystkich tokenów {mean|uśredniamy}. Średnia ma zawsze dwie liczby, czy słów jest jedno, czy tysiąc, więc jedna mała warstwa wystarcza na każdą długość.`) },
      { l: 'slownik', t: () => 'slownik: te same siedem tokenów', h: () => '{tok|Tokeny} i ich numery nie zmieniły się od części 5. Kropka zaczyna tekst i kończy zdanie.' },
      { l: 'E', t: () => 'E: dwie liczby na token', h: () => `Tabela embeddingów, jak w częściach 6 i 7. Punkty leżą teraz dalej od zera, na przykład {@pE:1|„kot”} i {@pE:4|„pies”}. Średnia zbliża wszystko do środka, więc nauka rozsunęła tokeny, żeby po uśrednieniu było jeszcze widać, kto jest w zdaniu.` },
      { l: 'W', t: () => 'W: dwie wagi na każdego następcę', h: () => `Znowu tylko dwie kolumny, jak w części 6. Przy oknie na trzy słowa było ich sześć. Tu nie przybędzie ani jedna waga, choćby tekst miał tysiąc słów.` },
      { l: 'b', t: () => 'b: ocena na start', h: () => '{E}, {W} i {b} to razem {ileP|35 liczb}, tyle samo co w części 6. Okno na trzy słowa miało ich 63.' },
      { l: 'tekst', t: () => 'tekst: wystarczy jedna kropka', h: () => 'Nie ma okna, które trzeba wypełnić, więc na początku stoi tylko jedna {zeroT|kropka}. Musi być choć jeden token, bo z niczego nie da się policzyć średniej.' },
      { l: 'petla', t: () => 'Pętla: jeden obrót to jeden nowy token', h: () => `Najwyżej {s10|${OBR}} obrotów. Teraz oglądasz obrót numer {@krok:0|${L.krok[0]}}, a tekst ma ${ile(T(), 'token', 'tokeny', 'tokenów')}. W każdym obrocie jest o jeden dłuższy i nic nie trzeba do tego dopasowywać.` },
    ];
  },
  koniecK: () => [
    { l: 'nowy', t: () => 'nowy: losowanie', h: () => `{multi|multinomial} losuje numer z podanymi prawdopodobieństwami. Przy {los|losie} {@los:0|${fx(S.los)}} wypada {@nowy:0|${q_(L.nowy[0])}}.` },
    { l: 'dodaj', t: () => 'Nowy token trafia na koniec i nic nie wypada', h: () => `Tekst rośnie o jeden, do ${ile(L.po.length, 'tokenu', 'tokenów', 'tokenów')}. W części 7 najstarszy token wypadał wtedy z okna. Tutaj zostaje, tylko udział każdego maleje z 1/${S.tekst.length} do 1/${L.po.length}.` },
    { l: 'stop', t: () => 'Kropka kończy zdanie', h: () => `Gdy wypadła kropka, czyli numer {zeroK|0}, {break} przerywa pętlę. Teraz wypadło ${q_(L.nowy[0])}, więc ${L.nowy[0] ? 'pętla idzie dalej' : 'zdanie jest gotowe'}.` },
    { l: 'druk', t: () => 'Z powrotem na słowa', h: () => 'Pomijamy kropkę z początku, resztę numerów zamieniamy na słowa ze {slownik|słownika} i łączymy spacjami.' },
    { t: () => 'Teraz Twoja kolej', h: () => (S.wer ? 'Zmieniaj tekst i patrz na ostatni wiersz macierzy {A}. Potem wróć do zapisu ze średnią: prawdopodobieństwa na pasku będą te same.' : 'Ustaw „kot bardzo bardzo lubi”: okno z części 7 już nie widziało kota. Potem przełącz „Zapis” na macierz i zobacz ten sam rachunek inaczej.') },
  ],
  get krokiS() {
    const dwa = () => L.p.map((v, j) => [v, j]).sort((a, b) => b[0] - a[0]).slice(0, 2), pr = j => `{@p:${j}|${pc(L.p[j])}}`, T = () => S.tekst.length;
    return (this._kS ??= [...this.poczatekK(),
      { l: 'x', k: 'e', e: 1, t: () => 'E[tekst]: wszystkie embeddingi naraz', h: () => `W nawiasie stoi cała lista numerów, więc z tabeli {E} wychodzi po jednym wierszu na każdy token tekstu, w tej samej kolejności. Kształt to ${ks('Et')}. Pierwsza liczba zmienia się w każdym obrocie pętli.` },
      { l: 'x', k: 's', e: 2, t: () => '.mean(dim=0): jeden punkt zamiast wielu', h: () => `Dodajemy wiersze i dzielimy przez ich liczbę, osobno w każdej kolumnie. ${ks('Et')} zmienia się w ${ks('x')}. Na płaszczyźnie {x} leży w środku ciężkości tokenów z tekstu: każdy ciągnie go do siebie z tą samą siłą.` },
      { l: 'z', k: 'm', e: 1, t: () => 'W @ x: warstwa z części 6', h: () => 'Każdy wiersz {W} spotyka się z {x}: dwie pary, dwa iloczyny, jedna suma. Warstwa nie wie, z ilu tokenów powstał x.' },
      { l: 'z', k: 'b', e: 2, t: () => '+ b: siedem ocen gotowych', h: () => 'Dodajemy przesunięcia i mamy {z}. Dalej wszystko jest po staremu.' },
      { l: 'p', t: () => 'p: oceny stają się prawdopodobieństwami', h: () => { const [a, b] = dwa(); return `Po ${bezK(S.tekst)} najbardziej prawdopodobne są ${q_(a[1])}, ${pr(a[1])}, i ${q_(b[1])}, ${pr(b[1])}. {softmax|Softmax} jest bez zmian.`; } },
      ...this.koniecK()]);
  },
  get krokiA() {
    const T = () => S.tekst.length;
    return (this._kA ??= [...this.poczatekK(),
      { l: 'T', t: () => 'T: długość tekstu', h: () => `Tyle tokenów ma tekst w tym obrocie: {@T:0|${T()}}. W częściach 6 i 7 taka liczba nie była potrzebna, bo długość wejścia nigdy się nie zmieniała.` },
      { l: 'A1', t: () => 'torch.tril: kto na kogo może patrzeć', h: () => `Najpierw tabela samych jedynek, potem {tril|tril} zeruje wszystko nad przekątną. Wiersz mówi „przewiduję po tym słowie”, kolumna „biorę z tego słowa”. Zero w prawym górnym rogu znaczy, że nie wolno patrzeć na słowa, które stoją dalej.` },
      { l: 'A2', t: () => 'Dzielenie: z jedynek robią się udziały', h: () => `Każdy wiersz dzielimy przez jego sumę, więc teraz daje razem 1. W wierszu 0 jest jedna jedynka, w wierszu 1 dwie połówki, i tak dalej. Ostatni wiersz to zwykła średnia całego tekstu.` },
      { l: 'X', t: () => 'A @ E[tekst]: wszystkie średnie jednym mnożeniem', h: () => `Wiersz {A} mówi, ile wziąć z każdego tokenu, a mnożenie macierzy to wykonuje. Wychodzi {X}, kształt ${ks('X')}: średnia po pierwszym słowie, po dwóch, po trzech. {@X:${T() - 1},0|Ostatni wiersz} to {x} z zapisu ze średnią.` },
      { l: 'Z', t: () => 'X @ W.T + b: oceny po każdym słowie', h: () => `{X} ma średnie w wierszach, dlatego stoi z lewej, a {W} trzeba {transp|obrócić}. Ta sama warstwa działa na każdy wiersz osobno. {Z} ma kształt ${ks('Z')}: siedem ocen dla każdego miejsca w tekście.` },
      { l: 'p', t: () => 'Z[-1]: do losowania wystarczy ostatni wiersz', h: () => `Interesuje nas to, co stoi po całym tekście, więc bierzemy ostatni wiersz ocen. Pozostałe przydają się w nauce: jedno zdanie daje od razu tyle przykładów, ile ma tokenów.` },
      ...this.koniecK()]);
  },

  opisy: {
    ...TEKSTOWE.opisy,
    ileP: () => ['liczba parametrów', '35', ['E: 7 × 2 = 14, W: 7 × 2 = 14, b: 7. Nie zależy od długości tekstu.']],
    E: () => ['macierz, parametr, uczy się', 'E', [`Tabela embeddingów, kształt ${ks('E')}. Wiersz: token. W wierszu dwie liczby, czyli jego punkt.`]],
    W: () => ['macierz, parametr, uczy się', 'W', [`Wagi warstwy, kształt ${ks('W')}. Wiersz: token, który może być następny. Dwie kolumny, bo {x} ma dwie liczby.`]],
    b: () => ['wektor, parametr, uczy się', 'b', ['Przesunięcia, po jednym na każdego następcę. Dodają się zawsze tak samo, bez względu na tekst.']],
    tekst: () => ['lista numerów', 'tekst', [`Tokeny napisane do tej pory: [${S.tekst.join(', ')}]. Pierwszy to kropka wstawiona na start.`]], zeroT: () => ['numer tokenu', '0', ['Kropka. Znaczy „tu zaczyna się zdanie”. Tak samo zaczynało się każde zdanie w nauce.']],
    krok: () => ['zmienna pętli', 'krok', [`Numer obrotu, od 0 do ${OBR - 1}. Teraz {@krok:0|${L.krok[0]}}. Żadna linia go nie używa, służy tylko do liczenia obrotów.`]], range: () => ['funkcja', 'range', ['Daje kolejne liczby całkowite. range(10) to liczby od 0 do 9. Z dwiema liczbami, range(a, b), zaczyna od a i kończy przed b.']], s10: () => ['stała', String(OBR), ['Najwięcej tokenów, ile wolno dopisać. Zabezpieczenie na wypadek, gdyby kropka długo nie wypadała.']],
    wierszeT: () => ['wybór wierszy', '[ ]', [`Zamiast jednego numeru stoi cała lista, więc wychodzi po jednym wierszu na numer: ${ks('Et')}. Token, który jest w tekście dwa razy, daje dwa takie same wiersze.`]], Et: () => ['macierz, embeddingi tekstu', 'E[tekst]', [`Wiersze tabeli {E} dla kolejnych tokenów tekstu, kształt ${ks('Et')}.`]],
    mean: () => ['metoda tensora', '.mean', ['Średnia: dodaje liczby i dzieli przez ich ilość.', `Tutaj z ${ks('Et')} robi ${ks('x')}.`]], dimS: () => ['parametr funkcji', 'dim', ['Wymiar, który ma zniknąć: wzdłuż niego funkcja dodaje.']], dimW: () => ['wartość parametru', '0', ['Wymiar 0 to wiersze. Idziemy w dół, przez wszystkie tokeny, osobno w każdej kolumnie. Zostają dwie kolumny.']], dim1: () => ['wartość parametru', '1', ['Wymiar 1 to kolumny. Idziemy w prawo, więc każdy wiersz dostaje własną sumę.']],
    sumaR: () => ['w środku .mean', 'suma', ['Najpierw .mean dodaje wiersze. W kodzie tego kroku nie widać.']], przezT: () => ['w środku .mean', `÷ ${S.tekst.length}`, ['Potem dzieli przez liczbę wierszy, czyli przez liczbę tokenów w tekście.']],
    x: () => ['wektor, wejście warstwy', 'x', [`Średnia embeddingów całego tekstu: {@x:0|${fx(L.x[0])}} i {@x:1|${fx(L.x[1])}}. Zawsze dwie liczby.`]],
    T: () => ['liczba', 'T', [`Ile tokenów ma tekst. Teraz {@T:0|${S.tekst.length}}.`]], len: () => ['funkcja', 'len', ['Mówi, ile elementów ma lista.']],
    A: () => ['macierz udziałów, nie uczy się', 'A', [`Kształt ${ks('A')}. Wiersz: miejsce, po którym przewidujemy. Kolumna: token, z którego bierzemy. Liczba mówi, jaką część. Po linii z dzieleniem każdy wiersz daje razem 1.`]], J: () => ['macierz przed dzieleniem', 'A', ['Jedynki na przekątnej i pod nią, zera nad nią. W kodzie nazywa się już A, następna linia ją podzieli.']], sw: () => ['w środku dzielenia', 'A.sum(dim=1, keepdim=True)', ['Suma każdego wiersza, czyli ile tokenów wolno w nim wziąć.']],
    ones: () => ['funkcja', 'torch.ones', ['Tensor z samymi jedynkami o podanym kształcie.']], tril: () => ['funkcja', 'torch.tril', ['Zostawia przekątną i to, co pod nią, a resztę zeruje. Nazwa to skrót od „lower triangle”, czyli dolny trójkąt.', 'W dużych modelach taka tabela to maska: nie pozwala podglądać dalszych słów.']],
    dziel: () => ['działanie', '/', [`Dzieli pole po polu. Z lewej jest ${ks('A')}, z prawej ${ks('sw')}, więc jedna suma służy całemu wierszowi.`]], sum: () => ['metoda tensora', '.sum', ['Dodaje liczby wzdłuż podanego wymiaru.']], keepdim: () => ['parametr funkcji', 'keepdim', [`Czy zostawić wymiar, po którym dodawaliśmy. Dzięki temu sumy stoją w kolumnie, ${ks('sw')}, i każda trafia na swój wiersz.`]], prawda: () => ['wartość parametru', 'True', ['Znaczy „tak”.']],
    malpaA: () => ['działanie', '@', [`Macierz razy macierz. Każdy wiersz {A} mnoży się parami z każdą kolumną E[tekst]. ${ks('A')} razy ${ks('Et')} daje ${ks('X')}: środkowe liczby muszą być równe i znikają.`]], malpaX: () => ['działanie', '@', [`Każdy wiersz {X} spotyka się z każdą kolumną W.T. ${ks('X')} razy ${ks('WT')} daje ${ks('Z')}.`]], transp: () => ['obrót macierzy', '.T', [`Zamienia wiersze z kolumnami: z ${ks('W')} robi ${ks('WT')}.`]], WT: () => ['macierz obrócona', 'W.T', ['Te same wagi, tylko następcy stoją teraz w kolumnach.']],
    X: () => ['macierz, średnie', 'X', [`Kształt ${ks('X')}. Wiersz i to średnia embeddingów od początku tekstu do miejsca i.`]], Z: () => ['macierz, oceny', 'Z', [`Kształt ${ks('Z')}. Wiersz i to siedem ocen tego, co może stać po miejscu i.`]], plusZ: () => ['działanie', '+', ['Przesunięcia dodają się do każdego wiersza osobno. PyTorch sam powtarza je dla wszystkich wierszy.']], ostatniW: () => ['wybór wiersza', '[-1]', ['Ujemny numer liczy od końca: −1 to ostatni wiersz, czyli oceny po całym tekście.']], PP: () => ['macierz, prawdopodobieństwa', 'softmax(Z, dim=1)', ['Każdy wiersz ocen zamieniony osobno na prawdopodobieństwa, więc każdy daje razem 1.']],
    pForO: () => ['pętla w nawiasie', 'for … in …', ['Dla każdej wartości z pętli liczy to, co stoi przed słowem for.']], wiersz: () => ['wybór wiersza', '[ ]', ['Bierze z macierzy cały wiersz o podanym numerze. Z kształtu [7, 2] zostaje [2].']], wycinek: () => ['wycinek listy', '[ : ]', ['Dwukropek w nawiasie bierze kawałek listy. Przed nim stoi początek, za nim koniec, który już się nie liczy. Puste miejsce znaczy „od samego początku” albo „do samego końca”.']], od1: () => ['początek wycinka', '1', ['Pomija element numer 0, czyli kropkę wstawioną na start.']],
    m: () => ['wektor, wynik mnożenia', 'W @ x', ['Siedem liczb, zanim dodamy {b}.']], z: () => ['wektor, oceny', S.wer ? 'Z[-1]' : 'z', ['Siedem ocen, po jednej na każdy token, który może być następny.']], ex: () => ['wektor, w środku softmax', 'exp(z)', ['Liczba e ≈ 2,718 podniesiona do potęgi każdej oceny. W kodzie jej nie widać, bo {softmax} liczy ją w środku.']],
    malpa: () => ['działanie', '@', [`Macierz razy wektor: każdy wiersz {W} mnoży się parami z {x}, a iloczyny się dodaje. ${ks('W')} razy ${ks('x')} daje ${ks('m')}.`]], plus: () => ['działanie', '+', ['Dodaje pole po polu: do każdej z siedmiu liczb jej przesunięcie.']], warstwa: () => ['pojęcie', 'warstwa', ['Macierz razy wektor plus przesunięcie, jak w części 2. Jedna, bez relu.']],
    p: () => ['wektor, prawdopodobieństwa', 'p', ['Siedem liczb od 0 do 1, razem 1. Każda mówi, jak często ten token ma się pojawić po takim tekście.']],
    multi: () => ['funkcja', 'torch.multinomial', ['Losuje numery z podanymi prawdopodobieństwami. Oddaje tensor, więc int zamienia go potem na zwykłą liczbę.', 'Można to sobie wyobrazić jako pasek od 0 do 1 pocięty na odcinki o długościach z p. Losujemy punkt i patrzymy, w który odcinek trafił. Na stronie robi to {los}.']], los: () => ['liczba przypadkowa', 'los', [`Teraz {@los:0|${fx(S.los)}}. W kodzie jej nie widać, bo losuje ją {multi|multinomial}.`]],
    jesli: () => ['instrukcja', 'if … :', ['Wykonuje wcięte linie pod spodem tylko wtedy, gdy warunek jest prawdziwy.']], rowne: () => ['porównanie', '==', ['Pyta, czy obie strony są równe. Pojedynczy znak = nadaje nazwę, a podwójny sprawdza.']], zeroK: () => ['numer tokenu', '0', ['Kropka, czyli koniec zdania.']], break: () => ['instrukcja', 'break', ['Kończy pętlę od razu, bez czekania na resztę obrotów.']],
    petlaR: () => ['pętla', 'dopisz i powtórz', ['Wylosowany token trafia na koniec tekstu. Nic z niego nie wypada. Kropka kończy pętlę.']], calosc: () => ['wejście', 'cały tekst', ['Program widzi wszystkie tokeny od początku.']], wyj: () => ['wynik programu', 'print', [`Program wypisze: ${L.po.slice(1).map(t => SL[t]).join(' ')}`]],
    heat: () => ['płaszczyzna', `szansa, że dalej stoi ${q_(CZ.nast())}`, ['Kolor mówi, jaka byłaby szansa, gdyby średnia {x} wypadła w tym miejscu.']], droga: () => ['płaszczyzna', 'droga średniej', ['Kolejne wiersze {X}: gdzie leżała średnia po jednym tokenie, po dwóch i dalej, aż do całego tekstu.']],
    ukrzywa: () => ['wykres', 'średni błąd', [`Na początku ${fx(TOR[0].blad, 3)}, czyli tyle, ile wynosi −log(1/7), po ${RUND} rundach ${fx(poR(RUND).blad, 3)}.`]],
    rozOs: () => ['wykres', 'ile razy „bardzo”', ['W prawo: ile razy słowo „bardzo” stoi w zdaniu. W górę: prawdopodobieństwo właściwego słowa.']], roz0: () => ['linia wykresu', 'kot', ['Szansa na „mleko” po „kot bardzo … lubi”.']], roz1: () => ['linia wykresu', 'pies', ['Szansa na „kość” po „pies bardzo … lubi”.']],
  },
  komorka(n, a) {
    const [i, j] = a, c = (t, q, v, k = 2) => `{@${t}:${q}|${nw(v, k)}}`, pol = ['w prawo', 'w górę'], O = L.tekst, T = O.length, r3 = (v, k = 3) => fx(v, k);
    switch (n) {
      case 'sl': return [`token numer ${i}`, `"${SL[i]}"`, [`Jego punkt to {@pE:${i}|${pt(S.E[i])}}.${i ? '' : ' Kropka zaczyna i kończy zdanie.'}`]];
      case 'E': return [`token ${q_(i)}, liczba ${j}`, `E[${i}, ${j}] = ${fx(S.E[i][j], 4)}`, [`Położenie ${q_(i)} ${pol[j]}. Obie liczby razem to punkt {@pE:${i}|${pt(S.E[i])}}.`]];
      case 'pE': { const q = O.filter(t => t === i).length; return ['token jako punkt', `${SL[i]}: ${pt(S.E[i])}`, [`Wiersz ${i} tabeli {E}: {@E:${i},0|${fx(S.E[i][0])}} w prawo i {@E:${i},1|${fx(S.E[i][1])}} w górę.`, q ? `Stoi w tekście ${razy(q)}, więc ma w średniej udział ${q}/${T}, czyli ${pc(q / T, 0)}.` : 'Nie ma go teraz w tekście, więc nie wpływa na wynik.']]; }
      case 'ud': return ['udział w średniej', `1/${T}`, [`${q_(O[i])} ciągnie średnią do siebie z siłą 1/${T}, taką samą jak każdy inny token. W zapisie z macierzą to {@A:${T - 1},${i}|A[${T - 1}, ${i}]}.`]];
      case 'W': return [`następca ${q_(i)}, waga ${j}`, `W[${i}, ${j}] = ${fx(S.W[i][j], 4)}`, [`Mnoży {@x:${j}|x[${j}]}, czyli położenie średniej ${pol[j]}.`]];
      case 'WT': return this.komorka('W', [j, i]);
      case 'wek': return ['kierunek następcy', q_(i), [`Wagi ${q_(i)}: (${c('W', `${i},0`, S.W[i][0])}; ${c('W', `${i},1`, S.W[i][1])}). Im dalej w tę stronę leży średnia, tym wyższa ocena.`]];
      case 'neu': return [`wiersz ${j} warstwy`, `następca ${q_(j)}`, [`Dwie wagi i przesunięcie {@b:${j}|${fx(S.b[j], 4)}}. Ocena: {@z:${j}|${fx(L.z[j], 4)}}.`]];
      case 'b': return [`przesunięcie dla ${q_(i)}`, `b[${i}] = ${fx(S.b[i], 4)}`, [`Dodaje się do oceny ${q_(i)} zawsze, bez względu na tekst.`]];
      case 'krok': return ['numer obrotu', `krok = ${L.krok[0]}`, [`Obrót ${L.krok[0] + 1}, najwyżej ${OBR}. {strona0|Liczymy od zera}.`]];
      case 'T': return ['długość tekstu', `T = ${T}`, [`Kropka na start i ${ile(T - 1, 'token', 'tokeny', 'tokenów')} po niej.`]];
      case 'tekst': case 'tk': { const v = L.po[i]; return [i === 0 ? 'kropka na start' : i === T ? 'właśnie wylosowany' : 'napisany wcześniej', `tekst[${i}] = ${v}`, [`Token ${q_(v)}. ${i === T ? 'W następnym obrocie wejdzie do średniej.' : `Program widzi go, jak wszystkie inne. Jego punkt: {@pE:${v}|${pt(S.E[v])}}.`}`]]; }
      case 'token': return this.komorka('tk', [T - 1]);
      case 'Et': return [`miejsce ${i} w tekście, ${q_(O[i])}`, `E[tekst][${i}, ${j}] = ${fx(L.Et[i][j], 4)}`, [`Przepisana z tabeli: {@E:${O[i]},${j}|E[${O[i]}, ${j}]}.`]];
      case 'sumaE': return ['w środku .mean', fx(L.sumaE[i], 4), [`Kolumna ${i} dodana z góry na dół: ${L.Et.map((r, k) => c('Et', `${k},${i}`, r[i])).join(' + ')} ${row(L.sumaE[i])}`]];
      case 'x': return [`średnia, liczba ${i}`, `x[${i}] ${row(L.x[i])}`, [`${c('sumaE', i, L.sumaE[i])} ÷ {@T:0|${T}} ${row(L.x[i])}`, `Położenie średniej ${pol[i]}.`]];
      case 'px': return ['średnia tekstu', `x: ${pt(L.x)}`, [`Środek ciężkości ${ile(T, 'tokenu', 'tokenów', 'tokenów')}: {@x:0|${fx(L.x[0])}} w prawo, {@x:1|${fx(L.x[1])}} w górę. Kolor pod nim mówi, jaka jest szansa na ${q_(this.nast())}.`]];
      case 'pX': return [`średnia po ${ile(i + 1, 'tokenie', 'tokenach', 'tokenach')}`, pt(L.X[i]), [`Wiersz ${i} macierzy {X}, czyli po ${bezK(O.slice(0, i + 1))}.`]];
      case 'J': return [`wiersz ${i}, kolumna ${j}`, String(L.J[i][j]), [j <= i ? `Token ${q_(O[j])} stoi na miejscu ${j}, czyli nie dalej niż ${i}, więc wolno go wziąć.` : `Token ${q_(O[j])} stoi na miejscu ${j}, dalej niż ${i}. Przewidując po miejscu ${i}, nie wolno go jeszcze znać.`]];
      case 'sw': return [`suma wiersza ${i}`, String(L.sw[i]), [`${ile(i + 1, 'jedynka', 'jedynki', 'jedynek')} w tym wierszu.`]];
      case 'A': return [`wiersz ${i}, kolumna ${j}`, `A[${i}, ${j}] ${row(L.A[i][j])}`, [j <= i ? `{@J:${i},${j}|1} ÷ {@sw:${i}|${i + 1}} ${row(L.A[i][j])}` : `{@J:${i},${j}|0} ÷ {@sw:${i}|${i + 1}} = 0`, j <= i ? `Tyle ze słowa ${q_(O[j])} wchodzi do średniej po miejscu ${i}.` : `Słowo ${q_(O[j])} stoi dalej, więc nic z niego nie bierzemy.`]];
      case 'X': return [`średnia po miejscu ${i}, liczba ${j}`, `X[${i}, ${j}] = ${fx(L.X[i][j], 4)}`, [`${O.slice(0, i + 1).map((_, k) => `${c('A', `${i},${k}`, L.A[i][k])} × ${c('Et', `${k},${j}`, L.Et[k][j])}`).join(' + ')} ${row(L.X[i][j])}`, i < T - 1 ? 'Dalsze tokeny mają w tym wierszu zero, więc ich nie wypisujemy.' : `To samo co {@x:${j}|x[${j}]} w zapisie ze średnią.`]];
      case 'Z': return [`po miejscu ${i}, następca ${q_(j)}`, `Z[${i}, ${j}] = ${fx(L.Z[i][j], 4)}`, [`${c('X', `${i},0`, L.X[i][0])} × ${c('WT', `0,${j}`, S.W[j][0])} + ${c('X', `${i},1`, L.X[i][1])} × ${c('WT', `1,${j}`, S.W[j][1])} + ${c('b', j, S.b[j])} ${row(L.Z[i][j])}`]];
      case 'PP': return [`po ${bezK(O.slice(0, i + 1))}`, `${q_(j)}: ${pc(L.PP[i][j])}`, [`Softmax z wiersza ${i} macierzy {Z}. Ocena to {@Z:${i},${j}|${fx(L.Z[i][j], 4)}}.`, i < T - 1 ? `W tekście stoi tu dalej ${q_(O[i + 1])}.` : 'To ostatni wiersz, z niego losujemy nowy token.']];
      case 'm': return [`W @ x dla ${q_(i)}`, fx(L.m[i], 4), [`${[0, 1].map(k => `${c('W', `${i},${k}`, S.W[i][k])} × ${c('x', k, L.x[k])}`).join(' + ')} ${row(L.m[i])}`]];
      case 'z': return [`ocena dla ${q_(i)}`, `${S.wer ? `Z[-1, ${i}]` : `z[${i}]`} = ${fx(L.z[i], 4)}`, [`${c('m', i, L.m[i])} + ${c('b', i, S.b[i])} ${row(L.z[i])}`]];
      case 'ex': return ['w środku softmax', fx(L.ex[i], 4), [`e do potęgi ${c('z', i, L.z[i])} ${row(L.ex[i])}`]];
      case 'suma': return ['w środku softmax', fx(L.suma[0], 4), [`${L.ex.map((v, k) => c('ex', k, v)).join(' + ')} ${row(L.suma[0])}`]];
      case 'p': return [`prawdopodobieństwo ${q_(i)}`, `p[${i}] ${row(L.p[i])}`, [`${c('ex', i, L.ex[i])} ÷ ${c('suma', 0, L.suma[0])} ${row(L.p[i])}`, `Na pasku ten odcinek ma długość ${pc(L.p[i])} całości.`]];
      case 'los': return ['liczba przypadkowa', `los = ${fx(S.los)}`, ['Zmień ją suwakiem, a zobaczysz, w czyj odcinek trafi.']];
      case 'nowy': return ['wylosowany token', `nowy = ${L.nowy[0]}`, [`Los ${c('los', 0, S.los)} trafił w odcinek tokenu ${q_(L.nowy[0])}, który ma szansę {@p:${L.nowy[0]}|${pc(L.p[L.nowy[0]])}}.`]];
      case 'wq': return [`punkt ${q_(this.wybrany())}`, `${pol[i]}: ${fx(S.E[this.wybrany()][i])}`, [`Suwak przesuwa punkt ${q_(this.wybrany())}, czyli zmienia {@E:${this.wybrany()},${i}|E[${this.wybrany()}, ${i}]}, a przez to także średnią.`]];
      case 'szansa': return ['policzone dokładnie', pc(L.szansa[0]), ['Dla każdego z czterech zdań mnożymy prawdopodobieństwa kolejnych tokenów, zaczynając od kropki, a cztery wyniki dodajemy.']];
      case 'roz': { const t = (i ? dolicz4 : dolicz)(j), v = pS(S, t)[i ? 5 : 3]; return [`${ile(j, 'raz', 'razy', 'razy')} „bardzo”`, pc(v), [`Szansa na ${i ? '„kość”' : '„mleko”'}. ${i ? '„Pies”' : '„Kot”'} to jeden z ${t.length} tokenów, więc ma w średniej udział 1/${t.length}, czyli ${pc(1 / t.length)}.`]]; }
      case 'ub': return [`średni błąd po rundzie ${S.n}`, r3(poR(S.n).blad, 4), [`Błędy ${PRZYK.length} przykładów dodane i podzielone przez ${PRZYK.length}. Błąd jednego to minus logarytm prawdopodobieństwa, jakie dostał prawdziwy następny token.`]];
      case 'us': return [`szansa na poprawne zdanie po rundzie ${S.n}`, pc(poR(S.n).sz), ['Szansa, że od kropki na starcie do końcowej kropki wyjdzie jedno z czterech zdań z nauki.']];
      case 'uE': return [`punkt po rundzie ${S.n}`, `${SL[i]}: ${pt(poR(S.n).E[i])}`, [`Zaczynał w ${pt(E0[i])}, a skończył w ${pt(poR(RUND).E[i])}. Linia to jego droga.`]];
      default: return this.komorkaU(n, i, j);
    }
  },
  przyklad: [[0, 1, 2], 3],                                  // „kot lubi” z kropką na start, dalej „mleko”
  komorkaU(n, i, j) {                                        // liczby przykładowej poprawki, w równaniach nauki
    const M = poR(S.n), [o, cel] = this.przyklad, u = poprawkaS(M, o, cel), f = v => nw(v, 4);
    switch (n) {
      case 'np': return [`prawdopodobieństwo ${q_(i)} po ${bezK(o)}`, fx(u.p[i], 4), [`Tyle program daje po rundzie ${S.n}.`]];
      case 'nt': return ['prawidłowa odpowiedź', i === cel ? '1' : '0', [i === cel ? `Jedynka przy ${q_(cel)}, bo tak jest w zdaniu.` : `Zero przy ${q_(i)}, bo w zdaniu stoi dalej ${q_(cel)}.`]];
      case 'nd': return [`dz dla ${q_(i)}`, fx(u.dz[i], 4), [`{@np:${i}|${f(u.p[i])}} − {@nt:${i}|${+(i === cel)}} ${row(u.dz[i])}`]];
      case 'nW': return [`waga po rundzie ${S.n}`, fx(M.W[i][j], 4), [`Następca ${q_(i)}, waga ${j}.`]];
      case 'nx': return [`x[${i}]`, fx(u.x[i], 4), [`Średnia trzech embeddingów po rundzie ${S.n}: ${o.map(t => `{@ne:${t},${i}|${f(M.E[t][i])}}`).join(' + ')}, wszystko podzielone przez 3.`]];
      case 'ng': return [`dx[${i}]`, fx(u.dx[i], 4), [`Siedem iloczynów {ndzM|dz} i kolumny ${i} wag, dodanych razem.`]];
      case 'nw': return [`dW[${i}, ${j}]`, fx(u.dz[i] * u.x[j], 4), [`{@nd:${i}|${f(u.dz[i])}} × {@nx:${j}|${f(u.x[j])}} ${row(u.dz[i] * u.x[j])}`]];
      case 'ne': return [`${q_(i)} po rundzie ${S.n}`, fx(M.E[i][j], 4), [`E[${i}, ${j}] przed tą poprawką.`]];
      case 'nn': return [`${q_(i)} po poprawce`, fx(M.E[i][j] - KROK * u.dx[j] / 3, 4), [`{@ne:${i},${j}|${f(M.E[i][j])}} − 0,05 × {@ng:${j}|${f(u.dx[j])}} ÷ 3 ${row(M.E[i][j] - KROK * u.dx[j] / 3)}`]];
    }
  },
  rachunek() {
    const l = KR.l, i = S.i, c = (t, q, v) => `{@${t}:${q}|${nw(v)}}`, O = L.tekst, T = O.length, r = Math.min(i, T - 1), lista = `[${O.map((v, k) => `{@tk:${k}|${v}}`).join(', ')}]`;
    if (l === 'slownik') return `{@sl:${i}|"${SL[i]}"} ma numer ${i} i leży w punkcie {@pE:${i}|${pt(S.E[i])}}`;
    if (l === 'E') return [...new Set(O)].map(t => `${q_(t)} {@pE:${t}|${pt(S.E[t])}}`).join(', ');
    if (l === 'W') return `następca ${q_(i)}: wagi {@W:${i},0|${fx(S.W[i][0])}} i {@W:${i},1|${fx(S.W[i][1])}}`;
    if (l === 'b') return `następca ${q_(i)}: na start {@b:${i}|${fx(S.b[i])}}`;
    if (l === 'tekst') return 'tekst = [{@tk:0|0}], sama kropka';
    if (l === 'petla') return `krok = {@krok:0|${L.krok[0]}}, obrót ${L.krok[0] + 1} z najwyżej ${OBR}, tekst: ${lista}`;
    if (l === 'x') return KR.e === 1 ? `E[${lista}] to ${ile(T, 'wiersz', 'wiersze', 'wierszy')}: ${slowa_(O)}` : [0, 1].map(k => `x[${k}] = (${L.Et.map((q, a) => c('Et', `${a},${k}`, q[k])).join(' + ')}) ÷ {@T:0|${T}} ${rowK(`@x:${k}`, L.x[k])}`).join('<br>');
    if (l === 'z') return KR.e === 1 ? `${q_(i)}: ${[0, 1].map(k => `${c('W', `${i},${k}`, S.W[i][k])} × ${c('x', k, L.x[k])}`).join(' + ')} ${rowK(`@m:${i}`, L.m[i])}` : `${q_(i)}: ${c('m', i, L.m[i])} + ${c('b', i, S.b[i])} ${rowK(`@z:${i}`, L.z[i])}`;
    if (l === 'T') return `len(${lista}) = {@T:0|${T}}`;
    if (l === 'A1') return `wiersz ${r}, po ${q_(O[r])}: wolno wziąć {@sw:${r}|${ile(r + 1, 'token', 'tokeny', 'tokenów')}}, ${slowa_(O.slice(0, r + 1))}`;
    if (l === 'A2') return `wiersz ${r}: {@J:${r},0|1} ÷ {@sw:${r}|${r + 1}} ${rowK(`@A:${r},0`, L.A[r][0])} dla każdego tokenu, który już stoi`;
    if (l === 'X') return [0, 1].map(k => `X[${r}, ${k}] = ${O.slice(0, r + 1).map((_, a) => `${c('A', `${r},${a}`, L.A[r][a])} × ${c('Et', `${a},${k}`, L.Et[a][k])}`).join(' + ')} ${rowK(`@X:${r},${k}`, L.X[r][k])}`).join('<br>');
    if (l === 'Z') { const j = L.nowy[0]; return `Z[${r}, ${j}], czyli ${q_(j)} po ${bezK(O.slice(0, r + 1))}: ${[0, 1].map(k => `${c('X', `${r},${k}`, L.X[r][k])} × ${c('WT', `${k},${j}`, S.W[j][k])}`).join(' + ')} + ${c('b', j, S.b[j])} ${rowK(`@Z:${r},${j}`, L.Z[r][j])}`; }
    if (l === 'p') return `${q_(i)}: ${c('ex', i, L.ex[i])} ÷ ${c('suma', 0, L.suma[0])} ${rowK(`@p:${i}`, L.p[i])}`;
    if (l === 'dodaj') return `tekst = [${L.po.map((v, k) => `{@tk:${k}|${v}}`).join(', ')}]`;
    if (l === 'stop') return `{@nowy:0|${L.nowy[0]}} == 0? ${L.nowy[0] ? 'Nie, pętla idzie dalej' : 'Tak, koniec zdania'}`;
    if (l === 'druk') return `{wyj|${L.po.slice(1).map(t => SL[t]).join(' ')}}`;
    return `po ${bezK(O)}, przy losie {@los:0|${fx(S.los)}}, stoi ${q_(L.nowy[0])}, prawdopodobieństwo {@p:${L.nowy[0]}|${pc(L.p[L.nowy[0]])}}`;
  },

  // ---------- rysunki ----------
  nast: () => (['W', 'b', 'z', 'p', 'nowy'].includes(KR.l) ? S.i : L.nowy[0]),
  wybrany: () => (S.tekst.includes(S.q) ? S.q : S.tekst.at(-1)),
  rysuj() {
    const l = KR.l, stan = [l, KR.e, S.tekst, S.los, S.wer] + '';
    if (stan !== this.stan) S.i = l === 'slownik' ? L.token[0] : this.wierszem() ? S.tekst.length - 1 : L.nowy[0];
    this.stan = stan; this.kolor = null;
    this.rysTekst(); this.rysPasek(); $('#tytul-pasek').textContent = `Co po ${bezK(S.tekst)}: los trafia w „${SL[L.nowy[0]]}”`;
    this.rysRzedy(); this.rysRoz(); this.rysPorownanie(); this.rysZapisy(); this.rysWzory(); this.rysUczenie();
    const [tytul, rys] = l === 'slownik' ? ['Słownik: numer i słowo', this.rysSlownik()] : l === 'E' ? ['Tabela embeddingów, zaznaczone tokeny z tekstu', this.rysE()] : l === 'W' || l === 'b' ? ['Warstwa: dwie wagi i przesunięcie na następcę', this.rysW()] : l === 'tekst' || l === 'T' || l === 'dodaj' ? ['Tekst rośnie, program widzi go w całości', this.rysCaly()]
      : l === 'x' ? [KR.e === 1 ? 'Każdy token tekstu wybiera swój wiersz' : 'Średnia: w dół każdej kolumny', this.rysX()] : l === 'z' ? ['Dwie liczby wchodzą, siedem ocen wychodzi', this.rysWarstwaS()] : l === 'A1' || l === 'A2' ? [l === 'A1' ? 'Jedynki: na które słowa wolno patrzeć' : 'Udziały: każdy wiersz daje razem 1', this.rysA()] : l === 'X' ? ['Wiersz A wybiera, z czego zrobić średnią', this.rysAE()] : l === 'Z' ? ['Ta sama warstwa dla każdego wiersza X', this.rysZ()]
      : l === 'p' ? ['softmax', this.rysKol([['z', S.wer ? 'Z[−1]' : 'z'], ['exp', 'softmax', 50], ['ex', 'exp(z)'], ['÷ suma', '@suma:0', 84], ['p']])] : l === 'nowy' ? ['Losowanie', this.rysKol([['p'], ['multinomial', 'multi', 112], ['nowy']])] : ['Jeden obrót pętli', this.rysPetla()];
    $('#tytul-rys').textContent = tytul; $('#rys').innerHTML = rys; $('#gr-wniosek').innerHTML = zn(this.granice());
    const K = $('#kod'), akt = K.querySelectorAll('.akt');                  // kod przewija się tylko we własnym oknie
    if (akt.length && l !== this.przewiniete) { const a = akt[0].offsetTop - K.offsetTop, b = akt[akt.length - 1].offsetTop - K.offsetTop + 23; if (a < K.scrollTop + 40 || b > K.scrollTop + K.clientHeight - 60) K.scrollTop = a - Math.max(40, (K.clientHeight - (b - a)) / 3); }
    this.przewiniete = l;
  },
  slad() { const j = this.nast(); if (this.kolor !== j) { this.kolor = j; this.rysPlansza(j); } },
  gotoweZdanie: () => L.nowy[0] === 0 || L.krok[0] >= OBR - 1,
  rysTekst() {
    const D = S.tekst.length; $('#tekst').innerHTML = L.po.map((v, i) => `<span class="klocek w ${i === D ? 'nowy' : 'teraz'}" tabindex="0" data-w="@tk:${i}">${esc(SL[v])}<small>${v}</small></span>`).join('');
    $('#nastepny').textContent = this.gotoweZdanie() ? 'Nowe zdanie' : 'Następny token'; $('#dokonca').disabled = this.gotoweZdanie();
    document.querySelectorAll('[data-wersja]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.wersja === S.wer));
    const t = S.tekst.slice(1) + ''; $('#start').innerHTML = `<span>Ustaw tekst:</span>${this.poczatki.map((p, i) => `<button type="button" class="jasny" data-start="${i}" aria-pressed="${p + '' === t}">${p.length ? p.map(v => SL[v]).join(' ') : 'pusty'}</button>`).join('')}`;
    $('#miejsca').innerHTML = `<span>Suwaki dla:</span>${[...new Set(S.tekst)].map(v => `<button type="button" class="jasny" data-tok="${v}" aria-pressed="${v === this.wybrany()}">${v ? esc(SL[v]) : 'kropka'}</button>`).join('')}`;
    const p = $('#los input'); if (p) { p.value = S.los; $('#los output').textContent = fx(S.los); }
  },
  poczatki: [[], [1, 2], [4, 2], [1, 6, 2], [1, 6, 6, 2], [4, 6, 6, 2]],
  cieplo(j, N = 60) {                                        // szansa na następcę j, gdy średnia wypadnie w danym punkcie
    const k = [j, S.W, S.b] + '', m = (this.ciepla ??= new Map()); if (m.has(k)) return m.get(k); if (m.size > 60) m.clear();
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) d.data.set([226, 84, 74, Math.round(soft(ocenyS([-ZP + (i + .5) * 2 * ZP / N, ZP - (y + .5) * 2 * ZP / N], S.W, S.b))[j] * 165)], (y * N + i) * 4);
    g.putImageData(d, 0, 0); m.set(k, c.toDataURL()); return m.get(k);
  },
  rysPlansza(j) {
    const q = v => v.toFixed(1), [a, b] = [q(uX(L.x[0])), q(uY(L.x[1]))], zaj = S.E.flatMap(e => [[uX(e[0]), uY(e[1])], [uX(e[0]), uY(e[1]) - 14]]).concat(L.X.map(r => [uX(r[0]), uY(r[1])])),
      [nx, ny] = [[13, -8], [13, 16], [-21, -8], [-21, 16], [-4, -15], [-4, 25]].map(([p, r]) => [+a + p, +b + r]).filter(([p, r]) => p > 4 && p < BP - 12 && r > 14 && r < BP - 4).map(p => [Math.min(...zaj.map(t => Math.hypot(t[0] - p[0] - 4, t[1] - p[1] + 5))), p]).sort((p, r) => r[0] - p[0])[0][1];      // napis „x” tam, gdzie najdalej do innych punktów
    $('#tytul-plansza').textContent = `Dalej „${SL[j]}”, zależnie od średniej x`;
    $('#plansza').innerHTML = this.plansza(w('heat', `<rect width="${BP}" height="${BP}" fill="transparent"/><image href="${this.cieplo(j)}" width="${BP}" height="${BP}" preserveAspectRatio="none"/>`) + this.osieP()
      + L.Et.map((e, i) => w(`@ud:${i}`, `<path class="traf" fill="none" d="M${q(uX(e[0]))} ${q(uY(e[1]))}L${a} ${b}"/><path class="nitka" d="M${q(uX(e[0]))} ${q(uY(e[1]))}L${a} ${b}"/>`)).join('') + [...new Set(L.tekst)].map(t => `<circle class="wOknie" cx="${q(uX(S.E[t][0]))}" cy="${q(uY(S.E[t][1]))}" r="10"/>`).join('')
      + (S.wer ? w('droga', `<path class="droga" d="M${L.X.map(r => `${q(uX(r[0]))} ${q(uY(r[1]))}`).join('L')}"/>`) + L.X.slice(0, -1).map((r, i) => w(`@pX:${i}`, `<circle cx="${q(uX(r[0]))}" cy="${q(uY(r[1]))}" r="4.5"/>`, 'dawne')).join('') : '')
      + this.punkty(S.E, 'pE', -1, [0, 4, 5]) + w('@px:0', `<path d="M${a} ${b - 9}l9 9l-9 9l-9 -9z"/>` + txt(nx, ny, 'x'), 'sred'), 'Tokeny jako punkty i ich średnia');
  },
  pole: (k, x, y, kw, v, mx, cyfr = 2) => w(k, `<rect x="${x}" y="${y}" width="${kw}" height="${KH}" class="kom" style="fill:color-mix(in srgb, var(${v < 0 ? '--neg' : '--pos'}) ${zao(v, 3) ? Math.round(Math.sqrt(Math.abs(v) / mx) * 46) : 0}%, var(--bg))"/>${txt(x + kw / 2, y + KH / 2 + 5, fx(v, cyfr), 'cyf')}`),
  get wys() { return S.tekst.length > 6 ? 28 : KH; },                       // wiersze tekstu, przy długim niższe
  miejscaT: (X, Y, kh) => L.tekst.map((v, i) => w(`@tk:${i}`, txt(X, Y + (i + .5) * kh + 5, SL[v], 'os', 'text-anchor="end"'))).join(''),
  rysCaly() {
    const T = KR.l === 'tekst' ? [0] : L.po, kw = Math.min(74, 740 / T.length), D = KR.l === 'tekst' ? 1 : S.tekst.length, Y = 40; let t = w('tekst', txt(20, 18, 'tekst', 'tyt'));
    const klamra = (ileT, y, nap, kl) => w('calosc', `<path class="klamra ${kl}" d="M23 ${y - 8}V${y}H${20 + ileT * kw - 3}V${y - 8}"/>` + txt(Math.max(20 + ileT * kw / 2, 22), y + 17, nap, 'os', ileT * kw < 200 ? '' : 'text-anchor="middle"'));
    T.forEach((v, i) => { const x = 20 + i * kw; t += w(`@tk:${i}`, `<rect class="kom ${i === D ? 'przer' : ''}" x="${x}" y="${Y}" width="${kw}" height="44" style="fill:var(--bg)"/>${txt(x + kw / 2, Y + 19, SL[v], kw < 60 ? 'osm' : 'cyf', 'text-anchor="middle"')}${txt(x + kw / 2, Y + 37, v, 'os', 'text-anchor="middle"')}`); });
    t += `<rect class="ramkaT" x="20" y="${Y - 2}" width="${D * kw}" height="48"/>` + klamra(D, 100, KR.l === 'T' ? `T = ${D}` : 'widzi teraz', '') + (KR.l === 'dodaj' ? klamra(D + 1, 138, 'zobaczy w następnym obrocie', 'lekka') : '');
    return svg(780, 166, t, 'Cały tekst jest wejściem programu');
  },
  rysE() {
    const X = 260, Y = 44, kw = 66; let t = tyt(X, 16, 'E') + this.slowa(X - 8, Y) + [0, 1].map(j => w('@d:E,1', txt(X + (j + .5) * kw, Y - 8, j ? 'w górę' : 'w prawo', 'os', 'text-anchor="middle"'))).join('') + tens({ n: 'E', M: S.E, x: X, y: Y, kw });
    [...new Set(L.tekst)].forEach(v => { const q = L.tekst.filter(u => u === v).length; t += `<rect class="ramkaT" x="${X - 2}" y="${Y + v * KH - 1}" width="${2 * kw + 4}" height="${KH + 2}"/>` + w(`@pE:${v}`, txt(X + 2 * kw + 14, Y + (v + .5) * KH + 5, `w tekście ${razy(q)}`, 'os')); });
    return svg(700, Y + 7 * KH + 8, t, 'Tabela embeddingów');
  },
  rysW() {
    const X = 250, Y = 40, kw = 66, B = X + 2 * kw + 70; let t = tyt(X - 8, 16, 'W', null, 'text-anchor="end"') + [0, 1].map(k => w(`@x:${k}`, txt(X + (k + .5) * kw, Y - 10, `razy x[${k}]`, 'osm', 'text-anchor="middle"'))).join('') + this.slowa(X - 8, Y, 'neu') + tens({ n: 'W', M: S.W, x: X, y: Y, kw }) + owal(B - 52, Y + 3.5 * KH, 34, '+', 'plus') + tyt(B + kw / 2, Y - 12, 'b', null, 'text-anchor="middle"') + tens({ n: 'b', M: kol(S.b), x: B, y: Y, os: 'p', kw });
    for (const l of ['W', 'b']) for (let i = 0; i < 7; i++) t += `<rect class="kolw" data-wiersz="${i}" data-war="${l}" x="${(l === 'W' ? X : B) - 2}" y="${Y + i * KH - 1}" width="${(l === 'W' ? 2 : 1) * kw + 4}" height="${KH + 2}"/>`;
    return svg(700, Y + 7 * KH + 8, t, 'Wagi i przesunięcia warstwy');
  },
  rysX() {
    const T = L.tekst.length, kh = this.wys, kw = 76, X = 330, Y = 34, K = Y + T * kh, Ys = K + 42, Yx = Ys + KH + 46, mx = Math.max(...L.Et.flat().map(Math.abs), .01), e = KR.e; let t = tyt(X + kw, 18, 'Et', 'E[tekst]', 'text-anchor="middle"');
    t += L.tekst.map((v, i) => { const y = Y + (i + .5) * kh; return w(`@tk:${i}`, `<rect class="kom" x="150" y="${y - kh / 2}" width="96" height="${kh}" style="fill:var(--bg)"/>${txt(198, y + 5, `${v}  ${SL[v]}`, 'cyf')}`) + strz(`M250 ${y}H${X - 4}`, 'lekka') + (i ? '' : w('E', txt(287, y - 6, 'z tabeli', 'osm', 'text-anchor="middle"'))); }).join('') + tens({ n: 'Et', M: L.Et, x: X, y: Y, kw, kh });
    const pusty = y => [0, 1].map(k => `<rect class="pusta" x="${X + k * kw}" y="${y}" width="${kw}" height="${KH}"/>`).join('');
    t += [0, 1].map(k => strz(`M${X + (k + .5) * kw} ${K + 3}V${Ys - 4}`) + strz(`M${X + (k + .5) * kw} ${Ys + KH + 3}V${Yx - 4}`)).join('') + (e === 2 ? [0, 1].map(k => this.pole(`@sumaE:${k}`, X + k * kw, Ys, kw, L.sumaE[k], mx * T) + this.pole(`@x:${k}`, X + k * kw, Yx, kw, L.x[k], mx)).join('') : pusty(Ys) + pusty(Yx));
    t += w('sumaR', txt(X - 10, Ys + 22, 'suma', 'os', 'text-anchor="end"')) + owal(X + 2 * kw + 20, K + 22, 86, 'dodaj', 'mean', e === 2 ? 'akt' : '') + owal(X + 2 * kw + 20, Ys + KH + 23, 86, `÷ ${T}`, 'przezT', e === 2 ? 'akt' : '') + tyt(X - 10, Yx + 22, 'x', null, 'text-anchor="end"');
    return svg(780, Yx + KH + 10, t, 'Embeddingi tekstu dodane i podzielone przez ich liczbę');
  },
  rysWarstwaS() {
    const kw = 62, X = 130, Y = 96, sr = Y + 3.5 * KH, e = KR.e, xr = X + 2 * kw; let t = tyt(X - 8, 32, 'x', null, 'text-anchor="end"') + tens({ n: 'x', M: [L.x], x: X, y: 10, os: 'r', kw }) + [0, 1].map(i => strz(`M${X + (i + .5) * kw} 46V${Y - 3}`, 'lekka')).join('') + tyt(X - 8, Y - 10, 'W', null, 'text-anchor="end"') + this.slowa(X - 8, Y, 'neu') + tens({ n: 'W', M: S.W, x: X, y: Y, kw });
    const kolu = (n, x, pokaz, nap) => tyt(x + kw / 2, Y - 10, n, nap, 'text-anchor="middle"') + tens({ n, M: kol(L[n]), x, y: Y, os: 'p', kw, jest: () => pokaz }), a = xr + 92, b = a + kw + 74, z = b + kw + 40;
    t += strz(`M${xr + 3} ${sr}H${xr + 22}`) + strz(`M${xr + 66} ${sr}H${a - 3}`) + kolu('m', a, true, 'W @ x') + kolu('b', b, true) + strz(`M${b + kw + 3} ${sr}H${z - 3}`) + kolu('z', z, e === 2) + `<rect id="pasmo" data-y="${Y}" x="${X - 3}" width="${(e === 2 ? z : a) + kw - X + 6}" height="${KH}"/>` + owal(xr + 24, sr, 40, '@', 'malpa', e === 1 ? 'akt' : '') + owal(a + kw + 20, sr, 34, '+', 'plus', e === 2 ? 'akt' : '');
    return svg(Math.max(720, z + kw + 10), Y + 7 * KH + 12, t, 'Średnia razy wagi, plus przesunięcie');
  },
  kolT: (X, Y, kw) => L.tekst.map((v, j) => w(`@tk:${j}`, txt(X + (j + .5) * kw, Y, SL[v], kw < 50 ? 'osm' : 'os', 'text-anchor="middle"'))).join(''),
  rysA() {
    const T = L.tekst.length, kw = T > 7 ? 46 : 60, X = 150, Y = 62, jed = KR.l === 'A1', n = jed ? 'J' : 'A', xr = X + T * kw; let t = tyt(X, 18, n, 'A') + this.kolT(X, Y - 9, kw) + this.miejscaT(X - 8, Y, KH) + tens({ n, M: L[n], x: X, y: Y, kw });
    if (jed) t += tyt(xr + 92, Y - 9, 'sw', 'suma', 'text-anchor="middle"') + tens({ n: 'sw', M: kol(L.sw), x: xr + 66, y: Y, os: 'p', kw: 52 });
    return svg(Math.max(720, xr + 150), Y + T * KH + 10, t + `<rect id="pasmo" data-y="${Y}" x="${X - 3}" width="${T * kw + (jed ? 124 : 6)}" height="${KH}"/>`, 'Macierz udziałów');
  },
  rysAE() {
    const T = L.tekst.length, kw = T > 7 ? 46 : 54, X = 70, Y = 62, sr = Y + T * KH / 2, a = X + T * kw, e = a + 128, x = e + 176, k2 = 58; let t = tyt(X, 18, 'A') + this.kolT(X, Y - 9, kw) + this.miejscaT(X - 8, Y, KH) + tens({ n: 'A', M: L.A, x: X, y: Y, kw });
    t += tyt(e, 18, 'Et', 'E[tekst]') + this.miejscaT(e - 8, Y, KH) + tens({ n: 'Et', M: L.Et, x: e, y: Y, kw: k2 }) + strz(`M${e + 2 * k2 + 4} ${sr}H${x - 4}`) + tyt(x, 18, 'X') + tens({ n: 'X', M: L.X, x, y: Y, kw: k2 }) + owal(a + 12, sr, 40, '@', 'malpaA', 'akt');
    return svg(Math.max(720, x + 2 * k2 + 24), Y + T * KH + 10, t + `<rect id="pasmo" data-y="${Y}" x="${X - 3}" width="${T * kw + 6}" height="${KH}"/>` + L.tekst.map((_, i) => `<rect class="kolw" data-wiersz="${i}" data-war="X" x="${x - 3}" y="${Y + i * KH}" width="${2 * k2 + 6}" height="${KH}"/>`).join(''), 'Macierz udziałów razy embeddingi tekstu');
  },
  rysZ() {
    const T = L.tekst.length, kw = 62, X = 96, Xz = X + 2 * kw + 70, Yw = 46, Yb = Yw + 2 * KH + 22, Y = Yb + KH + 34; let t = tyt(X + 2 * kw + 62, Yw + 22, 'WT', 'W.T', 'text-anchor="end"') + SL.map((s, j) => w(`@sl:${j}`, txt(Xz + (j + .5) * kw, Yw - 9, s, 'os', 'text-anchor="middle"'))).join('') + tens({ n: 'WT', M: L.WT, x: Xz, y: Yw, kw });
    t += tyt(Xz - 30, Yb + 22, 'b', null, 'text-anchor="end"') + w('plusZ', txt(Xz - 14, Yb + 23, '+', '', 'text-anchor="middle"')) + tens({ n: 'b', M: [S.b], x: Xz, y: Yb, os: 'r', kw }) + tyt(X, Y - 10, 'X') + this.miejscaT(X - 8, Y, KH) + tens({ n: 'X', M: L.X, x: X, y: Y, kw }) + owal(X + 2 * kw + 14, Y + T * KH / 2, 40, '@', 'malpaX', 'akt') + tyt(Xz, Y - 10, 'Z') + tens({ n: 'Z', M: L.Z, x: Xz, y: Y, kw, cyfr: 1 });
    return svg(Xz + 7 * kw + 10, Y + T * KH + 10, t + `<rect id="pasmo" data-y="${Y}" x="${X - 3}" width="${Xz + 7 * kw - X + 6}" height="${KH}"/>`, 'Średnie razy obrócone wagi, plus przesunięcia');
  },
  rysPetla() {
    const T = L.tekst.length, kh = Math.min(KH, 270 / T), Y = 34, sr = Y + 3.5 * KH + 14, D = Math.max(sr + 3.5 * KH, sr + T * kh / 2); let x = 8, t = '';
    const pole = (n, kw, cyfr = 2, kh_ = KH, nap) => { const M = L[n], y = sr - M.length * kh_ / 2; t += tyt(x + kw / 2, y - 10, n, nap, 'text-anchor="middle"') + tens({ n, M: kol(M), x, y, os: 'p', kw, kh: kh_, cyfr }); x += kw; }, dz = (nap, kl, sz) => { t += strz(`M${x} ${sr}H${x + 14}`) + owal(x + 14, sr, sz, nap, kl) + strz(`M${x + 14 + sz} ${sr}H${x + 28 + sz}`); x += 28 + sz; };
    pole('tekst', 54, 2, kh); if (S.wer) dz('A @ E', 'malpaA', 66); else dz('średnia', 'mean', 74); pole('x', 56, 2, KH, S.wer ? 'X[−1]' : 'x'); dz('W, b', 'warstwa', 56); x += 60; t += this.slowa(x - 6, sr - 3.5 * KH);
    pole('z', 58, 2, KH, S.wer ? 'Z[−1]' : 'z'); dz('softmax', 'softmax', 74); pole('p', 60, 3); dz('losuj', 'multi', 60); const nx = x; pole('nowy', 54);
    t += strz(`M${nx + 27} ${sr + KH / 2 + 3}V${D + 26}H35V${sr + T * kh / 2 + 4}`) + w('petlaR', txt(400, D + 20, 'dopisz do tekstu i powtórz', 'os', 'text-anchor="middle"'));
    return svg(792, D + 36, t, 'Jeden obrót pętli: tekst, średnia embeddingów, warstwa, oceny, prawdopodobieństwa, nowy token');
  },
  rysRzedy() {
    const T = L.tekst.length, X = 330, Y = 34, kw = 66; let t = SL.map((s, j) => w(`@sl:${j}`, txt(X + (j + .5) * kw, Y - 10, s, 'os', 'text-anchor="middle"'))).join('');
    L.tekst.forEach((v, i) => { const n = L.tekst.slice(1, i + 1).map(q => SL[q]).join(' ') || '(początek)'; t += w(`@tk:${i}`, txt(X - 12, Y + (i + .5) * KH + 5, n.length > 40 ? '… ' + n.slice(-38) : n, 'os', 'text-anchor="end"')); });
    t += tens({ n: 'PP', M: L.PP, x: X, y: Y, kw }) + L.tekst.slice(1).map((v, i) => `<rect class="ramkaT" x="${X + v * kw + 1}" y="${Y + i * KH + 1}" width="${kw - 2}" height="${KH - 2}"/>`).join('');
    $('#rzedy').innerHTML = svg(X + 7 * kw + 10, Y + T * KH + 8, t, 'Prawdopodobieństwa następnego tokenu po każdym słowie');
    $('#rz-wniosek').innerHTML = zn(`Ramka pokazuje, co naprawdę stoi dalej. W nauce każda ramka to jeden przykład, więc zdanie o pięciu tokenach daje ich pięć za jednym mnożeniem. Tak uczy się duże modele. Gdyby {A} nie miała zer nad przekątną, program widziałby słowo, które ma zgadnąć, i nie musiałby się niczego uczyć.`);
  },
  rysRoz() {
    const k = [S.E, S.W, S.b] + ''; if (k === this.rozK) return; this.rozK = k;
    const A = 56, B = 690, G = 24, D = 230, N = 20, xx = n => A + 14 + n / N * (B - A - 28), yy = v => D - v * (D - G), P = [0, 1].map(s => Array.from({ length: N + 1 }, (_, n) => pS(S, (s ? dolicz4 : dolicz)(n))[s ? 5 : 3]));
    let t = w('rozOs', `<path class="siatka" d="M${A} ${G - 6}V${D}H${B}"/>` + [0, .5, 1].map(v => txt(A - 8, yy(v) + 4, pc(v), 'os', 'text-anchor="end"')).join('') + [0, 5, 10, 15, 20].map(n => txt(xx(n), D + 18, n, 'os', 'text-anchor="middle"')).join('') + txt((A + B) / 2, D + 38, 'ile razy „bardzo” między zwierzęciem a „lubi”', 'os', 'text-anchor="middle"'));
    P.forEach((r, s) => { t += `<path class="seria${s}" d="M${r.map((v, n) => `${xx(n).toFixed(1)} ${yy(v).toFixed(1)}`).join('L')}"/>` + r.map((v, n) => w(`@roz:${s},${n}`, `<circle cx="${xx(n).toFixed(1)}" cy="${yy(v).toFixed(1)}" r="4.5"/>`, `kr${s}`)).join(''); });
    t += [0, 1].map(s => w(`roz${s}`, `<circle cx="${B + 18}" cy="${60 + s * 28}" r="5"/>` + txt(B + 30, 65 + s * 28, s ? 'pies → kość' : 'kot → mleko', 'os'), `kr${s}`)).join('');
    $('#roz').innerHTML = svg(840, 278, t, 'Szansa na właściwe słowo zależnie od liczby słów bardzo');
    const g = P.map(r => r.findIndex(v => v < .5)), kiedy = g.map((n, s) => `${s ? '„kość” po „pies”' : '„mleko” po „kot”'} ${n < 0 ? 'nie spada poniżej połowy' : `spada poniżej połowy przy ${n}`}`);
    const przy6 = pS(S, [6]), gora = przy6.indexOf(Math.max(...przy6));
    $('#roz-wniosek').innerHTML = zn(`Szansa na ${kiedy[0]}, a na ${kiedy[1]}. Im więcej słów „bardzo”, tym bliżej ich punktu leży średnia, a tam program najchętniej pisze ${q_(gora)}, bez względu na to, kto jest w zdaniu. Przy 20 zwierzę to już tylko 1/23 średniej. Człowiek po „lubi” od razu szuka, kto lubi, a resztę pomija. Do tego każdy token musiałby mieć własny, dobrany do zdania udział w średniej, a nie zawsze 1/T.`);
  },

  // ---------- inne zapisy ----------
  zapisy: [
    ['Średnia x', 'Trzecia wersja to ostatni wiersz macierzy A, wzięty osobno.', [
      [`{E}{wierszeT|[}{tekst}{wierszeT|]}{mean|.mean}{nawias|(}{dimS|dim}{rownaP|=}{dimW|0}{nawias|)}`, ['Et', 'x'], 'Zapis z programu.'],
      [`{E}{wierszeT|[}{tekst}{wierszeT|]}{sum|.sum}{nawias|(}{dimS|dim}{rownaP|=}{dimW|0}{nawias|)} {dzielL|/} {len}{nawias|(}{tekst}{nawias|)}`, ['Et', 'x'], 'To samo w dwóch ruchach: dodaj wiersze, podziel przez ich liczbę.'],
      [`{torch}{kropka|.}{full}{nawias|(}{krotka|(}{len}{nawias|(}{tekst}{nawias|)},{krotka|)}, {jedenD|1} {dzielL|/} {len}{nawias|(}{tekst}{nawias|)}{nawias|)} {malpaL|@} {E}{wierszeT|[}{tekst}{wierszeT|]}`, ['aw', 'Et', 'x'], 'Wektor równych udziałów razy macierz embeddingów.']]],
    ['Oceny z', 'Trzecia wersja: każde słowo ocenia następców samo, a potem uśredniamy oceny. Wychodzi to samo, bo warstwa tylko mnoży i dodaje.', [
      ['{W} {malpa|@} {x} {plus|+} {b}', ['W', 'x', 'z'], 'Zapis z programu.'],
      ['{x} {malpaL|@} {W}{transp|.T} {plus|+} {b}', ['x', 'WT', 'z'], 'Wektor z lewej, więc macierz trzeba obrócić.'],
      [`{nawiasG|(}{E}{wierszeT|[}{tekst}{wierszeT|]} {malpaG|@} {W}{transp|.T} {plusZ|+} {b}{nawiasG|)}{mean|.mean}{nawias|(}{dimS|dim}{rownaP|=}{dimW|0}{nawias|)}`, ['Et', 'WT', 'Z', 'z'], 'Głosowanie: siedem ocen od każdego tokenu, a na końcu ich średnia.']]],
    ['Wszystkie średnie X', 'Trzy sposoby na średnią po każdym słowie.', [
      [`{A} {malpaA|@} {E}{wierszeT|[}{tekst}{wierszeT|]}`, ['A', 'Et', 'X'], 'Zapis z programu z macierzą.'],
      [`{E}{wierszeT|[}{tekst}{wierszeT|]}{cumsum|.cumsum}{nawias|(}{dimS|dim}{rownaP|=}{dimW|0}{nawias|)} {dziel1|/} {torch}{kropka|.}{arange}{nawias|(}{jedenA|1}, {len}{nawias|(}{tekst}{nawias|)} {plusJ|+} {jedenA|1}{nawias|)}{wKol|[:, None]}`, ['Et', 'T1', 'X'], 'Suma narastająco, a każdy wiersz dzielony przez swój numer.'],
      [`{torch}{kropka|.}{stack}{nawias|(}{listaE|[}{E}{wierszeT|[}{tekst}{wycinek|[:}{iR|i} {plusJ|+} {jedenA|1}{wycinek|]}{wierszeT|]}{mean|.mean}{nawias|(}{dimS|dim}{rownaP|=}{dimW|0}{nawias|)} {pForO|for} {iR|i} {pForO|in} {range}{nawias|(}{len}{nawias|(}{tekst}{nawias|)}{nawias|)}{listaE|]}{nawias|)}`, ['x', 'X'], 'Pętla: osobna średnia dla każdego miejsca. Wynik ten sam, ale macierz liczy wszystko naraz.']]],
  ],
  rysZapisy() {
    if (this.zapT === S.tekst.length) return; this.zapT = S.tekst.length;
    $('#zapisy').innerHTML = '<h2>Inne zapisy tego samego</h2>' + this.zapisy.map(([t, o, w_]) => `<h3>${esc(t)}</h3><p class="tekst">${esc(o)}</p><div class="przewin"><table class="wzory"><tr><th>Kod</th><th>Kształty po drodze</th><th>Co się dzieje</th></tr>${w_.map(([a, b, c]) => `<tr><td class="k">${zn(a)}</td><td class="k">${zn(b.slice(0, -1).map(ks).join(', ') + ' {strzK|→} ' + ks(b.at(-1)))}</td><td>${esc(c)}</td></tr>`).join('')}</table></div>`).join('');
  },

  // ---------- równania ----------
  rysWzory() {
    const J = mw('jM', mi('j')), K = mw('kM', mi('k')), I = mw('iM', mi('i')), R = mw('rownaM', mo('=')), OK = mw('okolo', mo('≈')), PL = mw('plusM', mo('+')), n = (k, v, cy = 3) => mw(k, mn(fx(v, cy))), ln = (k, v, cy = 2) => mw(k, mn(nw(v, cy))), wek = q => mw(q + 'M', mWek(q)), PR = mw('razyM', mo('·')), T = S.tekst.length, j = L.nowy[0], od = '<mspace width="0.2em"/>', tL = '{torch}{kropka|.}';
    const el = (a, ind) => `<msub><mrow>${mi(a)}</mrow><mrow>${ind}</mrow></msub>`, wier = (q, cy = 2) => mMac([L[q].map((v, i) => n(`@${q}:${i}`, v, cy))]), macM = (q, cy = 2) => mMac(L[q].map((r, a) => r.map((v, b) => n(`@${q}:${a},${b}`, v, cy)))), exp = t => `<msup>${mw('eM', mi('e'))}${t}</msup>`, WT = mw('WTM', `<msup>${mWek('W')}<mo>⊤</mo></msup>`), Et = mw('EtM', `<msub><mrow>${mWek('E')}</mrow><mrow><mi>tekst</mi></mrow></msub>`), et = mw('eiM', `<msub><mrow>${mWek('e')}</mrow><mrow>${mi('i')}</mrow></msub>`), Tm = mw('TM', mi('T')), ulT = `<mfrac>${mw('jedenM', mn(1))}${Tm}</mfrac>`;
    const r = (a, c, k) => `<tr><td>${math(a, 1)}<div class="k podR">${zn(k)}</div></td><td><div>${math(c, 1)}</div></td></tr>`, dokl = Math.abs(L.z[j] - zao(L.z[j], 3)) < 1e-9;
    let t = r(wek('x') + R + ulT + `<munderover>${mw('sigma', mo('∑'))}<mrow>${I}${R}${mw('zeroS', mn(0))}</mrow>${mw('koniecT', '<mrow>' + mi('T') + mo('−') + mn(1) + '</mrow>')}</munderover>` + et, wek('x') + R + `<mfrac>${mw('jedenM', mn(1))}${mw('@T:0', mn(T))}</mfrac><mrow><mo>(</mo>${L.Et.map((q, a) => mMac([q.map((v, b) => n(`@Et:${a},${b}`, v))])).join(PL)}<mo>)</mo></mrow>` + OK + wier('x'), `${this.kodX}{mean|.mean}{nawias|(}{dimS|dim}{rownaP|=}{dimW|0}{nawias|)}`);
    t += r(wek('z') + R + wek('x') + od + WT + PL + wek('b'), wek('z') + OK + wier('x') + macM('WT') + PL + wier('b'), '{x} {malpaL|@} {W}{transp|.T} {plus|+} {b}');
    t += r(mw('zj', el('z', J)) + R + `<munderover>${mw('sigma', mo('∑'))}<mrow>${K}${R}${mw('zeroS', mn(0))}</mrow>${mw('jedenK', mn(1))}</munderover>` + mw('Wjk', el('W', mi('j') + mo(',') + mi('k'))) + mw('xk', el('x', mi('k'))) + PL + mw('bj', el('b', J)), mw('@z:' + j, el('z', mn(j))) + OK + L.x.map((v, k) => ln(`@W:${j},${k}`, S.W[j][k]) + PR + ln(`@x:${k}`, v)).join(PL) + PL + ln('@b:' + j, S.b[j]) + (dokl ? R : OK) + n('@z:' + j, L.z[j]), '{W}{wiersz|[}{jP|j}{wiersz|]} {malpaW|@} {x} {plus|+} {b}{indeks|[}{jP|j}{indeks|]}');
    t += r(mw('pj', el('p', J)) + R + `<mfrac>${exp(mw('zj', el('z', J)))}<mrow><munder>${mw('sigma', mo('∑'))}<mrow>${K}</mrow></munder>${exp(mw('zk', el('z', K)))}</mrow></mfrac>`, mw('@p:' + j, el('p', mn(j))) + OK + `<mfrac>${n('@ex:' + j, L.ex[j])}${n('@suma:0', L.suma[0])}</mfrac>` + OK + n('@p:' + j, L.p[j]), `${tL}{softmax}{nawias|(}{z}, {dim}{rownaP|=}{dim0|0}{nawias|)}`);
    t += '<tr class="grupa"><th colspan="2">To samo macierzą, po każdym słowie</th></tr>';
    t += r(mw('Aij', el('A', mi('i') + mo(',') + mi('j'))) + R + `<mrow>${mw('klamraM', '<mo stretchy="true">{\u2009</mo>')}<mtable columnalign="left">${[[`<mfrac>${mw('jedenM', mn(1))}<mrow>${I}${PL}${mw('jedenM', mn(1))}</mrow></mfrac>`, mw('gdyT', '<mtext>gdy\u00a0</mtext>' + mi('j') + mo('≤') + mi('i'))], [mw('zeroA', mn(0)), mw('gdyN', '<mtext>gdy\u00a0</mtext>' + mi('j') + mo('>') + mi('i'))]].map(q => `<mtr><mtd>${q[0]}</mtd><mtd>${q[1]}</mtd></mtr>`).join('')}</mtable></mrow>`, mw('AM', mWek('A')) + OK + macM('A'), '{A} {dziel|/} {A}{sum|.sum}{nawias|(}{dimS|dim}{rownaP|=}{dim1|1}, {keepdim}{rownaP|=}{prawda|True}{nawias|)}');
    t += r(mw('XM', mWek('X')) + R + mw('AM', mWek('A')) + od + Et, mw('XM', mWek('X')) + OK + macM('A') + macM('Et') + OK + macM('X'), `{A} {malpaA|@} ${this.kodX}`);
    t += r(mw('ZM', mWek('Z')) + R + mw('XM', mWek('X')) + od + WT + PL + wek('b'), mw('ZM', mWek('Z')) + OK + macM('Z', 1), '{X} {malpaX|@} {W}{transp|.T} {plusZ|+} {b}');
    $('#wzory').innerHTML = `<h2>Zapis matematyczny</h2><p class="tekst">Wektory są wierszami, a numery liczą się od zera, jak w kodzie. ${math(et)} to embedding tokenu na miejscu i w tekście, a ${math(Tm)} to długość tekstu.</p><div class="przewin"><table class="wzory szer"><tr class="naglowek"><th>Równanie, a pod nim kod</th><th>Z obecnymi liczbami</th></tr>${t}</table></div>`;
  },

  // ---------- nauka ----------
  uczKod: (() => {
    const T = '{torch}{kropka|.}', zd = i => `{zdN${i}|"${ZDANIA[i]}"}`;
    return [`{zdania} {rowna|=} {listaS|[}${zd(0)}, ${zd(1)},`, `          ${zd(2)}, ${zd(3)}{listaS|]}`, '',
      `${T}{seed|manual_seed}{nawias|(}{ziarno|${ZIARNO}}{nawias|)}`, `{E} {rowna|=} ${T}{randn}{nawias|(}{siedem|7}, {dwaS|2}{nawias|)}`, `{W} {rowna|=} ${T}{zeros}{nawias|(}{siedem|7}, {dwaS|2}{nawias|)}`, `{b} {rowna|=} ${T}{zeros}{nawias|(}{siedem|7}{nawias|)}`, '',
      `{pFor|for} {runda} {pFor|in} {range}{nawias|(}{sRund|${RUND}}{nawias|)}{pFor|:}`, '    {pFor|for} {zdanie} {pFor|in} {zdania}{pFor|:}', '        {numeryZ|numery} {rowna|=} {listaT|[}{zeroT|0}{listaT|]} {plusL|+} {listaN|[}{slownik}{kropkaL|.}{index}{nawias|(}{sPetli|s}{nawias|)} {pForG|for} {sPetli|s} {pForG|in} {zdanie}{split|.split()}{listaN|]}',
      '        {pFor|for} {iU|i} {pFor|in} {range}{nawias|(}{jedenI|1}, {len}{nawias|(}{numeryZ|numery}{nawias|)}{nawias|)}{pFor|:}', '            {tokenyU|tokeny}, {celU|cel} {rowna|=} {numeryZ|numery}{wycinek|[:}{iU|i}{wycinek|]}, {numeryZ|numery}{indeks|[}{iU|i}{indeks|]}',
      '            {xU|x} {rowna|=} {E}{wierszeU|[}{tokenyU|tokeny}{wierszeU|]}{mean|.mean}{nawias|(}{dimS|dim}{rownaP|=}{dimW|0}{nawias|)}', `            {pU|p} {rowna|=} ${T}{softmax}{nawias|(}{W} {malpa|@} {xU|x} {plus|+} {b}, {dim}{rownaP|=}{dim0|0}{nawias|)}`,
      `            {dzU|dz} {rowna|=} {pU|p} {minusT|-} ${T}{eye}{nawias|(}{siedem|7}{nawias|)}{wierszE|[}{celU|cel}{wierszE|]}`, '            {dxU|dx} {rowna|=} {dzU|dz} {malpaL|@} {W}', `            {W} {rowna|=} {W} {minusG|-} {lr|${KROK}} {razyL|*} ${T}{outer}{nawias|(}{dzU|dz}, {xU|x}{nawias|)}`, `            {b} {rowna|=} {b} {minusG|-} {lr|${KROK}} {razyL|*} {dzU|dz}`,
      '            {pFor|for} {tU|t} {pFor|in} {tokenyU|tokeny}{pFor|:}', `                {E}{wierszZ|[}{tU|t}{wierszZ|]} {rowna|=} {E}{wiersz|[}{tU|t}{wiersz|]} {minusG|-} {lr|${KROK}} {razyL|*} {dxU|dx} {przezI|/} {iU|i}`];
  })(),
  rysUczenie() {
    const o = poR(S.n); $('#runda').value = S.n; $('#ucz-runda').innerHTML = `${h('runda', 'po rundzie')} <b>${S.n}</b>, średni błąd: ${h('@ub:0', fx(o.blad, 3))}, poprawne zdania: ${h('@us:0', pc(o.sz))}`;
    if (this.uczN === S.n) return; this.uczN = S.n;
    const kr = TOR.slice(0, S.n / CO + 1).filter((_, i) => i % 3 === 0 || i === S.n / CO);
    $('#ucz-plansza').innerHTML = this.plansza(this.osieP() + SL.map((_, i) => w(`@uE:${i}`, `<path class="slad" d="M${kr.map(q => `${uX(q.E[i][0]).toFixed(1)} ${uY(q.E[i][1]).toFixed(1)}`).join('L')}"/>`)).join('') + this.punkty(o.E, 'uE', -1, [0, 4, 5]), 'Droga tokenów w czasie nauki');
    const A = 44, B = 420, G = 30, D = 190, mx = TOR[0].blad, xx = i => A + i / RUND * (B - A), yy = v => D - v / mx * (D - G);
    $('#ucz-blad').innerHTML = svg(430, 214, w('ukrzywa', txt(8, 16, 'średni błąd', 'os') + `<path class="siatka" d="M${A} ${G - 6}V${D}H${B}"/>` + txt(A - 6, G + 5, fx(mx), 'osm', 'text-anchor="end"') + txt(A - 6, D + 4, '0', 'osm', 'text-anchor="end"') + [0, 1000, 2000, 3000].map(v => txt(v === RUND ? B - 6 : xx(v), D + 16, v, 'osm', 'text-anchor="middle"')).join('') + `<path class="wek cienka" d="M${TOR.map((q, i) => `${xx(i * CO).toFixed(1)} ${yy(q.blad).toFixed(1)}`).join('L')}"/>`)
      + w('minimum', `<path class="minim" d="M${A} ${yy(NAJS)}H${B}"/>` + txt(B, yy(NAJS) + 17, `najmniej, ile się da: ${fx(NAJS, 3)}`, 'os', 'text-anchor="end"')) + w('@ub:0', `<circle class="pkt" cx="${xx(S.n)}" cy="${yy(o.blad)}" r="6"/>`), 'Średni błąd po kolejnych rundach');
    const [ok, cel] = this.przyklad, u = poprawkaS(o, ok, cel), M = mw('minusM', mo('−')), R = mw('rownaM', mo('=')), OK = mw('okolo', mo('≈')), LE = mw('strzM', mo('←')), LR = mw('lrM', mn(fx(KROK))), dz = mw('ndzM', mWek('dz')), dx = mw('ndxM', mWek('dx')), W = mw('WM', mWek('W')), x = mw('xM', mWek('x')), dzT = mw('dzTM', `<msup>${mWek('dz')}<mo>⊤</mo></msup>`), od = '<mspace width="0.2em"/>', T3 = mw('trzyM', mn(3));
    const n = (k, v) => mw(k, mn(fx(v, 3))), wi = (k, v) => mMac([v.map((a, i) => n(`@${k}:${i}`, a))]), r = (a, c, k) => `<tr><td>${math(a, 1)}<div class="k podR">${zn(k)}</div></td><td><div>${math(c, 1)}</div></td></tr>`, code = i => this.uczKod[i].trim(), Eq = t => mw(`Eok${t}`, `<msub><mrow>${mWek('E')}</mrow><mrow><mi>${esc(t ? SL[t] : 'kropka')}</mi></mrow></msub>`), wE = (k, t, v) => mMac([v.map((a, i) => n(`@${k}:${t},${i}`, a))]);
    $('#ucz-wzory').innerHTML = `<table class="wzory szer"><tr class="naglowek"><th>Poprawka: po ${esc(bezK(ok))} stoi ${esc(q_(cel))}</th><th>Z liczbami po rundzie ${S.n}</th></tr>${r(dz + R + mw('pM', mWek('p')) + M + mw('tM', mWek('t')), dz + OK + wi('np', u.p) + M + wi('nt', SL.map((_, i) => +(i === cel))), code(15))}${r(dx + R + dz + od + W, dx + OK + wi('nd', u.dz) + mMac(o.W.map((q, a) => q.map((v, b) => n(`@nW:${a},${b}`, v)))) + OK + wi('ng', u.dx), code(16))}${r(W + LE + W + M + LR + dzT + x, dzT + x + OK + mMac(u.dz.map((v, i) => [n('@nd:' + i, v)])) + wi('nx', u.x) + OK + mMac(u.dz.map((v, i) => u.x.map((y, k) => n(`@nw:${i},${k}`, v * y)))), code(17))}${r(mw('bM', mWek('b')) + LE + mw('bM', mWek('b')) + M + LR + dz, LR + dz + OK + LR + wi('nd', u.dz), code(18))}${ok.map(t => r(Eq(t) + LE + Eq(t) + M + LR + `<mfrac>${dx}${T3}</mfrac>`, Eq(t) + LE + wE('ne', t, o.E[t]) + M + LR + `<mfrac>${wi('ng', u.dx)}${T3}</mfrac>` + OK + wE('nn', t, o.E[t].map((v, k) => v - KROK * u.dx[k] / 3)), code(20))).join('')}</table>`;
    $('#ucz-wniosek').innerHTML = zn(`Po ${RUND} rundach błąd to ${fx(poR(RUND).blad, 3)} przy granicy {minimum|${fx(NAJS, 3)}}. Nauka trwa trzy razy dłużej niż w części 7, bo średnia miesza słowa i trudniej je rozdzielić. Na górze strony są te liczby zaokrąglone do jednego miejsca. Poniżej jedna poprawka: gradient {dxU|dx} jest jeden, a tokeny są trzy, więc każdy dostaje po równo, {przezI|jedną trzecią}.`);
  },
  granice: () => {
    const a = pS(S, [0, 1, 2]), j = a.indexOf(Math.max(...a));
    return `Szansa na poprawne zdanie to {@szansa:0|${pc(L.szansa[0])}} i nic już nie ogranicza długości tekstu. Średnia ma jednak dwie wady. Po pierwsze, gubi kolejność: „kot lubi” i „lubi kot” dają ten sam punkt x, więc po obu program odpowiada tak samo, najczęściej ${q_(j)}, ${pc(a[j])}. Po drugie, każde słowo ma ten sam udział, ważne i nieważne. Obie da się naprawić bez zmiany kształtów. Kolejność dopisuje się do embeddingów, a w macierzy {A} zamiast równych ułamków stawia się liczby policzone z samych słów. To drugie nazywa się uwagą i jest sercem dużych modeli językowych.`;
  },

  // ---------- okno czy średnia ----------
  rysPorownanie() {
    const k = [S.E, S.W, S.b] + ''; if (k === this.porK) return; this.porK = k;
    const f = p => `mleko ${pc(p[3], 0)}, kość ${pc(p[5], 0)}`;
    $('#por-tabela').innerHTML = `<table><tr><th>Program</th><th>Kształt W</th><th>Liczb razem</th><th>Ile słów widzi</th><th>Poprawne zdania</th></tr><tr><td>okno na 3 słowa, część 7</td><td>[7, 6]</td><td>63</td><td>3</td><td><b>${pc(szansaS(pOkno3), 0)}</b></td></tr><tr><td>średnia</td><td>[7, 2]</td><td>35</td><td>wszystkie</td><td><b>${pc(L.szansa[0], 0)}</b></td></tr></table>`;
    $('#por-okna').innerHTML = `<table><tr><th>Tekst</th><th>Okno na 3 słowa</th><th>Średnia</th></tr>${[[1, 2], [1, 6, 2], [1, 6, 6, 2], [4, 6, 6, 2], [1, 6, 6, 6, 2], [4, 6, 6, 6, 2]].map(t => `<tr><td>${esc(slowa_(t))}</td><td>${f(pOkno3([0, ...t]))}</td><td>${f(pS(S, [0, ...t]))}</td></tr>`).join('')}</table>`;
  },
  zdanie(f) { const t = [0]; for (let k = 0; k < OBR; k++) { const los = Math.random(), n = narast(f(t)).filter((v, j) => j < 6 && v < los).length; t.push(n); if (!n) break; } return t.slice(1).map(v => SL[v]).join(' '); },
  losujZdania() {
    $('#por-zdania').innerHTML = [['Okno na 3 słowa', pOkno3], ['Średnia', t => pS(S, t)]].map(([n, f]) => { const z = Array.from({ length: 10 }, () => this.zdanie(f)), d = z.map(v => ZDANIA.includes(v)); return `<div><h3>${n}, dobrych ${d.filter(Boolean).length} z 10</h3><ul class="zdania">${z.map((v, i) => `<li class="${d[i] ? '' : 'nie'}">${d[i] ? '✓' : '✗'} ${esc(v)}</li>`).join('')}</ul></div>`; }).join('');
  },

  proby: [
    ['„kot bardzo bardzo lubi”', s => { s.tekst = [0, 1, 6, 6, 2]; }, () => `Takiego zdania nie było w nauce, a okno na trzy słowa nie widziało w nim kota. Średnia go widzi: „mleko” ${pc(L.p[3])}, „kość” ${pc(L.p[5])}.`],
    ['Odwrotnie: „lubi kot”', s => { s.tekst = [0, 2, 1]; }, () => `Ten sam punkt x co przy „kot lubi”, więc i ta sama odpowiedź: „mleko” ${pc(L.p[3])}. Średnia nie wie, które słowo było pierwsze.`],
    ['Pomieszaj słowa', s => { const t = s.tekst.length > 2 ? s.tekst.slice(1) : [1, 6, 2]; let u; do u = [...t].map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]); while (new Set(t).size > 1 && u + '' === t + ''); s.tekst = [0, ...u]; }, () => `Słowa stoją teraz tak: ${bezK(S.tekst)}. Punkt x ani drgnął, bo suma nie zależy od kolejności. Kliknij jeszcze raz, żeby pomieszać ponownie.`, 1],
    ['Sześć razy „bardzo”', s => { s.tekst = dolicz(6); }, () => `„Kot” to teraz tylko jeden z dziewięciu tokenów. Szansa na „mleko” spadła do ${pc(L.p[3])}, a „kość” ma ${pc(L.p[5])}. Na płaszczyźnie „bardzo” ściąga średnią do siebie.`],
    ['Kot i pies razem', s => { s.tekst = [0, 1, 4, 2]; }, () => { const o = L.p.map((v, j) => [v, j]).sort((a, b) => b[0] - a[0]); return `Oba zwierzęta ciągną średnią w różne strony. Program daje teraz ${q_(o[0][1])} ${pc(o[0][0])} i ${q_(o[1][1])} ${pc(o[1][0])}. Takiego zdania w nauce nie było, więc to tylko efekt tego, gdzie wypadł środek.`; }],
    ['Przed nauką', s => { s.E = E0.map(r => r.map(v => zao(v, 2))); s.W = SL.map(() => [0, 0]); s.b = SL.map(() => 0); }, () => 'Punkty leżą przypadkowo, a W i b to same zera. Każdy token ma jedną siódmą, obojętnie co stoi w tekście.'],
  ],
  stanyTestu: [{ wer: 1 }, { tekst: [0], los: 0.9, n: 0 }, { tekst: [0], los: 0, n: 10, wer: 1 }, { tekst: [0, 1, 2, 3], los: 0.5, n: 100 }, { tekst: dolicz(6), los: 0.99, wer: 1 }, { tekst: [0, 4, 6, 6, 6, 6, 6, 6, 6, 2], los: 0.6 }, { E: E0, W: SL.map(() => [0, 0]), b: SL.map(() => 0), los: 0.86, wer: 1 }, { tekst: [0, 2, 1], E: SL.map((_, i) => [i * 2 - 7, 7 - i * 2]), los: 0.01 }],
  ustawWersje(v) { const l = KR.l, na = { x: 'X', z: 'Z', X: 'x', Z: 'z', T: 'x', A1: 'x', A2: 'x' }; S.wer = v; const k = this.kroki, i = l ? k.findIndex(q => q.l === l) : S.k && k.length - 1; S.k = i >= 0 ? i : k.findIndex(q => q.l === na[l]); odswiez(); },
  gotowe() {
    for (let i = 0; i < 4; i++) this.opisy[`zdN${i}`] = () => ['napis', `"${ZDANIA[i]}"`, ['Jedno z czterech zdań. Każde kończy się kropką, bo program ma się nauczyć także tego, kiedy skończyć.']];
    for (const t of this.przyklad[0]) this.opisy[`Eok${t}`] = () => ['wiersz macierzy', `E[${t}]`, [`Punkt tokenu ${q_(t)}, jednego z trzech w tym przykładzie.`]];
    Object.assign(this.opisy, {
      full: () => ['funkcja', 'torch.full', ['Tensor o podanym kształcie, w którym każde pole ma tę samą liczbę.']], krotka: () => ['krotka', '( , )', ['Kształt zapisany jako krotka z jedną liczbą. Przecinek po niej mówi, że to krotka, a nie zwykły nawias.']], jedenD: () => ['stała', '1', ['Jedynka podzielona przez liczbę tokenów to udział jednego z nich.']], dzielL: () => ['działanie', '/', ['Dzielenie przez jedną liczbę.']], dziel1: () => ['działanie', '/', [`Każdy wiersz dzielony przez swoją liczbę: ${ks('Et')} przez ${ks('T1')}.`]],
      cumsum: () => ['metoda tensora', '.cumsum', ['Suma narastająca: w każdym wierszu stoi suma wszystkich wierszy do tego miejsca.']], arange: () => ['funkcja', 'torch.arange', [`Kolejne liczby całkowite jako tensor, tutaj od 1 do ${S.tekst.length}. Końca się nie liczy, stąd + 1.`]], jedenA: () => ['stała', '1', ['Jedynka, bo {strona0|liczymy od zera}, a tokenów w wierszu i jest i + 1.']], plusJ: () => ['działanie', '+', ['Zwykłe dodawanie dwóch liczb.']], wKol: () => ['wycinek z nowym wymiarem', '[:, None]', [`Ustawia wektor w kolumnę: zamiast [${S.tekst.length}] jest ${ks('T1')}.`]],
      stack: () => ['funkcja', 'torch.stack', ['Układa wektory z listy jeden pod drugim, w macierz. {catU|torch.cat} z części 7 ustawiał je w jednym rzędzie.']], catU: () => ['funkcja', 'torch.cat', ['Skleja tensory jeden za drugim, bez nowego wymiaru.']], listaE: () => ['lista z pętli', '[ … for … ]', ['Lista średnich, po jednej na każde miejsce w tekście.']], iR: () => ['zmienna pętli', 'i', ['Numer miejsca w tekście, od 0.']], malpaG: () => ['działanie', '@', [`Oceny od każdego tokenu osobno: ${ks('Et')} razy ${ks('WT')} daje ${ks('Z')}.`]],
      malpaL: () => ['działanie', '@', ['Wektor stoi po lewej, przed macierzą, więc liczy się kolumnami: każda kolumna mnoży się parami z wektorem, a iloczyny się dodaje.']], malpaW: () => ['działanie', '@', ['Wektor razy wektor: dwie pary liczb, jedna suma.']], jP: () => ['zmienna', 'j', ['Numer następcy, od 0 do 6.']],
      jM: () => ['indeks', 'j', ['W ocenach: numer następcy, od 0 do 6. W macierzy A: numer kolumny, czyli tokenu, z którego bierzemy.']], kM: () => ['indeks', 'k', ['Numer, po którym biegnie suma.']], iM: () => ['indeks', 'i', ['Numer miejsca w tekście, liczony od zera.']], zeroS: () => ['początek sumy', '0', ['Pierwsza wartość indeksu.']], koniecT: () => ['koniec sumy', 'T − 1', [`Ostatnie miejsce w tekście, teraz ${S.tekst.length - 1}, bo {strona0|liczymy od zera}.`]], jedenK: () => ['koniec sumy', '1', ['Ostatnia wartość k: x ma dwie liczby, o numerach 0 i 1.']], jedenM: () => ['stała', '1', ['Jedynka.']],
      TM: () => ['liczba', 'T', [`Długość tekstu, teraz {@T:0|${S.tekst.length}}.`]], eiM: () => ['wektor wierszowy', 'eᵢ', ['Embedding tokenu, który stoi na miejscu i. W kodzie to E[tekst[i]].']], EtM: () => ['macierz', 'E z indeksem tekst', [`Embeddingi całego tekstu, jeden pod drugim, ${ks('Et')}. W kodzie to {Et|E[tekst]}.`]], AM: () => ['macierz', 'A', [`Udziały, ${ks('A')}. W kodzie to {A}.`]], XM: () => ['macierz', 'X', [`Średnie po każdym słowie, ${ks('X')}. W kodzie to {X}.`]], ZM: () => ['macierz', 'Z', [`Oceny po każdym słowie, ${ks('Z')}. W kodzie to {Z}.`]],
      klamraM: () => ['zapis', 'klamra', ['Dwa przypadki. Bierzemy tę linię, której warunek jest spełniony.']],
      Aij: () => ['jedna liczba z macierzy', 'A[i, j]', ['Ile bierzemy z tokenu j, gdy przewidujemy po miejscu i.']], gdyT: () => ['warunek', 'j ≤ i', ['Token j stoi nie dalej niż miejsce i, więc już go widać.']], gdyN: () => ['warunek', 'j > i', ['Token j stoi dalej, więc nie wolno na niego patrzeć.']], zeroA: () => ['stała', '0', ['Z dalszych słów nie bierzemy nic.']],
      xM: () => ['wektor wierszowy', 'x', ['Średnia embeddingów. W kodzie to {x}.']], zM: () => ['wektor wierszowy', 'z', ['Siedem ocen w jednym wierszu. W kodzie to {z}.']], bM: () => ['wektor wierszowy', 'b', ['Przesunięcia. W kodzie to {b}.']], WM: () => ['macierz', 'W', [`Wagi warstwy, ${ks('W')}. W kodzie to {W}.`]], WTM: () => ['macierz', 'W⊤', [`W z zamienionymi wierszami i kolumnami, ${ks('WT')}.`]],
      razyM: () => ['działanie', '·', ['Zwykłe mnożenie dwóch liczb.']], Wjk: () => ['jedna liczba z macierzy', 'W[j, k]', ['Waga numer k dla następcy numer j.']], xk: () => ['jedna liczba z wektora', 'x[k]', ['Liczba numer k średniej.']], bj: () => ['jedna liczba z wektora', 'b[j]', ['Przesunięcie następcy numer j.']],
      zdania: () => ['lista napisów', 'zdania', ['Cały materiał do nauki: cztery zdania, te same co w częściach 5, 6 i 7.']], zdanie: () => ['zmienna pętli', 'zdanie', ['Po kolei każde z czterech zdań.']], numeryZ: () => ['lista numerów', 'numery', [`Zdanie jako numery, z kropką z przodu. Pierwsze: [${[0, ...ZDN[0]].join(', ')}].`]], plusL: () => ['działanie na listach', '+', ['Skleja dwie listy w jedną.']],
      iU: () => ['zmienna pętli', 'i', ['Miejsce w zdaniu, które program ma odgadnąć. To zarazem liczba tokenów, które stoją przed nim.']], jedenI: () => ['początek zakresu', '1', ['Zaczynamy od miejsca 1, bo na miejscu 0 stoi kropka na start, której nikt nie zgaduje.']], tokenyU: () => ['lista numerów', 'tokeny', ['Wszystko, co stoi przed odgadywanym miejscem: raz jeden token, raz pięć.']], celU: () => ['liczba', 'cel', ['Token, który w zdaniu naprawdę stoi dalej. Prawidłowa odpowiedź.']],
      wierszeU: () => ['wybór wierszy', '[ ]', ['Lista numerów w nawiasie, więc wychodzi po jednym wierszu na numer.']], xU: () => ['wektor', 'x', ['Średnia embeddingów tych tokenów, [2].']], pU: () => ['wektor, prawdopodobieństwa', 'p', ['Co program sądzi teraz o tym, co stoi dalej.']], tU: () => ['zmienna pętli', 't', ['Po kolei każdy numer z listy tokenów.']],
      dzU: () => ['wektor, gradient', 'dz', ['Jak błąd zależy od każdej z siedmiu ocen, [7]. Ten sam wzór co w części 4.']], dxU: () => ['wektor, gradient', 'dx', [`Jak błąd zależy od średniej {x}, ${ks('x')}.`]], przezI: () => ['działanie', '/ i', ['Średnia dzieliła każdy embedding przez liczbę tokenów. Przesunięcie jednego z nich o 1 przesuwa x tylko o 1/i, więc i gradient jest tyle razy mniejszy.']],
      minusT: () => ['działanie', '−', ['Prawdopodobieństwa minus prawidłowa odpowiedź.']], minusG: () => ['działanie', '−', ['Odejmujemy gradient, bo chcemy, żeby błąd malał.']], lr: () => ['stała, wybiera ją człowiek', fx(KROK), ['Wielkość kroku.']], razyL: () => ['działanie', '*', ['Jedna liczba razy cały tensor: mnoży każde pole osobno.']], outer: () => ['funkcja', 'torch.outer', [`Każda liczba pierwszego wektora razy każda liczba drugiego. Z [7] i ${ks('x')} robi ${ks('W')}, czyli kształt {W}.`]],
      wierszZ: () => ['zapis do wiersza', '[ ]', ['Po lewej stronie znaku = nawias mówi, który wiersz podmienić.']], seed: () => ['funkcja', 'torch.manual_seed', ['Ustawia początek losowania, więc za każdym razem wychodzą te same „przypadkowe” liczby.']], ziarno: () => ['stała, wybiera ją człowiek', String(ZIARNO), ['Dowolna liczba całkowita. Ta sama co w części 7, więc punkty zaczynają w tych samych miejscach.']], randn: () => ['funkcja', 'torch.randn', ['Tabela przypadkowych liczb, najczęściej bliskich zera. Punkty muszą zacząć w różnych miejscach.']], dwaS: () => ['stała, wybiera ją człowiek', '2', ['Ile liczb dostaje jeden token.']],
      zeros: () => ['funkcja', 'torch.zeros', ['Tensor z samymi zerami o podanym kształcie. Na starcie każdy następca jest tak samo prawdopodobny.']], runda: () => ['zmienna pętli', 'runda', [`Jedno przejście przez cztery zdania, czyli ${PRZYK.length} przykładów.`]], sRund: () => ['stała', String(RUND), [`Liczba rund. Razem ${RUND} × ${PRZYK.length} = ${RUND * PRZYK.length} poprawek.`]],
      minimum: () => ['granica', fx(NAJS, 3), ['Mniejszego błędu nie da się osiągnąć. Zera nie będzie nigdy, bo zdanie może zacząć się od „kot” albo od „pies”, a dalej może stać „lubi” albo „bardzo”.']], strzM: () => ['przypisanie', '←', ['Policz prawą stronę i wstaw pod nazwę z lewej.']], minusM: () => ['działanie', '−', ['Odejmowanie pole po polu.']], lrM: () => ['stała', fx(KROK), ['Wielkość kroku.']], trzyM: () => ['liczba', '3', ['Tyle tokenów stoi w tym przykładzie: kropka, „kot” i „lubi”. W kodzie to {iU|i}.']],
      pM: () => ['wektor wierszowy', 'p', ['Prawdopodobieństwa po tych tokenach.']], tM: () => ['wektor wierszowy', 't', ['Prawidłowa odpowiedź: jedynka przy właściwym tokenie. W kodzie to torch.eye(7)[cel].']], ndzM: () => ['wektor wierszowy', 'dz', ['Gradient ocen. W kodzie to {dzU|dz}.']], ndxM: () => ['wektor wierszowy', 'dx', ['Gradient średniej. W kodzie to {dxU|dx}.']], dzTM: () => ['kolumna', 'dz⊤', ['Gradient ocen ustawiony w kolumnę. W kodzie robi to {outer|torch.outer}.']],
    });
    $('#los').innerHTML = `${h('los', 'los')} <output></output><input type="range" min="0" max="0.99" step="0.01" aria-label="los">`;
    $('#los input').oninput = e => { S.los = +e.target.value; odswiez(); };
    $('#nastepny').onclick = () => { S.tekst = this.gotoweZdanie() ? [0] : L.po; S.los = losuj(); odswiez(); };
    $('#dokonca').onclick = () => { while (!this.gotoweZdanie()) { S.tekst = L.po; S.los = losuj(); L = this.licz(S); } odswiez(); };
    const od = () => { const { k, n, wer } = S; Object.assign(S, structuredClone(this.start), { k, n, wer }); }, skup = q => $(q)?.focus({ preventScroll: true });
    $('#odnowa').onclick = () => { od(); $('#proba').textContent = ''; odswiez(); };
    $('#wersje').onclick = e => { const b = e.target.closest('[data-wersja]'); if (b && +b.dataset.wersja !== S.wer) this.ustawWersje(+b.dataset.wersja); };
    $('#start').onclick = e => { const b = e.target.closest('[data-start]'); if (!b) return; S.tekst = [0, ...this.poczatki[b.dataset.start]]; odswiez(); skup(`[data-start="${b.dataset.start}"]`); };
    $('#miejsca').onclick = e => { const b = e.target.closest('[data-tok]'); if (!b) return; S.q = +b.dataset.tok; odswiez(); skup(`[data-tok="${S.q}"]`); };
    $('#proby').innerHTML = this.proby.map(([t], i) => `<button type="button" class="jasny" data-proba="${i}">${esc(t)}</button>`).join('');
    $('#proby').onclick = e => { const b = e.target.closest('[data-proba]'); if (!b) return; const [, f, op, zostaw] = this.proby[b.dataset.proba]; if (!zostaw) od(); f(S); odswiez(); $('#proba').textContent = op(); };
    suwaki($('#suwaki'), [0, 1].map(k => [`@wq:${k}`, k ? 'w górę' : 'w prawo', () => S.E[this.wybrany()][k], v => { S.E[this.wybrany()][k] = v; }, -ZP, ZP]));
    const P = $('#plansza'), gdzie = e => { const r = P.querySelector('svg').getBoundingClientRect(), z = v => zao(Math.max(-ZP, Math.min(ZP, v)), 1); return [z((e.clientX - r.left) / r.width * 2 * ZP - ZP), z(ZP - (e.clientY - r.top) / r.height * 2 * ZP)]; };
    P.addEventListener('pointerdown', e => { const [x, y] = gdzie(e), b = S.E.map((q, i) => [Math.hypot(q[0] - x, q[1] - y) - S.tekst.includes(i) * .3, i]).sort((a, c) => a[0] - c[0])[0]; if (b[0] > .9) return; P.ciag = b[1]; if (S.tekst.includes(b[1])) S.q = b[1]; P.setPointerCapture(e.pointerId); e.preventDefault(); });
    P.addEventListener('pointermove', e => { if (P.ciag === undefined) return; e.stopPropagation(); const [x, y] = gdzie(e); if (S.E[P.ciag] + '' === [x, y] + '') return; S.E[P.ciag] = [x, y]; odswiez(); });
    for (const z of ['pointerup', 'pointercancel']) P.addEventListener(z, () => { P.ciag = undefined; });
    $('#por-wstep').innerHTML = zn('Oba programy znają te same cztery zdania i oba widziały „bardzo” najwyżej raz. Różnica wychodzi, gdy zdanie jest dłuższe niż w nauce.');
    $('#rz-wstep').innerHTML = zn('Wiersz to początek tekstu, który stoi na górze strony, kolumna to możliwe następne słowo. Wszystkie wiersze wychodzą z jednego {X|A @ E[tekst]}, a zapis z {mean|.mean} liczył tylko ostatni.');
    $('#roz-wstep').innerHTML = zn('Do zdania „kot … lubi” wstawiamy coraz więcej słów „bardzo”. Każde zabiera kotu kawałek {mean|średniej}.');
    $('#ucz-wstep').innerHTML = zn('Przykład do nauki to teraz cały początek zdania i token, który stoi za nim. Raz jest to jeden token, raz pięć. Przesuwaj {runda|rundy} i patrz, jak „kot” i „pies” odchodzą od siebie i od środka.');
    $('#ucz-kod').innerHTML = this.uczKod.map(zn).join('\n');
    $('#runda').oninput = e => { S.n = +e.target.value; odswiez(); }; $('#losuj10').onclick = () => this.losujZdania(); this.losujZdania();
  },
};
start();

// Część 7: program patrzy na N ostatnich tokenów (2 albo 3). Ich embeddingi skleja torch.cat, a jedna warstwa robi z tego siedem ocen.
// Liczby na górze strony pochodzą z nauki pokazanej niżej (TOR[N]), zaokrąglone do jednego miejsca. E0 to torch.randn(7, 2) po torch.manual_seed(205).
const RUND = 1000, KROK = 0.05, ZIARNO = 205, OBR = 10;
const E0 = [[-1.3739723, -1.1948953], [0.1125555, 0.791656], [-0.5862316, -0.0562079], [-0.5038948, -0.2625324], [0.0675738, 1.3209265], [0.6836169, -0.8017591], [0.175084, 0.2881578]];
const ZDN = ZDANIA.map(z => z.split(' ').map(s => SL.indexOf(s)));
const OKNA = [0, 1, 2, 3].map(N => (N ? ZDN.flatMap(z => { const n = [...Array(N).fill(0), ...z]; return z.map((c, i) => [n.slice(i, i + N), c]); }) : []));      // przykłady do nauki: okno i to, co stoi dalej
const wejscie = (E, o) => o.flatMap(t => E[t]), ocenyO = (x, W, b) => W.map((r, j) => r.reduce((s, v, k) => s + v * x[k], b[j])), pOkna = (M, o) => soft(ocenyO(wejscie(M.E, o), M.W, M.b));
const poprawkaO = (M, o, cel) => { const x = wejscie(M.E, o), p = soft(ocenyO(x, M.W, M.b)), dz = p.map((v, j) => v - (j === cel)); return { x, p, dz, dx: x.map((_, k) => dz.reduce((s, v, j) => s + v * M.W[j][k], 0)) }; };
const bladO = (M, N) => OKNA[N].reduce((s, [o, c]) => s - Math.log(pOkna(M, o)[c]), 0) / OKNA[N].length;
const szansaO = (M, N) => ZDN.reduce((a, z) => { const n = [...Array(N).fill(0), ...z]; return a + z.reduce((q, c, i) => q * pOkna(M, n.slice(i, i + N))[c], 1); }, 0);
const NAJO = OKNA.map(P => P.reduce((s, [o, c]) => { const t = P.filter(q => q[0] + '' === o + ''); return s - Math.log(t.filter(q => q[1] === c).length / t.length); }, 0) / P.length);      // najmniejszy możliwy błąd przy takim oknie
const TOR = [0, 1, 2, 3].map(N => {
  if (!N) return []; const M = { E: E0.map(r => [...r]), W: SL.map(() => Array(2 * N).fill(0)), b: SL.map(() => 0) }, o = [], stan = () => o.push({ ...structuredClone(M), blad: bladO(M, N), sz: szansaO(M, N) }); stan();
  for (let r = 0; r < RUND; r++) {
    for (const [okno, cel] of OKNA[N]) { const { x, dz, dx } = poprawkaO(M, okno, cel); M.W.forEach((w_, j) => { for (let k = 0; k < x.length; k++) w_[k] -= KROK * dz[j] * x[k]; M.b[j] -= KROK * dz[j]; }); okno.forEach((t, q) => { M.E[t][0] -= KROK * dx[2 * q]; M.E[t][1] -= KROK * dx[2 * q + 1]; }); }
    stan();
  }
  return o;
});
const jedno = v => (Array.isArray(v) ? v.map(jedno) : zao(v, 1)), WAGI = TOR.map(t => t.length && { E: jedno(t[RUND].E), W: jedno(t[RUND].W), b: jedno(t[RUND].b) });
const slowa_ = o => `„${o.map(t => SL[t]).join(' ')}”`, pc = (v, n = 1) => `${fx(v * 100, n)}%`, ks = n => `{@ks:${n}|[${CZ.wymiary[n].d.map(x => x[0]).join(', ')}]}`, ileSlow = n => (n === 1 ? 'jedno słowo' : n === 2 ? 'dwa słowa' : 'trzy słowa');

const CZ = {
  ...TEKSTOWE,
  start: { N: 2, tekst: [0, 0, 1, 2], los: 0.37, q: 0, ...structuredClone(WAGI[2]), n: RUND },
  licz(s) {
    const N = s.N, o = s.tekst.slice(-N), l = { N: [N], E: s.E, W: s.W, b: s.b, krok: [s.tekst.length - N], los: [s.los], okno: o, token: [o.at(-1)], x: wejscie(s.E, o) };
    l.m = s.W.map(r => r.reduce((a, v, k) => a + v * l.x[k], 0)); l.z = l.m.map((v, j) => v + s.b[j]); l.ex = l.z.map(Math.exp); l.suma = [l.ex.reduce((a, b) => a + b, 0)]; l.p = l.ex.map(v => v / l.suma[0]);
    l.glos = o.map((_, q) => s.W.map(r => r[2 * q] * l.x[2 * q] + r[2 * q + 1] * l.x[2 * q + 1]));
    const c = narast(l.p); l.nowy = [c.filter((v, j) => j < 6 && v < s.los).length]; l.po = [...s.tekst, l.nowy[0]]; l.WT = l.x.map((_, k) => s.W.map(r => r[k])); l.szansa = [szansaO(s, N)];
    return l;
  },
  get wymiary() {
    const N = S.N, c = (this.wymC ??= {}); if (c[N]) return c[N];
    const s7 = ['Siedem, bo tyle tokenów ma słownik. Po jednej liczbie na każdy token, który może być następny.'], dl = [`${2 * N}, bo okno ma ${N} tokeny, a każdy daje 2 liczby: ${N} × 2 = ${2 * N}.`], nast = ['Siedem wierszy: po jednym na każdy token, który może być następny.'], v = co => ({ co, d: [[7, s7]] });
    return (c[N] = { E: { co: 'Tabela embeddingów.', d: [[7, ['Siedem wierszy: po jednym na każdy token słownika.']], [2, ['Dwie liczby na token, jak w części 6. To wybór człowieka.']]] }, W: { co: 'Wagi warstwy.', d: [[7, nast], [2 * N, [...dl, 'Liczba kolumn musi się zgadzać z długością {x}.']]] }, WT: { co: 'Wagi z zamienionymi wierszami i kolumnami.', d: [[2 * N, dl], [7, ['Siedem kolumn: po jednej na każdy token, który może być następny.']]] },
      Eo: { co: 'Wiersze tabeli E wybrane przez okno.', d: [[N, [`${N} wiersze, po jednym na każde miejsce w oknie.`]], [2, ['Dwie liczby każdego tokenu.']]] }, Wq: { co: 'Wagi jednego miejsca w oknie.', d: [[7, nast], [2, ['Dwie kolumny, bo jeden token ma dwie liczby.']]] }, eq: { co: 'Embedding jednego tokenu z okna.', d: [[2, ['Dwie liczby, jak w części 6.']]] },
      b: v('Przesunięcia.'), x: { co: 'Sklejone embeddingi okna.', d: [[2 * N, dl]] }, m: v('Wynik mnożenia.'), z: v('Oceny następnych tokenów.'), ex: v('Potęgi ocen.'), p: v('Prawdopodobieństwa następnych tokenów.') });
  },
  kod() {
    const T = '{torch}{kropka|.}', l = [], N = S.N; let nr = 0;
    const d = (k = '', n, id) => l.push([++nr, k, n ? kszH(n) : '', id]);
    const mac = (n, M) => { const sz = M[0].map((_, j) => Math.max(...M.map(r => kod(r[j]).length))); M.forEach((r, i) => d(`${i ? ' '.repeat(18) : `{${n}} {rowna|=} ${T}{tensor}{nawias|(}{lista2|[}`}{lista2|[}${r.map((a, j) => ' '.repeat(sz[j] - kod(a).length) + `{@${n}:${i},${j}|${kod(a)}}`).join(', ')}{lista2|]}${i === 6 ? '{lista2|]}{nawias|)}' : ','}  <span class="kom2">{@sl:${i}|# ${SL[i]}}</span>`, i ? '' : n, n)); };
    d('{import|import} {torch}'); d();
    d(`{slownik} {rowna|=} {listaS|[}${SL.map((s, i) => `{@sl:${i}|"${s}"}`).join(', ')}{listaS|]}`, '', 'slownik');
    d(`{N} {rowna|=} {stalaN|${N}}`, '', 'N'); d();
    mac('E', S.E); d(); mac('W', S.W);
    d(`{b} {rowna|=} ${T}{tensor}{nawias|(}{lista|[}${S.b.map((a, i) => `{@b:${i}|${kod(a)}}`).join(', ')}{lista|]}{nawias|)}`, 'b', 'b'); d();
    d('{tekst} {rowna|=} {listaT|[}{zeroT|0}{listaT|]} {razyLi|*} {N}', '', 'tekst'); d();
    d(`{pFor|for} {krok} {pFor|in} {range}{nawias|(}{s10|${OBR}}{nawias|)}{pFor|:}`, '', 'petla');
    d('    {okno} {rowna|=} {tekst}{wycinek|[}{minusN|-N}{wycinek|:]}', '', 'okno');
    d('    {x} {rowna|=} {torch}{kropka|.}{cat}{nawias|(}<b data-k="e">{listaE|[}{E}{wiersz|[}{tOkna|t}{wiersz|]} {pForO|for} {tOkna|t} {pForO|in} {okno}{listaE|]}</b>{nawias|)}', 'x', 'x');
    d('    {z} {rowna|=} <b data-k="m">{W} {malpa|@} {x}</b><b data-k="b"> {plus|+} {b}</b>', 'z', 'z');
    d(`    {p} {rowna|=} ${T}{softmax}{nawias|(}{z}, {dim}{rownaP|=}{dim0|0}{nawias|)}`, 'p', 'p');
    d(`    {nowy} {rowna|=} {int}{nawias|(}${T}{multi|multinomial}{nawias|(}{p}, {jedenL|1}{nawias|)}{nawias|)}`, '', 'nowy');
    d('    {tekst}{append|.append}{nawias|(}{nowy}{nawias|)}', '', 'dodaj');
    d('    {jesli|if} {nowy} {rowne|==} {zeroK|0}{jesli|:}', '', 'stop'); d('        {break}', '', 'stop'); d();
    d('{print}{nawias|(}{spacja|" "}{join|.join}{nawias|(}{slownik}{indeks|[}{tPetli|t}{indeks|]} {pForG|for} {tPetli|t} {pForG|in} {tekst}{wycinek|[}{odN|N}{wycinek|:]}{nawias|)}{nawias|)}', '', 'druk');
    return l;
  },
  warstwaLinii: l => (l === 'z' ? 1 : l),
  sledzone(n) { return ({ slownik: ['sl'], W: ['W'], b: ['b'], z: ['W', 'm', 'b', 'z'], p: ['z', 'ex', 'p'], nowy: ['p'] }[KR.l] ?? []).includes(n); },

  kroki: (() => {
    const o = () => slowa_(L.okno), dwa = () => L.p.map((v, j) => [v, j]).sort((a, b) => b[0] - a[0]).slice(0, 2), pr = j => `{@p:${j}|${pc(L.p[j])}}`;
    return [
      { t: () => 'Program widzi więcej niż jedno słowo', h: () => `W części 6 po „lubi” program zgadywał, bo nie wiedział, kto lubi. Teraz bierze {okno}, czyli ${S.N} ostatnie tokeny, a ich embeddingi skleja w jeden dłuższy wektor {x}. Dalej wszystko jest po staremu. Przyciski „Okno” zmieniają {N} z 2 na 3.` },
      { l: 'slownik', t: () => 'slownik: te same siedem tokenów', h: () => '{tok|Tokeny} i ich numery nie zmieniły się od części 5. Kropka ma numer 0 i będzie tu miała dwa zadania: wypełnia puste miejsca przed zdaniem i kończy zdanie.' },
      { l: 'N', t: () => 'N: ile tokenów widzi program', h: () => `Rozmiar okna wybiera człowiek, jeszcze przed nauką. Gdy zmienisz {N}, macierz {W} musi mieć inną liczbę kolumn, więc całą naukę trzeba zrobić od nowa. Dlatego przełącznik „Okno” podmienia wszystkie liczby w {E}, {W} i {b}.` },
      { l: 'E', t: () => 'E: nadal dwie liczby na token', h: () => `Jedna tabela dla wszystkich miejsc w oknie: „kot” ma ten sam punkt, czy stoi pierwszy, czy ostatni. W części 6 {@pE:1|„kot”} i {@pE:4|„pies”} leżały w jednym miejscu. Teraz się rozeszły, bo program musi wiedzieć, kto lubi mleko, a kto kość.` },
      { l: 'W', t: () => `W: ${2 * S.N} wagi na każdego następcę`.replace('6 wagi', '6 wag'), h: () => `Wiersz to dalej token, który mógłby być następny. Kolumny idą parami: ${L.okno.map((_, q) => `{miejsce${q}|kolumny ${2 * q} i ${2 * q + 1}} czytają ${['pierwszy', 'drugi', 'trzeci'][q]} token okna`).join(', ')}. Każde miejsce ma więc własne wagi.` },
      { l: 'b', t: () => 'b: ocena na start', h: () => `Siedem przesunięć, bez zmian. {E}, {W} i {b} to razem {ileP|${21 + 14 * S.N} liczb}. W części 6 było ich 35.` },
      { l: 'tekst', t: () => 'tekst: zaczynamy od samych kropek', h: () => `Na początku zdania nie ma jeszcze ${S.N} słów, a okno musi być pełne. Wstawiamy więc ${S.N} {zeroT|kropki}. Tak samo zaczynało się każde zdanie w nauce, dlatego program wie, że kropki znaczą „tu zaczyna się zdanie”.` },
      { l: 'petla', t: () => 'Pętla: jeden obrót to jeden nowy token', h: () => `Najwyżej {s10|${OBR}} obrotów, zwykle mniej, bo pętla umie skończyć wcześniej. Teraz oglądasz obrót numer {@krok:0|${L.krok[0]}}${L.krok[0] ? ', więc część zdania już stoi' : ''}.` },
      { l: 'okno', t: () => 'okno: ostatnie tokeny tekstu', h: () => `{wycinek|Wycinek} od miejsca {minusN|-N} do końca, czyli ${S.N} ostatnie numery. Teraz to ${L.okno.map((t, q) => `{@okno:${q}|${t}}`).join(', ')}, czyli ${o()}. Tego, co stoi wcześniej, program nie widzi.` },
      { l: 'x', k: 'e', e: 1, t: () => 'E[t]: osobny embedding dla każdego miejsca', h: () => `Dla każdego tokenu z okna bierzemy z tabeli {E} jego wiersz. Wychodzi lista: ${S.N} wektory po dwie liczby. Warstwa nie umie jeszcze z niej skorzystać, bo potrzebuje jednego wektora.` },
      { l: 'x', k: 'c', e: 2, t: () => 'torch.cat: sklejone jeden za drugim', h: () => `{cat|torch.cat} ustawia wektory w jednym rzędzie i niczego nie liczy. Powstaje {x} o kształcie ${ks('x')}. Miejsce w rzędzie mówi teraz, który to token okna, więc ${slowa_([1, 4])} i ${slowa_([4, 1])} dają różne x.` },
      { l: 'z', k: 'm', e: 1, t: () => 'W @ x: ta sama warstwa, dłuższy wiersz', h: () => `Każdy wiersz {W} spotyka się z całym {x}: ${2 * S.N} pary, ${2 * S.N} iloczyny, jedna suma. Dzięki temu na ocenę wpływają wszystkie tokeny z okna naraz.`.replace('6 pary, 6 iloczyny', '6 par, 6 iloczynów') },
      { l: 'z', k: 'b', e: 2, t: () => '+ b: siedem ocen gotowych', h: () => `Dodajemy przesunięcia i mamy {z}. Od tego miejsca program jest taki sam jak w części 6. Nie widać już, ile tokenów miało okno.` },
      { l: 'p', t: () => 'p: oceny stają się prawdopodobieństwami', h: () => { const [a, b] = dwa(); return `{softmax|Softmax} bez zmian. Po ${o()} najbardziej prawdopodobne są ${q_(a[1])}, ${pr(a[1])}, i ${q_(b[1])}, ${pr(b[1])}.`; } },
      { l: 'nowy', t: () => 'nowy: losowanie', h: () => `{multi|multinomial} losuje numer z podanymi prawdopodobieństwami. Przy {los|losie} {@los:0|${fx(S.los)}} wypada {@nowy:0|${q_(L.nowy[0])}}.` },
      { l: 'dodaj', t: () => 'Nowy token trafia na koniec, okno się przesuwa', h: () => `Tekst rośnie o jeden, a okno ma stały rozmiar. W następnym obrocie zobaczy ${slowa_(L.po.slice(-S.N))}, a {@tk:${S.tekst.length - S.N}|${q_(L.okno[0])}} z niego wypadnie.` },
      { l: 'stop', t: () => 'Kropka kończy zdanie', h: () => `Gdy wypadła kropka, czyli numer {zeroK|0}, {break} przerywa pętlę. Teraz wypadło ${q_(L.nowy[0])}, więc ${L.nowy[0] ? 'pętla idzie dalej' : 'zdanie jest gotowe'}. Duże modele kończą odpowiedź podobnie: mają osobny token, który znaczy „koniec”.` },
      { l: 'druk', t: () => 'Z powrotem na słowa', h: () => `Pomijamy ${S.N} kropki z początku, resztę numerów zamieniamy na słowa ze {slownik|słownika} i łączymy spacjami.` },
      { t: () => 'Teraz Twoja kolej', h: () => 'Ustaw tekst „kot bardzo lubi” i przełączaj okno między 2 a 3. Przy dwóch słowach „kot” jest już poza oknem i program zgaduje. Przy trzech wie, co napisać.' },
    ];
  })(),

  opisy: {
    ...TEKSTOWE.opisy,
    emb: () => ['pojęcie', 'embedding', ['Kilka liczb, które zastępują token. U nas dwie, czyli punkt na płaszczyźnie.']],
    llm: () => ['pojęcie', 'model językowy', ['Program, który dla podanego tekstu daje prawdopodobieństwa następnego tokenu.']],
    N: () => ['liczba, wybiera ją człowiek', 'N', [`Rozmiar okna: tyle ostatnich tokenów widzi program. Teraz {stalaN|${S.N}}.`]], stalaN: () => ['stała', String(S.N), [`Okno na ${ileSlow(S.N)}. Zmień je przyciskami „Okno”.`]],
    E: () => ['macierz, parametr, uczy się', 'E', [`Tabela embeddingów, kształt ${ks('E')}. Wiersz: token. W wierszu dwie liczby, czyli jego punkt. Ta sama tabela służy wszystkim miejscom w oknie.`]],
    W: () => ['macierz, parametr, uczy się', 'W', [`Wagi warstwy, kształt ${ks('W')}. Wiersz: token, który może być następny. Kolumny idą parami, po dwie na każde miejsce w oknie.`]],
    b: () => ['wektor, parametr, uczy się', 'b', ['Przesunięcia, po jednym na każdego następcę. Dodają się zawsze tak samo, bez względu na okno.']],
    miejsce0: () => ['miejsce w oknie', 'kolumny 0 i 1', ['Czytają najstarszy token okna. Trafiają na dwie pierwsze liczby {x}.']], miejsce1: () => ['miejsce w oknie', 'kolumny 2 i 3', ['Czytają drugi token okna. Trafiają na x[2] i x[3].']], miejsce2: () => ['miejsce w oknie', 'kolumny 4 i 5', ['Czytają trzeci token okna, czyli ostatni. Trafiają na x[4] i x[5].']],
    ileP: () => ['liczba parametrów', String(21 + 14 * S.N), [`E: 7 × 2 = 14, W: 7 × ${2 * S.N} = ${14 * S.N}, b: 7. Każde dodatkowe miejsce w oknie to 14 nowych wag.`]],
    tekst: () => ['lista numerów', 'tekst', [`Tokeny napisane do tej pory: [${S.tekst.join(', ')}]. Pierwsze ${S.N} to kropki wstawione na start.`]], zeroT: () => ['numer tokenu', '0', ['Kropka. Wypełnia okno, zanim pojawią się słowa.']], razyLi: () => ['działanie na liście', '*', [`Lista razy liczba powtarza listę: [0] * ${S.N} to [${Array(S.N).fill(0).join(', ')}]. To nie jest mnożenie liczb.`]],
    krok: () => ['zmienna pętli', 'krok', [`Numer obrotu, od 0 do ${OBR - 1}. Teraz {@krok:0|${L.krok[0]}}. Żadna linia go nie używa, służy tylko do liczenia obrotów.`]], range: () => ['funkcja', 'range', ['Daje kolejne liczby całkowite. range(10) to liczby od 0 do 9. Z dwiema liczbami, range(a, b), zaczyna od a i kończy przed b.']], s10: () => ['stała', String(OBR), ['Najwięcej tokenów, ile wolno dopisać. Zabezpieczenie na wypadek, gdyby kropka długo nie wypadała.']],
    okno: () => ['lista numerów', 'okno', [`${S.N} ostatnie tokeny: [${L.okno.join(', ')}], czyli ${slowa_(L.okno)}. Tylko one wchodzą do rachunku. W dużych modelach mówi się na to kontekst.`]], wycinek: () => ['wycinek listy', '[ : ]', ['Dwukropek w nawiasie bierze kawałek listy. Przed nim stoi początek, za nim koniec. Gdy koniec jest pusty, bierzemy wszystko do końca.']], minusN: () => ['początek wycinka', '-N', [`Ujemny numer liczy od końca. Teraz to −${S.N}, więc wycinek zaczyna się ${S.N} miejsca przed końcem.`]], odN: () => ['początek wycinka', 'N', [`Teraz {stalaN|${S.N}}. Wycinek zaczyna się za kropkami wstawionymi na start.`]],
    x: () => ['wektor, wejście warstwy', 'x', [`Embeddingi okna w jednym rzędzie, kształt ${ks('x')}: ${L.okno.map((t, q) => `{@x:${2 * q}|${fx(L.x[2 * q])}} i {@x:${2 * q + 1}|${fx(L.x[2 * q + 1])}} to ${q_(t)}`).join(', ')}.`]],
    cat: () => ['funkcja', 'torch.cat', ['Skleja tensory z listy jeden za drugim. Nazwa to skrót od „concatenate”, czyli połącz. Liczby zostają te same, zmienia się tylko kształt.', `Tutaj ${Array(S.N).fill('[2]').join(' i ')} dają ${ks('x')}.`]], listaE: () => ['lista z pętli', '[ … for … ]', [`Lista ${S.N} wektorów, po jednym na każdy token okna.`]], pForO: () => ['pętla w nawiasie', 'for … in …', ['Dla każdego t z okna weź to, co stoi przed słowem for.']], tOkna: () => ['zmienna pętli', 't', [`Po kolei każdy numer z okna: ${L.okno.join(', ')}.`]],
    wiersz: () => ['wybór wiersza', '[ ]', ['Bierze z macierzy cały wiersz o podanym numerze. Z kształtu [7, 2] zostaje [2].']],
    m: () => ['wektor, wynik mnożenia', 'W @ x', ['Siedem liczb, zanim dodamy {b}.']], z: () => ['wektor, oceny', 'z', ['Siedem ocen, po jednej na każdy token, który może być następny.']], ex: () => ['wektor, w środku softmax', 'exp(z)', ['Liczba e ≈ 2,718 podniesiona do potęgi każdej oceny. W kodzie jej nie widać, bo {softmax} liczy ją w środku.']],
    malpa: () => ['działanie', '@', [`Macierz razy wektor: każdy wiersz {W} mnoży się parami z {x}, a iloczyny się dodaje. ${ks('W')} razy ${ks('x')} daje ${ks('m')}.`]], plus: () => ['działanie', '+', ['Dodaje pole po polu: do każdej z siedmiu liczb jej przesunięcie.']], warstwa: () => ['pojęcie', 'warstwa', ['Macierz razy wektor plus przesunięcie, jak w części 2. Jedna, bez relu.']],
    p: () => ['wektor, prawdopodobieństwa', 'p', ['Siedem liczb od 0 do 1, razem 1. Każda mówi, jak często ten token ma się pojawić po takim oknie.']],
    multi: () => ['funkcja', 'torch.multinomial', ['Losuje numery z podanymi prawdopodobieństwami. Oddaje tensor, więc int zamienia go potem na zwykłą liczbę.', 'Na stronie {los} można przesuwać suwakiem. Szanse są te same.']], los: () => ['liczba przypadkowa', 'los', [`Teraz {@los:0|${fx(S.los)}}. W kodzie jej nie widać, bo losuje ją {multi|multinomial}.`]],
    jesli: () => ['instrukcja', 'if … :', ['Wykonuje wcięte linie pod spodem tylko wtedy, gdy warunek jest prawdziwy.']], rowne: () => ['porównanie', '==', ['Pyta, czy obie strony są równe. Pojedynczy znak = nadaje nazwę, a podwójny sprawdza.']], zeroK: () => ['numer tokenu', '0', ['Kropka, czyli koniec zdania.']], break: () => ['instrukcja', 'break', ['Kończy pętlę od razu, bez czekania na resztę obrotów.']],
    petlaR: () => ['pętla', 'dopisz i przesuń okno', ['Wylosowany token trafia na koniec tekstu, a najstarszy wypada z okna. Kropka kończy pętlę.']], wyj: () => ['wynik programu', 'print', [`Program wypisze: ${L.po.slice(S.N).map(t => SL[t]).join(' ')}`]],
    kierunek: () => ['płaszczyzna', 'kierunek', ['Strzałka od zera do punktu o podanych dwóch wagach. Im dalej w jej stronę leży token, tym wyższa ocena.']], heat: () => ['płaszczyzna', `szansa, że dalej stoi ${q_(S.i ?? L.nowy[0])}`, [`Kolor mówi, jaka byłaby szansa, gdyby w miejscu ${S.q} okna stał token leżący w tym punkcie. Reszta okna zostaje bez zmian.`]],
    ukrzywa: () => ['wykres', 'średni błąd', [`Okno ${S.N}. Na początku ${fx(TOR[S.N][0].blad, 3)}, czyli tyle, ile wynosi −log(1/7), po ${RUND} rundach ${fx(TOR[S.N][RUND].blad, 3)}.`]],
  },
  komorka(n, a) {
    const [i, j] = a, c = (t, q, v, k = 2) => `{@${t}:${q}|${nw(v, k)}}`, pol = ['w prawo', 'w górę'], O = L.okno, mie = k => `miejsce ${k >> 1} okna, ${q_(O[k >> 1])}`, suma = r => L.x.map((v, k) => `${c('W', `${r},${k}`, S.W[r][k])} × ${c('x', k, v)}`).join(' + ');
    switch (n) {
      case 'sl': return [`token numer ${i}`, `"${SL[i]}"`, [`Jego punkt to {@pE:${i}|${pt(S.E[i])}}.${i ? '' : ' Kropka zaczyna i kończy zdanie.'}`]];
      case 'E': return [`token ${q_(i)}, liczba ${j}`, `E[${i}, ${j}] = ${fx(S.E[i][j], 4)}`, [`Położenie ${q_(i)} ${pol[j]}. Obie liczby razem to punkt {@pE:${i}|${pt(S.E[i])}}.`]];
      case 'pE': return ['token jako punkt', `${SL[i]}: ${pt(S.E[i])}`, [`Wiersz ${i} tabeli {E}: {@E:${i},0|${fx(S.E[i][0])}} w prawo i {@E:${i},1|${fx(S.E[i][1])}} w górę.`, O.includes(i) ? `Jest teraz w oknie, miejsce ${O.map((t, q) => (t === i ? q : -1)).filter(q => q >= 0).join(' i ')}.` : 'Teraz nie ma go w oknie, więc nie wpływa na wynik.']];
      case 'W': return [`następca ${q_(i)}, waga ${j}`, `W[${i}, ${j}] = ${fx(S.W[i][j], 4)}`, [`Mnoży {@x:${j}|x[${j}]}, czyli ${j % 2 ? 'drugą' : 'pierwszą'} liczbę tokenu, który stoi na miejscu ${j >> 1} okna. Teraz to ${q_(O[j >> 1])}.`]];
      case 'WT': return this.komorka('W', [j, i]);
      case 'wek': return ['kierunek następcy', q_(i), [`Wagi miejsca ${S.q} dla ${q_(i)}: (${c('W', `${i},${2 * S.q}`, S.W[i][2 * S.q])}; ${c('W', `${i},${2 * S.q + 1}`, S.W[i][2 * S.q + 1])}). Inne miejsce okna ma inną strzałkę.`]];
      case 'neu': return [`wiersz ${j} warstwy`, `następca ${q_(j)}`, [`${2 * S.N} wagi i przesunięcie {@b:${j}|${fx(S.b[j], 4)}}. Ocena: {@z:${j}|${fx(L.z[j], 4)}}.`.replace('6 wagi', '6 wag')]];
      case 'b': return [`przesunięcie dla ${q_(i)}`, `b[${i}] = ${fx(S.b[i], 4)}`, [`Dodaje się do oceny ${q_(i)} zawsze, bez względu na okno.`]];
      case 'krok': return ['numer obrotu', `krok = ${L.krok[0]}`, [`Obrót ${L.krok[0] + 1}, najwyżej ${OBR}. {strona0|Liczymy od zera}.`]];
      case 'tk': { const v = L.po[i], D = S.tekst.length; return [i < S.N ? 'kropka na start' : i === D ? 'właśnie wylosowany' : 'napisany wcześniej', `tekst[${i}] = ${v}`, [`Token ${q_(v)}. ${i === D ? 'W następnym obrocie wejdzie do okna.' : i >= D - S.N ? `Stoi na miejscu {@okno:${i - D + S.N}|${i - D + S.N}} okna.` : 'Jest poza oknem, program już go nie widzi.'}`]]; }
      case 'token': return this.komorka('okno', [S.N - 1]);
      case 'okno': return [`miejsce ${i} okna`, `okno[${i}] = ${O[i]}`, [`Token ${q_(O[i])}, ${i === S.N - 1 ? 'ostatni w tekście' : i === S.N - 2 ? 'przedostatni w tekście' : 'trzeci od końca'}. Jego punkt: {@pE:${O[i]}|${pt(S.E[O[i]])}}.`]];
      case 'x': return [mie(i), `x[${i}] = ${fx(L.x[i], 4)}`, [`Przepisana z tabeli: {@E:${O[i >> 1]},${i % 2}|E[${O[i >> 1]}, ${i % 2}]}. Mnoży ją kolumna ${i} macierzy {W}.`]];
      case 'ee': return [`embedding ${q_(O[i])}`, `E[${O[i]}, ${j}] = ${fx(L.x[2 * i + j], 4)}`, [`Po sklejeniu trafi na miejsce {@x:${2 * i + j}|x[${2 * i + j}]}.`]];
      case 'm': return [`W @ x dla ${q_(i)}`, fx(L.m[i], 4), [`${suma(i)} ${row(L.m[i])}`]];
      case 'glos': return [`miejsce ${i} okna, ${q_(O[i])}`, fx(L.glos[i][j], 4), [`${[0, 1].map(k => `${c('W', `${j},${2 * i + k}`, S.W[j][2 * i + k])} × ${c('x', 2 * i + k, L.x[2 * i + k])}`).join(' + ')} ${row(L.glos[i][j])}`, `Tyle dokłada to jedno słowo do oceny ${q_(j)}.`]];
      case 'z': return [`ocena dla ${q_(i)}`, `z[${i}] = ${fx(L.z[i], 4)}`, [`${c('m', i, L.m[i])} + ${c('b', i, S.b[i])} ${row(L.z[i])}`]];
      case 'ex': return ['w środku softmax', fx(L.ex[i], 4), [`e do potęgi ${c('z', i, L.z[i])} ${row(L.ex[i])}`]];
      case 'suma': return ['w środku softmax', fx(L.suma[0], 4), [`${L.ex.map((v, k) => c('ex', k, v)).join(' + ')} ${row(L.suma[0])}`]];
      case 'p': return [`prawdopodobieństwo ${q_(i)}`, `p[${i}] ${row(L.p[i])}`, [`${c('ex', i, L.ex[i])} ÷ ${c('suma', 0, L.suma[0])} ${row(L.p[i])}`, `Na pasku ten odcinek ma długość ${pc(L.p[i])} całości.`]];
      case 'los': return ['liczba przypadkowa', `los = ${fx(S.los)}`, ['Zmień ją suwakiem, a zobaczysz, w czyj odcinek trafi.']];
      case 'nowy': return ['wylosowany token', `nowy = ${L.nowy[0]}`, [`Los ${c('los', 0, S.los)} trafił w odcinek tokenu ${q_(L.nowy[0])}, który ma szansę {@p:${L.nowy[0]}|${pc(L.p[L.nowy[0]])}}.`]];
      case 'wq': return [`${q_(O[S.q])}, miejsce ${S.q} okna`, `${pol[i]}: ${fx(S.E[O[S.q]][i])}`, [`Suwak przesuwa punkt ${q_(O[S.q])}, czyli zmienia {@E:${O[S.q]},${i}|E[${O[S.q]}, ${i}]}.`]];
      case 'szansa': return ['policzone dokładnie', pc(L.szansa[0]), ['Dla każdego z czterech zdań mnożymy prawdopodobieństwa kolejnych tokenów, zaczynając od samych kropek, a cztery wyniki dodajemy.']];
      case 'ub': return [`średni błąd po rundzie ${S.n}`, fx(TOR[S.N][S.n].blad, 4), [`Błędy ${OKNA[S.N].length} przykładów dodane i podzielone przez ${OKNA[S.N].length}. Błąd jednego to minus logarytm prawdopodobieństwa, jakie dostał prawdziwy następny token.`]];
      case 'us': return [`szansa na poprawne zdanie po rundzie ${S.n}`, pc(TOR[S.N][S.n].sz), ['Szansa, że od kropek na starcie do końcowej kropki wyjdzie jedno z czterech zdań z nauki.']];
      case 'uE': return [`punkt po rundzie ${S.n}`, `${SL[i]}: ${pt(TOR[S.N][S.n].E[i])}`, [`Zaczynał w ${pt(E0[i])}, a skończył w ${pt(TOR[S.N][RUND].E[i])}. Linia to jego droga.`]];
      default: return this.komorkaU(n, i, j);
    }
  },
  przyklad: () => [[0, 1, 2].slice(-S.N), 3],                // okno „kot lubi”, dalej „mleko”
  komorkaU(n, i, j) {                                        // liczby przykładowej poprawki, w równaniach nauki
    const M = TOR[S.N][S.n], [o, cel] = this.przyklad(), u = poprawkaO(M, o, cel), f = v => nw(v, 4);
    switch (n) {
      case 'np': return [`prawdopodobieństwo ${q_(i)} po ${slowa_(o)}`, fx(u.p[i], 4), [`Tyle program daje po rundzie ${S.n}.`]];
      case 'nt': return ['prawidłowa odpowiedź', i === cel ? '1' : '0', [i === cel ? `Jedynka przy ${q_(cel)}, bo tak jest w zdaniu.` : `Zero przy ${q_(i)}, bo w zdaniu stoi dalej ${q_(cel)}.`]];
      case 'nd': return [`dz dla ${q_(i)}`, fx(u.dz[i], 4), [`{@np:${i}|${f(u.p[i])}} − {@nt:${i}|${+(i === cel)}} ${row(u.dz[i])}`]];
      case 'nW': return [`waga po rundzie ${S.n}`, fx(M.W[i][j], 4), [`Następca ${q_(i)}, waga ${j}, miejsce ${j >> 1} okna.`]];
      case 'nx': return [`x[${i}]`, fx(u.x[i], 4), [`Liczba ${i % 2} tokenu ${q_(o[i >> 1])} po rundzie ${S.n}.`]];
      case 'ng': return [`dx[${i}]`, fx(u.dx[i], 4), [`Siedem iloczynów {ndzM|dz} i kolumny ${i} wag, dodanych razem. Należy do miejsca ${i >> 1} okna, więc poprawi ${q_(o[i >> 1])}.`]];
      case 'nw': return [`dW[${i}, ${j}]`, fx(u.dz[i] * u.x[j], 4), [`{@nd:${i}|${f(u.dz[i])}} × {@nx:${j}|${f(u.x[j])}} ${row(u.dz[i] * u.x[j])}`]];
      case 'nn': return [`${q_(o[i >> 1])} po poprawce`, fx(u.x[i] - KROK * u.dx[i], 4), [`{@nx:${i}|${f(u.x[i])}} − 0,05 × {@ng:${i}|${f(u.dx[i])}} ${row(u.x[i] - KROK * u.dx[i])}`]];
    }
  },
  rachunek() {
    const l = KR.l, i = S.i, c = (t, q, v) => `{@${t}:${q}|${nw(v)}}`, O = L.okno;
    if (l === 'slownik') return `{@sl:${i}|"${SL[i]}"} ma numer ${i} i leży w punkcie {@pE:${i}|${pt(S.E[i])}}`;
    if (l === 'N') return `W ma 2 × ${S.N} = ${2 * S.N} kolumny`.replace('6 kolumny', '6 kolumn');
    if (l === 'E') return O.map(t => `${q_(t)} {@pE:${t}|${pt(S.E[t])}}`).join(', ');
    if (l === 'W') return `następca ${q_(i)}: ${O.map((t, q) => `dla ${q_(t)} ({@W:${i},${2 * q}|${fx(S.W[i][2 * q])}}; {@W:${i},${2 * q + 1}|${fx(S.W[i][2 * q + 1])}})`).join(', ')}`;
    if (l === 'b') return `następca ${q_(i)}: na start {@b:${i}|${fx(S.b[i])}}`;
    if (l === 'tekst') return `tekst = [0] * ${S.N} = [${Array.from({ length: S.N }, (_, k) => `{@tk:${k}|0}`).join(', ')}]`;
    if (l === 'petla') return `krok = {@krok:0|${L.krok[0]}}, obrót ${L.krok[0] + 1} z najwyżej ${OBR}`;
    if (l === 'okno') return `tekst[-${S.N}:] = [${O.map((t, q) => `{@okno:${q}|${t}}`).join(', ')}], czyli ${slowa_(O)}`;
    if (l === 'x') return KR.e === 1 ? O.map((t, q) => `E[${t}] = [{@ee:${q},0|${fx(L.x[2 * q])}}; {@ee:${q},1|${fx(L.x[2 * q + 1])}}]`).join(', ') : `x = [${L.x.map((v, k) => `{@x:${k}|${fx(v)}}`).join('; ')}]`;
    if (l === 'z') return KR.e === 1 ? `${q_(i)}: ${L.x.map((v, k) => `${c('W', `${i},${k}`, S.W[i][k])} × ${c('x', k, v)}`).join(' + ')} ${rowK(`@m:${i}`, L.m[i])}` : `${q_(i)}: ${c('m', i, L.m[i])} + ${c('b', i, S.b[i])} ${rowK(`@z:${i}`, L.z[i])}`;
    if (l === 'p') return `${q_(i)}: ${c('ex', i, L.ex[i])} ÷ ${c('suma', 0, L.suma[0])} ${rowK(`@p:${i}`, L.p[i])}`;
    if (l === 'dodaj') return `tekst = [${L.po.map((v, k) => `{@tk:${k}|${v}}`).join(', ')}]`;
    if (l === 'stop') return `{@nowy:0|${L.nowy[0]}} == 0? ${L.nowy[0] ? 'Nie, pętla idzie dalej' : 'Tak, koniec zdania'}`;
    if (l === 'druk') return `{wyj|${L.po.slice(S.N).map(t => SL[t]).join(' ')}}`;
    return `po ${slowa_(O)}, przy losie {@los:0|${fx(S.los)}}, stoi ${q_(L.nowy[0])}, prawdopodobieństwo {@p:${L.nowy[0]}|${pc(L.p[L.nowy[0]])}}`;
  },

  // ---------- rysunki ----------
  rysuj() {
    const l = KR.l, stan = [l, KR.e, S.tekst, S.los, S.N] + ''; if (S.q >= S.N) S.q = 0;
    if (stan !== this.stan) S.i = l === 'slownik' ? L.token[0] : L.nowy[0];
    this.stan = stan; this.kolor = null;
    this.rysTekst(); this.rysPasek(); $('#tytul-pasek').textContent = `Co po ${slowa_(L.okno)}: los trafia w „${SL[L.nowy[0]]}”`;
    this.rysGlosy(); this.rysZapisy(); this.rysWzory(); this.rysUczenie();
    const [tytul, rys] = l === 'slownik' ? ['Słownik: numer i słowo', this.rysSlownik()] : l === 'E' ? ['Tabela embeddingów, zaznaczone tokeny z okna', this.rysE()] : l === 'W' || l === 'b' || l === 'N' ? ['Warstwa: po dwie kolumny na miejsce w oknie', this.rysW()] : l === 'tekst' || l === 'okno' || l === 'dodaj' ? ['Okno przesuwa się po tekście', this.rysOkno()]
      : l === 'x' ? [KR.e === 1 ? 'Każdy token okna wybiera swój wiersz' : 'Sklejanie: jeden wektor zamiast kilku', this.rysX()] : l === 'z' ? [`${2 * S.N} liczb wchodzi, siedem ocen wychodzi`.replace('4 liczb wchodzi', '4 liczby wchodzą'), this.rysWarstwaO()]
      : l === 'p' ? ['softmax', this.rysKol([['z'], ['exp', 'softmax', 50], ['ex', 'exp(z)'], ['÷ suma', '@suma:0', 84], ['p']])] : l === 'nowy' ? ['Losowanie', this.rysKol([['p'], ['multinomial', 'multi', 112], ['nowy']])] : ['Jeden obrót pętli', this.rysPetla()];
    $('#tytul-rys').textContent = tytul; $('#rys').innerHTML = rys; $('#gr-wniosek').innerHTML = zn(this.granice());
    const K = $('#kod'), akt = K.querySelectorAll('.akt');                  // kod przewija się tylko we własnym oknie
    if (akt.length && l !== this.przewiniete) { const a = akt[0].offsetTop - K.offsetTop, b = akt[akt.length - 1].offsetTop - K.offsetTop + 23; if (a < K.scrollTop + 40 || b > K.scrollTop + K.clientHeight - 60) K.scrollTop = a - Math.max(40, (K.clientHeight - (b - a)) / 3); }
    this.przewiniete = l;
  },
  slad() { const j = KR.l === 'slownik' ? L.nowy[0] : S.i; if (this.kolor !== j) { this.kolor = j; this.rysPlansza(j); } },
  gotoweZdanie: () => L.nowy[0] === 0 || L.krok[0] >= OBR - 1,
  rysTekst() {
    const D = S.tekst.length; $('#tekst').innerHTML = L.po.map((v, i) => `<span class="klocek w ${i === D ? 'nowy' : i >= D - S.N ? 'teraz' : 'poza'}" tabindex="0" data-w="@tk:${i}">${esc(SL[v])}<small>${v}</small></span>`).join('');
    $('#nastepny').textContent = this.gotoweZdanie() ? 'Nowe zdanie' : 'Następny token'; $('#dokonca').disabled = this.gotoweZdanie();
    document.querySelectorAll('[data-okno]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.okno === S.N));
    const t = S.tekst.slice(S.N) + ''; $('#start').innerHTML = `<span>Ustaw tekst:</span>${this.poczatki.map((p, i) => `<button type="button" class="jasny" data-start="${i}" aria-pressed="${p + '' === t}">${p.length ? p.map(v => SL[v]).join(' ') : 'pusty'}</button>`).join('')}`;
    $('#miejsca').innerHTML = `<span>Kolor dla miejsca:</span>${L.okno.map((v, q) => `<button type="button" class="jasny" data-miejsce="${q}" aria-pressed="${q === S.q}">${q} ${esc(q_(v))}</button>`).join('')}`;
    const p = $('#los input'); if (p) { p.value = S.los; $('#los output').textContent = fx(S.los); }
  },
  poczatki: [[], [1, 2], [4, 2], [1, 6, 2], [4, 6, 2]],
  cieplo(j, N = 50) {                                        // szansa na następcę j, gdy token na miejscu S.q leży w danym punkcie, a reszta okna stoi
    const k = [j, S.q, L.x, S.W, S.b] + '', m = (this.ciepla ??= new Map()); if (m.has(k)) return m.get(k); if (m.size > 60) m.clear();
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N), x = [...L.x];
    for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { x[2 * S.q] = -ZP + (i + .5) * 2 * ZP / N; x[2 * S.q + 1] = ZP - (y + .5) * 2 * ZP / N; d.data.set([226, 84, 74, Math.round(soft(ocenyO(x, S.W, S.b))[j] * 165)], (y * N + i) * 4); }
    g.putImageData(d, 0, 0); m.set(k, c.toDataURL()); return m.get(k);
  },
  rysPlansza(j) {
    const v = S.W[j].slice(2 * S.q, 2 * S.q + 2), dl = Math.hypot(...v), sk = Math.min(1, 3.3 / Math.max(...v.map(Math.abs), .01)), d = `M${uX(0)} ${uY(0)}L${uX(v[0] * sk).toFixed(1)} ${uY(v[1] * sk).toFixed(1)}`;
    $('#tytul-plansza').textContent = `Dalej „${SL[j]}”, zależnie od miejsca ${S.q}`;
    $('#plansza').innerHTML = this.plansza(w('heat', `<rect width="${BP}" height="${BP}" fill="transparent"/><image href="${this.cieplo(j)}" width="${BP}" height="${BP}" preserveAspectRatio="none"/>`) + this.osieP() + (dl < .1 ? '' : w(`@wek:${j}`, `<path class="traf" fill="none" d="${d}"/><path class="kier" marker-end="url(#g)" d="${d}"/>`))
      + L.okno.map((t, q) => (q === S.q ? '' : `<circle class="wOknie" cx="${uX(S.E[t][0]).toFixed(1)}" cy="${uY(S.E[t][1]).toFixed(1)}" r="11"/>`)).join('') + this.punkty(S.E, 'pE', L.okno[S.q], [0, 4, 5]), 'Tokeny jako punkty na płaszczyźnie');
  },
  pole: (k, x, y, kw, v, mx, cyfr = 2) => w(k, `<rect x="${x}" y="${y}" width="${kw}" height="${KH}" class="kom" style="fill:color-mix(in srgb, var(${v < 0 ? '--neg' : '--pos'}) ${zao(v, 3) ? Math.round(Math.sqrt(Math.abs(v) / mx) * 46) : 0}%, var(--bg))"/>${txt(x + kw / 2, y + KH / 2 + 5, fx(v, cyfr), 'cyf')}`),
  rysOkno() {
    const T = KR.l === 'tekst' ? Array(S.N).fill(0) : L.po, kw = Math.min(70, 740 / T.length), D = KR.l === 'tekst' ? S.N : S.tekst.length, Y = 56; let t = txt(20, 18, 'tekst', 'tyt'); t = w('tekst', t);
    T.forEach((v, i) => { const x = 20 + i * kw, y = Y; t += w(`@tk:${i}`, `<rect class="kom ${i === D ? 'przer' : ''}" x="${x}" y="${y}" width="${kw}" height="44" style="fill:var(--bg)"/>${txt(x + kw / 2, y + 19, SL[v], kw < 60 ? 'osm' : 'cyf', 'text-anchor="middle"')}${txt(x + kw / 2, y + 37, v, 'os', 'text-anchor="middle"')}`); });
    const ramka = (od, y, nap, kl) => w('okno', `<path class="klamra ${kl}" d="M${20 + od * kw + 3} ${y - 8}V${y}H${20 + (od + S.N) * kw - 3}V${y - 8}"/>` + txt(20 + (od + S.N / 2) * kw, y + 17, nap, 'os', 'text-anchor="middle"'));
    t += `<rect class="ramkaT" x="${20 + (D - S.N) * kw}" y="${Y - 2}" width="${S.N * kw}" height="48"/>` + ramka(D - S.N, 116, 'okno teraz', ''); if (KR.l === 'dodaj') t += ramka(D - S.N + 1, 152, 'okno w następnym obrocie', 'lekka');
    return svg(780, 184, t, 'Tekst i okno');
  },
  rysE() {
    const X = 260, Y = 44, kw = 66; let t = tyt(X, 16, 'E') + this.slowa(X - 8, Y) + [0, 1].map(j => w('@d:E,1', txt(X + (j + .5) * kw, Y - 8, j ? 'w górę' : 'w prawo', 'os', 'text-anchor="middle"'))).join('') + tens({ n: 'E', M: S.E, x: X, y: Y, kw });
    [...new Set(L.okno)].forEach(v => { const q = L.okno.map((u, k) => (u === v ? k : -1)).filter(k => k >= 0); t += `<rect class="ramkaT" x="${X - 2}" y="${Y + v * KH - 1}" width="${2 * kw + 4}" height="${KH + 2}"/>` + w(`@okno:${q[0]}`, txt(X + 2 * kw + 14, Y + (v + .5) * KH + 5, `miejsce ${q.join(' i ')} okna`, 'os')); });
    return svg(700, Y + 7 * KH + 8, t, 'Tabela embeddingów');
  },
  rysX() {
    const N = S.N, kw = 66, odst = 70, Wd = N * 2 * kw + (N - 1) * odst, X = (780 - Wd) / 2, XX = (780 - 2 * N * kw) / 2, mx = Math.max(...L.x.map(Math.abs), .01), Y2 = 116, Y3 = 226; let t = '';
    L.okno.forEach((v, q) => {
      const x = X + q * (2 * kw + odst), s = x + kw, xs = XX + 2 * q * kw + kw;
      t += w(`@okno:${q}`, txt(s, 14, `miejsce ${q}`, 'os', 'text-anchor="middle"')) + w(`@okno:${q}`, `<rect class="kom" x="${s - 45}" y="24" width="90" height="${KH}" style="fill:var(--bg)"/>${txt(s, 46, `${v}  ${SL[v]}`, 'cyf')}`) + strz(`M${s} 60V${Y2 - 4}`) + w('E', txt(s + 10, 92, `E[${v}]`, 'os'));
      t += [0, 1].map(k => this.pole(`@ee:${q},${k}`, x + k * kw, Y2, kw, L.x[2 * q + k], mx)).join('');
      if (KR.e === 2) t += strz(`M${s} ${Y2 + KH + 3}L${xs} ${Y3 - 4}`, 'lekka') + [0, 1].map(k => this.pole(`@x:${2 * q + k}`, XX + (2 * q + k) * kw, Y3, kw, L.x[2 * q + k], mx)).join('') + w(`@okno:${q}`, txt(xs, Y3 + KH + 18, SL[v], 'os', 'text-anchor="middle"'));
      else t += [0, 1].map(k => `<rect class="pusta" x="${XX + (2 * q + k) * kw}" y="${Y3}" width="${kw}" height="${KH}"/>`).join('');
    });
    t += tyt(XX - 10, Y3 + 22, 'x', null, 'text-anchor="end"') + (KR.e === 2 ? owal(14, 180, 92, 'torch.cat', 'cat', 'akt') : '');
    return svg(780, Y3 + KH + 28, t, 'Embeddingi okna sklejone w jeden wektor');
  },
  grupy(X, y, kw) { return L.okno.map((v, q) => w(`@okno:${q}`, `<path class="klamra lekka" d="M${X + 2 * q * kw + 3} ${y + 6}V${y}H${X + 2 * (q + 1) * kw - 3}V${y + 6}"/>` + txt(X + (2 * q + 1) * kw, y - 5, SL[v], 'os', 'text-anchor="middle"'))).join(''); },
  rysWarstwaO() {
    const N = S.N, K = 2 * N, kw = N === 2 ? 54 : 44, X = 76, Y = 116, sr = Y + 3.5 * KH, e = KR.e, k = 58, xr = X + K * kw; let t = this.grupy(X, 20, kw);
    t += tyt(X - 8, 54, 'x', null, 'text-anchor="end"') + tens({ n: 'x', M: [L.x], x: X, y: 32, os: 'r', kw, cyfr: 1 }) + L.x.map((_, i) => strz(`M${X + (i + .5) * kw} 68V${Y - 3}`, 'lekka')).join('') + tyt(X - 8, Y - 10, 'W', null, 'text-anchor="end"') + this.slowa(X - 8, Y, 'neu') + tens({ n: 'W', M: S.W, x: X, y: Y, kw, cyfr: 1 });
    const kolu = (n, x, pokaz, nap) => tyt(x + k / 2, Y - 10, n, nap, 'text-anchor="middle"') + tens({ n, M: kol(L[n]), x, y: Y, os: 'p', kw: k, jest: () => pokaz }), a = xr + 72, b = a + k + 58, z = b + k + 26;
    t += strz(`M${xr + 3} ${sr}H${xr + 14}`) + strz(`M${xr + 56} ${sr}H${a - 3}`) + kolu('m', a, true, 'W @ x') + kolu('b', b, true) + strz(`M${b + k + 3} ${sr}H${z - 3}`) + kolu('z', z, e === 2) + `<rect id="pasmo" data-y="${Y}" x="${X - 3}" width="${(e === 2 ? z : a) + k - X + 6}" height="${KH}"/>` + owal(xr + 15, sr, 40, '@', 'malpa', e === 1 ? 'akt' : '') + owal(a + k + 12, sr, 34, '+', 'plus', e === 2 ? 'akt' : '');
    return svg(Math.max(700, z + k + 10), Y + 7 * KH + 12, t, 'Sklejony wektor razy wagi, plus przesunięcie');
  },
  rysW() {
    const N = S.N, X = 110, Y = 66, kw = 60, B = X + 2 * N * kw + 70; let t = tyt(X - 8, Y - 14, 'W', null, 'text-anchor="end"') + this.grupy(X, 26, kw) + L.x.map((_, k) => w(`@x:${k}`, txt(X + (k + .5) * kw, Y - 12, `razy x[${k}]`, 'osm', 'text-anchor="middle"'))).join('') + this.slowa(X - 8, Y, 'neu') + tens({ n: 'W', M: S.W, x: X, y: Y, kw }) + owal(B - 52, Y + 3.5 * KH, 34, '+', 'plus') + tyt(B + kw / 2, Y - 12, 'b', null, 'text-anchor="middle"') + tens({ n: 'b', M: kol(S.b), x: B, y: Y, os: 'p', kw });
    for (const l of ['W', 'b']) for (let i = 0; i < 7; i++) t += `<rect class="kolw" data-wiersz="${i}" data-war="${l}" x="${(l === 'W' ? X : B) - 2}" y="${Y + i * KH - 1}" width="${(l === 'W' ? 2 * N : 1) * kw + 4}" height="${KH + 2}"/>`;
    return svg(700, Y + 7 * KH + 8, t, 'Wagi i przesunięcia warstwy');
  },
  rysPetla() {
    const Y = 34, sr = Y + 3.5 * KH, D = Y + 7 * KH; let x = 8, t = '';
    const pole = (n, kw, cyfr = 2) => { const M = L[n], y = sr - M.length * KH / 2; t += tyt(x + kw / 2, y - 10, n, null, 'text-anchor="middle"') + tens({ n, M: kol(M), x, y, os: 'p', kw, cyfr }); x += kw; }, dz = (nap, kl, sz, dal = 14) => { t += strz(`M${x} ${sr}H${x + 14}`) + owal(x + 14, sr, sz, nap, kl) + strz(`M${x + 14 + sz} ${sr}H${x + 14 + sz + dal}`); x += 14 + sz + dal; };
    pole('okno', 54); dz('E, cat', 'cat', 62); pole('x', 56); dz('W @ x + b', 'warstwa', 92); x += 60; t += this.slowa(x - 6, Y);
    pole('z', 58); dz('softmax', 'softmax', 74); pole('p', 60, 3); dz('losuj', 'multi', 60); const nx = x; pole('nowy', 54);
    t += strz(`M${nx + 27} ${sr + KH / 2 + 3}V${D + 26}H35V${sr + S.N * KH / 2 + 4}`) + w('petlaR', txt(400, D + 20, 'dopisz do tekstu, przesuń okno i powtórz', 'os', 'text-anchor="middle"'));
    return svg(792, D + 36, t, 'Jeden obrót pętli: okno, sklejone embeddingi, warstwa, oceny, prawdopodobieństwa, nowy token');
  },
  rysGlosy() {
    const k = [L.okno, S.E, S.W, S.b] + ''; if (k === this.glK) return; this.glK = k;
    const Y = 66, kw = 66, sr = Y + 3.5 * KH, G = 32; let x = 76, t = this.slowa(x - 8, Y); const znak = (kl, z) => { t += w(kl, txt(x + G / 2, sr + 5, z, '', 'text-anchor="middle"')); x += G; }, mx = Math.max(...L.glos.flat().map(Math.abs), .01);
    L.okno.forEach((v, q) => { if (q) znak('plusG', '+'); t += w(`@okno:${q}`, txt(x + kw / 2, 20, SL[v], 'tyt', 'text-anchor="middle"')) + w(`@okno:${q}`, txt(x + kw / 2, 38, `miejsce ${q}`, 'osm', 'text-anchor="middle"')) + L.glos[q].map((g, j) => this.pole(`@glos:${q},${j}`, x, Y + j * KH, kw, g, mx, 1)).join(''); x += kw; });
    for (const [n, zz, kl] of [['b', '+', 'plusG'], ['z', '=', 'rownaM'], ['p', '→', 'softmax']]) { znak(kl, zz); t += tyt(x + kw / 2, Y - 12, n, null, 'text-anchor="middle"') + tens({ n, M: kol(L[n]), x, y: Y, os: 'p', kw, cyfr: n === 'p' ? 3 : 1 }); x += kw; }
    $('#glosy').innerHTML = svg(x + 10, Y + 7 * KH + 8, t, 'Ile dokłada każde miejsce okna do siedmiu ocen');
    const [a, b] = [3, 5].map(j => L.glos.map(g => g[j])), r = a.map((v, q) => v - b[q]), n = r.map(Math.abs).indexOf(Math.max(...r.map(Math.abs)));
    $('#gl-wniosek').innerHTML = zn(`Porównaj wiersze „mleko” i „kość”. Najbardziej rozróżnia je teraz ${q_(L.okno[n])} na miejscu ${n}: {@glos:${n},3|${fx(a[n], 1)}} dla mleka i {@glos:${n},5|${fx(b[n], 1)}} dla kości.`);
  },

  // ---------- inne zapisy ----------
  get zapisy() {
    const N = S.N, c = (k, n) => `{wycK|[:, ${2 * k}:${2 * k + 2}]}`, T = '{torch}{kropka|.}', par = Array(N).fill(ks('eq')).join(', ');
    return [
      ['Wejście x', 'Embeddingi okna w jednym rzędzie.', [
        [`${T}{cat}{nawias|(}{listaE|[}{E}{wiersz|[}{tOkna|t}{wiersz|]} {pForO|for} {tOkna|t} {pForO|in} {okno}{listaE|]}{nawias|)}`, `${par} {strzK|→} ${ks('x')}`, 'Zapis z programu. Działa dla okna dowolnej długości.'],
        [`${T}{cat}{nawias|(}{listaE|[}${Array.from({ length: N }, (_, q) => `{E}{wiersz|[}{okno}{indeks|[}{nrM|${q}}{indeks|]}{wiersz|]}`).join(', ')}{listaE|]}{nawias|)}`, `${par} {strzK|→} ${ks('x')}`, 'To samo bez pętli: każde miejsce okna wypisane osobno.'],
        ['{E}{wierszeW|[}{okno}{wierszeW|]}{flat|.flatten()}', `${ks('E')} {strzK|→} ${ks('Eo')} {strzK|→} ${ks('x')}`, 'Najpierw wszystkie wiersze naraz, potem spłaszczenie w jeden rząd. Tak pisze się to najczęściej.']]],
      ['Oceny', 'Trzecia wersja pokazuje, że sklejenie to tylko wygodny zapis osobnych warstw.', [
        ['{W} {malpa|@} {x} {plus|+} {b}', `${ks('W')}, ${ks('x')} {strzK|→} ${ks('z')}`, 'Zapis z programu.'],
        ['{x} {malpaL|@} {W}{transp|.T} {plus|+} {b}', `${ks('x')}, ${ks('WT')} {strzK|→} ${ks('z')}`, 'Wektor z lewej, więc macierz trzeba obrócić.'],
        [Array.from({ length: N }, (_, q) => `{W}${c(q)} {malpaQ|@} {E}{wiersz|[}{okno}{indeks|[}{nrM|${q}}{indeks|]}{wiersz|]}`).join(' {plusG|+} ') + ' {plusG|+} {b}', `{nRazy|${N} ×} {nRazy|(}${ks('Wq')}, ${ks('eq')}{nRazy|)} {strzK|→} ${ks('z')}`, 'Każde miejsce okna ma własną wąską macierz. Wyniki się dodaje.']]],
    ];
  },
  rysZapisy() {
    if (this.zapN === S.N) return; this.zapN = S.N;
    $('#zapisy').innerHTML = '<h2>Trzy zapisy tego samego</h2>' + this.zapisy.map(([t, o, w_]) => `<h3>${esc(t)}</h3><p class="tekst">${esc(o)}</p><div class="przewin"><table class="wzory"><tr><th>Kod</th><th>Kształty po drodze</th><th>Co się dzieje</th></tr>${w_.map(([a, b, c]) => `<tr><td class="k">${zn(a)}</td><td class="k">${zn(b)}</td><td>${esc(c)}</td></tr>`).join('')}</table></div>`).join('');
    $('#ucz-kod').innerHTML = this.uczKod.map(zn).join('\n');
  },

  // ---------- równania ----------
  rysWzory() {
    const J = mw('jM', mi('j')), K = mw('kM', mi('k')), R = mw('rownaM', mo('=')), OK = mw('okolo', mo('≈')), PL = mw('plusM', mo('+')), n = (k, v, cy = 3) => mw(k, mn(fx(v, cy))), ln = (k, v, cy = 2) => mw(k, mn(nw(v, cy))), wek = q => mw(q + 'M', mWek(q)), PR = mw('razyM', mo('·')), N = S.N, j = L.nowy[0], T = '{torch}{kropka|.}', od = '<mspace width="0.2em"/>';
    const el = (a, ind) => `<msub><mrow>${mi(a)}</mrow><mrow>${ind}</mrow></msub>`, wier = (q, cy = 2) => mMac([L[q].map((v, i) => n(`@${q}:${i}`, v, cy))]), exp = t => `<msup>${mw('eM', mi('e'))}${t}</msup>`, WT = mw('WTM', `<msup>${mWek('W')}<mo>⊤</mo></msup>`), eq = q => mw(`eq${q}`, `<msub><mrow>${mWek('e')}</mrow><mrow>${mn(q)}</mrow></msub>`), Wq = q => mw(`Wq${q}`, `<msubsup><mrow>${mWek('W')}</mrow><mrow>${mn(q)}</mrow><mrow><mo>⊤</mo></mrow></msubsup>`), q_n = [...Array(N).keys()];
    const r = (a, c, k) => `<tr><td>${math(a, 1)}<div class="k podR">${zn(k)}</div></td><td><div>${math(c, 1)}</div></td></tr>`, dokl = Math.abs(L.z[j] - zao(L.z[j], 3)) < 1e-9;
    let t = r(wek('x') + R + mMac([q_n.map(eq)]), wek('x') + R + wier('x'), `${T}{cat}{nawias|(}{listaE|[}{E}{wiersz|[}{tOkna|t}{wiersz|]} {pForO|for} {tOkna|t} {pForO|in} {okno}{listaE|]}{nawias|)}`);
    t += r(wek('z') + R + wek('x') + od + WT + PL + wek('b'), wek('z') + R + wier('x') + mMac(L.WT.map((q, a) => q.map((v, b) => n(`@WT:${a},${b}`, v)))) + PL + wier('b'), '{x} {malpaL|@} {W}{transp|.T} {plus|+} {b}');
    t += r(wek('z') + R + q_n.map(q => eq(q) + od + Wq(q)).join(PL) + PL + wek('b'), wek('z') + OK + q_n.map(q => mMac([L.glos[q].map((v, i) => n(`@glos:${q},${i}`, v, 1))])).join(PL) + PL + wier('b', 1), this.zapisy[1][2][2][0]);
    t += r(mw('zj', el('z', J)) + R + `<munderover>${mw('sigma', mo('∑'))}<mrow>${K}${R}${mw('zeroS', mn(0))}</mrow>${mw('koniecS', mn(2 * N - 1))}</munderover>` + mw('Wjk', el('W', mi('j') + mo(',') + mi('k'))) + mw('xk', el('x', mi('k'))) + PL + mw('bj', el('b', J)), mw('@z:' + j, el('z', mn(j))) + R + L.x.map((v, k) => ln(`@W:${j},${k}`, S.W[j][k]) + PR + ln(`@x:${k}`, v)).join(PL) + PL + ln('@b:' + j, S.b[j]) + (dokl ? R : OK) + n('@z:' + j, L.z[j]), '{W}{wiersz|[}{jP|j}{wiersz|]} {malpaW|@} {x} {plus|+} {b}{indeks|[}{jP|j}{indeks|]}');
    t += r(mw('pj', el('p', J)) + R + `<mfrac>${exp(mw('zj', el('z', J)))}<mrow><munder>${mw('sigma', mo('∑'))}<mrow>${K}</mrow></munder>${exp(mw('zk', el('z', K)))}</mrow></mfrac>`, mw('@p:' + j, el('p', mn(j))) + OK + `<mfrac>${n('@ex:' + j, L.ex[j])}${n('@suma:0', L.suma[0])}</mfrac>` + OK + n('@p:' + j, L.p[j]), `${T}{softmax}{nawias|(}{z}, {dim}{rownaP|=}{dim0|0}{nawias|)}`);
    $('#wzory').innerHTML = `<h2>Zapis matematyczny</h2><p class="tekst">Wektory są wierszami, a numery liczą się od zera, jak w kodzie. Mały numer przy ${math(eq(0))} i ${math(Wq(0))} to miejsce w oknie. Drugie i trzecie równanie dają ten sam wynik.</p><div class="przewin"><table class="wzory szer"><tr class="naglowek"><th>Równanie, a pod nim kod</th><th>Z obecnymi liczbami</th></tr>${t}</table></div>`;
  },

  // ---------- nauka ----------
  get uczKod() {
    const T = '{torch}{kropka|.}', zd = i => `{zdN${i}|"${ZDANIA[i]}"}`;
    return [`{N} {rowna|=} {stalaN|${S.N}}`, `{zdania} {rowna|=} {listaS|[}${zd(0)}, ${zd(1)},`, `          ${zd(2)}, ${zd(3)}{listaS|]}`, '',
      `${T}{seed|manual_seed}{nawias|(}{ziarno|${ZIARNO}}{nawias|)}`, `{E} {rowna|=} ${T}{randn}{nawias|(}{siedem|7}, {dwaS|2}{nawias|)}`, `{W} {rowna|=} ${T}{zeros}{nawias|(}{siedem|7}, {dwaS|2} {razy|*} {N}{nawias|)}`, `{b} {rowna|=} ${T}{zeros}{nawias|(}{siedem|7}{nawias|)}`, '',
      `{pFor|for} {runda} {pFor|in} {range}{nawias|(}{sRund|${RUND}}{nawias|)}{pFor|:}`, '    {pFor|for} {zdanie} {pFor|in} {zdania}{pFor|:}', '        {numeryZ|numery} {rowna|=} {listaT|[}{zeroT|0}{listaT|]} {razyLi|*} {N} {plusL|+} {listaN|[}{slownik}{kropkaL|.}{index}{nawias|(}{sPetli|s}{nawias|)} {pForG|for} {sPetli|s} {pForG|in} {zdanie}{split|.split()}{listaN|]}',
      '        {pFor|for} {iU|i} {pFor|in} {range}{nawias|(}{N}, {len}{nawias|(}{numeryZ|numery}{nawias|)}{nawias|)}{pFor|:}', '            {oknoU|okno}, {celU|cel} {rowna|=} {numeryZ|numery}{wycinek|[}{odU|i - N}{wycinek|:}{iU|i}{wycinek|]}, {numeryZ|numery}{indeks|[}{iU|i}{indeks|]}',
      `            {xU|x} {rowna|=} ${T}{cat}{nawias|(}{listaE|[}{E}{wiersz|[}{tU|t}{wiersz|]} {pForO|for} {tU|t} {pForO|in} {oknoU|okno}{listaE|]}{nawias|)}`, `            {pU|p} {rowna|=} ${T}{softmax}{nawias|(}{W} {malpa|@} {xU|x} {plus|+} {b}, {dim}{rownaP|=}{dim0|0}{nawias|)}`,
      `            {dzU|dz} {rowna|=} {pU|p} {minusT|-} ${T}{eye}{nawias|(}{siedem|7}{nawias|)}{wierszE|[}{celU|cel}{wierszE|]}`, '            {dxU|dx} {rowna|=} {dzU|dz} {malpaL|@} {W}', `            {W} {rowna|=} {W} {minusG|-} {lr|${KROK}} {razyL|*} ${T}{outer}{nawias|(}{dzU|dz}, {xU|x}{nawias|)}`, `            {b} {rowna|=} {b} {minusG|-} {lr|${KROK}} {razyL|*} {dzU|dz}`,
      '            {pFor|for} {qU|q}, {tU|t} {pFor|in} {enum|enumerate}{nawias|(}{oknoU|okno}{nawias|)}{pFor|:}', `                {E}{wierszZ|[}{tU|t}{wierszZ|]} {rowna|=} {E}{wiersz|[}{tU|t}{wiersz|]} {minusG|-} {lr|${KROK}} {razyL|*} {dxU|dx}{kawalek|[2 * q:2 * q + 2]}`];
  },
  rysUczenie() {
    const TN = TOR[S.N], o = TN[S.n]; $('#runda').value = S.n; $('#ucz-runda').innerHTML = `okno ${S.N}, ${h('runda', 'po rundzie')} <b>${S.n}</b>, średni błąd: ${h('@ub:0', fx(o.blad, 3))}, poprawne zdania: ${h('@us:0', pc(o.sz))}`;
    if (this.uczN === S.n + ',' + S.N) return; this.uczN = S.n + ',' + S.N;
    const kr = []; for (let r = 0; r <= S.n; r += 10) kr.push(r);
    $('#ucz-plansza').innerHTML = this.plansza(this.osieP() + SL.map((_, i) => w(`@uE:${i}`, `<path class="slad" d="M${kr.map(r => `${uX(TN[r].E[i][0]).toFixed(1)} ${uY(TN[r].E[i][1]).toFixed(1)}`).join('L')}"/>`)).join('') + this.punkty(o.E, 'uE', -1, [0, 4, 5]), 'Droga tokenów w czasie nauki');
    const A = 44, B = 420, G = 30, D = 190, mx = TN[0].blad, xx = i => A + i / RUND * (B - A), yy = v => D - v / mx * (D - G);
    $('#ucz-blad').innerHTML = svg(430, 214, w('ukrzywa', txt(8, 16, 'średni błąd', 'os') + `<path class="siatka" d="M${A} ${G - 6}V${D}H${B}"/>` + txt(A - 6, G + 5, fx(mx), 'osm', 'text-anchor="end"') + txt(A - 6, D + 4, '0', 'osm', 'text-anchor="end"') + [0, 250, 500, 750, 1000].map(v => txt(v === RUND ? B - 6 : xx(v), D + 16, v, 'osm', 'text-anchor="middle"')).join('') + `<path class="wek cienka" d="M${TN.filter((_, i) => i % 10 === 0).map((q, i) => `${xx(i * 10).toFixed(1)} ${yy(q.blad).toFixed(1)}`).join('L')}"/>`)
      + w('minimum', `<path class="minim" d="M${A} ${yy(NAJO[S.N])}H${B}"/>` + txt(B, yy(NAJO[S.N]) + 17, `najmniej, ile się da: ${fx(NAJO[S.N], 3)}`, 'os', 'text-anchor="end"')) + w('@ub:0', `<circle class="pkt" cx="${xx(S.n)}" cy="${yy(o.blad)}" r="6"/>`), 'Średni błąd po kolejnych rundach');
    const [ok, cel] = this.przyklad(), u = poprawkaO(o, ok, cel), M = mw('minusM', mo('−')), R = mw('rownaM', mo('=')), OK = mw('okolo', mo('≈')), LE = mw('strzM', mo('←')), LR = mw('lrM', mn(fx(KROK))), dz = mw('ndzM', mWek('dz')), dx = mw('ndxM', mWek('dx')), W = mw('WM', mWek('W')), x = mw('xM', mWek('x')), dzT = mw('dzTM', `<msup>${mWek('dz')}<mo>⊤</mo></msup>`), od = '<mspace width="0.2em"/>';
    const n = (k, v) => mw(k, mn(fx(v, 3))), wi = (k, v, d = 0) => mMac([v.map((a, i) => n(`@${k}:${i + d}`, a))]), r = (a, c, k) => `<tr><td>${math(a, 1)}<div class="k podR">${zn(k)}</div></td><td><div>${math(c, 1)}</div></td></tr>`, code = i => this.uczKod[i].trim(), Eq = q => mw(`Eok${q}`, `<msub><mrow>${mWek('E')}</mrow><mrow><mi>${esc(ok[q] ? SL[ok[q]] : 'kropka')}</mi></mrow></msub>`), kaw = (v, q) => v.slice(2 * q, 2 * q + 2);
    $('#ucz-wzory').innerHTML = `<table class="wzory szer"><tr class="naglowek"><th>Poprawka: po ${esc(slowa_(ok))} stoi ${esc(q_(cel))}</th><th>Z liczbami po rundzie ${S.n}</th></tr>${r(dz + R + mw('pM', mWek('p')) + M + mw('tM', mWek('t')), dz + OK + wi('np', u.p) + M + wi('nt', SL.map((_, i) => +(i === cel))), code(16))}${r(dx + R + dz + od + W, dx + OK + wi('nd', u.dz) + mMac(o.W.map((q, a) => q.map((v, b) => n(`@nW:${a},${b}`, v)))) + OK + wi('ng', u.dx), code(17))}${r(W + LE + W + M + LR + dzT + x, dzT + x + OK + mMac(u.dz.map((v, i) => [n('@nd:' + i, v)])) + wi('nx', u.x) + OK + mMac(u.dz.map((v, i) => u.x.map((y, k) => n(`@nw:${i},${k}`, v * y)))), code(18))}${r(mw('bM', mWek('b')) + LE + mw('bM', mWek('b')) + M + LR + dz, LR + dz + OK + LR + wi('nd', u.dz), code(19))}${ok.map((_, q) => r(Eq(q) + LE + Eq(q) + M + LR + mw(`dxq${q}`, `<msub><mrow>${mWek('dx')}</mrow><mrow>${mn(q)}</mrow></msub>`), Eq(q) + LE + wi('nx', kaw(u.x, q), 2 * q) + M + LR + wi('ng', kaw(u.dx, q), 2 * q) + OK + wi('nn', kaw(u.x, q).map((v, k) => v - KROK * u.dx[2 * q + k]), 2 * q), code(21))).join('')}</table>`;
    $('#ucz-wniosek').innerHTML = zn(`Po ${RUND} rundach błąd to ${fx(TN[RUND].blad, 3)} przy granicy {minimum|${fx(NAJO[S.N], 3)}}. Na górze strony są te liczby zaokrąglone do jednego miejsca. Poniżej jedna poprawka rozpisana w równaniach. Gradient {dxU|dx} jest sklejony tak samo jak x, więc trzeba go pociąć z powrotem na kawałki: każdy poprawia embedding swojego tokenu.`);
  },
  granice: () => `Przy oknie ${S.N} szansa na poprawne zdanie to {@szansa:0|${pc(L.szansa[0])}}. Okno ma jednak sztywny rozmiar. Wystarczy „kot bardzo bardzo lubi”, a przy oknie na trzy słowa „kot” znów z niego wypada. Można brać coraz większe okno, ale każde miejsce potrzebuje własnych wag i uczy się od nowa, co znaczy „kot” akurat tam. Przy słowniku 50 000 tokenów, 768 liczbach na token i oknie na 1000 tokenów sama macierz W miałaby 38,4 miliarda wag. W części 8 zrobimy krok w stronę programu, który przyjmie dowolną liczbę tokenów bez dokładania wag.`,

  // ---------- jedno, dwa czy trzy słowa ----------
  rysPorownanie() {
    $('#por-tabela').innerHTML = `<table><tr><th>Okno</th><th>Kształt W</th><th>Liczb razem</th><th>Najmniejszy możliwy błąd</th><th>Błąd po nauce</th><th>Poprawne zdania</th></tr>${[1, 2, 3].map(N => `<tr><td>${ileSlow(N)}</td><td>[7, ${2 * N}]</td><td>${21 + 14 * N}</td><td>${fx(NAJO[N], 3)}</td><td>${fx(TOR[N][RUND].blad, 3)}</td><td><b>${pc(szansaO(WAGI[N], N), 0)}</b></td></tr>`).join('')}</table>`;
    $('#por-okna').innerHTML = `<table><tr><th>Tekst</th>${[1, 2, 3].map(N => `<th>Okno: ${ileSlow(N)}</th>`).join('')}</tr>${this.poczatki.slice(1).map(t => `<tr><td>${esc(slowa_(t))}</td>${[1, 2, 3].map(N => { const p = pOkna(WAGI[N], [0, 0, 0, ...t].slice(-N)); return `<td>mleko ${pc(p[3], 0)}, kość ${pc(p[5], 0)}</td>`; }).join('')}</tr>`).join('')}</table>`;
  },
  zdanie(N) { const M = WAGI[N], t = Array(N).fill(0); for (let k = 0; k < OBR; k++) { const los = Math.random(), n = narast(pOkna(M, t.slice(-N))).filter((v, j) => j < 6 && v < los).length; t.push(n); if (!n) break; } return t.slice(N).map(v => SL[v]).join(' '); },
  losujZdania() {
    $('#por-zdania').innerHTML = [1, 2, 3].map(N => { const z = Array.from({ length: 10 }, () => this.zdanie(N)), d = z.map(v => ZDANIA.includes(v)); return `<div><h3>Okno: ${ileSlow(N)}, dobrych ${d.filter(Boolean).length} z 10</h3><ul class="zdania">${z.map((v, i) => `<li class="${d[i] ? '' : 'nie'}">${d[i] ? '✓' : '✗'} ${esc(v)}</li>`).join('')}</ul></div>`; }).join('');
  },

  proby: [
    ['Okno 2: „kot lubi”', s => ustawOkno(s, 2, [1, 2]), () => `W oknie jest i „lubi”, i „kot”, więc program wie, kto lubi: „mleko” ma ${pc(L.p[3])}, a „kość” ${pc(L.p[5])}. W części 6 było pół na pół.`],
    ['Okno 2: „kot bardzo lubi”', s => ustawOkno(s, 2, [1, 6, 2]), () => `Jedno słowo więcej i „kot” wypadł z okna. Program widzi tylko „bardzo lubi”: „mleko” ${pc(L.p[3])}, „kość” ${pc(L.p[5])}. Znowu zgaduje.`],
    ['Okno 3: „kot bardzo lubi”', s => ustawOkno(s, 3, [1, 6, 2]), () => `Trzecie miejsce w oknie wystarczyło: „mleko” ${pc(L.p[3])}, „kość” ${pc(L.p[5])}.`],
    ['Okno 3: „kot bardzo bardzo lubi”', s => ustawOkno(s, 3, [1, 6, 6, 2]), () => `„Kot” jest czwarty od końca, więc okno na trzy słowa go nie widzi. „mleko” ma ${pc(L.p[3])}, a „kość” ${pc(L.p[5])}. Takiego okna nie było też w nauce, więc te liczby są przypadkowe.`],
    ['Okno 2: odwrotnie, „lubi kot”', s => ustawOkno(s, 2, [2, 1]), () => { const j = L.p.indexOf(Math.max(...L.p)); return `Te same dwa punkty co w „kot lubi”, ale w innej kolejności, więc x jest inne i trafia na inne wagi. Najwyższą szansę ma teraz ${q_(j)}, ${pc(L.p[j])}. Kolejność słów ma znaczenie.`; }],
    ['Przed nauką', s => { s.E = E0.map(r => r.map(v => zao(v, 2))); s.W = SL.map(() => Array(2 * s.N).fill(0)); s.b = SL.map(() => 0); }, () => 'Punkty leżą przypadkowo, a W i b to same zera. Każdy token ma jedną siódmą, obojętnie co jest w oknie.'],
  ],
  get stanyTestu() {
    const z = (N, t, r = {}) => ({ N, ...structuredClone(WAGI[N]), tekst: [...Array(N).fill(0), ...t], ...r });
    return [z(3, [1, 6, 2], { q: 2 }), z(3, [], { los: 0.9, n: 0 }), z(2, [], { los: 0, n: 10 }), z(2, [1, 2, 3], { los: 0.5, q: 1, n: 100 }), z(3, [1, 6, 6, 6, 6, 6, 6, 6, 2], { los: 0.99, q: 1 }), { E: E0, W: SL.map(() => [0, 0, 0, 0]), b: SL.map(() => 0), los: 0.86 }, z(2, [2, 1], { E: SL.map((_, i) => [i - 3.5, 3.5 - i]), los: 0.01 })];
  },
  gotowe() {
    const zdN = i => () => ['napis', `"${ZDANIA[i]}"`, ['Jedno z czterech zdań. Każde kończy się kropką, bo program ma się nauczyć także tego, kiedy skończyć.']], mie = ['najstarszego tokenu okna', 'drugiego tokenu okna', 'trzeciego tokenu okna'];
    for (let q = 0; q < 3; q++) Object.assign(this.opisy, {
      [`eq${q}`]: () => ['wektor wierszowy', `e${'₀₁₂'[q]}`, [`Embedding ${mie[q]}, teraz ${q_(L.okno[q])}. W kodzie to E[okno[${q}]].`]], [`Wq${q}`]: () => ['macierz', `W${'₀₁₂'[q]}⊤`, [`Kolumny ${2 * q} i ${2 * q + 1} macierzy {W}, obrócone. To wagi miejsca ${q}. W kodzie W[:, ${2 * q}:${2 * q + 2}].`]],
      [`Eok${q}`]: () => { const t = this.przyklad()[0][q]; return ['wiersz macierzy', `E[${t}]`, [`Punkt tokenu ${q_(t)}, który stoi na miejscu ${q} okna.`]]; }, [`dxq${q}`]: () => ['kawałek gradientu', `dx[${2 * q}:${2 * q + 2}]`, [`Dwie liczby gradientu, które należą do miejsca ${q} okna.`]],
    });
    for (let i = 0; i < 4; i++) this.opisy[`zdN${i}`] = zdN(i);
    Object.assign(this.opisy, {
      nRazy: () => ['kształty', `${S.N} ×`, [`Ten sam rachunek ${S.N} razy, osobno dla każdego miejsca w oknie.`]],
      plusG: () => ['działanie', '+', ['Dodaje pole po polu. To, co dokłada każde miejsce okna, składa się na jedną ocenę.']], nrM: () => ['numer miejsca', 'miejsce w oknie', ['{strona0|Liczymy od zera}. Zero to najstarszy token okna.']], wycK: () => ['wycinek macierzy', '[:, a:b]', ['Sam dwukropek znaczy „wszystkie wiersze”. Za przecinkiem: kolumny od a, kończąc przed b. Dla miejsca 0 to 0:2, czyli kolumny 0 i 1.']],
      wierszeW: () => ['wybór wierszy', '[ ]', [`Zamiast jednego numeru można podać całą listę. Wychodzi po jednym wierszu na numer, kształt ${ks('Eo')}.`]], flat: () => ['metoda tensora', '.flatten()', ['Ustawia wszystkie liczby w jednym rzędzie, wiersz po wierszu. To dokładnie ta sama kolejność co po {cat|torch.cat}.']],
      malpaL: () => ['działanie', '@', ['Wektor stoi po lewej, przed macierzą, więc liczy się kolumnami: każda kolumna mnoży się parami z wektorem, a iloczyny się dodaje.']], malpaW: () => ['działanie', '@', [`Wektor razy wektor: ${2 * S.N} par liczb, jedna suma.`.replace('4 par', '4 pary')]], malpaQ: () => ['działanie', '@', ['Wagi jednego miejsca razy jeden embedding: [7, 2] razy [2] daje [7].']], transp: () => ['obrót macierzy', '.T', ['Zamienia wiersze z kolumnami.']],
      jP: () => ['zmienna', 'j', ['Numer następcy, od 0 do 6.']], jM: () => ['indeks', 'j', ['Numer następcy: od 0 do 6.']], kM: () => ['indeks', 'k', ['Numer, po którym biegnie suma.']], zeroS: () => ['początek sumy', '0', ['Pierwsza wartość k.']], koniecS: () => ['koniec sumy', String(2 * S.N - 1), [`Ostatnia wartość k: x ma ${2 * S.N} liczby, a {strona0|liczymy od zera}.`.replace('6 liczby', '6 liczb')]],
      xM: () => ['wektor wierszowy', 'x', ['Sklejone embeddingi okna. W kodzie to {x}.']], zM: () => ['wektor wierszowy', 'z', ['Siedem ocen w jednym wierszu. W kodzie to {z}.']], bM: () => ['wektor wierszowy', 'b', ['Przesunięcia. W kodzie to {b}.']], WM: () => ['macierz', 'W', [`Wagi warstwy, ${ks('W')}. W kodzie to {W}.`]], WTM: () => ['macierz', 'W⊤', [`W z zamienionymi wierszami i kolumnami, ${ks('WT')}.`]],
      razyM: () => ['działanie', '·', ['Zwykłe mnożenie dwóch liczb.']], Wjk: () => ['jedna liczba z macierzy', 'W[j, k]', ['Waga numer k dla następcy numer j.']], xk: () => ['jedna liczba z wektora', 'x[k]', ['Liczba numer k sklejonego wejścia.']], bj: () => ['jedna liczba z wektora', 'b[j]', ['Przesunięcie następcy numer j.']],
      zdania: () => ['lista napisów', 'zdania', ['Cały materiał do nauki: cztery zdania, te same co w częściach 5 i 6. Teraz każde jest osobno, żeby okno nie zaglądało do poprzedniego.']], zdanie: () => ['zmienna pętli', 'zdanie', ['Po kolei każde z czterech zdań.']], numeryZ: () => ['lista numerów', 'numery', [`Zdanie jako numery, z ${S.N} kropkami z przodu. Pierwsze: [${[...Array(S.N).fill(0), ...ZDN[0]].join(', ')}].`]], plusL: () => ['działanie na listach', '+', ['Skleja dwie listy w jedną.']], len: () => ['funkcja', 'len', ['Mówi, ile elementów ma lista.']],
      iU: () => ['zmienna pętli', 'i', ['Miejsce w zdaniu, które program ma odgadnąć.']], odU: () => ['początek wycinka', 'i - N', [`${S.N} miejsca przed odgadywanym tokenem. Wycinek kończy się przed i, więc odpowiedź do okna nie wchodzi.`]], oknoU: () => ['lista numerów', 'okno', [`${S.N} tokeny stojące przed odgadywanym.`]], celU: () => ['liczba', 'cel', ['Token, który w zdaniu naprawdę stoi dalej. Prawidłowa odpowiedź.']],
      xU: () => ['wektor', 'x', ['Sklejone embeddingi okna ze zdania.']], pU: () => ['wektor, prawdopodobieństwa', 'p', ['Co program sądzi teraz o tym, co stoi po tym oknie.']], tU: () => ['zmienna pętli', 't', ['Numer tokenu z okna.']], qU: () => ['zmienna pętli', 'q', ['Numer miejsca w oknie, od 0.']], enum: () => ['funkcja', 'enumerate', ['Daje pary: numer kolejny i element listy. Tutaj miejsce w oknie i token, który na nim stoi.']],
      kawalek: () => ['wycinek wektora', '[2q : 2q + 2]', ['Dwie liczby gradientu, które należą do miejsca q. To odwrotność sklejania.']], dzU: () => ['wektor, gradient', 'dz', ['Jak błąd zależy od każdej z siedmiu ocen, [7]. Ten sam wzór co w części 4.']], dxU: () => ['wektor, gradient', 'dx', [`Jak błąd zależy od każdej liczby {x}, ${ks('x')}. Pary liczb należą do kolejnych miejsc okna.`]],
      minusT: () => ['działanie', '−', ['Prawdopodobieństwa minus prawidłowa odpowiedź.']], minusG: () => ['działanie', '−', ['Odejmujemy gradient, bo chcemy, żeby błąd malał.']], lr: () => ['stała, wybiera ją człowiek', fx(KROK), ['Wielkość kroku.']], razyL: () => ['działanie', '*', ['Jedna liczba razy cały tensor: mnoży każde pole osobno.']], outer: () => ['funkcja', 'torch.outer', [`Każda liczba pierwszego wektora razy każda liczba drugiego. Z [7] i ${ks('x')} robi ${ks('W')}, czyli kształt {W}.`]],
      wierszZ: () => ['zapis do wiersza', '[ ]', ['Po lewej stronie znaku = nawias mówi, który wiersz podmienić. Gdy ten sam token stoi w oknie dwa razy, poprawi się dwa razy.']],
      seed: () => ['funkcja', 'torch.manual_seed', ['Ustawia początek losowania, więc za każdym razem wychodzą te same „przypadkowe” liczby.']], ziarno: () => ['stała, wybiera ją człowiek', String(ZIARNO), ['Dowolna liczba całkowita. Ta jest wybrana tak, żeby punkty było dobrze widać przy obu oknach.']], randn: () => ['funkcja', 'torch.randn', ['Tabela przypadkowych liczb, najczęściej bliskich zera. Punkty muszą zacząć w różnych miejscach.']], dwaS: () => ['stała, wybiera ją człowiek', '2', ['Ile liczb dostaje jeden token.']],
      zeros: () => ['funkcja', 'torch.zeros', ['Tensor z samymi zerami o podanym kształcie. Na starcie każdy następca jest tak samo prawdopodobny.']], runda: () => ['zmienna pętli', 'runda', [`Jedno przejście przez cztery zdania, czyli ${OKNA[S.N].length} przykładów.`]], sRund: () => ['stała', String(RUND), [`Liczba rund. Razem ${RUND} × ${OKNA[S.N].length} = ${RUND * OKNA[S.N].length} poprawek.`]],
      minimum: () => ['granica', fx(NAJO[S.N], 3), [`Mniejszego błędu nie da się osiągnąć przy takim oknie. Zera nie będzie nigdy, bo zdanie może zacząć się od „kot” albo od „pies”, a dalej może stać „lubi” albo „bardzo”.`]], strzM: () => ['przypisanie', '←', ['Policz prawą stronę i wstaw pod nazwę z lewej.']], minusM: () => ['działanie', '−', ['Odejmowanie pole po polu.']], lrM: () => ['stała', fx(KROK), ['Wielkość kroku.']],
      pM: () => ['wektor wierszowy', 'p', ['Prawdopodobieństwa po tym oknie.']], tM: () => ['wektor wierszowy', 't', ['Prawidłowa odpowiedź: jedynka przy właściwym tokenie. W kodzie to torch.eye(7)[cel].']], ndzM: () => ['wektor wierszowy', 'dz', ['Gradient ocen. W kodzie to {dzU|dz}.']], ndxM: () => ['wektor wierszowy', 'dx', ['Gradient sklejonego wejścia. W kodzie to {dxU|dx}.']], dzTM: () => ['kolumna', 'dz⊤', ['Gradient ocen ustawiony w kolumnę. W kodzie robi to {outer|torch.outer}.']],
    });
    $('#los').innerHTML = `${h('los', 'los')} <output></output><input type="range" min="0" max="0.99" step="0.01" aria-label="los">`;
    $('#los input').oninput = e => { S.los = +e.target.value; odswiez(); };
    $('#nastepny').onclick = () => { S.tekst = this.gotoweZdanie() ? Array(S.N).fill(0) : L.po; S.los = losuj(); odswiez(); };
    $('#dokonca').onclick = () => { while (!this.gotoweZdanie()) { S.tekst = L.po; S.los = losuj(); L = this.licz(S); } odswiez(); };
    const od = () => { const { k, n } = S; Object.assign(S, structuredClone(this.start), { k, n }); };
    $('#odnowa').onclick = () => { od(); $('#proba').textContent = ''; odswiez(); };
    $('#okna').onclick = e => { const b = e.target.closest('[data-okno]'); if (!b) return; ustawOkno(S, +b.dataset.okno, S.tekst.slice(S.N)); $('#proba').textContent = ''; odswiez(); };
    $('#start').onclick = e => { const b = e.target.closest('[data-start]'); if (!b) return; S.tekst = [...Array(S.N).fill(0), ...this.poczatki[b.dataset.start]]; odswiez(); $(`[data-start="${b.dataset.start}"]`).focus({ preventScroll: true }); };
    $('#miejsca').onclick = e => { const b = e.target.closest('[data-miejsce]'); if (!b) return; S.q = +b.dataset.miejsce; odswiez(); $(`[data-miejsce="${S.q}"]`).focus({ preventScroll: true }); };
    $('#proby').innerHTML = this.proby.map(([t], i) => `<button type="button" class="jasny" data-proba="${i}">${esc(t)}</button>`).join('');
    $('#proby').onclick = e => { const b = e.target.closest('[data-proba]'); if (!b) return; od(); const [, f, op] = this.proby[b.dataset.proba]; f(S); odswiez(); $('#proba').textContent = op(); };
    suwaki($('#suwaki'), [0, 1].map(k => [`@wq:${k}`, k ? 'w górę' : 'w prawo', () => S.E[S.tekst.slice(-S.N)[S.q]][k], v => { S.E[S.tekst.slice(-S.N)[S.q]][k] = v; }, -ZP, ZP]));
    const P = $('#plansza'), gdzie = e => { const r = P.querySelector('svg').getBoundingClientRect(), z = v => zao(Math.max(-ZP, Math.min(ZP, v)), 1); return [z((e.clientX - r.left) / r.width * 2 * ZP - ZP), z(ZP - (e.clientY - r.top) / r.height * 2 * ZP)]; };
    P.addEventListener('pointerdown', e => { const [x, y] = gdzie(e), b = S.E.map((q, i) => [Math.hypot(q[0] - x, q[1] - y) - (i === L.okno[S.q]) * .15, i]).sort((a, c) => a[0] - c[0])[0]; if (b[0] > .45) return; P.ciag = b[1]; P.setPointerCapture(e.pointerId); e.preventDefault(); });
    P.addEventListener('pointermove', e => { if (P.ciag === undefined) return; e.stopPropagation(); const [x, y] = gdzie(e); if (S.E[P.ciag] + '' === [x, y] + '') return; S.E[P.ciag] = [x, y]; odswiez(); });
    for (const z of ['pointerup', 'pointercancel']) P.addEventListener(z, () => { P.ciag = undefined; });
    $('#gl-wstep').innerHTML = zn('Mnożenie {W} przez sklejone {x} można rozciąć na osobne rachunki: każde miejsce okna używa tylko swoich dwóch kolumn. Każde dokłada do siedmiu ocen własne liczby, a warstwa je dodaje.');
    $('#ucz-wstep').innerHTML = zn('Przykład do nauki to teraz okno i token, który stoi za nim. Reszta jest jak w części 6. Przesuwaj {runda|rundy} i patrz, jak „kot” i „pies” rozchodzą się w różne strony. W części 6 schodziły się w jedno miejsce, bo program jeszcze nie umiał ich użyć.');
    $('#runda').oninput = e => { S.n = +e.target.value; odswiez(); }; $('#losuj10').onclick = () => this.losujZdania(); this.rysPorownanie(); this.losujZdania();
  },
};
function ustawOkno(s, N, t) { Object.assign(s, { N, tekst: [...Array(N).fill(0), ...t], q: Math.min(s.q, N - 1), ...structuredClone(WAGI[N]) }); }
start();

// Część 5: tekst jako numery i tabela 7 x 7. Wiersz to token teraz, kolumna to token następny. Bez embeddingu i bez warstw.
// Liczby w tabeli pochodzą z nauki pokazanej na dole strony (TOR), zaokrąglone do jednego miejsca.
const TEKST = 'kot lubi mleko . pies lubi kość . kot bardzo lubi mleko . pies bardzo lubi kość .';
const SL = [...new Set(('. ' + TEKST).split(' '))], NUM = ('. ' + TEKST).split(' ').map(s => SL.indexOf(s)), PARY = NUM.slice(1).map((b, i) => [NUM[i], b]);
const ZDANIA = TEKST.split(' .').map(z => z.trim()).filter(Boolean).map(z => z + ' .'), RUND = 200, KROK = 0.2, PETLA = 20;
const soft = z => { const e = z.map(Math.exp), s = e.reduce((a, b) => a + b, 0); return e.map(v => v / s); };
const narast = p => { let s = 0; return p.map(v => (s += v)); };
const szansa = P => ZDANIA.reduce((s, z) => { let a = 0, q = 1; for (const t of z.split(' ')) { const b = SL.indexOf(t); q *= P[a][b]; a = b; } return s + q; }, 0);
const TOR = (() => {                                                         // tabela, średni błąd i szansa na poprawne zdanie po każdej rundzie
  let W = SL.map(() => SL.map(() => 0)); const stan = () => { const P = W.map(soft); return { W: W.map(r => [...r]), P, blad: PARY.reduce((s, [a, b]) => s - Math.log(P[a][b]), 0) / PARY.length, sz: szansa(P) }; }, o = [stan()];
  for (let r = 0; r < RUND; r++) { for (const [a, b] of PARY) { const p = soft(W[a]); W[a] = W[a].map((v, j) => v - KROK * (p[j] - (j === b))); } o.push(stan()); }
  return o;
})();
const WAGI = TOR[RUND].W.map(r => r.map(v => zao(v, 1))), ILE = SL.map((_, a) => SL.map((_, b) => PARY.filter(q => q[0] === a && q[1] === b).length));
const q_ = i => `„${SL[i]}”`, losuj = () => Math.floor(Math.random() * 100) / 100, NAJ = PARY.reduce((s, [a, b]) => s - Math.log(ILE[a][b] / ILE[a].reduce((x, y) => x + y, 0)), 0) / PARY.length;
const razy = n => (n === 1 ? '1 raz' : `${n} razy`);
const czysty = t => t.replace(/[{}|"\\<>]/g, '');

const CZ = {
  start: { tekst: [0], los: 0.37, W: structuredClone(WAGI), n: RUND, ziarno: 7, wpis: 'pies lubi mleko .' },
  licz(s) {
    const l = { W: s.W, token: [s.tekst.at(-1)], krok: [s.tekst.length - 1], los: [s.los] };
    l.z = s.W[l.token[0]]; l.e = l.z.map(Math.exp); l.suma = [l.e.reduce((a, b) => a + b, 0)]; l.p = l.e.map(v => v / l.suma[0]); l.c = narast(l.p);
    l.m = l.c.map((v, j) => +(j < 6 && v < s.los)); l.nowy = [l.m.reduce((a, b) => a + b, 0)]; l.po = [...s.tekst, l.nowy[0]]; l.o = SL.map((_, j) => +(j === l.token[0]));
    l.P = s.W.map(soft); l.szansa = [szansa(l.P)];
    let x = s.ziarno * 7919 + 13; const r = () => (x = (x * 16807) % 2147483647) / 2147483647; r(); r();
    l.zdania = Array.from({ length: 10 }, () => { const z = []; let t = 0; do { const c = narast(l.P[t]), u = r(); t = c.findIndex((v, j) => j === 6 || v >= u); z.push(t); } while (t && z.length < 12); return z; });
    return l;
  },
  wymiary: (() => {
    const s7 = ['Siedem, bo tyle tokenów ma słownik. Po jednej liczbie na każdy token, który może być następny.'], v = co => ({ co, d: [[7, s7]] }), m = (co, a = ['Siedem wierszy: po jednym na każdy token, który może stać teraz.'], b = ['Siedem kolumn: po jednej na każdy token, który może być następny.']) => ({ co, d: [[7, a], [7, b]] });
    return { W: m('Tabela ocen.'), z: v('Oceny następnych tokenów.'), e: v('Potęgi ocen.'), p: v('Prawdopodobieństwa następnych tokenów.'), c: v('Prawdopodobieństwa dodawane po kolei.'), m: v('Wynik porównania.'), o: { co: 'Token zapisany jako jedynka i zera.', d: [[7, ['Siedem miejsc, po jednym na każdy token słownika.']]] }, uP: m('Prawdopodobieństwa po wybranej rundzie.'), ile: m('Ile razy para wystąpiła w tekście.') };
  })(),
  kod() {
    const T = '{torch}{kropka|.}', l = []; let nr = 0;
    const d = (k = '', n, id) => l.push([++nr, k, n === '[ ]' ? h('skal', '[ ]') : n ? kszH(n) : '', id]);
    d('{import|import} {torch}'); d();
    d(`{slownik} {rowna|=} {listaS|[}${SL.map((s, i) => `{@sl:${i}|"${s}"}`).join(', ')}{listaS|]}`, '', 'slownik'); d();
    const sz = SL.map((_, j) => Math.max(...S.W.map(r => kod(r[j]).length)));
    S.W.forEach((r, i) => d(`${i ? ' '.repeat(18) : `{W} {rowna|=} ${T}{tensor}{nawias|(}{lista2|[}`}{lista2|[}${r.map((a, j) => ' '.repeat(sz[j] - kod(a).length) + `{@W:${i},${j}|${kod(a)}}`).join(', ')}{lista2|]}${i === 6 ? '{lista2|]}{nawias|)}' : ','}`, i ? '' : 'W', 'W'));
    d(); d(`{tekst} {rowna|=} {listaT|[}{slownik}{kropkaL|.}{index}{nawias|(}{@tk:0|"${SL[S.tekst[0]]}"}{nawias|)}{listaT|]}`, '', 'tekst'); d();
    d(`{pFor|for} {krok} {pFor|in} {range}{nawias|(}{s20|${PETLA}}{nawias|)}{pFor|:}`, '', 'petla');
    d('    {token} {rowna|=} {tekst}{indeks|[}{ostatni|-1}{indeks|]}', '', 'token');
    d('    {z} {rowna|=} {W}{wiersz|[}{token}{wiersz|]}', 'z', 'z');
    d(`    {p} {rowna|=} ${T}{softmax}{nawias|(}{z}, {dim}{rownaP|=}{dim0|0}{nawias|)}`, 'p', 'p');
    d(`    {c} {rowna|=} ${T}{cumsum}{nawias|(}{p}, {dim}{rownaP|=}{dim0|0}{nawias|)}`, 'c', 'c');
    d(`    {los} {rowna|=} ${T}{rand}{nawias|(}{pusty|()}{nawias|)}`, '[ ]', 'los');
    d('    {nowy} {rowna|=} {int}{nawias|(}{nawiasG|(}{c} {mniejsze|<} {los}{nawiasG|)}{sum|.sum()}{nawias|)}', '', 'nowy');
    d('    {tekst}{append|.append}{nawias|(}{nowy}{nawias|)}', '', 'dodaj'); d();
    d('{print}{nawias|(}{spacja|" "}{join|.join}{nawias|(}{slownik}{indeks|[}{tPetli|t}{indeks|]} {pForG|for} {tPetli|t} {pForG|in} {tekst}{nawias|)}{nawias|)}', '', 'druk');
    return l;
  },
  warstwaLinii: l => l,
  sledzone(n) { return ({ slownik: ['sl'], z: ['z'], p: ['z', 'e', 'p'], c: ['p', 'c'], los: ['p', 'c'], nowy: ['p', 'c', 'm'] }[KR.l] ?? []).includes(n); },

  kroki: (() => {
    const tk = () => L.token[0], dwa = () => L.p.map((v, j) => [v, j]).sort((a, b) => b[0] - a[0]).slice(0, 2), pr = j => `{@p:${j}|${fx(L.p[j] * 100, 1)}%}`;
    return [
      { t: () => 'Generator tekstu, który patrzy na jedno słowo', h: () => `Cały program ma jedną tabelę {W} i jedną pętlę. Bierze ostatni {tok|token}, odczytuje jego wiersz z tabeli, zamienia go na {p|prawdopodobieństwa} i losuje, co będzie dalej. Potem dopisuje wynik i zaczyna od nowa. Duży {llm|model językowy} pracuje w tej samej pętli. Różni się tym, skąd bierze oceny.` },
      { l: 'slownik', t: () => 'slownik: siedem tokenów', h: () => `{tok|Token} to kawałek tekstu, który program traktuje jako jedną całość. U nas to całe słowo albo kropka. Komputer liczy na liczbach, więc token zastępujemy jego {@sl:2|numerem} na tej liście. Numer niczego nie mierzy: „lubi” ma 2 tylko dlatego, że stoi na miejscu numer 2.` },
      { l: 'W', t: () => 'W: jedna ocena dla każdej pary', h: () => `{wierszP|Wiersz} mówi, który token stoi teraz, a {kolumnaP|kolumna}, który mógłby być następny. Na przecięciu jest ocena tej pary: im wyższa, tym chętniej program tak napisze. Par jest 7 × 7, więc uczy się 49 liczb. Skąd się wzięły, jest niżej, w „Skąd się wzięły liczby w tabeli”.` },
      { l: 'tekst', t: () => 'tekst: lista numerów', h: () => `Zaczynamy od jednego tokenu, ${q_(S.tekst[0])}, a {index} zamienia słowo na numer {@tk:0|${S.tekst[0]}}. ${S.tekst[0] === 0 ? 'Kropka to dobry początek, bo po niej w naszym tekście zaczyna się nowe zdanie.' : 'Pierwszy token możesz zmienić przyciskami po prawej.'}` },
      { l: 'petla', t: () => 'Pętla: jeden obrót to jeden nowy token', h: () => `Wcięte linie wykonują się {s20|${PETLA}} razy. Teraz oglądasz obrót numer {@krok:0|${L.krok[0]}}. Przycisk „Następny token” przechodzi do kolejnego.` },
      { l: 'token', t: () => 'token: ostatni token tekstu', h: () => `Numer {ostatni|-1} znaczy „ostatni”. Teraz to {@token:0|${tk()}}, czyli ${q_(tk())}. Wszystko, co stało wcześniej, program w tym miejscu pomija. To jego największa wada.` },
      { l: 'z', t: () => 'z: jeden wiersz z tabeli', h: () => `Bierzemy z tabeli wiersz numer {@token:0|${tk()}}. Żadnego liczenia, samo odczytanie siedmiu ocen: po jednej dla każdego tokenu, który może być następny.` },
      { l: 'p', t: () => 'p: oceny stają się prawdopodobieństwami', h: () => { const [a, b] = dwa(); return `Znany z części 2 {softmax}: potęga, a potem dzielenie przez sumę. Po ${q_(tk())} najbardziej prawdopodobne są ${q_(a[1])}, ${pr(a[1])}, i ${q_(b[1])}, ${pr(b[1])}. Żadna liczba nie jest równa zero, więc program czasem napisze coś dziwnego.`; } },
      { l: 'c', t: () => 'c: prawdopodobieństwa ustawione jedno za drugim', h: () => 'Dodajemy po kolei: pierwsze, pierwsze dwa, pierwsze trzy. Powstaje pasek od 0 do 1, na którym każdy token ma odcinek tak długi, jak jest prawdopodobny. Liczby w {c} to {koniecOdc|końce tych odcinków}.' },
      { l: 'los', t: () => 'los: jedna przypadkowa liczba', h: () => `Liczba od 0 do 1, każda tak samo możliwa. To jedyny przypadek w całym programie. Teraz wypadło {@los:0|${fx(S.los)}}. Przesuń suwak pod paskiem, a sam wybierzesz los.` },
      { l: 'nowy', t: () => 'nowy: w czyj odcinek trafił los', h: () => `Liczymy, ile odcinków skończyło się przed losem. Tyle odcinków trzeba pominąć, więc ta liczba jest od razu {numerO|numerem} trafionego tokenu: {@nowy:0|${L.nowy[0]}}, czyli ${q_(L.nowy[0])}. Długie odcinki trafia się częściej, i o to chodzi.` },
      { l: 'dodaj', t: () => 'Nowy token trafia na koniec tekstu', h: () => `Tekst ma teraz ${L.po.length} tokeny, a następny obrót zacznie od ${q_(L.nowy[0])}. Tak działa każdy generator tekstu: to, co sam napisał, staje się jego wejściem.`.replace(/(\d+) tokeny/, (_, n) => `${n} ${+n % 10 > 1 && +n % 10 < 5 && (n < 12 || n > 14) ? 'tokeny' : 'tokenów'}`) },
      { l: 'druk', t: () => 'Z powrotem na słowa', h: () => 'Pętla się skończyła. Każdy numer zamieniamy na słowo ze {slownik|słownika} i łączymy spacjami.' },
      { t: () => 'Teraz Twoja kolej', h: () => `Klikaj „Następny token” i patrz na mapę: tekst to spacer po strzałkach. Po kilku zdaniach trafisz na „kot lubi kość”. Przy słowie „lubi” program nie pamięta już, kto lubi. Naprawi to dopiero patrzenie na kilka tokenów naraz.` },
    ];
  })(),

  opisy: {
    tok: () => ['pojęcie', 'token', ['Najmniejszy kawałek tekstu, na jakim pracuje model. U nas całe słowo albo kropka.', 'W dużych modelach to często fragment słowa. Dzięki temu da się zapisać każdy tekst, także słowo, którego nie było w nauce.']],
    llm: () => ['pojęcie', 'model językowy', ['Program, który dla podanego tekstu daje prawdopodobieństwa następnego tokenu. LLM to po angielsku „large language model”, duży model językowy. Nasz też spełnia ten opis, tylko ma 49 liczb.']],
    slownik: () => ['lista słów', 'slownik', [`Wszystkie tokeny, jakie zna program, w kolejności, w jakiej pierwszy raz pojawiły się w tekście do nauki. Miejsce na liście to numer tokenu.`, 'W nazwie nie ma polskiej litery, bo nazwy w kodzie zwykle pisze się bez nich.']],
    listaS: () => ['lista', '[ ]', ['Lista napisów. Napis w Pythonie stoi w cudzysłowie, a przecinek oddziela kolejne elementy.']],
    listaT: () => ['lista', '[ ]', ['Lista z jednym elementem. Zwykła lista Pythona, nie tensor, bo będzie rosła.']],
    W: () => ['macierz, parametr, uczy się', 'W', ['Tabela ocen, kształt {@ks:W|[7, 7]}. Wiersz: token teraz. Kolumna: token następny.', 'Oceny mogą być dowolne, także ujemne. Liczy się tylko, o ile różnią się w obrębie wiersza.']],
    wierszP: () => ['tabela W', 'wiersz', ['Wszystko, co program wie o jednym tokenie: siedem ocen tego, co może po nim stać.']],
    kolumnaP: () => ['tabela W', 'kolumna', ['Jeden kandydat na następny token. Kolumny stoją w tej samej kolejności co {slownik}.']],
    tekst: () => ['lista numerów', 'tekst', [`Tokeny napisane do tej pory: [${S.tekst.join(', ')}]. Rośnie o jeden w każdym obrocie pętli.`]],
    index: () => ['metoda listy', '.index', ['Szuka na liście podanego napisu i oddaje jego miejsce. {strona0|Liczymy od zera}. Gdy napisu nie ma, Python zgłasza błąd.']],
    kropkaL: () => ['składnia Pythona', '.', ['Kropka znaczy „weź to ze środka”: funkcję, którą ma każda lista.']],
    krok: () => ['zmienna pętli', 'krok', [`Numer obrotu, od 0 do ${PETLA - 1}. Teraz {@krok:0|${L.krok[0]}}. Żadna linia go nie używa, służy tylko do liczenia obrotów.`]],
    range: () => ['funkcja', 'range', ['Daje kolejne liczby całkowite. range(20) to liczby od 0 do 19, range(7) od 0 do 6.']],
    s20: () => ['stała', String(PETLA), ['Ile tokenów dopisać. Można wybrać dowolną liczbę, tabela się od tego nie zmienia.']],
    token: () => ['liczba', 'token', [`Numer tokenu, który stoi teraz: {@token:0|${L.token[0]}}, czyli ${q_(L.token[0])}.`]],
    ostatni: () => ['stała', '-1', ['Ujemny numer liczy od końca: −1 to ostatni element, −2 przedostatni.']],
    wiersz: () => ['wybór wiersza', '[ ]', ['Nawias kwadratowy za macierzą z jednym numerem w środku bierze cały wiersz o tym numerze. Z kształtu [7, 7] zostaje [7].']],
    z: () => ['wektor, oceny', 'z', [`Wiersz numer ${L.token[0]} tabeli {W}. W częściach 2 i 4 takie oceny liczyła cała sieć, tu są gotowe do odczytania.`]],
    e: () => ['wektor, w środku softmax', 'exp(z)', ['Liczba e ≈ 2,718 podniesiona do potęgi każdej oceny. Dzięki temu wszystkie są dodatnie. W kodzie jej nie widać, bo {softmax} liczy ją w środku.']],
    p: () => ['wektor, prawdopodobieństwa', 'p', ['Siedem liczb od 0 do 1, razem 1. Każda mówi, jak często ten token ma się pojawić po obecnym.']],
    softmax: () => ['funkcja', 'softmax', ['Zamienia oceny na prawdopodobieństwa: e do potęgi każdej oceny, a potem dzielenie przez sumę.', `Teraz suma to {@suma:0|${fx(L.suma[0], 4)}}.`]],
    dim: () => ['parametr funkcji', 'dim', ['Wymiar, wzdłuż którego funkcja ma liczyć.']], dim0: () => ['wartość parametru', '0', ['Numer wymiaru. Wektor ma tylko jeden, więc ma on numer 0.']],
    rownaP: () => ['składnia Pythona', '=', ['W nawiasie funkcji ten znak mówi, który parametr ustawiamy.']],
    c: () => ['wektor, sumy narastające', 'c', ['Końce odcinków na pasku od 0 do 1. Każda liczba to suma wszystkich prawdopodobieństw do tego miejsca, więc ostatnia zawsze wynosi 1.']],
    cumsum: () => ['funkcja', 'torch.cumsum', ['Suma narastająca, po angielsku cumulative sum. Z [a, b, c] robi [a, a + b, a + b + c].']],
    koniecOdc: () => ['pasek', 'koniec odcinka', ['Odcinek tokenu zaczyna się tam, gdzie skończył się poprzedni, a kończy w swojej liczbie z {c}. Jego długość to {p}.']],
    los: () => ['liczba przypadkowa', 'los', [`Teraz {@los:0|${fx(S.los)}}. W prawdziwym programie ma więcej cyfr po przecinku. Tu ma dwie, żeby dało się ją porównać w pamięci.`]],
    rand: () => ['funkcja', 'torch.rand', ['Losuje liczby od 0 do 1, bez samej jedynki. Każda jest tak samo możliwa.']],
    pusty: () => ['kształt', '()', ['Pusty nawias to kształt bez wymiarów, czyli prośba o {skalar|jedną liczbę}. Dla (3,) wylosowałaby trzy.']],
    skal: () => ['kształt tensora', '[ ]', ['Puste nawiasy: brak wymiarów, czyli {skalar|jedna liczba}.']],
    nowy: () => ['liczba', 'nowy', [`Numer wylosowanego tokenu: {@nowy:0|${L.nowy[0]}}, czyli ${q_(L.nowy[0])}.`]],
    int: () => ['funkcja', 'int', ['Zamienia tensor z jedną liczbą na zwykłą liczbę całkowitą, żeby lista {tekst} zawierała same zwykłe numery.']],
    nawiasG: () => ['grupowanie', '( )', ['Najpierw policz to, co w środku.']],
    mniejsze: () => ['porównanie', '<', ['Sprawdza każdą liczbę z {c} osobno: czy odcinek skończył się przed losem. Tak liczy się w dodawaniu jako 1, nie jako 0.']],
    m: () => ['wektor zer i jedynek', 'c < los', ['Jedynka: ten odcinek skończył się przed losem. Zero: los trafił w ten odcinek albo wcześniejszy.']],
    sum: () => ['metoda tensora', '.sum()', ['Dodaje wszystkie liczby. Suma zer i jedynek to liczba jedynek.']],
    numerO: () => ['dlaczego to działa', 'liczba pominiętych = numer', ['Gdy los pominie zero odcinków, trafia w token 0. Gdy pominie dwa, czyli tokeny 0 i 1, trafia w token 2.']],
    append: () => ['metoda listy', '.append', ['Dopisuje jeden element na koniec listy. Zmienia samą listę, więc nie potrzeba znaku =.']],
    print: () => ['funkcja', 'print', ['Wypisuje tekst na ekran.']], spacja: () => ['napis', '" "', ['Jedna spacja. Stanie między słowami.']],
    join: () => ['metoda napisu', '.join', ['Skleja listę słów w jeden napis i wstawia między nie to, co stoi przed kropką, tutaj spację.']],
    pForG: () => ['pętla w nawiasie', 'for … in …', ['Ta sama pętla zapisana w jednej linii: dla każdego t z listy weź to, co stoi przed słowem for.']],
    tPetli: () => ['zmienna pętli', 't', ['Po kolei każdy numer z listy {tekst}.']],
    strz: () => ['graf', 'strzałka', ['Wynik jednego działania wchodzi do następnego.']],
    petlaR: () => ['pętla', 'dopisz i powtórz', ['Wylosowany token trafia na koniec tekstu, więc w następnym obrocie to on jest ostatni.']],
    pasekO: () => ['pasek', 'od 0 do 1', ['Wszystkie prawdopodobieństwa ustawione jedno za drugim. Razem dają dokładnie 1.']],
    wyj: () => ['wynik programu', 'print', [`Program wypisze: ${L.po.map(t => SL[t]).join(' ')}`]],
  },
  komorka(n, a) {
    const [i, j] = a, c = (t, q, v) => `{@${t}:${q}|${nw(v)}}`, tk = L.token[0];
    switch (n) {
      case 'sl': return [`token numer ${i}`, `"${SL[i]}"`, [`W tekście do nauki występuje ${NUM.slice(1).filter(v => v === i).length} razy. W tabeli {W} ma swój wiersz i swoją kolumnę, oba z numerem ${i}.`]];
      case 'W': return [`po ${q_(i)} stoi ${q_(j)}`, `W[${i}, ${j}] = ${fx(S.W[i][j], 4)}`, [`Ocena tej pary. Daje jej prawdopodobieństwo {@P:${i},${j}|${fx(L.P[i][j] * 100, 1)}%}.`, ILE[i][j] ? `W tekście ta para wystąpiła ${razy(ILE[i][j])}.` : 'W tekście tej pary nie ma, więc nauka dała jej ocenę ujemną.']];
      case 'P': return [`po ${q_(i)} stoi ${q_(j)}`, `${fx(L.P[i][j] * 100, 1)}%`, [`Softmax wiersza ${i} tabeli {W}, pozycja ${j}. Ocena tej pary to {@W:${i},${j}|${fx(S.W[i][j], 4)}}.`]];
      case 'token': return ['token teraz', `token = ${tk}`, [`Ostatni numer w tekście, czyli ${q_(tk)}. Wybiera wiersz tabeli {W}.`]];
      case 'krok': return ['numer obrotu', `krok = ${L.krok[0]}`, [`Obrót ${L.krok[0] + 1} z ${PETLA}. {strona0|Liczymy od zera}.`]];
      case 'tk': { const v = L.po[i]; return [i === L.po.length - 1 ? 'właśnie wylosowany' : i ? 'wylosowany wcześniej' : 'początek tekstu', `tekst[${i}] = ${v}`, [`Token ${q_(v)}.${i === L.po.length - 2 ? ' Stoi teraz na końcu, więc tylko on decyduje, co będzie dalej.' : i < L.po.length - 2 ? ' Program już na niego nie patrzy.' : ' W następnym obrocie to on wybierze wiersz.'}`]]; }
      case 'z': return [`ocena dla ${q_(i)}`, `z[${i}] = ${fx(L.z[i], 4)}`, [`Przepisana z tabeli: {@W:${tk},${i}|W[${tk}, ${i}]}.`]];
      case 'o': return ['token jako jedynka', String(L.o[i]), [i === tk ? `Jedynka na miejscu ${i}, bo token to ${tk}.` : `Zero, bo token to ${tk}, a nie ${i}.`]];
      case 'e': return ['w środku softmax', fx(L.e[i], 4), [`e do potęgi ${c('z', i, L.z[i])} ${row(L.e[i])}`]];
      case 'suma': return ['w środku softmax', fx(L.suma[0], 4), [`${L.e.map((v, k) => c('e', k, v)).join(' + ')} ${row(L.suma[0])}`]];
      case 'p': return [`prawdopodobieństwo ${q_(i)}`, `p[${i}] ${row(L.p[i])}`, [`${c('e', i, L.e[i])} ÷ ${c('suma', 0, L.suma[0])} ${row(L.p[i])}`, `Na pasku ten odcinek ma długość ${fx(L.p[i] * 100, 1)}% całości.`]];
      case 'c': return [`koniec odcinka ${q_(i)}`, `c[${i}] ${row(L.c[i])}`, [i ? `${c('c', i - 1, L.c[i - 1])} + ${c('p', i, L.p[i])} ${row(L.c[i])}` : `Pierwszy odcinek, więc to samo {@p:0|p[0]}.`]];
      case 'los': return ['liczba przypadkowa', `los = ${fx(S.los)}`, ['Zmień ją suwakiem, a zobaczysz, w czyj odcinek trafi.']];
      case 'm': return [`czy ${q_(i)} skończył się przed losem`, String(L.m[i]), [`${c('c', i, L.c[i])} ${L.m[i] ? 'jest mniejsze' : 'nie jest mniejsze'} od ${c('los', 0, S.los)}, więc ${L.m[i]}.`]];
      case 'nowy': return ['wylosowany token', `nowy = ${L.nowy[0]}`, [`${L.m.map((v, k) => c('m', k, v)).join(' + ')} = ${L.nowy[0]}, czyli ${q_(L.nowy[0])}.`]];
      case 'uP': { const o = TOR[S.n]; return [`po ${q_(i)} stoi ${q_(j)}, runda ${S.n}`, fx(o.P[i][j], 4), [`Ocena w tabeli po tej rundzie: ${fx(o.W[i][j], 4)}. Liczenie par daje ${fx(ILE[i][j] / ILE[i].reduce((x, y) => x + y, 0), 4)}.`]]; }
      case 'ub': return [`średni błąd po rundzie ${S.n}`, fx(TOR[S.n].blad, 4), [`Błędy ${PARY.length} par dodane i podzielone przez ${PARY.length}. Błąd jednej pary to minus logarytm prawdopodobieństwa, jakie tabela dała prawdziwemu następnemu tokenowi.`]];
      case 'us': return [`szansa na poprawne zdanie po rundzie ${S.n}`, `${fx(TOR[S.n].sz * 100, 1)}%`, ['Szansa, że od kropki do kropki wyjdzie dokładnie jedno z czterech zdań z tekstu.']];
      case 'ile': { const s = ILE[i].reduce((x, y) => x + y, 0); return [`para ${q_(i)}, ${q_(j)}`, razy(ILE[i][j]), [`Token ${q_(i)} ma w tekście ${s} następców, więc prawdopodobieństwo to ${ILE[i][j]} ÷ ${s} ${row(ILE[i][j] / s)}.`]]; }
      case 'szansa': return ['policzone dokładnie', `${fx(L.szansa[0] * 100, 1)}%`, ['Dla każdego z czterech zdań mnożymy prawdopodobieństwa kolejnych tokenów, zaczynając od kropki, a cztery wyniki dodajemy.']];
      case 'nm': { const s = S.wpis.split(/\s+/).filter(Boolean)[i], v = SL.indexOf(s); return v < 0 ? ['nie ma w słowniku', s, ['Program nie zna tego słowa, więc .index zgłosiłby błąd. Kropkę trzeba oddzielić spacją, bo split tnie tylko na spacjach.']] : [`token numer ${v}`, s, [`slownik.index("${s}") daje ${v}.`]]; }
    }
  },
  rachunek() {
    const l = KR.l, i = S.i, tk = L.token[0], c = (t, q, v) => `{@${t}:${q}|${nw(v)}}`;
    if (l === 'slownik') return `{@sl:${i}|"${SL[i]}"} ma numer ${i}`;
    if (l === 'W') return `W[token teraz, token następny], na przykład W[${tk}, ${L.nowy[0]}] = {@W:${tk},${L.nowy[0]}|${fx(S.W[tk][L.nowy[0]], 4)}}`;
    if (l === 'tekst') return `tekst = [{@tk:0|${S.tekst[0]}}]`;
    if (l === 'petla') return `krok = {@krok:0|${L.krok[0]}}, obrót ${L.krok[0] + 1} z ${PETLA}`;
    if (l === 'token') return `tekst[-1] = {@token:0|${tk}}, czyli ${q_(tk)}`;
    if (l === 'z') return `${q_(i)}: z[${i}] = W[${tk}, ${i}] = ${c('z', i, L.z[i])}`;
    if (l === 'p') return `${q_(i)}: ${c('e', i, L.e[i])} ÷ ${c('suma', 0, L.suma[0])} ${rowK(`@p:${i}`, L.p[i])}`;
    if (l === 'c' || l === 'los') return `${q_(i)}: ${i ? `${c('c', i - 1, L.c[i - 1])} + ` : ''}${c('p', i, L.p[i])} ${rowK(`@c:${i}`, L.c[i])}${l === 'los' ? `; los = {@los:0|${fx(S.los)}}` : ''}`;
    if (l === 'nowy') return `${q_(i)}: ${c('c', i, L.c[i])} < {@los:0|${fx(S.los)}}? {@m:${i}|${L.m[i] ? 'tak, 1' : 'nie, 0'}}; razem {@nowy:0|${L.nowy[0]}}, czyli ${q_(L.nowy[0])}`;
    if (l === 'dodaj') return `tekst = [${L.po.map((v, k) => `{@tk:${k}|${v}}`).join(', ')}]`;
    if (l === 'druk') return `{wyj|${L.po.map(t => SL[t]).join(' ')}}`;
    return `po ${q_(tk)}, przy losie {@los:0|${fx(S.los)}}, stoi ${q_(L.nowy[0])}, prawdopodobieństwo {@p:${L.nowy[0]}|${fx(L.p[L.nowy[0]] * 100, 1)}%}`;
  },

  // ---------- rysunki ----------
  rysuj() {
    const l = KR.l, stan = [l, S.tekst.length, S.los, S.tekst.at(-1)] + '';
    if (stan !== this.stan) S.i = l === 'slownik' ? L.token[0] : L.nowy[0];         // śledzimy od wylosowanego tokenu
    this.stan = stan;
    this.rysTekst(); this.rysPasek(); this.rysMapa(); this.rysWzory(); this.rysNumery(); this.rysUczenie(); this.rysZdania();
    const [tytul, rys] = l === 'slownik' ? ['Słownik: numer i słowo', this.rysSlownik()] : l === 'W' || l === 'z' ? [l === 'W' ? 'Tabela: wiersz to token teraz, kolumna to token następny' : 'Token wybiera wiersz', this.rysTabela(l === 'z')]
      : l === 'p' ? ['softmax', this.rysKol([['z'], ['exp', 'softmax', 50], ['e', 'exp(z)'], ['÷ suma', '@suma:0', 84], ['p']])]
      : l === 'c' || l === 'los' ? ['Suma narastająca', this.rysKol([['p'], ['cumsum', 'cumsum', 80], ['c']])]
      : l === 'nowy' ? ['Ile odcinków skończyło się przed losem', this.rysKol([['c'], ['<', 'mniejsze', 36], ['los'], ['=', 'rowna', 36], ['m', 'c < los'], ['suma', 'sum', 56], ['nowy']])]
      : ['Jeden obrót pętli', this.rysPetla()];
    $('#tytul-rys').textContent = tytul; $('#rys').innerHTML = rys;
    const K = $('#kod'), akt = K.querySelectorAll('.akt');                  // kod przewija się tylko we własnym oknie
    if (akt.length && l !== this.przewiniete) { const a = akt[0].offsetTop - K.offsetTop, b = akt[akt.length - 1].offsetTop - K.offsetTop + 23; if (a < K.scrollTop + 40 || b > K.scrollTop + K.clientHeight - 60) K.scrollTop = a - Math.max(40, (K.clientHeight - (b - a)) / 3); }
    this.przewiniete = l;
  },
  rysTekst() {
    $('#tekst').innerHTML = L.po.map((v, i) => `<span class="klocek w ${i === S.tekst.length - 1 ? 'teraz' : i === S.tekst.length ? 'nowy' : ''}" tabindex="0" data-w="@tk:${i}">${esc(SL[v])}<small>${v}</small></span>`).join('');
    const kon = L.krok[0] >= PETLA - 1; $('#nastepny').disabled = $('#dokonca').disabled = kon;
    $('#start').innerHTML = `<span>Zacznij od:</span>${SL.map((s, i) => `<button type="button" class="jasny" data-start="${i}" aria-pressed="${S.tekst[0] === i}">${esc(s)}</button>`).join('')}`;
    const p = $('#los input'); if (p) { p.value = S.los; $('#los output').textContent = fx(S.los); }
  },
  rysPasek() {
    const B = 520, X = 5; let t = '', a = 0;
    L.p.forEach((v, j) => { const x = X + a * B, sz = v * B, on = j === L.nowy[0]; t += w(`@p:${j}`, `<rect class="odc ${on ? 'on' : ''}" x="${x.toFixed(1)}" y="26" width="${Math.max(sz, .5).toFixed(1)}" height="40" style="fill:color-mix(in srgb, var(--pos) ${12 + (j % 2) * 16}%, var(--bg))"/>${sz > SL[j].length * 8.5 + 8 ? txt((x + sz / 2).toFixed(1), 51, SL[j], '', 'text-anchor="middle"') : ''}`); a += v; });
    t += w('pasekO', `<rect x="${X}" y="26" width="${B}" height="40" class="ramka"/>` + [0, .25, .5, .75, 1].map(v => txt(X + v * B, 82, fx(v), 'osm', `text-anchor="${v === 0 ? 'start' : v === 1 ? 'end' : 'middle'}"`)).join(''));
    const lx = X + S.los * B; t += w('@los:0', `<path class="znacz" d="M${lx} 18V70"/>` + txt(Math.max(34, Math.min(B - 26, lx)), 13, `los ${fx(S.los)}`, 'os', 'text-anchor="middle"'));
    $('#tytul-pasek').textContent = `Co po „${SL[L.token[0]]}”: los trafia w „${SL[L.nowy[0]]}”`;
    $('#pasek').innerHTML = svg(530, 88, t, 'Pasek prawdopodobieństw i wylosowana liczba');
  },
  rysMapa() {
    const xy = SL.map((_, i) => { const k = -Math.PI / 2 + i * 2 * Math.PI / 7; return [125 + 96 * Math.cos(k), 125 + 96 * Math.sin(k)]; }), tk = L.token[0]; let t = '';
    const rys = (i, j) => {
      const v = L.P[i][j], on = i === tk, [x1, y1] = xy[i], [x2, y2] = xy[j]; let d;
      if (i === j) { const ux = (x1 - 125) / 96, uy = (y1 - 125) / 96; d = `M${x1 - ux * 22 - uy * 8} ${y1 - uy * 22 + ux * 8}q${-ux * 22 - uy * 6} ${-uy * 22 + ux * 6} ${uy * 16 - ux * 0} ${-ux * 16}`; }
      else { const dx = x2 - x1, dy = y2 - y1, r = Math.hypot(dx, dy), gx = (x1 + x2) / 2 - dy * .14, gy = (y1 + y2) / 2 + dx * .14, a = Math.hypot(gx - x1, gy - y1), b = Math.hypot(x2 - gx, y2 - gy); d = `M${x1 + (gx - x1) / a * 22} ${y1 + (gy - y1) / a * 22}Q${gx} ${gy} ${x2 - (x2 - gx) / b * 25} ${y2 - (y2 - gy) / b * 25}`; }
      return w(`@P:${i},${j}`, `<path class="traf" fill="none" d="${d}"/><path class="przej ${on ? 'on' : ''}" marker-end="url(#g)" style="stroke-width:${(on ? 1 + v * 2.4 : .8 + v * .8).toFixed(2)};opacity:${on ? 1 : (.25 + v * .4).toFixed(2)}" d="${d}"/>`);
    };
    for (const teraz of [false, true]) for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i === tk) === teraz && L.P[i][j] > .08) t += rys(i, j);
    xy.forEach(([x, y], i) => { t += w(`@sl:${i}`, `<circle cx="${x}" cy="${y}" r="21"/>${txt(x, y + 4, SL[i])}`, `wezel ${i === tk ? 'on' : ''}`); });
    $('#mapa').innerHTML = `<svg viewBox="0 0 250 250" role="img" aria-label="Mapa przejść: strzałki o prawdopodobieństwie powyżej 8%">${t}</svg>`;
  },
  rysSlownik() {
    let t = ''; SL.forEach((s, i) => { t += w(`@sl:${i}`, `<rect class="kom" x="${12 + i * 108}" y="34" width="108" height="${KH}" style="fill:var(--bg)"/>${txt(66 + i * 108, 56, s, 'cyf')}${txt(66 + i * 108, 24, i, 'os', 'text-anchor="middle"')}`) + `<rect class="kolw" data-wiersz="${i}" data-war="slownik" x="${12 + i * 108}" y="31" width="108" height="40"/>`; });
    return svg(780, 84, t, 'Słownik: siedem słów z numerami');
  },
  tabela({ n, M, X, Y, kw = 60, cyfr = 1 }) {      // tabela 7 x 7 ze słowami przy wierszach i kolumnach
    return SL.map((s, i) => w(`@sl:${i}`, txt(X - 8, Y + (i + .5) * KH + 5, s, 'os', 'text-anchor="end"')) + w(`@sl:${i}`, txt(X + (i + .5) * kw, Y - 9, s, 'os', 'text-anchor="middle"'))).join('') + tens({ n, M, x: X, y: Y, kw, cyfr });
  },
  rysTabela(wybor) {
    const X = 196, Y = 52, kw = 60, tk = L.token[0], y = Y + tk * KH; let t = tyt(X - 8, 18, 'W', null, 'text-anchor="end"') + w('kolumnaP', txt(X, 18, 'token następny →', 'os')) + this.tabela({ n: 'W', M: S.W, X, Y, kw });
    if (!wybor) return svg(640, Y + 7 * KH + 8, t + w('wierszP', txt(12, 34, 'token teraz ↓', 'os')), 'Tabela ocen 7 na 7');
    t += tyt(39, y - 9, 'token', null, 'text-anchor="middle"') + tens({ n: 'token', M: [[tk]], x: 12, y, os: 'p' }) + strz(`M70 ${y + KH / 2}H122`) + `<rect class="ramkaT" x="${X - 2}" y="${y - 2}" width="${7 * kw + 4}" height="${KH + 4}"/>`;
    const D = Y + 7 * KH + 36; for (let j = 0; j < 7; j++) t += strz(`M${X + (j + .5) * kw} ${Y + 7 * KH + 4}V${D - 3}`, 'lekka') + `<rect class="kolw" data-wiersz="${j}" data-war="z" x="${X + j * kw}" y="${y}" width="${kw}" height="${D + KH - y + 3}"/>`;
    t += tyt(X - 8, D + 22, 'z', null, 'text-anchor="end"') + tens({ n: 'z', M: [L.z], x: X, y: D, os: 'r', kw, cyfr: 1 });
    return svg(640, D + KH + 8, t, 'Token wybiera wiersz tabeli, ten wiersz to z');
  },
  // kolumny: ['tensor', napis?] albo ['napis działania', klucz, szerokość]
  rysKol(opis_) {
    const Y = 44, kw = 78; let x = 80, t = '', koniec = 0; SL.forEach((s, i) => { t += w(`@sl:${i}`, txt(70, Y + (i + .5) * KH + 5, s, 'os', 'text-anchor="end"')); });
    const sr = Y + 3.5 * KH;
    for (const [n, a, sz] of opis_) {
      if (sz) { t += w('strz', `<path class="strz" d="M${x + 2} ${sr}H${x + 8}"/>`) + owal(x + 8, sr, sz, n, a) + strz(`M${x + 8 + sz} ${sr}H${x + sz + 24}`); x += sz + 26; continue; }
      const M = L[n], y = sr - M.length * KH / 2; t += tyt(x + kw / 2, y - 12, n, a, 'text-anchor="middle"') + tens({ n, M: kol(M), x, y, os: 'p', kw, cyfr: 3 }); x += kw; if (M.length === 7) koniec = x; x += 2;
    }
    if (L[opis_.at(-1)[0]].length === 1) t += w(`@nowy:0`, txt(x + 6, sr + 5, `czyli „${SL[L.nowy[0]]}”`, 'os'));
    return svg(792, Y + 7 * KH + 14, t + `<rect id="pasmo" data-y="${Y}" x="77" width="${koniec - 74}" height="${KH}"/>`, 'Rachunek kolumna po kolumnie');
  },
  rysPetla() {
    const Y = 34, sr = Y + 3.5 * KH, D = Y + 7 * KH; let x = 10, t = '';
    const pole = (n, kw, cyfr = 2) => { const M = L[n], y = sr - M.length * KH / 2; t += tyt(x + kw / 2, y - 10, n, null, 'text-anchor="middle"') + tens({ n, M: kol(M), x, y, os: 'p', kw, cyfr }); x += kw; }, dz = (nap, kl, sz, dal = 14) => { t += strz(`M${x} ${sr}H${x + 14}`) + owal(x + 14, sr, sz, nap, kl) + strz(`M${x + 14 + sz} ${sr}H${x + 14 + sz + dal}`); x += 14 + sz + dal; };
    pole('token', 54); dz('W', 'W', 44, 14); x += 62; SL.forEach((s, i) => { t += w(`@sl:${i}`, txt(x - 6, Y + (i + .5) * KH + 5, s, 'os', 'text-anchor="end"')); });
    pole('z', 56, 1); dz('softmax', 'softmax', 74); pole('p', 60, 3); dz('cumsum', 'cumsum', 66); pole('c', 60, 3); dz('< los', 'mniejsze', 62); const nx = x; pole('nowy', 54);
    t += strz(`M${nx + 27} ${sr + KH / 2 + 3}V${D + 26}H37V${sr + KH / 2 + 4}`) + w('petlaR', txt(400, D + 20, 'dopisz do tekstu i powtórz', 'os', 'text-anchor="middle"'));
    return svg(792, D + 36, t, 'Jeden obrót pętli: token, wiersz tabeli, prawdopodobieństwa, los, nowy token');
  },

  // ---------- równania ----------
  mat() {
    const el = (a, ind) => `<msub><mrow>${mi(a)}</mrow><mrow>${ind}</mrow></msub>`, J = mw('jM', mi('j')), K = mw('kM', mi('k')), R = mw('rownaM', mo('=')), OK = mw('okolo', mo('≈'));
    const r = (a, c, k) => `<tr><td>${math(a, 1)}</td><td><div>${math(c, 1)}</div></td><td class="k">${zn(k)}</td></tr>`;
    return { el, J, K, R, OK, r, wek: n => mw(n + 'M', mWek(n)), wier: (n, cy = 2) => mMac([L[n].map((v, i) => mw(`@${n}:${i}`, mn(fx(v, cy))))]), exp: t => `<msup>${mw('eM', mi('e'))}${t}</msup>`, sum: (d, g = '') => (g ? `<munderover>${mw('sigma', mo('∑'))}<mrow>${d}</mrow>${g}</munderover>` : `<munder>${mw('sigma', mo('∑'))}<mrow>${d}</mrow></munder>`) };
  },
  rysWzory() {
    const { el, J, K, R, OK, r, wek, wier, exp, sum } = this.mat(), tk = L.token[0], j = L.nowy[0], T = '{torch}{kropka|.}', n = (k, v, cy = 3) => mw(k, mn(fx(v, cy)));
    const tkM = mw('token', '<mi>token</mi>'), LOS = mw('los', '<mi>los</mi>');
    let t = r(wek('z') + R + wek('o') + '<mspace width="0.2em"/>' + wek('W'), wek('z') + R + wier('o') + mMac(S.W.map((q, a) => q.map((v, b) => mw(`@W:${a},${b}`, mn(fx(v, 2)))))) + R + wier('z'), '{torch}{kropka|.}{eye}{nawias|(}{siedem|7}{nawias|)}{wierszE|[}{token}{wierszE|]} {malpaL|@} {W}');
    t += r(mw('zj', el('z', J)) + R + mw('Wtj', el('W', tkM + mo(',') + J)), mw('@z:' + j, el('z', mn(j))) + R + mw(`@W:${tk},${j}`, el('W', mn(tk) + mo(',') + mn(j))) + R + n('@z:' + j, L.z[j]), '{W}{wiersz|[}{token}{wiersz|]}');
    t += r(mw('pj', el('p', J)) + R + `<mfrac>${exp(mw('zj', el('z', J)))}<mrow>${sum(K)}${exp(mw('zk', el('z', K)))}</mrow></mfrac>`, mw('@p:' + j, el('p', mn(j))) + OK + `<mfrac>${n('@e:' + j, L.e[j])}${n('@suma:0', L.suma[0])}</mfrac>` + OK + n('@p:' + j, L.p[j]), `${T}{softmax}{nawias|(}{z}, {dim}{rownaP|=}{dim0|0}{nawias|)}`);
    t += r(mw('cj', el('c', J)) + R + sum(K + mw('odZera', mo('=') + mn(0)), J) + mw('pk', el('p', K)), wek('c') + OK + wier('c', 3), `${T}{cumsum}{nawias|(}{p}, {dim}{rownaP|=}{dim0|0}{nawias|)}`);
    t += r(mw('nowy', '<mi>nowy</mi>') + R + sum(J) + mw('iverson', `<mo stretchy="false">[</mo>${el('c', J)}<mo>&lt;</mo>`) + LOS + mw('iverson', '<mo stretchy="false">]</mo>'), mw('nowy', '<mi>nowy</mi>') + R + L.m.map((v, i) => mw('@m:' + i, mn(v))).join(mw('plusM', mo('+'))) + R + n('@nowy:0', j), '{nawiasG|(}{c} {mniejsze|<} {los}{nawiasG|)}{sum|.sum()}');
    $('#wzory').innerHTML = `<h2>Zapis matematyczny</h2><p class="tekst">Wektory są wierszami, a numery liczą się od zera, jak w kodzie. Token można zapisać jako wiersz ${math(wek('o'))} z jedną jedynką. Wtedy wybranie wiersza z tabeli to zwykłe mnożenie przez macierz, czyli warstwa bez przesunięcia.</p>
      <div class="przewin"><table class="wzory szer"><tr class="naglowek"><th>Równanie</th><th>Z obecnymi liczbami</th><th>W kodzie</th></tr>${t}</table></div>`;
  },

  // ---------- tekst na numery ----------
  kodWpisu: () => [`{napis} {rowna|=} {wpisN|"${czysty(S.wpis)}"}`, '{slowa} {rowna|=} {napis}{split|.split()}', '{numery} {rowna|=} {listaN|[}{slownik}{kropkaL|.}{index}{nawias|(}{sPetli|s}{nawias|)} {pForG|for} {sPetli|s} {pForG|in} {slowa}{listaN|]}'],
  rysNumery() {
    if (this.wpisany === S.wpis) return; this.wpisany = S.wpis;
    const s = S.wpis.split(/\s+/).filter(Boolean), zle = s.filter(v => !SL.includes(v));
    if (document.activeElement !== $('#wpis')) $('#wpis').value = S.wpis;
    $('#wpis-klocki').innerHTML = s.map((v, i) => `<span class="klocek w ${SL.includes(v) ? '' : 'brak'}" tabindex="0" data-w="@nm:${i}">${esc(v)}<small>${SL.includes(v) ? SL.indexOf(v) : 'brak'}</small></span>`).join('');
    $('#wpis-kod').innerHTML = this.kodWpisu().map(zn).join('\n');
    $('#wpis-uwaga').textContent = zle.length ? `W słowniku nie ma: ${[...new Set(zle)].map(v => `„${v}”`).join(', ')}. Program zatrzymałby się z błędem. Duże modele unikają tego, bo ich tokeny to także krótkie kawałki słów, z których da się złożyć każde słowo.` : s.length ? 'Wszystkie słowa są w słowniku. W drugą stronę działa slownik[numer], czyli zwykłe odczytanie z listy.' : 'Pusty napis daje pustą listę.';
  },

  // ---------- inne zapisy ----------
  zapisy: [
    ['Wybranie wiersza', 'Trzecia wersja daje zwykłą listę zamiast tensora, liczby są te same.', [
      ['{W}{wiersz|[}{token}{wiersz|]}', '{@ks:W|[7, 7]} {strzK|→} {@ks:z|[7]}', 'Odczytanie gotowego wiersza. Najszybsze, bo nic nie liczy.'],
      ['{torch}{kropka|.}{eye}{nawias|(}{siedem|7}{nawias|)}{wierszE|[}{token}{wierszE|]} {malpaL|@} {W}', '{@ks:o|[7]}, {@ks:W|[7, 7]} {strzK|→} {@ks:z|[7]}', 'Wiersz z jedną jedynką razy macierz. Jedynka przepuszcza swój wiersz, zera gaszą resztę. Tak widać, że tabela to warstwa sieci.'],
      ['{listaN|[}{W}{indeks|[}{token}, {jP|j}{indeks|]} {pForG|for} {jP|j} {pForG|in} {range}{nawias|(}{siedem|7}{nawias|)}{listaN|]}', '{siedem|7 liczb}', 'Liczba po liczbie, bez wybierania całego wiersza naraz.']]],
    ['Losowanie', 'Pierwsze dwie wersje losują z tą samą szansą. Trzecia niczego nie losuje.', [
      ['{nawiasG|(}{torch}{kropka|.}{cumsum}{nawias|(}{p}, {dim}{rownaP|=}{dim0|0}{nawias|)} {mniejsze|<} {los}{nawiasG|)}{sum|.sum()}', '{@ks:p|[7]} {strzK|→} {skal|[ ]}', 'Nasze trzy linie w jednej.'],
      ['{torch}{kropka|.}{multi|multinomial}{nawias|(}{p}, {jedenL|1}{nawias|)}', '{@ks:p|[7]} {strzK|→} {k1|[1]}', 'Gotowa funkcja. Robi to samo, a los bierze sobie sama.'],
      ['{torch}{kropka|.}{argmax}{nawias|(}{p}{nawias|)}', '{@ks:p|[7]} {strzK|→} {skal|[ ]}', 'Zawsze najbardziej prawdopodobny token. Tekst wpada w kółko i powtarza jedno zdanie.']]],
  ],

  // ---------- nauka ----------
  uczKod: [`{napis} {rowna|=} {calyT|"${TEKST.slice(0, 33)}"} {sklej|\\}`, `        {calyT|"${TEKST.slice(33)}"}`, '{numery} {rowna|=} {listaN|[}{slownik}{kropkaL|.}{index}{nawias|(}{sPetli|s}{nawias|)} {pForG|for} {sPetli|s} {pForG|in} {nawiasG|(}{kropkaS|". "} {plusS|+} {napis}{nawiasG|)}{split|.split()}{listaN|]}', '', `{W} {rowna|=} {torch}{kropka|.}{zeros}{nawias|(}{siedem|7}, {siedem|7}{nawias|)}`, `{pFor|for} {runda} {pFor|in} {range}{nawias|(}{s200|${RUND}}{nawias|)}{pFor|:}`, '    {pFor|for} {token2|token}, {cel} {pFor|in} {zip}{nawias|(}{numery}, {numery}{odJeden|[1:]}{nawias|)}{pFor|:}', '        {p2|p} {rowna|=} {torch}{kropka|.}{softmax}{nawias|(}{W}{wiersz|[}{token2|token}{wiersz|]}, {dim}{rownaP|=}{dim0|0}{nawias|)}', '        {t2|t} {rowna|=} {torch}{kropka|.}{eye}{nawias|(}{siedem|7}{nawias|)}{wierszE|[}{cel}{wierszE|]}', `        {W}{wierszZ|[}{token2|token}{wierszZ|]} {rowna|=} {W}{wiersz|[}{token2|token}{wiersz|]} {minusG|-} {lr|${KROK}} {razyL|*} {nawiasG|(}{p2|p} {minusT|-} {t2|t}{nawiasG|)}`],
  ileKod: ['{ileN|ile} {rowna|=} {torch}{kropka|.}{zeros}{nawias|(}{siedem|7}, {siedem|7}{nawias|)}', '{pFor|for} {token2|token}, {cel} {pFor|in} {zip}{nawias|(}{numery}, {numery}{odJeden|[1:]}{nawias|)}{pFor|:}', '    {ileN|ile}{indeks|[}{token2|token}, {cel}{indeks|]} {rowna|=} {ileN|ile}{indeks|[}{token2|token}, {cel}{indeks|]} {plusJ|+} {jedenD|1}', '{Pn|P} {rowna|=} {ileN|ile} {dzielW|/} {ileN|ile}{sumW|.sum(dim=1, keepdim=True)}'],
  rysUczenie() {
    const o = TOR[S.n]; $('#runda').value = S.n; $('#ucz-runda').innerHTML = `${h('runda', 'po rundzie')} <b>${S.n}</b>, średni błąd: ${h('@ub:0', fx(o.blad, 3))}, poprawne zdania: ${h('@us:0', `${fx(o.sz * 100, 1)}%`)}`;
    if (this.uczN === S.n) return; this.uczN = S.n;
    $('#ucz-tabela').innerHTML = svg(540, 294, tyt(8, 18, 'uP', 'softmax(W)') + this.tabela({ n: 'uP', M: o.P, X: 78, Y: 48, kw: 64, cyfr: 3 }), 'Prawdopodobieństwa po wybranej rundzie');
    const A = 44, B = 520, G = 30, D = 130, mx = TOR[0].blad, xx = i => A + i / RUND * (B - A), yy = v => D - v / mx * (D - G);
    $('#ucz-blad').innerHTML = svg(540, 154, w('ukrzywa', txt(8, 16, 'średni błąd', 'os') + `<path class="siatka" d="M${A} ${G - 6}V${D}H${B}"/>` + txt(A - 6, G + 5, fx(mx), 'osm', 'text-anchor="end"') + txt(A - 6, D + 4, '0', 'osm', 'text-anchor="end"') + [0, 50, 100, 150, 200].map(v => txt(xx(v), D + 16, v, 'osm', 'text-anchor="middle"')).join('') + `<path class="wek cienka" d="M${TOR.map((q, i) => `${xx(i).toFixed(1)} ${yy(q.blad).toFixed(1)}`).join('L')}"/>`)
      + w('minimum', `<path class="minim" d="M${A} ${yy(NAJ)}H${B}"/>` + txt(B, yy(NAJ) + 15, `najmniej, ile się da: ${fx(NAJ, 3)}`, 'os', 'text-anchor="end"')) + w('@ub:0', `<circle class="pkt" cx="${xx(S.n)}" cy="${yy(o.blad)}" r="6"/>`), 'Średni błąd po kolejnych rundach');
  },
  rysZdania() {
    $('#zdania').innerHTML = L.zdania.map(z => { const t = z.map(v => SL[v]).join(' '), ok = ZDANIA.includes(t); return `<li class="${ok ? '' : 'nie'}">${ok ? '✓' : '✗'} ${esc(t)}${z.at(-1) ? ' …' : ''}</li>`; }).join('');
    $('#gr-wstep').innerHTML = zn(`Wylosujmy dziesięć zdań, od kropki do kropki. ✓ znaczy, że to jedno z czterech zdań z tekstu. Szansa na takie zdanie przy obecnej tabeli to {@szansa:0|${fx(L.szansa[0] * 100, 1)}%}.`);
  },

  proby: [
    ['Kot, ale co lubi?', s => { s.tekst = [0, 1, 2]; }, () => `Tekst to „. kot lubi”, więc powinno być mleko. Program widzi tylko „lubi” i daje mleku ${fx(L.p[3] * 100, 0)}%, a kości ${fx(L.p[5] * 100, 0)}%. Słowo „kot” stoi w tekście, ale do rachunku nie wchodzi.`],
    ['Zmień jedną liczbę', s => { s.tekst = [0, 1]; s.W[1][5] = 8; }, () => `Ocena pary „kot”, „kość” to teraz 8. Po „kot” prawie zawsze stoi „kość”: ${fx(L.p[5] * 100, 1)}%. Inne wiersze się nie zmieniły, bo każdy wiersz odpowiada za jeden token.`],
    ['Dodaj 10 do wiersza', s => { s.W[0] = s.W[0].map(v => zao(v + 10, 1)); }, () => `Wszystkie oceny po kropce wzrosły o 10, a prawdopodobieństwa zostały te same: „kot” ma nadal ${fx(L.p[1] * 100, 1)}%. Softmax patrzy tylko na różnice między ocenami.`],
    ['Pomnóż tabelę przez 0,3', s => { s.W = s.W.map(r => r.map(v => zao(v * .3, 2))); }, () => `Różnice zmalały, więc program jest mniej pewny. Szansa na poprawne zdanie spadła do ${fx(L.szansa[0] * 100, 1)}%. W dużych modelach takie pokrętło nazywa się temperaturą, tylko że tam oceny się przez nią dzieli.`],
    ['Same zera', s => { s.W = s.W.map(r => r.map(() => 0)); }, () => 'Tak wygląda tabela przed nauką. Każdy token ma jedną siódmą, więc tekst to przypadkowe słowa. Kliknij „Do końca pętli”.'],
  ],
  stanyTestu: [{ tekst: [0, 1, 2], los: 0, n: 0 }, { tekst: [5], los: 0.99, wpis: 'żyrafa lubi kot.' }, { tekst: Array.from({ length: 20 }, (_, i) => i % 7), los: 0.5, n: 50, wpis: '' }, { W: SL.map(() => SL.map(() => 0)), los: 0.86, n: 1, ziarno: 3 }, { W: WAGI.map(r => r.map(v => zao(v * .3 + 10, 2))), tekst: [2, 3], los: 0.01 }],
  gotowe() {
    const T = `{torch}{kropka|.}`;
    Object.assign(this.opisy, {
      o: () => ['wektor zer i jedynki', 'o', [`Token zapisany jako wiersz: jedynka na miejscu ${L.token[0]}, poza tym zera. Po angielsku one-hot. W kodzie to torch.eye(7)[token].`]],
      malpaL: () => ['działanie', '@', ['Wektor stoi po lewej, przed macierzą, więc liczy się kolumnami, tak jak w części 4 w drodze wstecz. Każda kolumna mnoży się parami z wektorem, a iloczyny się dodaje. Ponieważ w wektorze jest jedna jedynka, z każdej kolumny zostaje jedna liczba.']],
      eye: () => ['funkcja', 'torch.eye', ['Tabela kwadratowa z jedynkami na przekątnej i zerami wszędzie indziej. Jej wiersz o numerze i ma jedynkę na miejscu i.']],
      siedem: () => ['stała', '7', ['Liczba tokenów w słowniku.']], wierszE: () => ['wybór wiersza', '[ ]', ['Bierze z tabeli jeden wiersz: jedynka stoi w nim na miejscu o podanym numerze.']],
      strzK: () => ['kształty', '→', ['Przed strzałką kształty, które wchodzą, za strzałką ten, który wychodzi.']],
      jP: () => ['zmienna pętli', 'j', ['Po kolei numer każdej kolumny, od 0 do 6.']], multi: () => ['funkcja', 'torch.multinomial', ['Losuje numery z podanymi prawdopodobieństwami.']], jedenL: () => ['stała', '1', ['Ile numerów wylosować.']], k1: () => ['kształt', '[1]', ['Wektor z jedną liczbą, bo prosiliśmy o jeden numer.']],
      argmax: () => ['funkcja', 'torch.argmax', ['Oddaje numer największej liczby. Bez losowania, więc po tym samym tokenie zawsze stoi to samo.']],
      napis: () => ['napis', 'napis', ['Zwykły tekst, jeszcze niepocięty na tokeny.']], wpisN: () => ['napis', 'to, co jest w polu', ['Tekst z pola wyżej. Cudzysłów w kodzie mówi, gdzie napis się zaczyna i kończy.']],
      slowa: () => ['lista napisów', 'slowa', ['Napis pocięty na kawałki.']], split: () => ['metoda napisu', '.split()', ['Tnie napis w miejscach, gdzie są spacje. Dlatego kropka w naszym tekście ma przed sobą spację: dzięki temu jest osobnym tokenem.']],
      numery: () => ['lista liczb', 'numery', [`Ten sam tekst jako numery. Dla tekstu do nauki: [${NUM.join(', ')}].`]], listaN: () => ['lista z pętli', '[ … for … ]', ['Tworzy listę: dla każdego elementu z pętli jeden wynik.']], sPetli: () => ['zmienna pętli', 's', ['Po kolei każde słowo.']],
      jM: () => ['indeks', 'j', ['Numer kolumny, czyli kandydata na następny token: od 0 do 6.']], kM: () => ['indeks', 'k', ['Numer, po którym biegnie suma.']], sigma: () => ['działanie', '∑', ['Dodaje to, co stoi dalej, dla każdej wartości indeksu zapisanego pod znakiem.']], eM: () => ['stała', 'e ≈ 2,718', ['Podstawa potęgi w softmaxie. Dowolna potęga e jest dodatnia, więc prawdopodobieństwa też.']],
      zj: () => ['jedna liczba z wektora', 'z[j]', ['Ocena kandydata numer j.']], zk: () => ['jedna liczba z wektora', 'z[k]', ['Ocena kandydata numer k.']], Wtj: () => ['jedna liczba z macierzy', 'W[token, j]', ['Wiersz obecnego tokenu, kolumna j.']], pj: () => ['jedna liczba z wektora', 'p[j]', ['Prawdopodobieństwo kandydata numer j.']], pk: () => ['jedna liczba z wektora', 'p[k]', ['Prawdopodobieństwo kandydata numer k.']], cj: () => ['jedna liczba z wektora', 'c[j]', ['Suma prawdopodobieństw od numeru 0 do j włącznie.']],
      odZera: () => ['początek sumy', 'od 0', ['Suma zaczyna się od numeru 0, a kończy na j, zapisanym nad znakiem.']],
      iverson: () => ['zapis', '[ warunek ]', ['Nawias z warunkiem w środku: 1, gdy warunek jest prawdziwy, 0, gdy nie jest.']], plusM: () => ['działanie', '+', ['Zwykłe dodawanie.']],
      zM: () => ['wektor wierszowy', 'z', ['Siedem ocen w jednym wierszu. W kodzie to {z}.']], oM: () => ['wektor wierszowy', 'o', ['Token jako jedynka wśród zer. W kodzie to {o|torch.eye(7)[token]}.']], WM: () => ['macierz', 'W', ['Tabela ocen, [7, 7]. W kodzie to {W}.']], cM: () => ['wektor wierszowy', 'c', ['Sumy narastające. W kodzie to {c}.']], pM: () => ['wektor wierszowy', 'p', ['Prawdopodobieństwa.']], tM: () => ['wektor wierszowy', 't', ['Prawidłowa odpowiedź: jedynka przy tokenie, który naprawdę stał dalej.']],
      calyT: () => ['napis', 'tekst do nauki', [`Cztery zdania: ${ZDANIA.join(' ')} To wszystko, co program kiedykolwiek zobaczy.`]], sklej: () => ['składnia Pythona', '\\', ['Ukośnik na końcu mówi, że linia ciągnie się dalej w następnej. Dwa napisy obok siebie Python skleja w jeden.']],
      kropkaS: () => ['napis', '". "', ['Kropka na początku, żeby także pierwsze zdanie miało przed sobą kropkę.']], plusS: () => ['działanie na napisach', '+', ['Skleja dwa napisy.']], zeros: () => ['funkcja', 'torch.zeros', ['Tabela z samymi zerami o podanym kształcie: 7 wierszy, 7 kolumn. Na starcie każdy następca jest tak samo prawdopodobny.']],
      runda: () => ['zmienna pętli', 'runda', [`Jedno przejście przez cały tekst, czyli ${PARY.length} par.`]], s200: () => ['stała', String(RUND), [`Liczba rund. Razem ${RUND} × ${PARY.length} = ${RUND * PARY.length} poprawek.`]],
      token2: () => ['zmienna pętli', 'token', ['Token, który stoi w tekście teraz. Wybiera wiersz tabeli.']], cel: () => ['zmienna pętli', 'cel', ['Token, który w tekście naprawdę stoi zaraz potem. To prawidłowa odpowiedź. Nikt jej nie dopisywał, daje ją sam tekst.']],
      zip: () => ['funkcja', 'zip', ['Łączy w pary: pierwszy z pierwszym, drugi z drugim. Kończy, gdy krótsza lista się skończy.']], odJeden: () => ['wycinek listy', '[1:]', ['Lista od miejsca numer 1 do końca, czyli przesunięta o jeden. Dlatego obok każdego tokenu staje jego następca.']],
      p2: () => ['wektor, prawdopodobieństwa', 'p', ['Co tabela sądzi teraz o tym, co stoi po tym tokenie.']], t2: () => ['wektor', 't', ['Prawidłowa odpowiedź: jedynka na miejscu {cel}, poza tym zera.']], wierszZ: () => ['zapis do wiersza', '[ ]', ['Po lewej stronie znaku = nawias mówi, który wiersz podmienić. Pozostałe sześć zostaje bez zmian.']],
      minusG: () => ['działanie', '−', ['Odejmujemy gradient, bo chcemy, żeby błąd malał. Pole po polu.']], lr: () => ['stała, wybiera ją człowiek', fx(KROK), ['Wielkość kroku, w częściach 3 i 4 nazywała się lr.']], razyL: () => ['działanie', '*', ['Jedna liczba razy cały wektor: mnoży każde pole osobno.']],
      minusT: () => ['działanie', 'p − t', ['Gradient ocen, ten sam wzór co dz w części 4. Tam szedł dalej wstecz przez macierze. Tu oceny są wagami, więc od razu je poprawiamy.']],
      uP: () => ['macierz', 'softmax(W)', ['Prawdopodobieństwa, jakie daje tabela po wybranej rundzie. {softmax} liczony jest w każdym wierszu osobno.']],
      ile: () => ['macierz', 'ile', ['Ile razy każda para wystąpiła w tekście. Wiersz: token teraz, kolumna: token następny.']],
      ileN: () => ['macierz', 'ile', ['Ile razy każda para wystąpiła w tekście. Kształt {@ks:ile|[7, 7]}.']], plusJ: () => ['działanie', '+', ['Dolicza kolejne wystąpienie pary.']], jedenD: () => ['stała', '1', ['Jedno wystąpienie.']], Pn: () => ['macierz', 'P', ['Prawdopodobieństwa: każdy wiersz sumuje się do 1.']], dzielW: () => ['działanie', '/', ['Dzieli każdy wiersz przez jego sumę.']], sumW: () => ['metoda tensora', '.sum(dim=1, keepdim=True)', ['Dodaje wzdłuż wymiaru 1, czyli w każdym wierszu osobno. keepdim=True zostawia wynik jako kolumnę [7, 1], żeby dało się przez nią podzielić cały wiersz.']],
      ukrzywa: () => ['wykres', 'średni błąd', [`Na początku ${fx(TOR[0].blad, 3)}, czyli tyle, ile wynosi −log(1/7), po ${RUND} rundach ${fx(TOR[RUND].blad, 3)}.`]], minimum: () => ['granica', fx(NAJ, 3), ['Mniejszego błędu nie da się osiągnąć, patrząc na jeden token. 12 z 18 par to wybór pół na pół, a błąd takiego wyboru to −log(0,5) ≈ 0,693. Pozostałe 6 jest pewne. 12 × 0,693 ÷ 18 ≈ 0,462.']],
      dbM: () => ['zapis', '∂blad / ∂z', ['Gradient błędu względem ocen, czyli dz z części 4.']], strzM: () => ['przypisanie', '←', ['Policz prawą stronę i wstaw pod nazwę z lewej.']], minusM: () => ['działanie', '−', ['Odejmowanie pole po polu.']], wTok: () => ['wiersz macierzy', 'W[token]', ['Tylko ten jeden wiersz się zmienia.']], lrM: () => ['stała', fx(KROK), ['Wielkość kroku.']],
      n7: () => ['pierwsza poprawka', '1/7 ≈ 0,143', ['Tabela ma same zera, więc każdy token dostaje jedną siódmą.']], n1: () => ['pierwsza poprawka', 't', ['Po kropce w tekście stoi „kot”, numer 1.']], nr: () => ['pierwsza poprawka', 'p − t', ['Ujemna liczba przy „kot”: jego ocenę trzeba podnieść. Dodatnie przy reszcie: obniżyć.']], nw_: () => ['pierwsza poprawka', 'nowy wiersz', ['Zero minus 0,2 razy gradient. Wiersz kropki już woli „kot”.']],
    });
    const tekstP = v => { S.tekst = v; }, od = () => { const { k, n, ziarno, wpis } = S; Object.assign(S, structuredClone(this.start), { k, n, ziarno, wpis }); };
    $('#los').innerHTML = `${h('los', 'los')} <output></output><input type="range" min="0" max="0.99" step="0.01" aria-label="los">`;
    $('#los input').oninput = e => { S.los = +e.target.value; odswiez(); };
    $('#nastepny').onclick = () => { tekstP(L.po); S.los = losuj(); odswiez(); };
    $('#dokonca').onclick = () => { while (S.tekst.length < PETLA) { L = this.licz(S); tekstP(L.po); S.los = losuj(); } odswiez(); };
    $('#odnowa').onclick = () => { od(); $('#proba').textContent = ''; odswiez(); };
    $('#start').onclick = e => { const b = e.target.closest('[data-start]'); if (!b) return; tekstP([+b.dataset.start]); odswiez(); $(`[data-start="${b.dataset.start}"]`).focus({ preventScroll: true }); };
    $('#proby').innerHTML = this.proby.map(([t], i) => `<button type="button" class="jasny" data-proba="${i}">${esc(t)}</button>`).join('');
    $('#proby').onclick = e => { const b = e.target.closest('[data-proba]'); if (!b) return; od(); const [, f, op] = this.proby[b.dataset.proba]; f(S); odswiez(); $('#proba').textContent = op(); };
    $('#wpis').oninput = e => { S.wpis = czysty(e.target.value); odswiez(); };
    $('#wpis-wstep').innerHTML = zn('Zanim model zacznie liczyć, tekst trzeba pociąć na {tok|tokeny} i zamienić na numery. Numery są tylko etykietami: „mleko” (3) nie jest większe od „lubi” (2). Dlatego nie wkładamy numeru do rachunku, tylko wybieramy nim wiersz tabeli.');
    $('#zapisy').innerHTML = `<h2>Trzy zapisy tego samego</h2>` + this.zapisy.map(([t, o, w_]) => `<h3>${esc(t)}</h3><p class="tekst">${esc(o)}</p><div class="przewin"><table class="wzory"><tr><th>Kod</th><th>Kształty po drodze</th><th>Co się dzieje</th></tr>${w_.map(([a, b, c]) => `<tr><td class="k">${zn(a)}</td><td class="k">${zn(b)}</td><td>${esc(c)}</td></tr>`).join('')}</table></div>`).join('') + '<p class="tekst" style="margin-top:12px">Drugi zapis wybierania wiersza jest rozrysowany osobno: <a href="../poc/index.html">Token jako wiersz z jedynką</a>.</p>';
    $('#ucz-wstep').innerHTML = zn(`Z nauki, takiej jak w częściach 3 i 4. Zadanie układa sam tekst: dla każdego tokenu pytamy tabelę, co stoi dalej, a odpowiedź czytamy z następnego miejsca. Zaczynamy od zer. Przesuwaj {runda|rundy} i patrz, jak rosną prawdopodobieństwa par, które są w tekście.`);
    $('#ucz-kod').innerHTML = this.uczKod.map(zn).join('\n'); $('#ile-kod').innerHTML = this.ileKod.map(zn).join('\n');
    const m = (k, v) => mw(k, mMac([v.map(a => mn(fx(a, 3)))])), M = mw('minusM', mo('−')), R = mw('rownaM', mo('=')), OK = mw('okolo', mo('≈')), p7 = Array(7).fill(1 / 7), t1 = SL.map((_, i) => +(i === 1)), g = p7.map((v, i) => v - t1[i]), wt = mw('wTok', `<msub><mrow>${mWek('W')}</mrow><mrow><mi>token</mi></mrow></msub>`), STR = mw('strzM', mo('←')), dz = mw('dbM', `<mfrac><mrow>${mo('∂')}${mi('blad')}</mrow><mrow>${mo('∂')}${mWek('z')}</mrow></mfrac>`), LR = mw('lrM', mn(fx(KROK)));
    $('#ucz-wzory').innerHTML = `<table class="wzory"><tr><th>Poprawka w równaniach, z liczbami pierwszej pary („.”, „kot”)</th></tr>${[dz + R + mw('pM', mWek('p')) + M + mw('tM', mWek('t')), dz + OK + m('n7', p7) + M + m('n1', t1), dz + OK + m('nr', g), wt + STR + wt + M + LR + dz, wt + STR + m('nw_', g.map(v => -KROK * v))].map(a => `<tr><td>${math(a, 1)}</td></tr>`).join('')}</table>`;
    $('#ucz-wniosek').innerHTML = zn(`Po ${RUND} rundach błąd to ${fx(TOR[RUND].blad, 3)}, a mniej niż {minimum|${fx(NAJ, 3)}} się nie da. Do tabeli na górze strony trafiły te liczby zaokrąglone do jednego miejsca. W każdej poprawce zmienia się tylko jeden wiersz, ten od obecnego tokenu.`);
    $('#ile-wstep').innerHTML = zn('Nauka doszła do czegoś, co da się policzyć na palcach: ile razy po jednym tokenie stał drugi. Wystarczy podzielić przez sumę wiersza. Porównaj z tabelą wyżej: po „lubi” tu i tam wychodzi mniej więcej pół na pół.');
    $('#ile-tabela').innerHTML = svg(540, 294, tyt(8, 18, 'ile') + this.tabela({ n: 'ile', M: ILE, X: 78, Y: 48, kw: 64, cyfr: 0 }), 'Ile razy każda para wystąpiła w tekście');
    $('#gr-wniosek').innerHTML = zn(`Nawet idealna tabela da poprawne zdanie tylko w połowie przypadków, bo przy „lubi” zawsze rzuca monetą. Trzeba patrzeć dalej wstecz. Można by zrobić wiersz dla każdej pary tokenów, ale tabela rośnie bardzo szybko: przy naszym słowniku z 49 do 343 liczb, a przy słowniku z 50 000 tokenów z 2,5 miliarda do 125 bilionów. Potrzebny jest oszczędniejszy zapis tokenu. Od niego zacznie się część 6: zamiast całego wiersza token dostanie tylko dwie liczby.`);
    $('#rys').addEventListener('pointerover', e => { const m = KR.l === 'z' && e.target.closest('[data-w]')?.dataset.w.match(/^@W:\d+,(\d+)$/); if (m) { S.i = +m[1]; slad(); } });      // w tabeli śledzimy kolumnę, nie wiersz
    $('#losuj').onclick = () => { S.ziarno++; odswiez(); };
    $('#runda').oninput = e => { S.n = +e.target.value; odswiez(); };
  },
};
start();

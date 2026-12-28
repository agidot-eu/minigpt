// Część 6: token dostaje dwie liczby (wiersz tabeli E), a jedna warstwa robi z nich siedem ocen. Wspólne rzeczy o tekście są w tekst.js.
// Liczby na górze strony pochodzą z nauki pokazanej niżej (TOR), zaokrąglone do jednego miejsca. E0 to torch.randn(7, 2) po torch.manual_seed(224).
const RUND = 600, KROK = 0.05, ZIARNO = 224;
const E0 = [[0.3912186, -0.0520307], [-0.4221753, 0.964505], [-0.4036924, 2.7388093], [0.1364195, -0.1450098], [0.4742891, -0.0530924], [-0.3682214, -1.5032133], [0.2383302, 0.7241617]];
const ocenyT = (e, W, b) => W.map((w_, j) => w_[0] * e[0] + w_[1] * e[1] + b[j]);
const poprawka = ({ E, W, b }, t, cel) => {                 // jedna para: gradient i nowe liczby
  const e = E[t], p = soft(ocenyT(e, W, b)), dz = p.map((v, j) => v - (j === cel)), de = [0, 1].map(k => dz.reduce((s, v, j) => s + v * W[j][k], 0));
  return { e, p, dz, de, W: W.map((r, j) => r.map((v, k) => v - KROK * dz[j] * e[k])), b: b.map((v, j) => v - KROK * dz[j]), ne: e.map((v, k) => v - KROK * de[k]) };
};
const TOR = (() => {
  let M = { E: E0.map(r => [...r]), W: SL.map(() => [0, 0]), b: SL.map(() => 0) };
  const stan = () => { const P = M.E.map(e => soft(ocenyT(e, M.W, M.b))); return { ...M, P, blad: PARY.reduce((s, [a, b]) => s - Math.log(P[a][b]), 0) / PARY.length, sz: szansa(P) }; }, o = [stan()];
  for (let r = 0; r < RUND; r++) { for (const [t, c] of PARY) { const q = poprawka(M, t, c); M = { E: M.E.map((v, i) => (i === t ? q.ne : v)), W: q.W, b: q.b }; } o.push(stan()); }
  return o;
})();
const jedno = v => (Array.isArray(v) ? v.map(jedno) : zao(v, 1)), WAGI = { E: jedno(TOR[RUND].E), W: jedno(TOR[RUND].W), b: jedno(TOR[RUND].b) };

const CZ = {
  ...TEKSTOWE,
  start: { tekst: [0], los: 0.37, ...structuredClone(WAGI), n: RUND },
  licz(s) {
    const t = s.tekst.at(-1), l = { E: s.E, W: s.W, b: s.b, token: [t], krok: [s.tekst.length - 1], los: [s.los], e: s.E[t] };
    l.m = s.W.map(r => r[0] * l.e[0] + r[1] * l.e[1]); l.z = l.m.map((v, j) => v + s.b[j]); l.ex = l.z.map(Math.exp); l.suma = [l.ex.reduce((a, b) => a + b, 0)]; l.p = l.ex.map(v => v / l.suma[0]);
    const c = narast(l.p); l.nowy = [c.filter((v, j) => j < 6 && v < s.los).length]; l.po = [...s.tekst, l.nowy[0]]; l.o = SL.map((_, j) => +(j === t));
    l.T = s.E.map(e => ocenyT(e, s.W, s.b)); l.P = l.T.map(soft); l.szansa = [szansa(l.P)]; l.WT = [0, 1].map(k => s.W.map(r => r[k])); l.D = s.E.map(a => s.E.map(b => Math.hypot(a[0] - b[0], a[1] - b[1])));
    return l;
  },
  wymiary: (() => {
    const s7 = ['Siedem, bo tyle tokenów ma słownik. Po jednej liczbie na każdy token, który może być następny.'], d2 = ['Dwie liczby na token. To wybór człowieka, nie wynik rachunku. Dwie wystarczą, a w dodatku dają się narysować. Duże modele używają setek albo tysięcy.'];
    const teraz = ['Siedem wierszy: po jednym na każdy token, który może stać teraz.'], nast = ['Siedem wierszy: po jednym na każdy token, który może być następny.'], v = co => ({ co, d: [[7, s7]] });
    return { E: { co: 'Tabela embeddingów.', d: [[7, teraz], [2, d2]] }, W: { co: 'Wagi warstwy.', d: [[7, nast], [2, ['Dwie kolumny, bo warstwa dostaje dwie liczby. Musi się zgadzać z długością {e}.']]] }, WT: { co: 'Wagi z zamienionymi wierszami i kolumnami.', d: [[2, d2], [7, ['Siedem kolumn: po jednej na każdy token, który może być następny.']]] },
      b: v('Przesunięcia.'), e: { co: 'Embedding obecnego tokenu.', d: [[2, d2]] }, m: v('Wynik mnożenia.'), z: v('Oceny następnych tokenów.'), ex: v('Potęgi ocen.'), p: v('Prawdopodobieństwa następnych tokenów.'), o: { co: 'Token zapisany jako jedynka i zera.', d: [[7, ['Siedem miejsc, po jednym na każdy token słownika.']]] },
      T: { co: 'Oceny wszystkich par.', d: [[7, teraz], [7, ['Siedem kolumn: po jednej na każdy token, który może być następny.']]] }, D: { co: 'Odległości między punktami.', d: [[7, ['Wiersz: od którego tokenu mierzymy.']], [7, ['Kolumna: do którego tokenu.']]] } };
  })(),
  kod() {
    const T = '{torch}{kropka|.}', l = []; let nr = 0;
    const d = (k = '', n, id) => l.push([++nr, k, n ? kszH(n) : '', id]);
    const mac = (n, M) => { const sz = M[0].map((_, j) => Math.max(...M.map(r => kod(r[j]).length))); M.forEach((r, i) => d(`${i ? ' '.repeat(18) : `{${n}} {rowna|=} ${T}{tensor}{nawias|(}{lista2|[}`}{lista2|[}${r.map((a, j) => ' '.repeat(sz[j] - kod(a).length) + `{@${n}:${i},${j}|${kod(a)}}`).join(', ')}{lista2|]}${i === 6 ? '{lista2|]}{nawias|)}' : ','}  <span class="kom2">{@sl:${i}|# ${SL[i]}}</span>`, i ? '' : n, n)); };
    d('{import|import} {torch}'); d();
    d(`{slownik} {rowna|=} {listaS|[}${SL.map((s, i) => `{@sl:${i}|"${s}"}`).join(', ')}{listaS|]}`, '', 'slownik'); d();
    mac('E', S.E); d(); mac('W', S.W);
    d(`{b} {rowna|=} ${T}{tensor}{nawias|(}{lista|[}${S.b.map((a, i) => `{@b:${i}|${kod(a)}}`).join(', ')}{lista|]}{nawias|)}`, 'b', 'b'); d();
    d(`{tekst} {rowna|=} {listaT|[}{slownik}{kropkaL|.}{index}{nawias|(}{@tk:0|"${SL[S.tekst[0]]}"}{nawias|)}{listaT|]}`, '', 'tekst'); d();
    d(`{pFor|for} {krok} {pFor|in} {range}{nawias|(}{s20|${PETLA}}{nawias|)}{pFor|:}`, '', 'petla');
    d('    {token} {rowna|=} {tekst}{indeks|[}{ostatni|-1}{indeks|]}', '', 'token');
    d('    {e} {rowna|=} {E}{wiersz|[}{token}{wiersz|]}', 'e', 'e');
    d('    {z} {rowna|=} <b data-k="m">{W} {malpa|@} {e}</b><b data-k="b"> {plus|+} {b}</b>', 'z', 'z');
    d(`    {p} {rowna|=} ${T}{softmax}{nawias|(}{z}, {dim}{rownaP|=}{dim0|0}{nawias|)}`, 'p', 'p');
    d(`    {nowy} {rowna|=} {int}{nawias|(}${T}{multi|multinomial}{nawias|(}{p}, {jedenL|1}{nawias|)}{nawias|)}`, '', 'nowy');
    d('    {tekst}{append|.append}{nawias|(}{nowy}{nawias|)}', '', 'dodaj'); d();
    d('{print}{nawias|(}{spacja|" "}{join|.join}{nawias|(}{slownik}{indeks|[}{tPetli|t}{indeks|]} {pForG|for} {tPetli|t} {pForG|in} {tekst}{nawias|)}{nawias|)}', '', 'druk');
    return l;
  },
  warstwaLinii: l => (l === 'z' ? 1 : l),
  sledzone(n) { return ({ slownik: ['sl'], W: ['W'], b: ['b'], z: ['W', 'm', 'b', 'z'], p: ['z', 'ex', 'p'], nowy: ['p'] }[KR.l] ?? []).includes(n); },

  kroki: (() => {
    const tk = () => L.token[0], dwa = () => L.p.map((v, j) => [v, j]).sort((a, b) => b[0] - a[0]).slice(0, 2), pr = j => `{@p:${j}|${fx(L.p[j] * 100, 1)}%}`;
    return [
      { t: () => 'Ten sam generator, ale token ma tylko dwie liczby', h: () => `W części 5 każdy token miał cały wiersz siedmiu ocen. Teraz dostaje dwie liczby, czyli {emb|embedding}, a oceny liczy z nich jedna {warstwa} {W} z przesunięciem {b}. Dwie liczby to punkt, więc całe słownictwo widać na płaszczyźnie. Pętla i losowanie zostają te same.` },
      { l: 'slownik', t: () => 'slownik: te same siedem tokenów', h: () => `{tok|Token} to dla programu numer, a numer to miejsce na tej liście. Numer dalej niczego nie mierzy. Dopiero dwie liczby z następnej tabeli powiedzą coś o słowie.` },
      { l: 'E', t: () => 'E: dwie liczby na każdy token', h: () => `Wiersz to token, a dwie kolumny to jego miejsce na płaszczyźnie: pierwsza liczba w prawo, druga w górę. Nikt ich nie wymyślił, wyszły z nauki. {@pE:1|„kot”} i {@pE:4|„pies”} wylądowały w nauce tuż obok siebie, a po zaokrągleniu mają te same liczby, bo w tekście stoją po nich te same słowa.` },
      { l: 'W', t: () => 'W: czego szuka każdy następca', h: () => `Tu wiersz to token, który mógłby być następny. Jego dwie wagi to {kierunek} na płaszczyźnie: im dalej w tę stronę leży obecny token, tym wyższa ocena. Najedź na wiersz, a strzałka i kolor na płaszczyźnie pokażą jego kierunek.` },
      { l: 'b', t: () => 'b: ocena na start', h: () => `Jedna liczba na każdego następcę, dodawana zawsze, niezależnie od obecnego tokenu. Razem {E}, {W} i {b} to {ile35|35 liczb}. Tabela z części 5 miała 49.${(j => (S.b[j] > 0 ? ` Największe b ma ${q_(j)}, {@b:${j}|${fx(S.b[j])}}, więc wygrywa blisko zera, gdzie {m|W @ e} jest małe.` : ''))(S.b.indexOf(Math.max(...S.b)))}` },
      { l: 'tekst', t: () => 'tekst: lista numerów', h: () => `Zaczynamy od jednego tokenu, ${q_(S.tekst[0])}. {index} zamienia słowo na numer {@tk:0|${S.tekst[0]}}. Inny początek wybierzesz przyciskami „Zacznij od”.` },
      { l: 'petla', t: () => 'Pętla: jeden obrót to jeden nowy token', h: () => `Wcięte linie wykonują się {s20|${PETLA}} razy. Teraz oglądasz obrót numer {@krok:0|${L.krok[0]}}.` },
      { l: 'token', t: () => 'token: ostatni token tekstu', h: () => `Numer {ostatni|-1} znaczy „ostatni”. Teraz to {@token:0|${tk()}}, czyli ${q_(tk())}. Program nadal patrzy tylko na jedno słowo.` },
      { l: 'e', t: () => 'e: embedding obecnego tokenu', h: () => `Bierzemy z tabeli {E} wiersz numer {@token:0|${tk()}}: {@e:0|${fx(L.e[0])}} i {@e:1|${fx(L.e[1])}}. Żadnego liczenia, samo odczytanie. Od tej chwili program nie wie, które to było słowo. Zna tylko te dwie liczby.` },
      { l: 'z', k: 'm', e: 1, t: () => 'W @ e: jak daleko w stronę każdego następcy', h: () => `To zwykła warstwa z części 2: każdy wiersz {W} spotyka się z {e}, dwie pary, dwa iloczyny, jedna suma. Wynik jest duży, gdy ${q_(tk())} leży daleko w kierunku danego następcy, a ujemny, gdy po przeciwnej stronie.` },
      { l: 'z', k: 'b', e: 2, t: () => '+ b: siedem ocen gotowych', h: () => `Do każdego wyniku dodajemy jego przesunięcie. Powstaje {z}, siedem ocen, dokładnie w tym miejscu, w którym część 5 miała gotowy wiersz z tabeli.` },
      { l: 'p', t: () => 'p: oceny stają się prawdopodobieństwami', h: () => { const [a, b] = dwa(); return `{softmax|Softmax} bez zmian: potęga i dzielenie przez sumę. Po ${q_(tk())} najbardziej prawdopodobne są ${q_(a[1])}, ${pr(a[1])}, i ${q_(b[1])}, ${pr(b[1])}.`; } },
      { l: 'nowy', t: () => 'nowy: losowanie jedną funkcją', h: () => `{multi|multinomial} losuje numer z podanymi prawdopodobieństwami. Zastępuje trzy linie z części 5: odcinki na pasku, {los} i sprawdzenie, gdzie trafił. Teraz trafił w {@nowy:0|${q_(L.nowy[0])}}.` },
      { l: 'dodaj', t: () => 'Nowy token trafia na koniec tekstu', h: () => `Następny obrót zacznie od ${q_(L.nowy[0])}. Program weźmie wtedy inny punkt z płaszczyzny i policzy wszystko od nowa tymi samymi {W} i {b}.` },
      { l: 'druk', t: () => 'Z powrotem na słowa', h: () => 'Pętla się skończyła. Każdy numer zamieniamy na słowo ze {slownik|słownika} i łączymy spacjami.' },
      { t: () => 'Teraz Twoja kolej', h: () => `Przeciągnij dowolny punkt na płaszczyźnie i patrz na pasek. Postaw „kota” przy „mleku”, a program zacznie po nim kończyć zdanie. Słowo znaczy dla programu tyle, ile mówi jego miejsce.` },
    ];
  })(),

  opisy: {
    ...TEKSTOWE.opisy,
    emb: () => ['pojęcie', 'embedding', ['Kilka liczb, które zastępują token. Po polsku mówi się też „zanurzenie”: słowo zostaje zanurzone w przestrzeni, czyli dostaje w niej miejsce.', 'Tokeny używane podobnie dostają w nauce podobne liczby.']],
    llm: () => ['pojęcie', 'model językowy', ['Program, który dla podanego tekstu daje prawdopodobieństwa następnego tokenu.']],
    warstwa: () => ['pojęcie', 'warstwa', ['Macierz razy wektor plus przesunięcie, jak w części 2. Tutaj jest jedna i bez relu.']],
    E: () => ['macierz, parametr, uczy się', 'E', ['Tabela embeddingów, kształt {@ks:E|[7, 2]}. Wiersz: token teraz. W wierszu dwie liczby, czyli jego punkt.']],
    W: () => ['macierz, parametr, uczy się', 'W', ['Wagi warstwy, kształt {@ks:W|[7, 2]}. Wiersz: token, który może być następny. W wierszu jego {kierunek} na płaszczyźnie.', 'W części 5 litera W oznaczała tabelę 7 × 7. Tu to inna, węższa macierz.']],
    b: () => ['wektor, parametr, uczy się', 'b', ['Przesunięcia, po jednym na każdego następcę. Dodają się zawsze tak samo, bez względu na obecny token.']],
    e: () => ['wektor', 'e', [`Dwie liczby obecnego tokenu ${q_(L.token[0])}, czyli jego punkt na płaszczyźnie: ${pt(L.e)}.`]],
    m: () => ['wektor, wynik mnożenia', 'W @ e', ['Siedem liczb, zanim dodamy {b}.']],
    z: () => ['wektor, oceny', 'z', ['Siedem ocen, po jednej na każdy token, który może być następny. Im wyższa ocena, tym chętniej program tak napisze.']],
    ex: () => ['wektor, w środku softmax', 'exp(z)', ['Liczba e ≈ 2,718 podniesiona do potęgi każdej oceny. W kodzie jej nie widać, bo {softmax} liczy ją w środku.', 'Ta liczba e to stała z matematyki. Nie ma nic wspólnego z wektorem {e} z kodu.']],
    kierunek: () => ['płaszczyzna', 'kierunek', ['Strzałka od zera do punktu o podanych dwóch liczbach. Mnożenie wiersza wag przez punkt mówi, jak daleko punkt leży w stronę strzałki. Dłuższa strzałka daje większe oceny.']],
    malpa: () => ['działanie', '@', ['Macierz razy wektor: każdy wiersz {W} mnoży się parami z {e}, a iloczyny się dodaje. {@ks:W|[7, 2]} razy {@ks:e|[2]} daje {@ks:m|[7]}.']],
    plus: () => ['działanie', '+', ['Dodaje pole po polu: do każdej z siedmiu liczb jej przesunięcie.']],
    wiersz: () => ['wybór wiersza', '[ ]', ['Nawias kwadratowy za macierzą z jednym numerem w środku bierze cały wiersz o tym numerze. Z kształtu [7, 2] zostaje [2].']],
    ile35: () => ['liczba parametrów', '35', ['E: 7 × 2 = 14, W: 7 × 2 = 14, b: 7. Razem 35. Wszystkie wyszły z nauki.']],
    multi: () => ['funkcja', 'torch.multinomial', ['Losuje numery z podanymi prawdopodobieństwami. Oddaje tensor, więc int zamienia go potem na zwykłą liczbę.', 'Na stronie losujemy tak jak w części 5, bo wtedy los można przesuwać suwakiem. Szanse są te same.']],
    los: () => ['liczba przypadkowa', 'los', [`Teraz {@los:0|${fx(S.los)}}. W kodzie jej nie widać, bo losuje ją {multi|multinomial}. Suwak pozwala wybrać ją samemu.`]],
    tab5: () => ['porównanie', 'tabela z części 5', ['Tam każdy token miał siedem liczb, po jednej na każdego następcę. Tu ma dwie, a siedem ocen trzeba dopiero policzyć.']],
    heat: () => ['płaszczyzna', `szansa, że dalej stoi ${q_(S.i ?? L.nowy[0])}`, ['Im mocniejszy kolor, tym większa szansa dla tokenu, który leżałby w tym miejscu. Granice są łagodne, bo {softmax} zmienia się płynnie.']],
    wyj: () => ['wynik programu', 'print', [`Program wypisze: ${L.po.map(t => SL[t]).join(' ')}`]],
  },
  komorka(n, a) {
    const [i, j] = a, c = (t, q, v) => `{@${t}:${q}|${nw(v)}}`, tk = L.token[0], pol = ['w prawo', 'w górę'], para = (r, e, wyn) => `${c('W', `${r},0`, S.W[r][0])} × ${c('e', 0, e[0])} + ${c('W', `${r},1`, S.W[r][1])} × ${c('e', 1, e[1])} ${row(wyn)}`;
    switch (n) {
      case 'sl': return [`token numer ${i}`, `"${SL[i]}"`, [`Jego punkt to {@pE:${i}|${pt(S.E[i])}}. W tekście do nauki występuje ${NUM.slice(1).filter(v => v === i).length} razy.`]];
      case 'E': return [`token ${q_(i)}, liczba ${j}`, `E[${i}, ${j}] = ${fx(S.E[i][j], 4)}`, [`Położenie ${q_(i)} ${pol[j]}. Obie liczby razem to punkt {@pE:${i}|${pt(S.E[i])}}.`]];
      case 'pE': return ['token jako punkt', `${SL[i]}: ${pt(S.E[i])}`, [`Wiersz ${i} tabeli {E}: {@E:${i},0|${fx(S.E[i][0])}} w prawo i {@E:${i},1|${fx(S.E[i][1])}} w górę.`, `Najczęściej dalej stoi: ${L.P[i].map((v, k) => [v, k]).filter(q => q[0] > .08).sort((x, y) => y[0] - x[0]).map(([v, k]) => `${q_(k)} {@P:${i},${k}|${fx(v * 100, 0)}%}`).join(', ')}.`]];
      case 'W': return [`następca ${q_(i)}, waga ${j}`, `W[${i}, ${j}] = ${fx(S.W[i][j], 4)}`, [`Mnoży liczbę ${j} embeddingu. ${S.W[i][j] < 0 ? `Jest ujemna, więc im dalej ${pol[j]} leży token, tym niższa ocena ${q_(i)}.` : `Jest dodatnia, więc im dalej ${pol[j]} leży token, tym wyższa ocena ${q_(i)}.`}`]];
      case 'WT': return this.komorka('W', [j, i]);
      case 'wek': return ['kierunek następcy', q_(i), [`Strzałka od zera do punktu (${c('W', `${i},0`, S.W[i][0])}; ${c('W', `${i},1`, S.W[i][1])}), czyli wiersz ${i} macierzy {W}. Token położony w tę stronę dostaje wysoką ocenę dla ${q_(i)}.`]];
      case 'neu': return [`wiersz ${j} warstwy`, `następca ${q_(j)}`, [`Wagi (${c('W', `${j},0`, S.W[j][0])}; ${c('W', `${j},1`, S.W[j][1])}), przesunięcie {@b:${j}|${fx(S.b[j], 4)}}, ocena {@z:${j}|${fx(L.z[j], 4)}}.`]];
      case 'b': return [`przesunięcie dla ${q_(i)}`, `b[${i}] = ${fx(S.b[i], 4)}`, [`Dodaje się do oceny ${q_(i)} zawsze, bez względu na obecny token.`]];
      case 'token': return ['token teraz', `token = ${tk}`, [`Ostatni numer w tekście, czyli ${q_(tk)}. Wybiera wiersz tabeli {E}.`]];
      case 'krok': return ['numer obrotu', `krok = ${L.krok[0]}`, [`Obrót ${L.krok[0] + 1} z ${PETLA}. {strona0|Liczymy od zera}.`]];
      case 'tk': { const v = L.po[i]; return [i === L.po.length - 1 ? 'właśnie wylosowany' : i ? 'wylosowany wcześniej' : 'początek tekstu', `tekst[${i}] = ${v}`, [`Token ${q_(v)}.${i === L.po.length - 2 ? ' Stoi teraz na końcu, więc tylko on decyduje, co będzie dalej.' : i < L.po.length - 2 ? ' Program już na niego nie patrzy.' : ' W następnym obrocie to jego punkt wejdzie do rachunku.'}`]]; }
      case 'e': return [`liczba ${i} embeddingu`, `e[${i}] = ${fx(L.e[i], 4)}`, [`Przepisana z tabeli: {@E:${tk},${i}|E[${tk}, ${i}]}. Mówi, jak daleko ${pol[i]} leży ${q_(tk)}.`]];
      case 'm': return [`W @ e dla ${q_(i)}`, fx(L.m[i], 4), [para(i, L.e, L.m[i])]];
      case 'z': return [`ocena dla ${q_(i)}`, `z[${i}] = ${fx(L.z[i], 4)}`, [`${c('m', i, L.m[i])} + ${c('b', i, S.b[i])} ${row(L.z[i])}`]];
      case 'o': return ['token jako jedynka', String(L.o[i]), [i === tk ? `Jedynka na miejscu ${i}, bo token to ${tk}.` : `Zero, bo token to ${tk}, a nie ${i}.`]];
      case 'ex': return ['w środku softmax', fx(L.ex[i], 4), [`e do potęgi ${c('z', i, L.z[i])} ${row(L.ex[i])}`]];
      case 'suma': return ['w środku softmax', fx(L.suma[0], 4), [`${L.ex.map((v, k) => c('ex', k, v)).join(' + ')} ${row(L.suma[0])}`]];
      case 'p': return [`prawdopodobieństwo ${q_(i)}`, `p[${i}] ${row(L.p[i])}`, [`${c('ex', i, L.ex[i])} ÷ ${c('suma', 0, L.suma[0])} ${row(L.p[i])}`, `Na pasku ten odcinek ma długość ${fx(L.p[i] * 100, 1)}% całości.`]];
      case 'los': return ['liczba przypadkowa', `los = ${fx(S.los)}`, ['Zmień ją suwakiem, a zobaczysz, w czyj odcinek trafi.']];
      case 'nowy': return ['wylosowany token', `nowy = ${L.nowy[0]}`, [`Los ${c('los', 0, S.los)} trafił w odcinek tokenu ${q_(L.nowy[0])}, który ma szansę {@p:${L.nowy[0]}|${fx(L.p[L.nowy[0]] * 100, 1)}%}.`]];
      case 'T': return [`po ${q_(i)} stoi ${q_(j)}`, fx(L.T[i][j], 4), [`${c('E', `${i},0`, S.E[i][0])} × ${c('W', `${j},0`, S.W[j][0])} + ${c('E', `${i},1`, S.E[i][1])} × ${c('W', `${j},1`, S.W[j][1])} + ${c('b', j, S.b[j])} ${row(L.T[i][j])}`, `Po softmaxie w tym wierszu to {@P:${i},${j}|${fx(L.P[i][j] * 100, 1)}%}.`]];
      case 'P': return [`po ${q_(i)} stoi ${q_(j)}`, `${fx(L.P[i][j] * 100, 1)}%`, [`Tyle daje ten program. Policzone pary z tekstu dają ${fx(ILE[i][j] / ileW(i) * 100, 0)}%.`]];
      case 'D': return [`od ${q_(i)} do ${q_(j)}`, fx(L.D[i][j], 4), [i === j ? 'Ten sam punkt, więc zero.' : `Różnica w prawo ${fx(S.E[i][0] - S.E[j][0], 4)}, w górę ${fx(S.E[i][1] - S.E[j][1], 4)}. Obie do kwadratu, suma, pierwiastek: jak przekątna prostokąta.`]];
      case 'ub': return [`średni błąd po rundzie ${S.n}`, fx(TOR[S.n].blad, 4), [`Błędy ${PARY.length} par dodane i podzielone przez ${PARY.length}. Błąd jednej pary to minus logarytm prawdopodobieństwa, jakie dostał prawdziwy następny token.`]];
      case 'us': return [`szansa na poprawne zdanie po rundzie ${S.n}`, `${fx(TOR[S.n].sz * 100, 1)}%`, ['Szansa, że od kropki do kropki wyjdzie dokładnie jedno z czterech zdań z tekstu.']];
      case 'szansa': return ['policzone dokładnie', `${fx(L.szansa[0] * 100, 1)}%`, ['Dla każdego z czterech zdań mnożymy prawdopodobieństwa kolejnych tokenów, zaczynając od kropki, a cztery wyniki dodajemy.']];
      case 'uE': return [`punkt po rundzie ${S.n}`, `${SL[i]}: ${pt(TOR[S.n].E[i])}`, [`Zaczynał w ${pt(E0[i])}, a skończył w ${pt(TOR[RUND].E[i])}. Linia to jego droga.`]];
      default: return this.komorkaU(n, i, j);
    }
  },
  komorkaU(n, i, j) {                                        // liczby następnej poprawki, w równaniach nauki
    const o = TOR[S.n], u = poprawka(o, ...PARY[0]), f = (v, k = 4) => nw(v, k);
    switch (n) {
      case 'np': return [`prawdopodobieństwo ${q_(i)} po kropce`, fx(u.p[i], 4), [`Tyle program daje po rundzie ${S.n}.`]];
      case 'nt': return ['prawidłowa odpowiedź', i === 1 ? '1' : '0', [i === 1 ? 'Jedynka przy „kot”, bo tak zaczyna się tekst.' : `Zero przy ${q_(i)}, bo po pierwszej kropce stoi „kot”.`]];
      case 'nd': return [`dz dla ${q_(i)}`, fx(u.dz[i], 4), [`{@np:${i}|${fx(u.p[i], 4)}} − {@nt:${i}|${i === 1 ? 1 : 0}} ${row(u.dz[i])}`]];
      case 'nW': return [`waga po rundzie ${S.n}`, fx(o.W[i][j], 4), [`Następca ${q_(i)}, waga ${j}.`]];
      case 'ng': return [`de[${i}]`, fx(u.de[i], 4), ['Siedem iloczynów {ndzM|dz} i kolumny wag, dodanych razem. Mówi, w którą stronę przesunięcie punktu zwiększa błąd, więc punkt idzie w przeciwną.']];
      case 'ne': return [`e[${i}] przed poprawką`, fx(u.e[i], 4), [`Punkt kropki po rundzie ${S.n}.`]];
      case 'nn': return [`e[${i}] po poprawce`, fx(u.ne[i], 4), [`${f(u.e[i])} − 0,05 × ${f(u.de[i])} ${row(u.ne[i])}`]];
      case 'nw': return [`dW[${i}, ${j}]`, fx(u.dz[i] * u.e[j], 4), [`{@nd:${i}|${f(u.dz[i])}} × {@ne:${j}|${f(u.e[j])}} ${row(u.dz[i] * u.e[j])}`]];
    }
  },
  rachunek() {
    const l = KR.l, i = S.i, tk = L.token[0], c = (t, q, v) => `{@${t}:${q}|${nw(v)}}`, pary = () => `${c('W', `${i},0`, S.W[i][0])} × ${c('e', 0, L.e[0])} + ${c('W', `${i},1`, S.W[i][1])} × ${c('e', 1, L.e[1])}`;
    if (l === 'slownik') return `{@sl:${i}|"${SL[i]}"} ma numer ${i} i leży w punkcie {@pE:${i}|${pt(S.E[i])}}`;
    if (l === 'E') return `${q_(tk)}: {@E:${tk},0|${fx(S.E[tk][0])}} w prawo, {@E:${tk},1|${fx(S.E[tk][1])}} w górę`;
    if (l === 'W') return `następca ${q_(i)}: kierunek ({@W:${i},0|${fx(S.W[i][0])}}; {@W:${i},1|${fx(S.W[i][1])}})`;
    if (l === 'b') return `następca ${q_(i)}: na start {@b:${i}|${fx(S.b[i])}}`;
    if (l === 'tekst') return `tekst = [{@tk:0|${S.tekst[0]}}]`;
    if (l === 'petla') return `krok = {@krok:0|${L.krok[0]}}, obrót ${L.krok[0] + 1} z ${PETLA}`;
    if (l === 'token') return `tekst[-1] = {@token:0|${tk}}, czyli ${q_(tk)}`;
    if (l === 'e') return `e = E[${tk}] = [{@e:0|${fx(L.e[0], 4)}}; {@e:1|${fx(L.e[1], 4)}}]`;
    if (l === 'z') return KR.e === 1 ? `${q_(i)}: ${pary()} ${rowK(`@m:${i}`, L.m[i])}` : `${q_(i)}: ${c('m', i, L.m[i])} + ${c('b', i, S.b[i])} ${rowK(`@z:${i}`, L.z[i])}`;
    if (l === 'p') return `${q_(i)}: ${c('ex', i, L.ex[i])} ÷ ${c('suma', 0, L.suma[0])} ${rowK(`@p:${i}`, L.p[i])}`;
    if (l === 'dodaj') return `tekst = [${L.po.map((v, k) => `{@tk:${k}|${v}}`).join(', ')}]`;
    if (l === 'druk') return `{wyj|${L.po.map(t => SL[t]).join(' ')}}`;
    return `po ${q_(tk)}, przy losie {@los:0|${fx(S.los)}}, stoi ${q_(L.nowy[0])}, prawdopodobieństwo {@p:${L.nowy[0]}|${fx(L.p[L.nowy[0]] * 100, 1)}%}`;
  },

  // ---------- rysunki ----------
  rysuj() {
    const l = KR.l, stan = [l, KR.e, S.tekst.length, S.los, S.tekst.at(-1)] + '';
    if (stan !== this.stan) S.i = l === 'slownik' ? L.token[0] : L.nowy[0];         // śledzimy wylosowanego następcę
    this.stan = stan; this.kolor = null;
    this.rysTekst(); this.rysPasek(); this.rysMapy(); this.rysIloczyn(); this.rysWzory(); this.rysUczenie(); this.rysSasiedzi();
    const [tytul, rys] = l === 'slownik' ? ['Słownik: numer i słowo', this.rysSlownik()] : l === 'E' ? ['Dwie liczby zamiast siedmiu', this.rysE()] : l === 'e' ? ['Token wybiera wiersz', this.rysE(true)] : l === 'W' || l === 'b' ? ['Warstwa: po jednym wierszu na każdego następcę', this.rysW()]
      : l === 'z' ? ['Dwie liczby wchodzą, siedem ocen wychodzi', rysWarstwa({ W: 'W', x: 'e', b: 'b', m: 'm', s: 'z', h: null, nr: 1, nazwy: SL, podpis: { m: 'W @ e' }, e: KR.e })]
      : l === 'p' ? ['softmax', this.rysKol([['z'], ['exp', 'softmax', 50], ['ex', 'exp(z)'], ['÷ suma', '@suma:0', 84], ['p']])] : l === 'nowy' ? ['Losowanie', this.rysKol([['p'], ['multinomial', 'multi', 112], ['nowy']])] : ['Jeden obrót pętli', this.rysPetla()];
    $('#tytul-rys').textContent = tytul; $('#rys').innerHTML = rys;
    $('#gr-wniosek').innerHTML = zn(this.granice());
    const K = $('#kod'), akt = K.querySelectorAll('.akt');                  // kod przewija się tylko we własnym oknie
    if (akt.length && l !== this.przewiniete) { const a = akt[0].offsetTop - K.offsetTop, b = akt[akt.length - 1].offsetTop - K.offsetTop + 23; if (a < K.scrollTop + 40 || b > K.scrollTop + K.clientHeight - 60) K.scrollTop = a - Math.max(40, (K.clientHeight - (b - a)) / 3); }
    this.przewiniete = l;
  },
  slad() { const j = KR.l === 'slownik' ? L.nowy[0] : S.i; if (this.kolor !== j) { this.kolor = j; this.rysPlansza(j); } },      // płaszczyzna idzie za śledzonym następcą
  cieplo(j, W, b, N = 50) {                                  // szansa na następcę j w każdym miejscu płaszczyzny
    const k = [j, W, b] + '', m = (this.ciepla ??= new Map()); if (m.has(k)) return m.get(k); if (m.size > 60) m.clear();
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = soft(ocenyT([-ZP + (x + .5) * 2 * ZP / N, ZP - (y + .5) * 2 * ZP / N], W, b))[j]; d.data.set([226, 84, 74, Math.round(p * 165)], (y * N + x) * 4); }
    g.putImageData(d, 0, 0); m.set(k, c.toDataURL()); return m.get(k);
  },
  obraz: (o, kl = 'heat') => w(kl, `<rect width="${BP}" height="${BP}" fill="transparent"/><image href="${o}" width="${BP}" height="${BP}" preserveAspectRatio="none"/>`),
  strzalka: (j, W) => { const [x, y] = W[j], d = Math.hypot(x, y); return d < .1 ? '' : w(`@wek:${j}`, `<path class="traf" fill="none" d="M${uX(0)} ${uY(0)}L${uX(x)} ${uY(y)}"/><path class="kier" marker-end="url(#g)" d="M${uX(0)} ${uY(0)}L${uX(x)} ${uY(y)}"/>`); },
  rysPlansza(j) {
    $('#tytul-plansza').innerHTML = `Kolor: gdzie dalej stoi „${esc(SL[j])}”`;
    $('#plansza').innerHTML = this.plansza(this.obraz(this.cieplo(j, S.W, S.b)) + this.osieP() + this.strzalka(j, S.W) + this.punkty(S.E, 'pE', L.token[0]), 'Tokeny jako punkty na płaszczyźnie');
  },
  rysMapy() {
    const k = [S.E, S.W, S.b, L.token[0]] + ''; if (k === this.mapyK) return; this.mapyK = k;
    $('#mapy').innerHTML = SL.map((s, j) => `<figure>${this.plansza(w('@neu:1,' + j, `<image href="${this.cieplo(j, S.W, S.b)}" width="${BP}" height="${BP}" preserveAspectRatio="none"/>`) + `<path class="siatka" d="M0 ${BP / 2}H${BP}M${BP / 2} 0V${BP}"/>` + this.strzalka(j, S.W) + S.E.map((e, i) => w(`@P:${i},${j}`, `<circle cx="${uX(e[0]).toFixed(1)}" cy="${uY(e[1]).toFixed(1)}" r="11"/>`, 'tk ' + (i === L.token[0] ? 'on' : ''))).join(''), `Szansa na ${s}`)}<figcaption>dalej ${h('@sl:' + j, q_(j))}</figcaption></figure>`).join('');
  },
  rysE(wybor) {
    const X = wybor ? 260 : 90, Y = 44, kw = 66, tk = L.token[0], y = Y + tk * KH; let t = tyt(X, 16, 'E') + this.slowa(X - 8, Y) + [0, 1].map(j => w(`@d:E,1`, txt(X + (j + .5) * kw, Y - 8, j ? 'w górę' : 'w prawo', 'os', 'text-anchor="middle"'))).join('') + tens({ n: 'E', M: S.E, x: X, y: Y, kw, cyfr: 2 });
    if (!wybor) {
      const A = 340; t += w('tab5', txt(A, Y - 8, 'w części 5: siedem liczb na token', 'os') + SL.map((_, i) => SL.map((_, j) => `<rect class="pusta" x="${A + j * 48}" y="${Y + i * KH}" width="48" height="${KH}"/>`).join('')).join('')) + `<rect class="ramkaT" x="${X - 2}" y="${y - 2}" width="${2 * kw + 4}" height="${KH + 4}"/>`;
      return svg(700, Y + 7 * KH + 8, t, 'Tabela embeddingów, dwie liczby na token');
    }
    const D = Y + 7 * KH + 32; t += tyt(101, y - 9, 'token', null, 'text-anchor="middle"') + tens({ n: 'token', M: [[tk]], x: 74, y, os: 'p' }) + strz(`M132 ${y + KH / 2}H190`) + `<rect class="ramkaT" x="${X - 2}" y="${y - 2}" width="${2 * kw + 4}" height="${KH + 4}"/>`;
    for (let j = 0; j < 2; j++) t += strz(`M${X + (j + .5) * kw} ${Y + 7 * KH + 4}V${D - 3}`, 'lekka');
    t += tyt(X - 8, D + 22, 'e', null, 'text-anchor="end"') + tens({ n: 'e', M: [L.e], x: X, y: D, os: 'r', kw });
    return svg(700, D + KH + 8, t, 'Token wybiera wiersz tabeli embeddingów, ten wiersz to e');
  },
  rysW() {
    const X = 180, Y = 44, kw = 66, B = 400; let t = tyt(X, 16, 'W') + this.slowa(X - 8, Y, 'neu') + [0, 1].map(j => w('@d:W,1', txt(X + (j + .5) * kw, Y - 8, `razy e[${j}]`, 'os', 'text-anchor="middle"'))).join('') + tens({ n: 'W', M: S.W, x: X, y: Y, kw }) + owal(330, Y + 3.5 * KH, 34, '+', 'plus') + tyt(B, 16, 'b') + tens({ n: 'b', M: kol(S.b), x: B, y: Y, os: 'p', kw });
    for (const l of ['W', 'b']) for (let i = 0; i < 7; i++) t += `<rect class="kolw" data-wiersz="${i}" data-war="${l}" x="${(l === 'W' ? X : B) - 2}" y="${Y + i * KH - 1}" width="${(l === 'W' ? 2 : 1) * kw + 4}" height="${KH + 2}"/>`;
    return svg(700, Y + 7 * KH + 8, t, 'Wagi i przesunięcia warstwy');
  },
  rysPetla() {
    const Y = 34, sr = Y + 3.5 * KH, D = Y + 7 * KH; let x = 8, t = '';
    const pole = (n, kw, cyfr = 2) => { const M = L[n], y = sr - M.length * KH / 2; t += tyt(x + kw / 2, y - 10, n, null, 'text-anchor="middle"') + tens({ n, M: kol(M), x, y, os: 'p', kw, cyfr }); x += kw; }, dz = (nap, kl, sz, dal = 14) => { t += strz(`M${x} ${sr}H${x + 14}`) + owal(x + 14, sr, sz, nap, kl) + strz(`M${x + 14 + sz} ${sr}H${x + 14 + sz + dal}`); x += 14 + sz + dal; };
    pole('token', 54); dz('E', 'E', 42); pole('e', 56); dz('W @ e + b', 'warstwa', 92); x += 60; t += this.slowa(x - 6, Y);
    pole('z', 58); dz('softmax', 'softmax', 74); pole('p', 60, 3); dz('losuj', 'multi', 60); const nx = x; pole('nowy', 54);
    t += strz(`M${nx + 27} ${sr + KH / 2 + 3}V${D + 26}H35V${sr + KH / 2 + 4}`) + w('petlaR', txt(400, D + 20, 'dopisz do tekstu i powtórz', 'os', 'text-anchor="middle"'));
    return svg(792, D + 36, t, 'Jeden obrót pętli: token, embedding, warstwa, oceny, prawdopodobieństwa, nowy token');
  },
  rysIloczyn() {
    const k = [S.E, S.W, S.b] + ''; if (k === this.ilK) return; this.ilK = k;
    const X = 78, kE = 50, X1 = X + 2 * kE + 40, kw = 54, Yw = 32, Yb = Yw + 2 * KH + 12, Y = Yb + KH + 42;
    const t = SL.map((s, j) => w(`@sl:${j}`, txt(X1 + (j + .5) * kw, Yw - 9, s, 'os', 'text-anchor="middle"'))).join('') + tyt(X1 - 8, Yw + KH + 5, 'WT', 'W.T', 'text-anchor="end"') + tens({ n: 'WT', M: L.WT, x: X1, y: Yw, kw, cyfr: 1 }) + tyt(X1 - 8, Yb + 22, 'b', null, 'text-anchor="end"') + tens({ n: 'b', M: [S.b], x: X1, y: Yb, os: 'r', kw, cyfr: 1 })
      + tyt(X, Y - 10, 'E') + this.slowa(X - 8, Y) + tens({ n: 'E', M: S.E, x: X, y: Y, kw: kE, cyfr: 1 }) + w('rownaM', txt(X1 - 20, Y + 3.5 * KH + 5, '=', '', 'text-anchor="middle"')) + tyt(X1, Y - 10, 'T', 'E @ W.T + b') + tens({ n: 'T', M: L.T, x: X1, y: Y, kw, cyfr: 1 });
    $('#iloczyn').innerHTML = svg(X1 + 7 * kw + 8, Y + 7 * KH + 8, t, 'Tabela 7 na 7 złożona z dwóch wąskich tabel i przesunięcia');
  },

  // ---------- równania ----------
  rysWzory() {
    const J = mw('jM', mi('j')), K = mw('kM', mi('k')), R = mw('rownaM', mo('=')), OK = mw('okolo', mo('≈')), PL = mw('plusM', mo('+')), n = (k, v, cy = 3) => mw(k, mn(fx(v, cy))), ln = (k, v, cy = 2) => mw(k, mn(nw(v, cy))), wek = q => mw(q + 'M', mWek(q));
    const el = (a, ind) => `<msub><mrow>${mi(a)}</mrow><mrow>${ind}</mrow></msub>`, wier = (q, cy = 2) => mMac([L[q].map((v, i) => n(`@${q}:${i}`, v, cy))]), exp = t => `<msup>${mw('eM', mi('e'))}${t}</msup>`, tk = L.token[0], j = L.nowy[0], T = '{torch}{kropka|.}', PR = mw('razyM', mo('·')), WT = mw('WTM', `<msup>${mWek('W')}<mo>⊤</mo></msup>`);
    const r = (a, c, k) => `<tr><td>${math(a, 1)}</td><td><div>${math(c, 1)}</div></td><td class="k">${zn(k)}</td></tr>`;
    let t = r(wek('e') + R + wek('o') + '<mspace width="0.2em"/>' + wek('E'), wek('e') + R + wier('o') + mMac(S.E.map((q, a) => q.map((v, b) => n(`@E:${a},${b}`, v)))) + R + wier('e'), `${T}{eye}{nawias|(}{siedem|7}{nawias|)}{wierszE|[}{token}{wierszE|]} {malpaL|@} {E}`);
    t += r(wek('z') + R + wek('e') + '<mspace width="0.2em"/>' + WT + PL + wek('b'), wek('z') + R + wier('e') + mMac(L.WT.map((q, a) => q.map((v, b) => n(`@WT:${a},${b}`, v)))) + PL + wier('b'), '{e} {malpaL|@} {W}{transp|.T} {plus|+} {b}');
    t += r(mw('zj', el('z', J)) + R + mw('Wj0', el('W', J + mo(',') + mn(0))) + mw('e0', el('e', mn(0))) + PL + mw('Wj1', el('W', J + mo(',') + mn(1))) + mw('e1', el('e', mn(1))) + PL + mw('bj', el('b', J)), mw('@z:' + j, el('z', mn(j))) + R + ln(`@W:${j},0`, S.W[j][0]) + PR + ln('@e:0', L.e[0]) + PL + ln(`@W:${j},1`, S.W[j][1]) + PR + ln('@e:1', L.e[1]) + PL + ln('@b:' + j, S.b[j]) + (Math.abs(L.z[j] - zao(L.z[j], 3)) < 1e-9 ? R : OK) + n('@z:' + j, L.z[j]), '{W}{wiersz|[}{jP|j}{wiersz|]} {malpaW|@} {e} {plus|+} {b}{indeks|[}{jP|j}{indeks|]}');
    t += r(mw('pj', el('p', J)) + R + `<mfrac>${exp(mw('zj', el('z', J)))}<mrow><munder>${mw('sigma', mo('∑'))}<mrow>${K}</mrow></munder>${exp(mw('zk', el('z', K)))}</mrow></mfrac>`, mw('@p:' + j, el('p', mn(j))) + OK + `<mfrac>${n('@ex:' + j, L.ex[j])}${n('@suma:0', L.suma[0])}</mfrac>` + OK + n('@p:' + j, L.p[j]), `${T}{softmax}{nawias|(}{z}, {dim}{rownaP|=}{dim0|0}{nawias|)}`);
    $('#wzory').innerHTML = `<h2>Zapis matematyczny</h2><p class="tekst">Wektory są wierszami, a numery liczą się od zera, jak w kodzie. Token to znów wiersz ${math(wek('o'))} z jedną jedynką, więc embedding też jest warstwą: mnożeniem przez macierz bez przesunięcia. Cały program to dwie takie warstwy jedna za drugą.</p><div class="przewin"><table class="wzory szer"><tr class="naglowek"><th>Równanie</th><th>Z obecnymi liczbami</th><th>W kodzie</th></tr>${t}</table></div>`;
  },

  // ---------- inne zapisy ----------
  zapisy: [
    ['Embedding tokenu', 'Trzy drogi do tych samych dwóch liczb.', [
      ['{E}{wiersz|[}{token}{wiersz|]}', '{@ks:E|[7, 2]} {strzK|→} {@ks:e|[2]}', 'Odczytanie gotowego wiersza.'],
      ['{torch}{kropka|.}{eye}{nawias|(}{siedem|7}{nawias|)}{wierszE|[}{token}{wierszE|]} {malpaL|@} {E}', '{@ks:o|[7]}, {@ks:E|[7, 2]} {strzK|→} {@ks:e|[2]}', 'Wiersz z jedną jedynką razy macierz. Wolniejsze, ale widać, że to zwykła warstwa, więc uczy się tak samo jak inne.'],
      ['{torch}{kropka|.}{nnf|nn.functional.embedding}{nawias|(}{torch}{kropka|.}{tensor}{nawias|(}{token}{nawias|)}, {E}{nawias|)}', '{skalK|[ ]}, {@ks:E|[7, 2]} {strzK|→} {@ks:e|[2]}', 'Gotowa funkcja. Robi to samo co pierwszy zapis. W modelach spotkasz ją jako warstwę torch.nn.Embedding.']]],
    ['Oceny', 'Trzecia wersja liczy oceny dla wszystkich tokenów naraz, a potem bierze jeden wiersz.', [
      ['{W} {malpa|@} {e} {plus|+} {b}', '{@ks:W|[7, 2]}, {@ks:e|[2]} {strzK|→} {@ks:z|[7]}', 'Macierz razy wektor, jak w częściach 2 i 4.'],
      ['{e} {malpaL|@} {W}{transp|.T} {plus|+} {b}', '{@ks:e|[2]}, {@ks:WT|[2, 7]} {strzK|→} {@ks:z|[7]}', 'Wektor stoi z lewej, więc macierz trzeba obrócić. Tak pisze się to w dużych modelach.'],
      ['{nawiasG|(}{E} {malpaM|@} {W}{transp|.T} {plusW|+} {b}{nawiasG|)}{wiersz|[}{token}{wiersz|]}', '{@ks:E|[7, 2]}, {@ks:WT|[2, 7]} {strzK|→} {@ks:T|[7, 7]} {strzK|→} {@ks:z|[7]}', 'Cała tabela 7 × 7 i dopiero z niej wiersz, jak w części 5.']]],
  ],

  // ---------- nauka ----------
  uczKod: [`{napis} {rowna|=} {calyT|"${TEKST.slice(0, 33)}"} {sklej|\\}`, `        {calyT|"${TEKST.slice(33)}"}`, '{numery} {rowna|=} {listaN|[}{slownik}{kropkaL|.}{index}{nawias|(}{sPetli|s}{nawias|)} {pForG|for} {sPetli|s} {pForG|in} {nawiasG|(}{kropkaS|". "} {plusS|+} {napis}{nawiasG|)}{split|.split()}{listaN|]}', '',
    `{torch}{kropka|.}{seed|manual_seed}{nawias|(}{ziarno|${ZIARNO}}{nawias|)}`, '{E} {rowna|=} {torch}{kropka|.}{randn}{nawias|(}{siedem|7}, {dwaS|2}{nawias|)}', '{W} {rowna|=} {torch}{kropka|.}{zeros}{nawias|(}{siedem|7}, {dwaS|2}{nawias|)}', '{b} {rowna|=} {torch}{kropka|.}{zeros}{nawias|(}{siedem|7}{nawias|)}', '',
    `{pFor|for} {runda} {pFor|in} {range}{nawias|(}{s600|${RUND}}{nawias|)}{pFor|:}`, '    {pFor|for} {token2|token}, {cel} {pFor|in} {zip}{nawias|(}{numery}, {numery}{odJeden|[1:]}{nawias|)}{pFor|:}', '        {e2|e} {rowna|=} {E}{wiersz|[}{token2|token}{wiersz|]}', '        {p2|p} {rowna|=} {torch}{kropka|.}{softmax}{nawias|(}{W} {malpa|@} {e2|e} {plus|+} {b}, {dim}{rownaP|=}{dim0|0}{nawias|)}',
    '        {dzU|dz} {rowna|=} {p2|p} {minusT|-} {torch}{kropka|.}{eye}{nawias|(}{siedem|7}{nawias|)}{wierszE|[}{cel}{wierszE|]}', '        {deU|de} {rowna|=} {dzU|dz} {malpaL|@} {W}', `        {W} {rowna|=} {W} {minusG|-} {lr|${KROK}} {razyL|*} {torch}{kropka|.}{outer}{nawias|(}{dzU|dz}, {e2|e}{nawias|)}`, `        {b} {rowna|=} {b} {minusG|-} {lr|${KROK}} {razyL|*} {dzU|dz}`, `        {E}{wierszZ|[}{token2|token}{wierszZ|]} {rowna|=} {e2|e} {minusG|-} {lr|${KROK}} {razyL|*} {deU|de}`],
  rysUczenie() {
    const o = TOR[S.n]; $('#runda').value = S.n; $('#ucz-runda').innerHTML = `${h('runda', 'po rundzie')} <b>${S.n}</b>, średni błąd: ${h('@ub:0', fx(o.blad, 3))}, poprawne zdania: ${h('@us:0', `${fx(o.sz * 100, 1)}%`)}`;
    if (this.uczN === S.n) return; this.uczN = S.n;
    const kr = []; for (let r = 0; r <= S.n; r += 5) kr.push(r);
    $('#ucz-plansza').innerHTML = this.plansza(this.osieP() + SL.map((_, i) => w(`@uE:${i}`, `<path class="slad" d="M${kr.map(r => `${uX(TOR[r].E[i][0]).toFixed(1)} ${uY(TOR[r].E[i][1]).toFixed(1)}`).join('L')}"/>`)).join('') + this.punkty(o.E, 'uE', -1), 'Droga tokenów w czasie nauki');
    const A = 44, B = 420, G = 30, D = 190, mx = TOR[0].blad, xx = i => A + i / RUND * (B - A), yy = v => D - v / mx * (D - G);
    $('#ucz-blad').innerHTML = svg(430, 214, w('ukrzywa', txt(8, 16, 'średni błąd', 'os') + `<path class="siatka" d="M${A} ${G - 6}V${D}H${B}"/>` + txt(A - 6, G + 5, fx(mx), 'osm', 'text-anchor="end"') + txt(A - 6, D + 4, '0', 'osm', 'text-anchor="end"') + [0, 200, 400, 600].map(v => txt(xx(v), D + 16, v, 'osm', 'text-anchor="middle"')).join('') + `<path class="wek cienka" d="M${TOR.filter((_, i) => i % 5 === 0).map((q, i) => `${xx(i * 5).toFixed(1)} ${yy(q.blad).toFixed(1)}`).join('L')}"/>`)
      + w('minimum', `<path class="minim" d="M${A} ${yy(NAJ)}H${B}"/>` + txt(B, yy(NAJ) + 17, `najmniej, ile się da: ${fx(NAJ, 3)}`, 'os', 'text-anchor="end"')) + w('@ub:0', `<circle class="pkt" cx="${xx(S.n)}" cy="${yy(o.blad)}" r="6"/>`), 'Średni błąd po kolejnych rundach');
    const u = poprawka(o, ...PARY[0]), M = mw('minusM', mo('−')), R = mw('rownaM', mo('=')), OK = mw('okolo', mo('≈')), LE = mw('strzM', mo('←')), LR = mw('lrM', mn(fx(KROK))), PR = mw('razyM', mo('·')), dz = mw('ndzM', mWek('dz')), de = mw('ndeM', mWek('de')), W = mw('WM', mWek('W')), e = mw('eM2', mWek('e')), wt = mw('eTok', `<msub><mrow>${mWek('E')}</mrow><mrow><mi>token</mi></mrow></msub>`), dzT = mw('dzTM', `<msup>${mWek('dz')}<mo>⊤</mo></msup>`);
    const n = (k, v) => mw(k, mn(fx(v, 3))), wi = (k, v) => mMac([v.map((a, i) => n(`@${k}:${i}`, a))]), r = (a, c, k) => `<tr><td>${math(a, 1)}</td><td><div>${math(c, 1)}</div></td><td class="k">${zn(k)}</td></tr>`, code = i => this.uczKod[i].trim();
    $('#ucz-wzory').innerHTML = `<table class="wzory szer"><tr class="naglowek"><th>Następna poprawka: po „.” stoi „kot”</th><th>Z liczbami po rundzie ${S.n}</th><th>W kodzie</th></tr>${r(dz + R + mw('pM', mWek('p')) + M + mw('tM', mWek('t')), dz + OK + wi('np', u.p) + M + wi('nt', SL.map((_, i) => +(i === 1))), code(13))}${r(de + R + dz + '<mspace width="0.2em"/>' + W, de + OK + wi('nd', u.dz) + mMac(o.W.map((q, a) => q.map((v, b) => n(`@nW:${a},${b}`, v)))) + OK + wi('ng', u.de), code(14))}${r(W + LE + W + M + LR + dzT + e, dzT + e + OK + mMac(u.dz.map((v, i) => [n('@nd:' + i, v)])) + wi('ne', u.e) + OK + mMac(u.dz.map((v, i) => u.e.map((x, k) => n(`@nw:${i},${k}`, v * x)))), code(15))}${r(mw('bM', mWek('b')) + LE + mw('bM', mWek('b')) + M + LR + dz, LR + dz + OK + LR + wi('nd', u.dz), code(16))}${r(wt + LE + e + M + LR + de, wt + LE + wi('ne', u.e) + M + LR + wi('ng', u.de) + OK + wi('nn', u.ne), code(17))}</table>`;
  },
  sasKod: ['{Dm|D} {rowna|=} {torch}{kropka|.}{cdist}{nawias|(}{E}, {E}{nawias|)}'],
  rysSasiedzi() {
    const k = S.E + ''; if (k === this.sasK) return; this.sasK = k;
    $('#sas-tabela').innerHTML = svg(540, 294, tyt(8, 18, 'D') + this.tabela({ n: 'D', M: L.D, X: 78, Y: 48, kw: 64, cyfr: 1 }), 'Odległości między tokenami');
    const naj = SL.map((_, i) => L.D[i].map((v, j) => [v, j]).filter(q => q[1] !== i).sort((a, b) => a[0] - b[0])[0]);
    $('#sas-wniosek').innerHTML = zn(`Najbliżej „kota” leży teraz ${q_(naj[1][1])}, {@D:1,${naj[1][1]}|${fx(naj[1][0])}}, a najbliżej „mleka” ${q_(naj[3][1])}, {@D:3,${naj[3][1]}|${fx(naj[3][0])}}.${naj[1][1] === 4 ? ' Nikt nie powiedział programowi, że kot i pies to zwierzęta. Zobaczył tylko, że po obu stoją te same słowa, i jedno miejsce wystarczyło mu dla obu.' : ' Punkty są przestawione. „Od początku” przywraca te z nauki.'}`);
  },
  granice: () => `Szansa na poprawne zdanie to {@szansa:0|${fx(L.szansa[0] * 100, 1)}%}, mniej więcej tyle co w części 5, i więcej niż 50% nie będzie. Embedding skrócił zapis, ale program dalej widzi tylko ostatnie słowo i po „lubi” nie wie, kto lubi. Za to teraz łatwo to naprawić: dwa tokeny to dwa embeddingi, a dwa embeddingi można ustawić obok siebie w jeden dłuższy wektor. Od tego zacznie się część 7.`,

  proby: [
    ['Zamień „kropkę” z „lubi”', s => { [s.E[0], s.E[2]] = [s.E[2], s.E[0]]; }, () => { const [a, b] = L.p.map((v, j) => [v, j]).sort((x, y) => y[0] - x[0]); return `Tokeny zamieniły się punktami, więc zamieniły się też zachowaniem. Po kropce stoi teraz ${q_(a[1])}, ${fx(a[0] * 100, 1)}%, albo ${q_(b[1])}, ${fx(b[0] * 100, 1)}%. Reszta programu niczego nie zauważyła.`; }],
    ['Zabierz „kota” do „mleka”', s => { s.tekst = [0, 1]; s.E[1] = [...s.E[3]]; }, () => `Po „kot” prawie zawsze stoi teraz kropka: ${fx(L.p[0] * 100, 1)}%. Zmieniły się dwie liczby, W i b zostały takie same, a słowo zachowuje się jak „mleko”.`],
    ['Postaw kropkę w zerze', s => { s.E[0] = [0, 0]; }, () => { const j = L.p.indexOf(Math.max(...L.p)); return `W @ e daje same zera, więc oceny to samo b. Najwyższą szansę ma ${q_(j)}, ${fx(L.p[j] * 100, 1)}%. To odpowiedź programu, gdy embedding niczego nie mówi.`; }],
    ['Wszystkie punkty dwa razy bliżej zera', s => { s.E = s.E.map(r => r.map(v => zao(v / 2, 2))); }, () => `Kierunki zostały te same, ale oceny leżą bliżej siebie, więc program jest mniej pewny. Szansa na poprawne zdanie spadła do ${fx(L.szansa[0] * 100, 1)}%.`],
    ['Przed nauką', s => { s.E = E0.map(r => r.map(v => zao(v, 2))); s.W = SL.map(() => [0, 0]); s.b = SL.map(() => 0); }, () => 'Punkty leżą przypadkowo, a W i b to same zera. Każdy token ma jedną siódmą, obojętnie gdzie leży obecny.'],
  ],
  stanyTestu: [{ tekst: [0, 1, 2], los: 0, n: 0 }, { tekst: [5], los: 0.99, n: 5 }, { tekst: Array.from({ length: 20 }, (_, i) => i % 7), los: 0.5, n: 100 }, { E: E0, W: SL.map(() => [0, 0]), b: SL.map(() => 0), los: 0.86 }, { E: SL.map((_, i) => [i - 3.5, 3.5 - i]), tekst: [2, 3], los: 0.01 }],
  gotowe() {
    Object.assign(this.opisy, {
      o: () => ['wektor zer i jedynki', 'o', [`Token zapisany jako wiersz: jedynka na miejscu ${L.token[0]}, poza tym zera. W kodzie to torch.eye(7)[token].`]],
      malpaL: () => ['działanie', '@', ['Wektor stoi po lewej, przed macierzą, więc liczy się kolumnami: każda kolumna mnoży się parami z wektorem, a iloczyny się dodaje.']],
      malpaW: () => ['działanie', '@', ['Wektor razy wektor: dwie pary, dwa iloczyny, jedna suma. Tak liczy jeden neuron z części 1.']],
      malpaM: () => ['działanie', '@', ['Macierz razy macierz: każdy wiersz {E} spotyka się z każdą kolumną {WT|W.T}. Siedem wierszy, siedem kolumn, czyli 49 ocen naraz.']],
      WT: () => ['macierz', 'W.T', ['Te same liczby co w {W}, tylko wiersze stały się kolumnami. Kształt [7, 2] zamienia się w {@ks:WT|[2, 7]}.']], transp: () => ['obrót macierzy', '.T', ['Zamienia wiersze z kolumnami. Skrót od słowa „transpose”.']],
      T: () => ['macierz', 'E @ W.T + b', ['Oceny wszystkich 49 par naraz, kształt {@ks:T|[7, 7]}. Wiersz: token teraz. Kolumna: token następny. To odpowiednik całej tabeli z części 5.']],
      plusW: () => ['działanie', '+', ['Wektor {b} dodaje się do każdego wiersza tabeli.']], skalK: () => ['kształt tensora', '[ ]', ['Puste nawiasy: brak wymiarów, czyli {skalar|jedna liczba}, tutaj numer tokenu.']], nnf: () => ['funkcja', 'torch.nn.functional.embedding', ['Dostaje numery tokenów i tabelę, oddaje wybrane wiersze. Numer musi być tensorem.']],
      jP: () => ['zmienna', 'j', ['Numer następcy, od 0 do 6.']], jM: () => ['indeks', 'j', ['Numer następcy: od 0 do 6.']],
      eM: () => ['stała', 'e ≈ 2,718', ['Podstawa potęgi w softmaxie. To zwykła liczba z matematyki, nie wektor {eM2|e} pisany grubą literą.']], eM2: () => ['wektor wierszowy', 'e', ['Embedding obecnego tokenu, [1, 2]. W kodzie to {e}.']],
      zM: () => ['wektor wierszowy', 'z', ['Siedem ocen w jednym wierszu. W kodzie to {z}.']], oM: () => ['wektor wierszowy', 'o', ['Token jako jedynka wśród zer. W kodzie to {o|torch.eye(7)[token]}.']], EM: () => ['macierz', 'E', ['Tabela embeddingów, [7, 2]. W kodzie to {E}.']], WM: () => ['macierz', 'W', ['Wagi warstwy, [7, 2]. W kodzie to {W}.']], bM: () => ['wektor wierszowy', 'b', ['Przesunięcia. W kodzie to {b}.']], WTM: () => ['macierz', 'W⊤', ['W z zamienionymi wierszami i kolumnami, [2, 7]. Trzeba ją obrócić, bo w tym zapisie wektor stoi z lewej. W kodzie to {WT|W.T}.']],
      razyM: () => ['działanie', '·', ['Zwykłe mnożenie dwóch liczb.']], Wj0: () => ['jedna liczba z macierzy', 'W[j, 0]', ['Pierwsza waga następcy numer j.']], Wj1: () => ['jedna liczba z macierzy', 'W[j, 1]', ['Druga waga następcy numer j.']], e0: () => ['jedna liczba z wektora', 'e[0]', ['Pierwsza liczba embeddingu.']], e1: () => ['jedna liczba z wektora', 'e[1]', ['Druga liczba embeddingu.']], bj: () => ['jedna liczba z wektora', 'b[j]', ['Przesunięcie następcy numer j.']],
      pM: () => ['wektor wierszowy', 'p', ['Prawdopodobieństwa po kropce, policzone obecnymi liczbami.']], tM: () => ['wektor wierszowy', 't', ['Prawidłowa odpowiedź: jedynka przy tokenie, który naprawdę stał dalej. W kodzie to torch.eye(7)[cel].']],
      seed: () => ['funkcja', 'torch.manual_seed', ['Ustawia początek losowania. Dzięki temu za każdym razem wychodzą te same „przypadkowe” liczby, więc wynik da się powtórzyć.']], ziarno: () => ['stała, wybiera ją człowiek', String(ZIARNO), ['Dowolna liczba całkowita. Z inną punkty skończą w innych miejscach. Ta jest wybrana tak, żeby punkty było dobrze widać na rysunku.']],
      randn: () => ['funkcja', 'torch.randn', ['Tabela przypadkowych liczb, najczęściej bliskich zera. Punkty muszą zacząć w różnych miejscach. Gdyby E i W były same zera, poprawki E i W też byłyby zerami i uczyłoby się tylko b.']], dwaS: () => ['stała, wybiera ją człowiek', '2', ['Ile liczb dostaje jeden token.']],
      zeros: () => ['funkcja', 'torch.zeros', ['Tensor z samymi zerami o podanym kształcie. Na starcie każdy następca jest tak samo prawdopodobny.']],
      runda: () => ['zmienna pętli', 'runda', [`Jedno przejście przez cały tekst, czyli ${PARY.length} par.`]], s600: () => ['stała', String(RUND), [`Liczba rund. Razem ${RUND} × ${PARY.length} = ${RUND * PARY.length} poprawek.`]], token2: () => ['zmienna pętli', 'token', ['Token, który stoi w tekście teraz. Wybiera wiersz tabeli {E}.']],
      e2: () => ['wektor', 'e', ['Embedding tokenu z tekstu.']], p2: () => ['wektor, prawdopodobieństwa', 'p', ['Co program sądzi teraz o tym, co stoi po tym tokenie.']], minusT: () => ['działanie', '−', ['Prawdopodobieństwa minus prawidłowa odpowiedź. To gradient ocen, ten sam wzór co w części 4.']],
      dzU: () => ['wektor, gradient', 'dz', ['Jak błąd zależy od każdej z siedmiu ocen, [7]. Dodatni: tę ocenę trzeba obniżyć. Ujemny: podnieść.']], deU: () => ['wektor, gradient', 'de', ['Jak błąd zależy od dwóch liczb embeddingu, [2]. Gradient wrócił przez {W}, tak jak w części 4 wracał przez macierze. Tylko że tu na końcu nie ma stałego wejścia x: embedding też jest do poprawienia.']],
      outer: () => ['funkcja', 'torch.outer', ['Każda liczba pierwszego wektora razy każda liczba drugiego. Z [7] i [2] robi [7, 2], czyli kształt {W}.']], minusG: () => ['działanie', '−', ['Odejmujemy gradient, bo chcemy, żeby błąd malał. Pole po polu.']], lr: () => ['stała, wybiera ją człowiek', fx(KROK), ['Wielkość kroku. Mniejsza niż w części 5, bo tu trzy rzeczy zmieniają się naraz.']], razyL: () => ['działanie', '*', ['Jedna liczba razy cały tensor: mnoży każde pole osobno.']], wierszZ: () => ['zapis do wiersza', '[ ]', ['Po lewej stronie znaku = nawias mówi, który wiersz podmienić. Przesuwa się tylko punkt obecnego tokenu.']],
      minimum: () => ['granica', fx(NAJ, 3), ['Mniejszego błędu nie da się osiągnąć, patrząc na jeden token. To ta sama granica co w części 5.']], strzM: () => ['przypisanie', '←', ['Policz prawą stronę i wstaw pod nazwę z lewej.']], minusM: () => ['działanie', '−', ['Odejmowanie pole po polu.']], lrM: () => ['stała', fx(KROK), ['Wielkość kroku.']],
      ndzM: () => ['wektor wierszowy', 'dz', ['Gradient ocen. W kodzie to {dzU|dz}.']], ndeM: () => ['wektor wierszowy', 'de', ['Gradient embeddingu. W kodzie to {deU|de}.']], dzTM: () => ['kolumna', 'dz⊤', ['Gradient ocen ustawiony w kolumnę. Kolumna [7, 1] razy wiersz [1, 2] daje tabelę [7, 2]. W kodzie robi to {outer|torch.outer}.']], eTok: () => ['wiersz macierzy', 'E[token]', ['Tylko ten jeden punkt się przesuwa.']],
      D: () => ['macierz', 'D', ['Odległość każdego tokenu od każdego, kształt {@ks:D|[7, 7]}.']], Dm: () => ['macierz', 'D', ['Odległości między punktami, kształt {@ks:D|[7, 7]}.']], cdist: () => ['funkcja', 'torch.cdist', ['Dostaje dwie tabele punktów i liczy odległość każdego punktu pierwszej od każdego punktu drugiej. Tu obie to {E}.']],
    });
    const od = () => { const { k, n } = S; Object.assign(S, structuredClone(this.start), { k, n }); };
    $('#los').innerHTML = `${h('los', 'los')} <output></output><input type="range" min="0" max="0.99" step="0.01" aria-label="los">`;
    $('#los input').oninput = e => { S.los = +e.target.value; odswiez(); };
    $('#nastepny').onclick = () => { S.tekst = L.po; S.los = losuj(); odswiez(); };
    $('#dokonca').onclick = () => { while (S.tekst.length < PETLA) { L = this.licz(S); S.tekst = L.po; S.los = losuj(); } odswiez(); };
    $('#odnowa').onclick = () => { od(); $('#proba').textContent = ''; odswiez(); };
    $('#start').onclick = e => { const b = e.target.closest('[data-start]'); if (!b) return; S.tekst = [+b.dataset.start]; odswiez(); $(`[data-start="${b.dataset.start}"]`).focus({ preventScroll: true }); };
    $('#proby').innerHTML = this.proby.map(([t], i) => `<button type="button" class="jasny" data-proba="${i}">${esc(t)}</button>`).join('');
    $('#proby').onclick = e => { const b = e.target.closest('[data-proba]'); if (!b) return; od(); const [, f, op] = this.proby[b.dataset.proba]; f(S); odswiez(); $('#proba').textContent = op(); };
    suwaki($('#suwaki'), [0, 1].map(k => [`@e:${k}`, `e[${k}]`, () => S.E[S.tekst.at(-1)][k], v => { S.E[S.tekst.at(-1)][k] = v; }, -ZP, ZP]));
    const P = $('#plansza'), gdzie = e => { const r = P.querySelector('svg').getBoundingClientRect(), z = v => zao(Math.max(-ZP, Math.min(ZP, v)), 1); return [z((e.clientX - r.left) / r.width * 2 * ZP - ZP), z(ZP - (e.clientY - r.top) / r.height * 2 * ZP)]; };
    P.addEventListener('pointerdown', e => { const [x, y] = gdzie(e), b = S.E.map((q, i) => [Math.hypot(q[0] - x, q[1] - y) - (i === L.token[0]) * .15, i]).sort((a, c) => a[0] - c[0])[0]; if (b[0] > .45) return; P.ciag = b[1]; P.setPointerCapture(e.pointerId); e.preventDefault(); });
    P.addEventListener('pointermove', e => { if (P.ciag === undefined) return; e.stopPropagation(); const [x, y] = gdzie(e); if (S.E[P.ciag] + '' === [x, y] + '') return; S.E[P.ciag] = [x, y]; odswiez(); });
    for (const z of ['pointerup', 'pointercancel']) P.addEventListener(z, () => { P.ciag = undefined; });
    $('#mapy-wstep').innerHTML = zn('Siedem razy ta sama płaszczyzna i te same punkty. Kolor pokazuje szansę na jednego następcę, a strzałka to jego wiersz w {W}. Im dalej w stronę strzałki, tym wyższa ocena. Kolor zależy jednak od wszystkich siedmiu ocen, bo {softmax} porównuje je ze sobą. Najedź na punkt, a zobaczysz szansę dla tego tokenu.');
    $('#il-wstep').innerHTML = zn('Gdy policzymy oceny dla wszystkich tokenów naraz, wyjdzie tabela 7 × 7, taka jak w części 5. Tam było w niej 49 osobnych liczb. Tu każda powstaje z dwóch liczb z lewej, dwóch z góry i przesunięcia. Oceny różnią się od tamtych, ale prawdopodobieństwa wychodzą prawie te same.');
    $('#ile-liczb').innerHTML = '<table><tr><th>Słownik</th><th>Liczb na token</th><th>Tabela par</th><th>E, W i b razem</th></tr><tr><td>7</td><td>2</td><td>49</td><td>35</td></tr><tr><td>1 000</td><td>32</td><td>1 000 000</td><td>65 000</td></tr><tr><td>50 000</td><td>768</td><td>2 500 000 000</td><td>76 850 000</td></tr></table><p class="tekst">Przy siedmiu słowach zysk jest mały. Przy dużym słowniku tabela par rośnie z kwadratem liczby tokenów, a E, W i b tylko proporcjonalnie do niej. Jest też drugi zysk: słowa o podobnym użyciu dzielą się tym, czego nauczył się program.</p>';
    $('#zapisy').innerHTML = `<h2>Trzy zapisy tego samego</h2>` + this.zapisy.map(([t, o, w_]) => `<h3>${esc(t)}</h3><p class="tekst">${esc(o)}</p><div class="przewin"><table class="wzory"><tr><th>Kod</th><th>Kształty po drodze</th><th>Co się dzieje</th></tr>${w_.map(([a, b, c]) => `<tr><td class="k">${zn(a)}</td><td class="k">${zn(b)}</td><td>${esc(c)}</td></tr>`).join('')}</table></div>`).join('');
    $('#ucz-wstep').innerHTML = zn('Pary są te same co w części 5. Zaczynamy od przypadkowych punktów, a po każdej parze poprawiamy trzy rzeczy: {W}, {b} i punkt obecnego tokenu. Przesuwaj {runda|rundy} i patrz, jak „kot” schodzi się z „psem”, a „mleko” z „kością”.');
    $('#ucz-kod').innerHTML = this.uczKod.map(zn).join('\n'); $('#sas-kod').innerHTML = this.sasKod.map(zn).join('\n');
    $('#ucz-wniosek').innerHTML = zn(`Po ${RUND} rundach błąd to ${fx(TOR[RUND].blad, 3)} przy granicy {minimum|${fx(NAJ, 3)}}. Na górze strony są te liczby zaokrąglone do jednego miejsca. Poniżej następna poprawka rozpisana w równaniach. Na rundzie 0 zobaczysz, że {deU|de} to zera: W jest jeszcze puste, więc pierwsza poprawka nie rusza punktu.`);
    $('#sas-wstep').innerHTML = zn('Skoro token to punkt, można zmierzyć odległość między słowami. Im słabszy kolor pola, tym bliżej siebie leżą.');
    $('#runda').oninput = e => { S.n = +e.target.value; odswiez(); };
  },
};
start();

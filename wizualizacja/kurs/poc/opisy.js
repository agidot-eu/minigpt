// Wszystkie wyjaśnienia. W tekstach {klucz} albo {klucz|napis} to pojęcie z własnym dymkiem.
// Każdy wpis dostaje stan s: { V: rozmiar słownika, T: długość okna, ids, maly } i oddaje [rodzaj, tytuł, akapity].
const ile = (n, a, b, c) => `${n} ${n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c}`;
const tys = n => n < 10000 ? String(n) : String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
const wiersze = n => ile(n, 'wiersz', 'wiersze', 'wierszy'), numery = n => ile(n, 'numer', 'numery', 'numerów'), tokeny = n => ile(n, 'token', 'tokeny', 'tokenów');

const OPISY = {
  // ---- kod linii 37 ----
  O: s => ['wynik, tabela liczb', 'O', [
    `Nazwa dla wyniku tej linii: tabela {ksztaltO|${s.T} × ${s.V}}. Każdy {wiersz} to jeden {token} tekstu, a w wierszu stoi jedna {jeden|jedynka} i same {zero|zera}.`,
    'Nazwę wybrał autor kodu. O pochodzi od angielskiego „one-hot”, czyli „jeden włączony”.',
    'Używa jej następna linia kodu: {O2|O} {malpa} {E}.']],
  rowna: s => ['przypisanie', '=', [
    'Python najpierw liczy wszystko po prawej stronie, a dopiero potem nadaje wynikowi nazwę z lewej. Od tej chwili {O} oznacza tę gotową tabelę.',
    'To nie jest równanie z matematyki. Porównanie dwóch rzeczy zapisuje się w Pythonie jako ==.']],
  torch: s => ['biblioteka', 'torch', [
    'PyTorch: biblioteka do rachunków na dużych tabelach liczb. Na początku pliku jest linia import torch, bez niej ta nazwa by nie istniała.',
    'Tu potrzebna jest tylko jedna jej funkcja: {eye}.']],
  kropka: s => ['składnia Pythona', '.', ['Kropka znaczy „weź to ze środka”. {torch}.{eye} czytaj: funkcja eye z biblioteki torch.']],
  eye: s => ['funkcja', 'eye', [
    `Tworzy {tabela|tabelę} kwadratową: {jeden|jedynki} na {przekatna|przekątnej}, wszędzie indziej {zero|zera}. W matematyce to macierz jednostkowa, oznaczana literą I. Nazwa funkcji to żart: „I” i „eye” po angielsku brzmią tak samo.`,
    `Wejście: jedna liczba, {V|${s.V}}. Wyjście: tabela {ksztaltEye|${s.V} × ${s.V}}.`,
    'Funkcja niczego się nie uczy i niczego nie losuje. Dla tej samej liczby zawsze oddaje tę samą tabelę.']],
  nawias: s => ['wywołanie funkcji', '( )', [`Nawiasy okrągłe uruchamiają funkcję {eye}. W środku stoi to, co jej podajemy: {V|${s.V}}.`]],
  V: s => ['stała', String(s.V), [
    `Rozmiar tabeli: ${s.V} wierszy i ${s.V} kolumn. Podajemy jedną liczbę, bo tabela jest kwadratowa.`,
    `Dlaczego ${s.V}? Tyle {token|tokenów} ma {slownik}. Każdy token musi mieć swój wiersz, więc mniejsza tabela by nie wystarczyła.`,
    s.maly ? 'To mały przykład, żeby zmieściły się wszystkie liczby. W prawdziwym modelu w tym miejscu stoi 128.'
      : 'Tę liczbę wybrano przed nauką modelu, kiedy powstawał słownik. Duże modele mają słowniki od kilkudziesięciu do kilkuset tysięcy tokenów.']],
  nawiasK: s => ['działanie: wybór wierszy', '[ ]', [
    'Nawiasy kwadratowe za tabelą znaczą „wybierz z niej”. W środku stoi {okno}, czyli lista {numer|numerów} wierszy.',
    'PyTorch idzie po liście od lewej. Dla każdego numeru bierze z tabeli wiersz o tym numerze i kładzie go pod poprzednim. Kolejność jest taka jak na liście, a ten sam numer może wystąpić wiele razy.',
    `Wejście: tabela {ksztaltEye|${s.V} × ${s.V}} i lista {T|${s.T}} numerów. Wyjście: nowa tabela {ksztaltO|${s.T} × ${s.V}}. Wiersze są skopiowane, więc zmiana wyniku nie zmieni tabeli źródłowej.`]],
  okno: s => ['lista liczb', 'okno', [
    `Numery tokenów, na które model teraz patrzy: [${s.ids.join(', ')}]. Jest ich {T|${s.T}}.`,
    'Powstaje w linii 33: {ids}[{min64|-64}{dwukropek|:}], czyli z końca całego tekstu.',
    'Tutaj te liczby służą jako {numer|numery wierszy}. Nic się z nimi nie liczy: nie są dodawane ani mnożone.']],

  // ---- liczby i kształty ----
  T: s => ['liczba zależna od tekstu', String(s.T), [
    `Tyle numerów jest w {okno|oknie}: „${s.tekst}” to ${tokeny(s.T)}. W kodzie ta liczba nazywa się T i liczy ją linia 34.`,
    'Dłuższy tekst daje większą liczbę, ale nigdy więcej niż 64, bo tyle najwyżej bierze linia 33.']],
  Twier: s => ['pierwszy wymiar', String(s.T), [
    `Liczba {wiersz|wierszy}. Wynik ma ${wiersze(s.T)}, bo w {okno|oknie} jest ${numery(s.T)}, a każdy numer daje jeden wiersz.`,
    'Ta liczba zależy od długości tekstu. Dopisz token do okna, a przybędzie wiersz.']],
  Vkol: s => ['drugi wymiar', String(s.V), [
    `Liczba {kolumna|kolumn}. Wybieranie wierszy nie zmienia ich szerokości, więc zostaje tyle kolumn, ile miała tabela z {eye}: po jednej na każdy token {slownik|słownika}.`]],
  VkolEye: s => ['drugi wymiar', String(s.V), [`Liczba {kolumna|kolumn} tabeli z {eye}. Tyle samo co wierszy, bo tabela jest kwadratowa.`]],
  VwierEye: s => ['pierwszy wymiar', String(s.V), [`Liczba {wiersz|wierszy} tabeli z {eye}: po jednym na każdy token {slownik|słownika}. Ten wymiar zniknie, bo zaraz wybierzemy tylko wiersze z {okno|okna}.`]],
  ksztaltEye: s => ['kształt tabeli', `[${s.V}, ${s.V}]`, [
    `Najpierw liczba wierszy {VwierEye|${s.V}}, potem liczba kolumn {VkolEye|${s.V}}.`,
    `Razem ${s.V} × ${s.V} = ${tys(s.V * s.V)} liczb: ${s.V} jedynek i ${tys(s.V * s.V - s.V)} zer.`]],
  ksztaltO: s => ['kształt tabeli', `[${s.T}, ${s.V}]`, [
    `Najpierw liczba wierszy {Twier|${s.T}}, potem liczba kolumn {Vkol|${s.V}}.`,
    `Razem ${s.T} × ${s.V} = ${tys(s.T * s.V)} liczb: ${ile(s.T, 'jedynka', 'jedynki', 'jedynek')}, po jednej w wierszu, i ${tys(s.T * s.V - s.T)} zer.`]],
  ksztaltOkno: s => ['długość listy', `[${s.T}]`, [`Lista ma tylko jeden wymiar: {T|${s.T}} numerów jeden za drugim.`]],
  jeden: s => ['wartość', '1', [
    `Jedynka znaczy „to ten”. Stoi w kolumnie o numerze tokenu.`,
    'W pamięci to liczba z przecinkiem, 1.0. Zwykła 1 by nie wystarczyła, bo w linii 38 mnożymy ją przez liczby z przecinkiem.']],
  zero: s => ['wartość', '0', ['Zero znaczy „to nie ten”. Przy mnożeniu w linii 38 skasuje wszystko, czego nie wybraliśmy.']],

  // ---- pojęcia ----
  token: s => ['pojęcie', 'token', [
    'Kawałek tekstu, który model traktuje jako całość. Każdy token ma stały numer w {slownik|słowniku}.',
    s.maly ? 'W małym przykładzie token to całe słowo albo kropka. W prawdziwym modelu bywa też kawałkiem słowa.'
      : 'Częste słowa to jeden token, rzadsze składają się z kilku: „psa” to tu trzy tokeny. Kropka · oznacza spację należącą do tokenu.']],
  slownik: s => ['pojęcie', 'słownik', [
    `Lista wszystkich ${s.V} {token|tokenów}, które model zna. Miejsce na liście to numer tokenu. Numery zaczynają się od 0, więc ostatni to ${s.V - 1}.`,
    'Numer jest tylko etykietą. Token 6 nie jest ani większy, ani ważniejszy od tokenu 3. Dlatego nie liczymy na samych numerach, tylko zamieniamy je na wiersze z jedynką.']],
  tabela: s => ['pojęcie', 'tabela liczb', ['Liczby ułożone w {wiersz|wiersze} i {kolumna|kolumny}. W matematyce nazywa się to macierz, a w PyTorchu tensor. Tensor może mieć też jeden wymiar (lista) albo więcej niż dwa.']],
  wiersz: s => ['pojęcie', 'wiersz', ['Poziomy rząd liczb. W tabeli z {eye} wiersz należy do tokenu ze słownika. W {O} wiersz należy do miejsca w tekście.']],
  kolumna: s => ['pojęcie', 'kolumna', [`Pionowy rząd liczb. W obu tabelach jest ich ${s.V}, a kolumna o numerze n należy do tokenu o numerze n.`]],
  przekatna: s => ['pojęcie', 'przekątna', ['Pola, w których numer wiersza jest równy numerowi kolumny: 0 i 0, 1 i 1, 2 i 2, i tak dalej. Biegnie z lewego górnego rogu do prawego dolnego.']],
  numer: s => ['pojęcie', 'numer', ['Python liczy od zera: pierwszy wiersz ma numer 0, drugi numer 1. Dlatego numer tokenu od razu wskazuje właściwy wiersz, bez dodawania ani odejmowania.']],

  // ---- sąsiednie linie ----
  ids: s => ['lista liczb', 'ids', ['Numery wszystkich {token|tokenów} całego tekstu. Na początku to numery wpisanego zdania. Potem model w każdym obrocie pętli dopisuje na końcu jeden nowy.']],
  okno33: s => ['lista liczb', 'okno', [`Nazwa dla wyniku linii 33: najwyżej 64 ostatnie numery z {ids}. Teraz jest ich {T|${s.T}}.`]],
  nawias33: s => ['działanie: wycinek', '[ ]', ['Nawiasy kwadratowe za listą wybierają jej część. Tu w środku jest {dwukropek|dwukropek}, więc wynikiem jest wycinek, czyli krótsza lista.']],
  min64: s => ['stała', '-64', [
    'Minus znaczy „licząc od końca”. {ids}[-64:] to 64 ostatnie elementy, a gdy lista jest krótsza, po prostu cała.',
    `Teraz lista ma {T|${s.T}}, więc wchodzi cała. Liczba 64 bierze się z budowy modelu: tabela {P} ma 64 wiersze, po jednym na miejsce w tekście.`]],
  dwukropek: s => ['składnia Pythona', ':', ['Dwukropek w nawiasie kwadratowym znaczy „od … do …”. Przed nim stoi początek, za nim koniec. Puste miejsce za dwukropkiem znaczy „do samego końca”, a puste przed nim „od samego początku”.']],
  T34: s => ['liczba', 'T', [`Nazwa dla długości okna, teraz ${s.T}. Linia 37 jej nie używa, ale to ta sama liczba, którą widać w kształcie {ksztaltO|[${s.T}, ${s.V}]}. Przyda się w linii 38.`]],
  len: s => ['funkcja', 'len', [`Wbudowana funkcja Pythona. Liczy elementy listy. Wejście: {okno}. Wyjście: {T|${s.T}}.`]],
  nawias34: s => ['wywołanie funkcji', '( )', ['Nawiasy okrągłe uruchamiają funkcję {len}. W środku stoi lista, której długość liczymy: {okno}.']],
  X: s => ['wynik, tabela liczb', 'X', [`Wynik linii 38: dla każdego tokenu 32 liczby, które mówią, co to za token i na którym miejscu stoi. Kształt: [${s.T}, 32]. To już następna linia.`]],
  O2: s => ['tabela liczb', 'O', [`Wynik linii 37, tabela {ksztaltO|${s.T} × ${s.V}}. To tutaj jest potrzebna: jej jedynki wybierają wiersze z {E}.`]],
  malpa: s => ['działanie', '@', ['Mnożenie tabel (macierzy). Każdy wiersz lewej tabeli spotyka się z każdą kolumną prawej: liczby mnoży się parami i dodaje. Gdy w wierszu jest jedna jedynka i same zera, zostaje dokładnie jeden wiersz prawej tabeli.']],
  E: s => ['parametr, uczy się', 'E', [
    `Tabela wektorów tokenów: ${s.V} wierszy po 32 liczby, po jednym wierszu na token. Te liczby model poprawia podczas nauki.`,
    s.maly ? 'W prawdziwym modelu ma kształt [128, 32].' : 'Kształt [128, 32]. Liczba wierszy musi być taka sama jak liczba kolumn {O}, inaczej mnożenie by się nie udało.']],
  plus: s => ['działanie', '+', ['Dodawanie pole do pola: liczba z lewej tabeli i liczba z tego samego miejsca prawej tabeli. Obie muszą mieć taki sam kształt.']],
  P: s => ['parametr, uczy się', 'P', ['Tabela wektorów miejsc: 64 wiersze po 32 liczby, po jednym wierszu na miejsce w tekście. Dzięki niej model wie, które słowo było pierwsze.']],
  nawias38: s => ['działanie: wycinek', '[ ]', [`Wybiera z {P} pierwsze ${wiersze(s.T)}, bo tyle miejsc zajmuje tekst.`]],
  T38: s => ['liczba', 'T', [`Długość okna, teraz ${s.T}. {P}[:T] to wiersze od 0 do ${s.T - 1}.`]],

  // ---- graf ----
  gIds: s => ['dane', 'ids', [`Cały tekst jako numery: „${s.tekst}”. Teraz jest krótki, więc to te same liczby co {okno}: [${s.ids.join(', ')}].`]],
  gWycinek: s => ['działanie z linii 33', '[-64:]', ['Bierze najwyżej 64 ostatnie numery z {ids}. Tu nic nie obcina, bo tekst jest krótszy.']],
  gWynik: s => ['wynik działania', `tabela [${s.T}, ${s.V}]`, [`${wiersze(s.T)} wybrane z tabeli {eye}, w kolejności z {okno|okna}. Tabela jest gotowa, ale nie ma jeszcze nazwy.`]],
  gEye: s => ['wynik pośredni', `tabela [${s.V}, ${s.V}]`, [
    `To, co oddało {eye}({V|${s.V}}). W kodzie nie ma własnej nazwy: powstaje, od razu wybieramy z niej wiersze i Python ją wyrzuca.`,
    `Z ${s.V} wierszy użyjemy ${new Set(s.ids).size === 1 ? 'tylko jednego' : new Set(s.ids).size + ' różnych'}. Reszta powstała na darmo. To koszt krótkiego zapisu.`]],
  strzalka: s => ['graf', 'strzałka', ['Strzałka pokazuje, dokąd idą dane: wynik jednego działania jest wejściem następnego.']],
  prostokat: s => ['graf', 'prostokąt', ['Dane: liczba, lista albo tabela.']],
  owal: s => ['graf', 'owal', ['Działanie: bierze dane ze strzałek wchodzących i oddaje wynik strzałką wychodzącą.']],

  // ---- wersja bez PyTorcha ----
  pTab: s => ['lista list', 'tabela', [`Tu powstaje to samo, co oddaje {eye}({V|${s.V}}). Zaczynamy od pustej listy [ ] i dokładamy wiersze.`]],
  pusta: s => ['nowa lista', '[]', ['Pusta lista. Będziemy do niej dokładać {wiersz|wiersze} na koniec.']],
  pFor: s => ['pętla', 'for … in …:', ['Powtarza wcięte linie pod spodem, raz dla każdego elementu. Nazwa po słowie for dostaje za każdym razem kolejny element. Dwukropek kończy nagłówek pętli.']],
  pR: s => ['zmienna pętli', 'r', [`Numer wiersza, który właśnie budujemy: 0, 1, 2 i tak do ${s.V - 1}.`]],
  range: s => ['funkcja', 'range', [`Daje kolejne liczby od 0 do ${s.V - 1}. Jest ich {V|${s.V}}, a ostatnia jest o jeden mniejsza, bo liczymy od zera.`]],
  pWiersz: s => ['lista liczb', 'wiersz', [`Jeden {wiersz} tabeli. Zaczyna jako ${s.V} zer, potem dostaje jedną jedynkę.`]],
  pZera: s => ['nowa lista', `[0.0] * ${s.V}`, [`Lista z jednym zerem powtórzona {V|${s.V}} razy, czyli wiersz samych zer. Gwiazdka przy liście znaczy „powtórz”, nie „pomnóż liczby”.`]],
  pMiejsce: s => ['miejsce na liście', '[r]', ['Pole o numerze {pR|r} w tym wierszu. Wiersz numer r dostaje jedynkę w kolumnie numer r, i tak powstaje {przekatna}.']],
  pJeden: s => ['wartość', '1.0', ['Jedynka zapisana jako liczba z przecinkiem. Zastępuje zero, które tam stało.']],
  append: s => ['metoda listy', '.append( )', ['Dokłada to, co w nawiasie, na koniec listy.']],
  pO: s => ['lista list', 'O', [`Wynik, taki sam jak z PyTorcha: ${wiersze(s.T)} po ${s.V} liczb.`]],
  pNumer: s => ['zmienna pętli', 'numer', [`Kolejne liczby z {okno|okna}: ${s.ids.join(', ')}.`]],
  pWybor: s => ['wybór z listy', 'tabela[numer]', ['Wiersz o tym numerze. Dokładnie to robią nawiasy kwadratowe z {okno|oknem} w linii 37, tylko dla wszystkich numerów naraz.']],
  copy: s => ['metoda listy', '.copy( )', ['Kopia wiersza. PyTorch też kopiuje: późniejsza zmiana w {O} nie zepsuje tabeli źródłowej.']],
};

// Kod: [numer linii, tekst z pojęciami, duża?]
const KOD = s => [
  [33, '{okno33|okno} {rowna|=} {ids}{nawias33|[}{min64|-64}{dwukropek|:}{nawias33|]}', `<span class="w" data-w="ksztaltOkno">[{T|${s.T}}]</span>`],
  [34, '{T34|T} {rowna|=} {len}{nawias34|(}{okno}{nawias34|)}', `{T|${s.T}}`],
  [37, `<b data-k="5">{O} {rowna|=} </b><b data-k="2">{torch}{kropka|.}{eye}{nawias|(}<b data-k="1">{V|${s.V}}</b>{nawias|)}</b><b data-k="4">{nawiasK|[}<b data-k="3">{okno}</b>{nawiasK|]}</b>`, `<span class="w" data-w="ksztaltO">[{Twier|${s.T}}, {Vkol|${s.V}}]</span>`],
  [38, '{X} {rowna|=} {O2|O} {malpa|@} {E} {plus|+} {P}{nawias38|[}{dwukropek|:}{T38|T}{nawias38|]}', `<span class="w" data-w="ksztaltX">[{T|${s.T}}, {stala32|32}]</span>`],
];
OPISY.ksztaltX = s => ['kształt tabeli', `[${s.T}, 32]`, [`Kształt tabeli {X}: {T|${s.T}} wierszy, po jednym na token, i {stala32|32} kolumny.`]];
OPISY.stala32 = s => ['stała', '32', ['Długość wektora: tyloma liczbami model opisuje każdy token. Wybrana przez autora przed nauką. Pojawia się dopiero w linii 38, z tabel {E} i {P}.']];

const ZWYKLY = s => [
  '{pTab|tabela} {rowna|=} {pusta|[]}',
  `{pFor|for} {pR|r} {pFor|in} {range}{nawiasR|(}{V|${s.V}}{nawiasR|)}{pFor|:}`,
  `    {pWiersz|wiersz} {rowna|=} {pZera|[0.0] * ${s.V}}`,
  '    {pWiersz|wiersz}{pMiejsce|[r]} {rowna|=} {pJeden|1.0}',
  '    {pTab|tabela}{append|.append(}{pWiersz|wiersz}{append|)}',
  '',
  '{pO|O} {rowna|=} {pusta|[]}',
  '{pFor|for} {pNumer|numer} {pFor|in} {okno}{pFor|:}',
  '    {pO|O}{append|.append(}{pWybor|tabela[numer]}{copy|.copy()}{append|)}',
];
OPISY.nawiasR = s => ['wywołanie funkcji', '( )', [`Nawiasy okrągłe uruchamiają funkcję {range}. W środku mówimy, ile liczb ma dać: {V|${s.V}}.`]];

// Kroki wykonania. Krok 4 ma podkroki: po jednym na każdy numer z okna.
const KROKI = [
  s => ['Co robi cała linia', `Zamienia numery tokenów na wiersze, w których jest jedna {jeden|jedynka} i same {zero|zera}. Bierze listę {T|${s.T}} numerów, oddaje tabelę {ksztaltO|${s.T} × ${s.V}}. Python robi to w pięciu krokach i nie od lewej do prawej: zaczyna w środku, od liczby {V|${s.V}}, a nazwę {O} nadaje na końcu. Klikaj „Dalej”.`],
  s => [`1. Liczba ${s.V}`, `Najpierw Python odczytuje to, co stoi w nawiasie: stałą {V|${s.V}}. To liczba {token|tokenów} w {slownik|słowniku}.`],
  s => [`2. Tabela torch.eye(${s.V})`, `Funkcja {eye} dostaje {V|${s.V}} i buduje {tabela|tabelę} {ksztaltEye|${s.V} × ${s.V}} z jedynkami na {przekatna|przekątnej}. Czytaj ją tak: wiersz numer 3 to gotowy wiersz dla tokenu numer 3, bo ma jedynkę w kolumnie 3. Jest tu przygotowany wiersz dla każdego tokenu słownika, także dla tych, których nie ma w tekście.`],
  s => ['3. Lista okno', `Teraz Python odczytuje {okno}: {T|${s.T}} numerów. Powstały wcześniej, w linii 33. Każdy numer to jeden token zdania „${s.tekst}”.`],
  (s, i) => [`4. Wybór wierszy: ${i + 1} z ${s.T}`, `Miejsce ${i} w oknie zajmuje „${s.sl(s.ids[i])}”, {numer} ${s.ids[i]}. Nawias {nawiasK|[ ]} bierze więc z tabeli wiersz ${s.ids[i]} i kładzie go w wyniku jako wiersz ${i}. Jedynka stoi w kolumnie ${s.ids[i]}.` + (s.ids.indexOf(s.ids[i]) < i ? ` Ten numer już był na miejscu ${s.ids.indexOf(s.ids[i])}, więc wiersz jest identyczny: ten sam token zawsze daje ten sam wiersz.` : '')],
  s => ['5. Nazwa O', `Tabela {ksztaltO|${s.T} × ${s.V}} jest gotowa i znak {rowna|=} nadaje jej nazwę {O}. Informacja jest ta sama co w liście {okno}: z każdego wiersza da się odczytać numer. Zmienił się tylko zapis, bo wiersze z jedynką można mnożyć przez tabele, a z samymi numerami nie miałoby to sensu.`],
];

const POCO = s => `<h2>Po co to wszystko</h2><p class="tekst">W linii 38 stoi {O2|O} {malpa|@} {E}. Gdy wiersz z jedną jedynką w kolumnie 3 mnoży się przez tabelę {E}, zera kasują wszystkie jej wiersze oprócz wiersza 3. Wychodzi więc wektor tokenu numer 3.</p>
<p class="tekst">Ten sam wynik daje krótszy zapis <code>E[okno]</code>, bez tabeli {O}. Tak robią prawdziwe modele, bo nie tworzą wtedy tysięcy zer. Tutaj zostaje dłuższa wersja, bo widać na niej, że także zamiana tokenu w wektor jest zwykłym mnożeniem tabel.</p>`;

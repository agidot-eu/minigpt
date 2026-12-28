// Wspólne dla części o tekście od szóstej: tekst do nauki, słownik, klocki, pasek losowania, tabele i pojęcia. Wczytuje się między silnik.js a plikiem części.
// Część 5 (token.js) ma własne kopie i tego pliku nie używa.
const TEKST = 'kot lubi mleko . pies lubi kość . kot bardzo lubi mleko . pies bardzo lubi kość .';
const SL = [...new Set(('. ' + TEKST).split(' '))], NUM = ('. ' + TEKST).split(' ').map(s => SL.indexOf(s)), PARY = NUM.slice(1).map((b, i) => [NUM[i], b]);
const ZDANIA = TEKST.split(' .').map(z => z.trim()).filter(Boolean).map(z => z + ' .'), PETLA = 20;
const soft = z => { const e = z.map(Math.exp), s = e.reduce((a, b) => a + b, 0); return e.map(v => v / s); };
const narast = p => { let s = 0; return p.map(v => (s += v)); };
const szansa = P => ZDANIA.reduce((s, z) => { let a = 0, q = 1; for (const t of z.split(' ')) { const b = SL.indexOf(t); q *= P[a][b]; a = b; } return s + q; }, 0);
const ILE = SL.map((_, a) => SL.map((_, b) => PARY.filter(q => q[0] === a && q[1] === b).length)), ileW = i => ILE[i].reduce((x, y) => x + y, 0);
const NAJ = PARY.reduce((s, [a, b]) => s - Math.log(ILE[a][b] / ileW(a)), 0) / PARY.length;      // najmniejszy możliwy błąd przy patrzeniu na jeden token
const q_ = i => `„${SL[i]}”`, losuj = () => Math.floor(Math.random() * 100) / 100, razy = n => (n === 1 ? '1 raz' : `${n} razy`);

let ZP = 3.5, KRESKI = [-3, -2, -1, 1, 2, 3]; const BP = 300;      // płaszczyzna tokenów: zakres osi, liczby na osiach (część może je zmienić) i bok rysunku
const uX = v => (v + ZP) * BP / (2 * ZP), uY = v => (ZP - v) * BP / (2 * ZP), pt = e => `(${fx(e[0], 2)}; ${fx(e[1], 2)})`;

const TEKSTOWE = {
  tabela({ n, M, X, Y, kw = 60, cyfr = 1 }) {      // tabela 7 x 7 ze słowami przy wierszach i kolumnach
    return SL.map((s, i) => w(`@sl:${i}`, txt(X - 8, Y + (i + .5) * KH + 5, s, 'os', 'text-anchor="end"')) + w(`@sl:${i}`, txt(X + (i + .5) * kw, Y - 9, s, 'os', 'text-anchor="middle"'))).join('') + tens({ n, M, x: X, y: Y, kw, cyfr });
  },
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
  rysSlownik() {
    let t = ''; SL.forEach((s, i) => { t += w(`@sl:${i}`, `<rect class="kom" x="${12 + i * 108}" y="34" width="108" height="${KH}" style="fill:var(--bg)"/>${txt(66 + i * 108, 56, s, 'cyf')}${txt(66 + i * 108, 24, i, 'os', 'text-anchor="middle"')}`) + `<rect class="kolw" data-wiersz="${i}" data-war="slownik" x="${12 + i * 108}" y="31" width="108" height="40"/>`; });
    return svg(780, 84, t, 'Słownik: siedem słów z numerami');
  },
  rysPasek() {
    const B = 520, X = 5; let t = '', a = 0;
    L.p.forEach((v, j) => { const x = X + a * B, sz = v * B, on = j === L.nowy[0]; t += w(`@p:${j}`, `<rect class="odc ${on ? 'on' : ''}" x="${x.toFixed(1)}" y="26" width="${Math.max(sz, .5).toFixed(1)}" height="40" style="fill:color-mix(in srgb, var(--pos) ${12 + (j % 2) * 16}%, var(--bg))"/>${sz > SL[j].length * 8.5 + 8 ? txt((x + sz / 2).toFixed(1), 51, SL[j], '', 'text-anchor="middle"') : ''}`); a += v; });
    t += w('pasekO', `<rect x="${X}" y="26" width="${B}" height="40" class="ramka"/>` + [0, .25, .5, .75, 1].map(v => txt(X + v * B, 82, fx(v), 'osm', `text-anchor="${v === 0 ? 'start' : v === 1 ? 'end' : 'middle'}"`)).join(''));
    const lx = X + S.los * B; t += w('@los:0', `<path class="znacz" d="M${lx} 18V70"/>` + txt(Math.max(34, Math.min(B - 26, lx)), 13, `los ${fx(S.los)}`, 'os', 'text-anchor="middle"'));
    $('#tytul-pasek').textContent = `Co po „${SL[L.token[0]]}”: los trafia w „${SL[L.nowy[0]]}”`;
    $('#pasek').innerHTML = svg(530, 88, t, 'Pasek prawdopodobieństw i wylosowana liczba');
  },
  rysTekst() {
    $('#tekst').innerHTML = L.po.map((v, i) => `<span class="klocek w ${i === S.tekst.length - 1 ? 'teraz' : i === S.tekst.length ? 'nowy' : ''}" tabindex="0" data-w="@tk:${i}">${esc(SL[v])}<small>${v}</small></span>`).join('');
    const kon = L.krok[0] >= PETLA - 1; $('#nastepny').disabled = $('#dokonca').disabled = kon;
    $('#start').innerHTML = `<span>Zacznij od:</span>${SL.map((s, i) => `<button type="button" class="jasny" data-start="${i}" aria-pressed="${S.tekst[0] === i}">${esc(s)}</button>`).join('')}`;
    const p = $('#los input'); if (p) { p.value = S.los; $('#los output').textContent = fx(S.los); }
  },
  osieP: () => w('osieE', `<path class="siatka" d="M0 ${BP / 2}H${BP}M${BP / 2} 0V${BP}"/>` + KRESKI.map(v => txt(uX(v), BP / 2 + 13, fx(v), 'osm', 'text-anchor="middle"') + txt(BP / 2 - 5, uY(v) + 4, fx(v), 'osm', 'text-anchor="end"')).join('')),
  punkty(E, kl, tk, podpisPod = [4, 5]) {
    const nap = [0, 1, 2, 3, 4, 5, 6].map(i => ({ i, x: uX(E[i][0]), y: uY(E[i][1]) }));
    return nap.sort((a, b) => (a.i === tk) - (b.i === tk)).map(({ i, x, y }) => { const pod = podpisPod.includes(i) ? y < BP - 24 : y < 20; return w(`@${kl}:${i}`, `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i === tk ? 8 : 6}"/>${txt(Math.max(26, Math.min(BP - 26, x)).toFixed(1), (pod ? y + 21 : y - 11).toFixed(1), i ? SL[i] : 'kropka')}`, `tk ${i === tk ? 'on' : ''}`); }).join('');
  },
  plansza(t, opis) { return `<svg viewBox="0 0 ${BP} ${BP}" role="img" aria-label="${esc(opis)}">${t}<rect x=".5" y=".5" width="${BP - 1}" height="${BP - 1}" class="ramka" pointer-events="none"/></svg>`; },
  slowa: (X, Y, kl) => SL.map((s, i) => w(kl ? `@${kl}:${kl === 'neu' ? '1,' : ''}${i}` : `@sl:${i}`, txt(X, Y + (i + .5) * KH + 5, s, 'os', 'text-anchor="end"'))).join(''),
  opisy: {
    osieE: () => ['płaszczyzna', 'osie', ['W prawo rośnie pierwsza liczba embeddingu, w górę druga. Osie nie mają nazw: nauka sama ustaliła, co na nich leży. Przecinają się w zerze.']],
    tok: () => ['pojęcie', 'token', ['Najmniejszy kawałek tekstu, na jakim pracuje model. U nas całe słowo albo kropka.', 'W dużych modelach to często fragment słowa. Dzięki temu da się zapisać każdy tekst, także słowo, którego nie było w nauce.']],
    llm: () => ['pojęcie', 'model językowy', ['Program, który dla podanego tekstu daje prawdopodobieństwa następnego tokenu. LLM to po angielsku „large language model”, duży model językowy. Nasz też spełnia ten opis, tylko ma 49 liczb.']],
    slownik: () => ['lista słów', 'slownik', [`Wszystkie tokeny, jakie zna program, w kolejności, w jakiej pierwszy raz pojawiły się w tekście do nauki. Miejsce na liście to numer tokenu.`, 'W nazwie nie ma polskiej litery, bo nazwy w kodzie zwykle pisze się bez nich.']],
    listaS: () => ['lista', '[ ]', ['Lista napisów. Napis w Pythonie stoi w cudzysłowie, a przecinek oddziela kolejne elementy.']],
    listaT: () => ['lista', '[ ]', ['Lista z jednym elementem. Zwykła lista Pythona, nie tensor, bo będzie rosła.']],
    tekst: () => ['lista numerów', 'tekst', [`Tokeny napisane do tej pory: [${S.tekst.join(', ')}]. Rośnie o jeden w każdym obrocie pętli.`]],
    index: () => ['metoda listy', '.index', ['Szuka na liście podanego napisu i oddaje jego miejsce. {strona0|Liczymy od zera}. Gdy napisu nie ma, Python zgłasza błąd.']],
    kropkaL: () => ['składnia Pythona', '.', ['Kropka znaczy „weź to ze środka”: funkcję, którą ma każda lista.']],
    krok: () => ['zmienna pętli', 'krok', [`Numer obrotu, od 0 do ${PETLA - 1}. Teraz {@krok:0|${L.krok[0]}}. Żadna linia go nie używa, służy tylko do liczenia obrotów.`]],
    range: () => ['funkcja', 'range', ['Daje kolejne liczby całkowite. range(20) to liczby od 0 do 19, range(7) od 0 do 6.']],
    s20: () => ['stała', String(PETLA), ['Ile tokenów dopisać. Można wybrać dowolną liczbę, tabela się od tego nie zmienia.']],
    token: () => ['liczba', 'token', [`Numer tokenu, który stoi teraz: {@token:0|${L.token[0]}}, czyli ${q_(L.token[0])}.`]],
    ostatni: () => ['stała', '-1', ['Ujemny numer liczy od końca: −1 to ostatni element, −2 przedostatni.']],
    p: () => ['wektor, prawdopodobieństwa', 'p', ['Siedem liczb od 0 do 1, razem 1. Każda mówi, jak często ten token ma się pojawić po obecnym.']],
    softmax: () => ['funkcja', 'softmax', ['Zamienia oceny na prawdopodobieństwa: e do potęgi każdej oceny, a potem dzielenie przez sumę.', `Teraz suma to {@suma:0|${fx(L.suma[0], 4)}}.`]],
    dim: () => ['parametr funkcji', 'dim', ['Wymiar, wzdłuż którego funkcja ma liczyć.']],
    dim0: () => ['wartość parametru', '0', ['Numer wymiaru. Wektor ma tylko jeden, więc ma on numer 0.']],
    rownaP: () => ['składnia Pythona', '=', ['W nawiasie funkcji ten znak mówi, który parametr ustawiamy.']],
    nowy: () => ['liczba', 'nowy', [`Numer wylosowanego tokenu: {@nowy:0|${L.nowy[0]}}, czyli ${q_(L.nowy[0])}.`]],
    int: () => ['funkcja', 'int', ['Zamienia tensor z jedną liczbą na zwykłą liczbę całkowitą, żeby lista {tekst} zawierała same zwykłe numery.']],
    nawiasG: () => ['grupowanie', '( )', ['Najpierw policz to, co w środku.']],
    append: () => ['metoda listy', '.append', ['Dopisuje jeden element na koniec listy. Zmienia samą listę, więc nie potrzeba znaku =.']],
    print: () => ['funkcja', 'print', ['Wypisuje tekst na ekran.']],
    spacja: () => ['napis', '" "', ['Jedna spacja. Stanie między słowami.']],
    join: () => ['metoda napisu', '.join', ['Skleja listę słów w jeden napis i wstawia między nie to, co stoi przed kropką, tutaj spację.']],
    pForG: () => ['pętla w nawiasie', 'for … in …', ['Ta sama pętla zapisana w jednej linii: dla każdego t z listy weź to, co stoi przed słowem for.']],
    tPetli: () => ['zmienna pętli', 't', ['Po kolei każdy numer z listy {tekst}.']],
    strz: () => ['graf', 'strzałka', ['Wynik jednego działania wchodzi do następnego.']],
    petlaR: () => ['pętla', 'dopisz i powtórz', ['Wylosowany token trafia na koniec tekstu, więc w następnym obrocie to on jest ostatni.']],
    pasekO: () => ['pasek', 'od 0 do 1', ['Wszystkie prawdopodobieństwa ustawione jedno za drugim. Razem dają dokładnie 1.']],
    wyj: () => ['wynik programu', 'print', [`Program wypisze: ${L.po.map(t => SL[t]).join(' ')}`]],
    eye: () => ['funkcja', 'torch.eye', ['Tabela kwadratowa z jedynkami na przekątnej i zerami wszędzie indziej. Jej wiersz o numerze i ma jedynkę na miejscu i.']],
    siedem: () => ['stała', '7', ['Liczba tokenów w słowniku.']],
    wierszE: () => ['wybór wiersza', '[ ]', ['Bierze z tabeli jeden wiersz: jedynka stoi w nim na miejscu o podanym numerze.']],
    strzK: () => ['kształty', '→', ['Przed strzałką kształty, które wchodzą, za strzałką ten, który wychodzi.']],
    napis: () => ['napis', 'napis', ['Zwykły tekst, jeszcze niepocięty na tokeny.']],
    split: () => ['metoda napisu', '.split()', ['Tnie napis w miejscach, gdzie są spacje. Dlatego kropka w naszym tekście ma przed sobą spację: dzięki temu jest osobnym tokenem.']],
    numery: () => ['lista liczb', 'numery', [`Ten sam tekst jako numery. Dla tekstu do nauki: [${NUM.join(', ')}].`]],
    listaN: () => ['lista z pętli', '[ … for … ]', ['Tworzy listę: dla każdego elementu z pętli jeden wynik.']],
    sPetli: () => ['zmienna pętli', 's', ['Po kolei każde słowo.']],
    sigma: () => ['działanie', '∑', ['Dodaje to, co stoi dalej, dla każdej wartości indeksu zapisanego pod znakiem.']],
    eM: () => ['stała', 'e ≈ 2,718', ['Podstawa potęgi w softmaxie. Dowolna potęga e jest dodatnia, więc prawdopodobieństwa też.']],
    jM: () => ['indeks', 'j', ['Numer kolumny, czyli kandydata na następny token: od 0 do 6.']],
    kM: () => ['indeks', 'k', ['Numer, po którym biegnie suma.']],
    calyT: () => ['napis', 'tekst do nauki', [`Cztery zdania: ${ZDANIA.join(' ')} To wszystko, co program kiedykolwiek zobaczy.`]],
    sklej: () => ['składnia Pythona', '\\', ['Ukośnik na końcu mówi, że linia ciągnie się dalej w następnej. Dwa napisy obok siebie Python skleja w jeden.']],
    kropkaS: () => ['napis', '". "', ['Kropka na początku, żeby także pierwsze zdanie miało przed sobą kropkę.']],
    plusS: () => ['działanie na napisach', '+', ['Skleja dwa napisy.']],
    zeros: () => ['funkcja', 'torch.zeros', ['Tabela z samymi zerami o podanym kształcie: 7 wierszy, 7 kolumn. Na starcie każdy następca jest tak samo prawdopodobny.']],
    cel: () => ['zmienna pętli', 'cel', ['Token, który w tekście naprawdę stoi zaraz potem. To prawidłowa odpowiedź. Nikt jej nie dopisywał, daje ją sam tekst.']],
    token2: () => ['zmienna pętli', 'token', ['Token, który stoi w tekście teraz. Wybiera wiersz tabeli.']],
    zip: () => ['funkcja', 'zip', ['Łączy w pary: pierwszy z pierwszym, drugi z drugim. Kończy, gdy krótsza lista się skończy.']],
    odJeden: () => ['wycinek listy', '[1:]', ['Lista od miejsca numer 1 do końca, czyli przesunięta o jeden. Dlatego obok każdego tokenu staje jego następca.']],
    ukrzywa: () => ['wykres', 'średni błąd', [`Na początku ${fx(TOR[0].blad, 3)}, czyli tyle, ile wynosi −log(1/7), po ${RUND} rundach ${fx(TOR[RUND].blad, 3)}.`]],
    pj: () => ['jedna liczba z wektora', 'p[j]', ['Prawdopodobieństwo kandydata numer j.']],
    pk: () => ['jedna liczba z wektora', 'p[k]', ['Prawdopodobieństwo kandydata numer k.']],
    zj: () => ['jedna liczba z wektora', 'z[j]', ['Ocena kandydata numer j.']],
    zk: () => ['jedna liczba z wektora', 'z[k]', ['Ocena kandydata numer k.']],
    plusM: () => ['działanie', '+', ['Zwykłe dodawanie.']],
    multi: () => ['funkcja', 'torch.multinomial', ['Losuje numery z podanymi prawdopodobieństwami.']],
    jedenL: () => ['stała', '1', ['Ile numerów wylosować.']],
    k1: () => ['kształt', '[1]', ['Wektor z jedną liczbą, bo prosiliśmy o jeden numer.']],
  },
};

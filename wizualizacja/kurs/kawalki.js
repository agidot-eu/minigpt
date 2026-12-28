// Część 15: tokenizer. Liczy pary sąsiednich kawałków, skleja najczęstszą i powtarza (BPE).
const TEKST = 'kot i kotek piją mleko. kotka i kotki piją wodę. mały kotek ma małą kotkę.', ILE = 15;
const ZNAKOW = [...new Set(TEKST)].sort();                        // ta sama kolejność co sorted(set(tekst)) w Pythonie
function sklej(tokeny, para) {
  const nowe = []; for (let i = 0; i < tokeny.length;) if (i + 1 < tokeny.length && tokeny[i] === para[0] && tokeny[i + 1] === para[1]) { nowe.push(para[0] + para[1]); i += 2; } else nowe.push(tokeny[i++]);
  return nowe;
}
function policz(tokeny) { const p = new Map(); for (let i = 1; i < tokeny.length; i++) { const k = tokeny[i - 1] + '\u0000' + tokeny[i]; p.set(k, (p.get(k) ?? 0) + 1); } return [...p].map(([k, n], i) => ({ para: k.split('\u0000'), n, i })).sort((a, b) => b.n - a.n || a.i - b.i); }
const HIST = (() => {                                             // co się działo w każdym obrocie pętli; liczymy dalej niż program, do wykresu
  const o = []; let t = [...TEKST], sl = [...ZNAKOW];
  while (t.length > 1) { const pary = policz(t), para = pary[0].para, po = sklej(t, para); o.push({ tokeny: t, pary, para, ile: pary[0].n, nowy: para[0] + para[1], nr: sl.length, po, slownik: sl }); sl = [...sl, para[0] + para[1]]; t = po; }
  return o;
})();
const SLOWNIK = HIST[ILE].slownik, SKLEJENIA = HIST.slice(0, ILE).map(q => q.para);
const koduj = t => SKLEJENIA.reduce(sklej, [...t]), bajty = s => [...new TextEncoder().encode(s)];
const par = p => `${cz(wid(p[0]))} i ${cz(wid(p[1]))}`;

const CZ = {
  start: { r: 0, wpis: 'mała kotka pije mleko.' },
  licz(s) {
    const q = HIST[s.r], kon = HIST[ILE - 1].po, wp = koduj(s.wpis);
    CZ.wymiary = {};
    return { ...q, kon, numery: kon.map(t => SLOWNIK.indexOf(t)), wp, wpN: wp.map(t => SLOWNIK.indexOf(t)) };
  },
  linie: [
    ['tekst', `tekst = "${TEKST}"`, '', { 'napis': 'tekstN' }], ['tokeny', 'tokeny = list(tekst)', ''], ['slownik', 'slownik = sorted(set(tekst))', ''], ['sklejenia', 'sklejenia = []', '', { '[': 'listaP', ']': 'listaP' }], ['', '', ''],
    ['for', `for krok in range(${ILE}):`, ''],
    ['pary', '    pary = dict()', ''], ['pary', '    for p in zip(tokeny, tokeny[1:]):', '', { 'n1': 'n1', '1': 'odJeden', ':#1': 'odJeden', '[': 'odJeden', ']': 'odJeden' }], ['pary', '        pary[p] = pary.get(p, 0) + 1', '', { '0': 'zeroG', '1': 'jedenW', '[': 'kluczS', ']': 'kluczS' }],
    ['para', '    para = max(pary, key=pary.get)', '', { get: 'getK' }], ['nowyT', '    slownik.append(para[0] + para[1])', '', { '+': 'plusN' }], ['zapisz', '    sklejenia.append(para)', ''], ['', '', ''],
    ['nowe', '    nowe, i = [], 0', '', { '[': 'listaP', ']': 'listaP' }], ['nowe', '    while i < len(tokeny):', ''], ['nowe', '        if tuple(tokeny[i:i + 2]) == para:', '', { '2': 'dwaW' }], ['nowe', '            nowe.append(para[0] + para[1])', '', { '+': 'plusN' }], ['nowe', '            i += 2', '', { '2': 'dwaS' }], ['nowe', '        else:', ''], ['nowe', '            nowe.append(tokeny[i])', ''], ['nowe', '            i += 1', '', { '1': 'jedenS' }],
    ['tokeny2', '    tokeny = nowe', ''], ['', '', ''],
    ['numery', 'numery = [slownik.index(t) for t in tokeny]', '', { '[': 'listaP', ']': 'listaP' }], ['numery', 'print(numery)', ''], ['wroc', 'print("".join(slownik[n] for n in numery))', '', { '""': 'pusty' }],
  ],
  kod() { return liniePy(this.linie); },
  kroki: [
    { t: () => 'Sklejaj to, co często stoi obok siebie', h: () => 'Do tej pory token był całym słowem, a nowego słowa program nie umiał nawet zapisać. Duże modele dzielą tekst na kawałki: częste słowa zostają w całości, rzadkie rozpadają się na mniejsze części. Skąd wiadomo, jak dzielić? Z samego tekstu. Zaczynamy od pojedynczych znaków i w kółko sklejamy najczęstszą parę. Ten sposób nazywa się {bpe|BPE}. Klikaj „Dalej”, a potem „Następne sklejenie”.' },
    { l: 'tekst', k: 'tekst', t: () => 'tekst: z tego uczy się tokenizer', h: () => `${TEKST.length} znaków, kilka odmian jednego słowa. Tokenizer nie wie, co znaczy „kot”. Zobaczy tylko, że te same znaki stale stoją obok siebie.` },
    { l: 'tokeny', k: 'tokeny', t: () => 'tokeny: na początku każdy znak osobno', h: () => `{list|list} rozbija napis na pojedyncze znaki, więc na starcie jest ${TEKST.length} tokenów. Spacja też jest znakiem. Na stronie rysujemy ją jako ␣.` },
    { l: 'slownik', k: 'slownik', t: () => 'slownik: każdy znak raz', h: () => `{set|set} wyrzuca powtórki, a {sorted|sorted} ustawia resztę po kolei. Zostaje ${ZNAKOW.length} różnych znaków. Numer tokenu to jego miejsce na tej liście, tak samo jak w części 5.` },
    { l: 'sklejenia', k: 'sklejenia', t: () => 'sklejenia: przepis na później', h: () => 'Pusta lista. Będziemy tu zapisywać, co i w jakiej kolejności zostało sklejone. Słownik i ta lista to cały tokenizer: nowy tekst dzieli się, powtarzając te same sklejenia po kolei.' },
    { l: 'for', k: 'for', t: () => `for: ${ILE} razy to samo`, h: () => `Każdy obrót dodaje do słownika jeden nowy token. Ile obrotów zrobić, wybiera człowiek. Po ${ILE} słownik ma ${ZNAKOW.length} + ${ILE} = ${SLOWNIK.length} tokeny. Teraz oglądasz obrót numer {krok|${S.r}}.` },
    { l: 'pary', k: 'pary', t: () => 'pary: ile razy co stoi obok czego', h: () => `{zip|zip} bierze każdy token razem z następnym. Dla każdej takiej pary {pary} trzyma licznik i za każdym spotkaniem dodaje 1. Różnych par jest teraz ${L.pary.length}.` },
    { l: 'para', k: 'para', t: () => 'para: najczęstsza', h: () => `{max|max} wybiera parę z największym licznikiem: ${par(L.para)}, ${ile_(L.ile, 'raz', 'razy', 'razy')}. ${L.pary.filter(q => q.n === L.ile).length > 1 ? 'Kilka par ma tyle samo, wtedy wygrywa ta, która w tekście pojawiła się pierwsza.' : 'Żadna inna nie ma tylu.'}` },
    { l: 'nowyT', k: 'nowyT', t: () => 'Nowy token w słowniku', h: () => `Dwa kawałki sklejają się w jeden: ${cz(wid(L.nowy))}. Dostaje pierwszy wolny numer, {@sl:${L.nr}|${L.nr}}. Stare tokeny zostają, bo nadal są potrzebne w innych słowach.` },
    { l: 'zapisz', k: 'zapisz', t: () => 'Zapisz, co skleiliśmy', h: () => `Na listę {sklejenia} trafia para ${par(L.para)}. Kolejność jest ważna: późniejsze sklejenia korzystają z wcześniejszych.` },
    { l: 'nowe', k: 'nowe', t: () => 'nowe: przepisz tekst z nowym tokenem', h: () => `Idziemy od lewej. Gdy dwa kolejne tokeny to szukana para, wpisujemy jeden nowy i przeskakujemy o dwa miejsca. W innym wypadku przepisujemy token bez zmian i idziemy o jedno dalej. Z {@ile:0|${L.tokeny.length}} tokenów robi się {@ile:1|${L.po.length}}.` },
    { l: 'tokeny2', k: 'tokeny2', t: () => 'Od teraz to jest nasz tekst', h: () => 'Nowa lista zastępuje starą. W następnym obrocie liczymy pary od nowa, a nowy token może sam stać się częścią następnej pary. Tak ze znaków powstają sylwety, a z nich całe słowa.'.replace('sylwety', 'zlepki') },
    { l: 'numery', k: 'numery', t: () => 'numery: to zobaczy model', h: () => `Po wszystkich obrotach każdy token zamienia się w swój numer. Z ${TEKST.length} znaków zostało ${L.kon.length} numerów. Dalej jest już tylko E[tekst] z części 6.` },
    { l: 'wroc', k: 'wroc', t: () => 'Z powrotem na tekst', h: () => 'Odwrotna droga jest prosta: numer wybiera kawałek ze słownika, a kawałki sklejają się bez żadnych odstępów, bo spacje są już w tokenach. Wychodzi dokładnie ten sam tekst.' },
  ],
  sledzone: () => false,
  opisy: {
    ...POJ, ...dym({
      bpe: ['pojęcie', 'BPE', 'Skrót od „byte pair encoding”, czyli kodowanie par bajtów. Wymyślono je do zmniejszania plików, a dziś w tej albo podobnej postaci dzieli tekst dla większości modeli językowych.'],
      tekst: ['napis', 'tekst', 'Tekst, na którym uczy się tokenizer. Ten sam tekst nie musi potem uczyć modelu.'], napis: () => ['napis', 'tekst do nauki', [TEKST]],
      tokeny: () => ['lista napisów', 'tokeny', [`Tekst pocięty na kawałki. Na początku obrotu ${S.r} ma ich ${L.tokeny.length}, po nim ${L.po.length}. Po sklejeniu bez odstępów to zawsze ten sam tekst.`]],
      list: ['funkcja', 'list', 'Robi listę z tego, co dostanie. Z napisu robi listę pojedynczych znaków.'], slownik: () => ['lista napisów', 'slownik', [`Wszystkie znane kawałki. Miejsce na liście to numer tokenu. Na początku obrotu ${S.r} jest ich ${L.nr}.`]],
      sorted: ['funkcja', 'sorted', 'Ustawia elementy po kolei. Znaki idą w kolejności swoich numerów w komputerze, dlatego spacja i kropka są pierwsze, a polskie litery na końcu.'], set: ['funkcja', 'set', 'Zbiór: każdy element tylko raz.'],
      sklejenia: () => ['lista par', 'sklejenia', [`Zapisane pary, w kolejności sklejania. Po obrocie ${S.r} jest ich ${S.r + 1}.`]], listaP: ['lista', '[ ]', 'Nawiasy kwadratowe bez nazwy przed nimi tworzą listę. Puste dają pustą listę.'],
      krok: () => ['zmienna pętli', 'krok', [`Numer obrotu, od 0 do ${ILE - 1}. Teraz ${S.r}. Żadna linia go nie używa, służy tylko do liczenia obrotów.`]], n15: ['stała, wybiera ją człowiek', '15', 'Ile sklejeń zrobić. Duże modele mają w słowniku od kilkudziesięciu do kilkuset tysięcy tokenów, więc i sklejeń jest tyle.'],
      pary: () => ['słownik Pythona', 'pary', [`Dla każdej pary: ile razy stoi w tekście. Teraz ma ${L.pary.length} wpisów.`]], dict: ['funkcja', 'dict', 'Pusty słownik Pythona. Pod każdym kluczem trzyma jedną wartość, tutaj pod parą jej licznik.'], p: ['zmienna pętli', 'p', 'Po kolei każda para: token i ten, który stoi zaraz za nim.'],
      zip: ['funkcja', 'zip', 'Łączy w pary: pierwszy z pierwszym, drugi z drugim. Druga lista jest przesunięta o jeden, więc obok każdego tokenu staje jego następca.'], odJeden: ['wycinek listy', '[1:]', 'Lista od miejsca numer 1 do końca, czyli bez pierwszego elementu.'], kluczS: ['klucz słownika', '[ ]', 'Wpis w słowniku Pythona pod podanym kluczem.'],
      get: ['metoda słownika', '.get', 'Daje licznik pary. Gdy jeszcze go nie ma, daje drugą liczbę z nawiasu, czyli 0.'], getK: ['metoda słownika', 'pary.get', 'Tu bez nawiasów, bo nie wołamy jej sami. Mówimy funkcji max, żeby porównywała pary według ich liczników.'], zeroG: ['stała', '0', 'Licznik pary, której jeszcze nie było.'], jedenW: ['stała', '1', 'Jedno spotkanie więcej.'],
      para: () => ['para napisów', 'para', [`Najczęstsza para w tym obrocie: ${par(L.para)}. para[0] to lewy kawałek, para[1] prawy.`]], max: ['funkcja', 'max', 'Wybiera największy element. Gdy kilka jest równych, zostaje pierwszy.'], key: ['parametr funkcji', 'key', 'Według czego porównywać.'], rowna: ['przypisanie', '=', 'Najpierw liczy się prawa strona, a potem wynik dostaje nazwę z lewej. W nawiasie funkcji ustawia parametr.'],
      plusN: () => ['działanie na napisach', '+', [`Skleja dwa napisy: ${cz(wid(L.para[0]))} + ${cz(wid(L.para[1]))} = ${cz(wid(L.nowy))}.`]], nowe: () => ['lista napisów', 'nowe', [`Tekst przepisany z nowym tokenem, ${L.po.length} kawałków.`]], i: ['liczba', 'i', 'Miejsce, w którym teraz czytamy.'], tuple: ['funkcja', 'tuple', 'Zamienia listę na krotkę, czyli taki sam rodzaj jak para. Bez tego porównanie nigdy by się nie udało.'], dwaW: ['stała', '2', 'Dwa kolejne tokeny, od miejsca i. Na samym końcu tekstu zostaje jeden, a jeden to nie para, więc warunek nie jest spełniony.'], dwaS: ['stała', '2', 'Zużyliśmy dwa tokeny, więc przeskakujemy oba.'], jedenS: ['stała', '1', 'Zużyliśmy jeden token.'],
      numery: () => ['lista liczb', 'numery', [`Tekst jako numery: [${L.numery.join(', ')}].`]], t: ['zmienna pętli', 't', 'Po kolei każdy token.'], n: ['zmienna pętli', 'n', 'Po kolei każdy numer.'], pusty: ['napis', '""', 'Pusty napis: między kawałki nie wstawiamy niczego.'],
      sklej: ['funkcja, nasza własna', 'sklej', 'Linie 14 do 22 programu zapisane pod jedną nazwą: przepisuje tekst i zamienia każdą podaną parę na jeden token.'], koduj: ['funkcja, nasza własna', 'koduj', 'Dzieli dowolny nowy tekst na tokeny. Niczego się już nie uczy, tylko powtarza zapisane sklejenia.'],
      Counter: ['narzędzie z biblioteki', 'Counter', 'Gotowy licznik: dostaje dowolny ciąg i liczy, ile razy co się w nim powtarza.'], collections: ['biblioteka', 'collections', 'Część Pythona z dodatkowymi rodzajami zbiorów i list.'], import: ['instrukcja', 'import', 'Wczytuje gotowe narzędzie.'], most_common: ['metoda', '.most_common', 'Elementy od najczęstszego. Liczba mówi, ile ich oddać.'], encode: ['metoda napisu', '.encode', 'Zamienia tekst na bajty według podanej tabeli znaków.'], utf: ['napis', '"utf-8"', 'Nazwa najpopularniejszego sposobu zapisu znaków w komputerze.'], re: ['biblioteka', 're', 'Szukanie wzorów w tekście.'], findall: ['funkcja', 're.findall', 'Oddaje listę wszystkich miejsc, które pasują do wzoru.'], wzorR: ['napis, wzór', '" ?\\w+|[^\\w]"', 'Słowo razem ze spacją przed nim albo jeden inny znak.'], r: ['składnia Pythona', 'r" "', 'Napis, w którym ukośnik jest zwykłym znakiem.'],
      cM: ['liczba', 'c(a, b)', 'Ile razy token b stoi zaraz za tokenem a.'], tiM: ['jeden token', 'tᵢ', 'Token z miejsca i.'], ti1M: ['jeden token', 'tᵢ₊₁', 'Następny token.'], abM: ['tokeny', 'a, b', 'Dowolne dwa tokeny ze słownika.'], rownaS: ['nawias z warunkiem', '[ … ]', 'Jeden, gdy warunek jest prawdą, zero, gdy nie jest.'], argM: ['działanie', 'arg max', 'Nie największa wartość, tylko to, dla czego jest największa. Tutaj: para.'], nM: ['liczba', 'n', 'Liczba tokenów przed sklejeniem.'], n2M: ['liczba', 'n′', 'Liczba tokenów po sklejeniu.'], aM: ['para', 'a*, b*', 'Wybrana para.'], osZ: ['oś wykresu', 'wielkość słownika', 'Od samych znaków do bardzo wielu sklejeń.'], osT: ['oś wykresu', 'liczba tokenów', 'Na ile kawałków dzieli się tekst do nauki.'], krzT: ['wykres', 'długość tekstu w tokenach', 'Najpierw spada szybko, bo sklejają się pary, które stoją w wielu miejscach. Potem każde sklejenie skraca tekst już tylko o jeden token.'],
    }),
  },
  komorka(n, [i]) {
    const pok = (t, nr) => [`Kawałek tekstu o długości ${ile_([...t].length, 'znak', 'znaki', 'znaków')}. ${nr >= ZNAKOW.length ? `Powstał w obrocie ${nr - ZNAKOW.length} ze sklejenia ${par(SKLEJENIA[nr - ZNAKOW.length])}.` : 'Pojedynczy znak, był w słowniku od początku.'}${t.includes(' ') ? ' Zawiera spację, tu narysowaną jako ␣.' : ''}`];
    if (n === 'tk' || n === 'po' || n === 'ko' || n === 'wp') { const t = { tk: L.tokeny, po: L.po, ko: L.kon, wp: L.wp }[n][i], nr = SLOWNIK.indexOf(t); return nr < 0 ? [`token na miejscu ${i}`, cz(wid(t)), ['Tego znaku nie ma w słowniku, więc nie ma też numeru. Co z nim zrobić, jest niżej.']] : [`token na miejscu ${i}`, `${cz(wid(t))}, numer ${nr}`, pok(t, nr)]; }
    if (n === 'sl') return [`token numer ${i}`, cz(wid(SLOWNIK[i])), pok(SLOWNIK[i], i)];
    if (n === 'pa') { const q = L.pary[i]; return ['para', `${wid(q.para[0])} + ${wid(q.para[1])}`, [`W tekście z obrotu ${S.r} stoi obok siebie ${ile_(q.n, 'raz', 'razy', 'razy')}.${i ? '' : ' To najczęstsza para, więc zostanie sklejona.'}`]]; }
    if (n === 'ile') return ['liczba tokenów', String(i ? L.po.length : L.tokeny.length), [i ? `Każde sklejenie zamienia dwa tokeny na jeden: ${L.tokeny.length} − ${L.tokeny.length - L.po.length} = ${L.po.length}.` : 'Tyle ich było na początku tego obrotu.']];
    if (n === 'ob') { const q = HIST[i]; return [`obrót ${i}`, `${wid(q.para[0])} + ${wid(q.para[1])}`, [`Para stała w tekście ${ile_(q.ile, 'raz', 'razy', 'razy')}. Po sklejeniu tekst ma ${q.po.length} tokenów.`]]; }
    if (n === 'ba') { const b = bajty(S.wpis); return [`bajt numer ${i}`, String(b[i]), ['Jedna liczba od 0 do 255.']]; }
  },
  rachunek() {
    return `{para|${esc(wid(L.para[0]))} + ${esc(wid(L.para[1]))}} stoi obok siebie {@pa:0|${ile_(L.ile, 'raz', 'razy', 'razy')}} → nowy token {@sl:${L.nr}|${esc(wid(L.nowy))}}, numer ${L.nr}; tokenów: {@ile:0|${L.tokeny.length}} → {@ile:1|${L.po.length}}`;
  },
  klocki(t, kl, { para, nowy, nr = true } = {}) {
    let po = -1; return `<div class="klocki gesto">${t.map((v, i) => { if (para && i > po && v === para[0] && t[i + 1] === para[1]) po = i + 1; const on = para && po >= 0 && (i === po || i === po - 1), q = SLOWNIK.indexOf(v); return `<span class="klocek w ${on ? 'zlepek' : ''} ${nowy === v ? 'nowyT' : ''} ${q < 0 ? 'brak' : ''}" tabindex="0" data-w="@${kl}:${i}">${esc(wid(v))}${nr ? `<small>${q < 0 ? 'brak' : q}</small>` : ''}</span>`; }).join('')}</div>`;
  },
  slowniczek: (sl, od = 0) => `<div class="klocki gesto">${sl.map((v, i) => `<span class="klocek w ${i >= od && od ? 'nowyT' : ''}" tabindex="0" data-w="@sl:${i}">${esc(wid(v))}<small>${i}</small></span>`).join('')}</div>`,
  rysPary() { const p = L.pary.slice(0, 9); return slupki(p.map((q, i) => [`@pa:${i}`, `${wid(q.para[0])} + ${wid(q.para[1])}`, q.n, String(q.n), i === 0]), { opisR: 'Najczęstsze pary i ile razy stoją w tekście' }); },
  rysuj() {
    const l = KR.l, kon = ['numery', 'wroc'].includes(l);
    $('#tytul-gora').textContent = kon ? `Tekst po ${ILE} sklejeniach: ${L.kon.length} tokenów z numerami` : `Tekst na początku obrotu ${S.r}: ${L.tokeny.length} tokenów, na żółto najczęstsza para`;
    wst('gora', kon ? this.klocki(L.kon, 'ko') : this.klocki(L.tokeny, 'tk', { para: L.para, nr: false }));
    const [t, r] = ['slownik', 'sklejenia'].includes(l) ? [`Słownik na początku: ${ZNAKOW.length} znaków z numerami`, this.slowniczek(ZNAKOW)] : l === 'nowyT' || l === 'zapisz' ? [`Słownik po obrocie ${S.r}: grubą ramkę mają tokeny ze sklejeń`, this.slowniczek(SLOWNIK.slice(0, L.nr + 1), ZNAKOW.length)] : l === 'nowe' || l === 'tokeny2' ? [`Ten sam tekst po sklejeniu: ${L.po.length} tokenów`, this.klocki(L.po, 'po', { nowy: L.nowy, nr: false })] : kon ? ['Cały słownik', this.slowniczek(SLOWNIK, ZNAKOW.length)] : ['Najczęstsze pary w tym obrocie', this.rysPary()];
    $('#tytul-rys').textContent = t; wst('rys', r); $('#nast').disabled = $('#kon').disabled = S.r === ILE - 1; $('#pocz').disabled = S.r === 0;
    wst('drzewo', `<p class="tekst">${zn(`Pierwsze sklejenia łączą pojedyncze znaki, następne korzystają już z gotowych kawałków. „kot” powstaje w dwóch krokach, a „␣kotek” w pięciu. Kliknij numer, żeby obejrzeć ten obrót na górze strony.`)}</p>` + tabela(['Obrót', 'Sklejone', 'Nowy token', 'Numer', 'Ile razy stało obok siebie', 'Tokenów po obrocie'], HIST.slice(0, ILE).map((q, i) => [`<button type="button" class="jasny" data-obrot="${i}" aria-pressed="${i === S.r}">${i}</button>`, [`{@ob:${i}|${wid(q.para[0])} + ${wid(q.para[1])}}`], [`{@sl:${q.nr}|${wid(q.nowy)}}`], String(q.nr), String(q.ile), String(q.po.length)])));
    const brak = L.wpN.filter(v => v < 0).length;
    wst('twoj-wynik', this.klocki(L.wp, 'wp') + `<p class="tekst">${ile_([...S.wpis].length, 'znak', 'znaki', 'znaków')}, ${ile_(L.wp.length, 'token', 'tokeny', 'tokenów')}. ${brak ? `Dla ${brak === 1 ? 'jednego znaku' : `${brak} znaków`} nie ma numeru, bo nie było go w tekście do nauki.` : 'Każdy kawałek ma numer, także w słowie, którego w tekście do nauki nie było.'}</p>`);
    const zn_ = [...new Set(S.wpis)].filter(c => c !== ' ').slice(0, 12), b = bajty(S.wpis);
    wst('bajty-wynik', tabela(['Znak', 'Bajty'], zn_.map(c => [[cz(c)], [bajty(c).join(', ')]])) + `<p class="tekst">Cały wpis to ${ile_([...S.wpis].length, 'znak', 'znaki', 'znaków')} i ${ile_(b.length, 'bajt', 'bajty', 'bajtów')}.</p>`);
  },
  obrot(r) { S.r = Math.max(0, Math.min(ILE - 1, r)); odswiez(); },
  gotowe() {
    $('#ster2').innerHTML = '<div class="ster"><button type="button" id="nast">Następne sklejenie</button><button type="button" id="kon" class="jasny">Do końca</button><button type="button" id="pocz" class="jasny">Od początku</button></div><div id="su"></div>';
    suwak('su', 'krok', 'obrót', 0, ILE - 1, 1, () => S.r, v => { S.r = v; });
    $('#nast').onclick = () => this.obrot(S.r + 1); $('#kon').onclick = () => this.obrot(ILE - 1); $('#pocz').onclick = () => this.obrot(0);
    $('#drzewo').addEventListener('click', e => { const b = e.target.closest('[data-obrot]'); if (b) { this.obrot(+b.dataset.obrot); document.querySelector(`[data-obrot="${S.r}"]`)?.focus({ preventScroll: true }); } });
    $('#twoj').innerHTML = `<p class="tekst">${zn('Nauczony tokenizer dzieli dowolny tekst. Nie liczy już żadnych par, tylko powtarza zapisane {sklejenia} w tej samej kolejności. Wpisz coś swojego.')}</p><div class="obok"><div><input class="wpisD" id="wpis" aria-label="Tekst do podzielenia" maxlength="80" autocomplete="off" spellcheck="false"><div id="twoj-wynik"></div></div><div class="kod2">${pyBlok(this.kodKoduj, { '[': 'listaP', ']': 'listaP' }).map(zn).join('\n')}</div></div>`;
    $('#wpis').value = S.wpis; $('#wpis').addEventListener('input', e => { S.wpis = e.target.value; odswiez(); });
    $('#bajty').innerHTML = `<p class="tekst">${zn('Nasz tokenizer zna tylko znaki z tekstu do nauki. Prawdziwe zaczynają od czegoś pewniejszego: od bajtów. Komputer zapisuje każdy znak jako jeden albo kilka bajtów, a bajt ma tylko 256 możliwych wartości. Gdy słownik zaczyna się od tych 256, da się zapisać wszystko: każdy alfabet, emoji i każdą literówkę. Dalej sklejanie działa tak samo jak u nas. W Pythonie bajty daje')} <code>${zn(py('"ż".encode("utf-8")', { '"ż"': 'napisZ', '"utf-8"': 'utf' }))}</code>.</p><div id="bajty-wynik"></div><p class="tekst">Polskie litery z ogonkami i kreskami zajmują po dwa bajty, a zwykłe po jednym. To jeden z powodów, dla których ten sam tekst po polsku zwykle ma więcej tokenów niż po angielsku. Drugi, ważniejszy: w tekstach do nauki angielskiego jest dużo więcej, więc częściej skleja się angielskie słowa.</p>`;
    this.opisy.napisZ = () => ['napis', '"ż"', ['Jedna polska litera.']];
    const X = HIST.map((_, i) => ZNAKOW.length + i), Y = HIST.map(q => q.tokeny.length);
    $('#ile').innerHTML = `<p class="tekst">Każde sklejenie skraca tekst, ale dokłada wiersz do tabeli embeddingów i do warstwy ocen. Krótszy tekst to mniej pracy dla uwagi i więcej treści w tym samym oknie. Za duży słownik ma jednak wiele tokenów, które prawie się nie zdarzają, a o rzadkim tokenie model niewiele się dowie. U nas od obrotu ${HIST.findIndex(q => q.ile === 1)} najczęstsza para stoi w tekście tylko raz. Dalsze sklejanie byłoby już uczeniem się tekstu na pamięć, dlatego kończymy na ${ILE}.</p>` + wykres({ serie: [{ n: 'krzT', x: X, y: Y }], z: SLOWNIK.length, osX: 'osZ', osY: 'osT', nx: 'wielkość słownika; pionowa kreska: nasz wybór', opisR: 'Liczba tokenów w tekście zależnie od wielkości słownika' });
    const sm = koduj(' kotek');
    $('#litery').innerHTML = `<p class="tekst">${zn(`Dla modelu słowo „␣kotek” to jeden numer: {@sl:${SLOWNIK.indexOf(sm[0])}|${SLOWNIK.indexOf(sm[0])}}. Nigdzie w tym numerze nie jest zapisane, że w środku są dwie litery k. Model widzi tylko wiersz tabeli E o tym numerze i to, przy jakich innych tokenach on stoi.`)}</p><p class="tekst">Dlatego duże modele, które piszą płynnie, potrafią pomylić się przy pytaniu, ile liter r jest w jakimś słowie. To pytanie o coś, czego nie dostały na wejściu. Mogą się tego nauczyć tylko pośrednio, z tekstów, w których ktoś literuje słowa.</p>`;
    $('#zapisy').innerHTML = zapisyH(this.zapisy);
    const c = HIST[0].pary[0];
    $('#wzory').innerHTML = wzoryH('Tu nie ma jeszcze żadnej sieci, tylko liczenie. Tekst to ciąg tokenów t₀, t₁, t₂ i tak dalej.', [
      [eq('cM|c nawM|( abM|a abM|, abM|b nawM|) rownaM|= sumM|∑_i rownaS|[ tiM|t_i rownaM|= abM|a rownaS|] razyM|· rownaS|[ ti1M|t_i.+.1 rownaM|= abM|b rownaS|]'), 'pary[p] = pary.get(p, 0) + 1', 'Dla pary z obrotu 0: c(k, o) = 7'],
      [eq('nawM|( aM|a^* aM|, aM|b^* nawM|) rownaM|= argM|arg argM|max cM|c nawM|( abM|a abM|, abM|b nawM|)'), 'para = max(pary, key=pary.get)', 'a* = k, b* = o'],
      [eq('n2M|n^′ rownaM|= nM|n minusM|− cM|c nawM|( aM|a^* aM|, aM|b^* nawM|)'), 'tokeny = nowe', `${HIST[0].tokeny.length} − ${c.n} = ${HIST[0].po.length}. Gdyby para składała się z dwóch takich samych tokenów, na przykład „aaa”, ubyłoby mniej, bo środkowe a może wejść tylko do jednej pary.`],
    ].map(([m, k, t]) => [m, [k, k.includes('get(') ? { '0': 'zeroG', '1': 'jedenW', '[': 'kluczS', ']': 'kluczS' } : { get: 'getK' }], t]));
    $('#gr').innerHTML = zn('Prawdziwe tokenizery robią jeszcze jedną rzecz przed sklejaniem: tną tekst na słowa, każde razem ze spacją przed nim, i sklejają tylko wewnątrz słów. Dzięki temu nie powstają tokeny z końca jednego słowa i początku następnego. Tak zrobimy w części 19. Mają też kilka tokenów specjalnych, na przykład znak końca tekstu, u nas była nim kropka. A teraz wracamy do modelu. Tekst w tokenach bywa długi, a nasza tabela miejsc P z części 10 ma sztywną liczbę wierszy. W części 16 zastąpi ją obrót.');
    podepnijProby();
  },
  kodKoduj: ['def koduj(tekst):', '    tokeny = list(tekst)', '    for para in sklejenia:', '        tokeny = sklej(tokeny, para)', '    return [slownik.index(t) for t in tokeny]'],
  zapisy: [
    ['Liczenie par gotowym licznikiem', 'Python ma do tego narzędzie. {Counter|Counter} robi dokładnie to, co linie 7 do 9.', [[['from collections import Counter', 'pary = Counter(zip(tokeny, tokeny[1:]))', 'para = pary.most_common(1)[0][0]'], { '1': 'jedenM', '1#1': 'odJeden', '0#1': 'pierwszyM', '0#2': 'samaP' }, 'Wynik ten sam, także przy remisach: wygrywa para, która pojawiła się pierwsza.']]],
    ['Sklejanie jako osobna funkcja', 'Linie 14 do 22 pod jedną nazwą. Przyda się dwa razy: w nauce i przy dzieleniu nowego tekstu.', [[['def sklej(tokeny, para):', '    nowe, i = [], 0', '    while i < len(tokeny):', '        if tuple(tokeny[i:i + 2]) == para:', '            nowe.append(para[0] + para[1])', '            i += 2', '        else:', '            nowe.append(tokeny[i])', '            i += 1', '    return nowe'], { '+': 'plus' }, 'Cały program to wtedy pętla: policz pary, wybierz najczęstszą, sklej.']]],
  ],
  proby: [
    ['Nowe słowo: „kotku”', s => { s.wpis = 'kotku'; }, () => `Tego słowa nie było w nauce. Tokenizer dzieli je na: ${L.wp.map(t => cz(wid(t))).join(', ')}. Znane kawałki plus to, co zostało. ${L.wpN.includes(-1) ? 'Litery „u” nie ma w słowniku, bo nie było jej w tekście. Zobacz niżej, jak radzą sobie z tym prawdziwe tokenizery.' : ''}`],
    ['Wszystko się zna: „mały kotek”', s => { s.wpis = 'mały kotek'; }, () => `${[...S.wpis].length} znaków, a tylko ${ile_(L.wp.length, 'token', 'tokeny', 'tokenów')}: ${L.wp.map(t => cz(wid(t))).join(', ')}.`],
    ['Bez spacji na początku', s => { s.wpis = 'kotek kotek'; }, () => `To samo słowo dwa razy, a tokeny inne: ${L.wp.map(t => cz(wid(t))).join(', ')}. Pierwszy „kotek” nie ma spacji przed sobą, więc nie pasuje do tokenu „␣kotek”. Dla modelu to dwie różne rzeczy, dopóki nie nauczy się, że znaczą to samo.`],
    ['Pierwszy obrót', s => { s.r = 0; }, () => `Najczęstsza para to ${par(L.para)}, ${L.ile} razy. Każde słowo o kotach ją ma, a do tego kończy nią „mleko”.`],
    ['Obrót z gotowymi kawałkami', s => { s.r = 4; }, () => `Tu skleja się ${par(L.para)}. Lewy kawałek sam powstał wcześniej ze sklejeń. Tak rosną coraz dłuższe tokeny.`],
    ['Ostatni obrót', s => { s.r = ILE - 1; }, () => `Najczęstsza para stoi w tekście już tylko ${ile_(L.ile, 'raz', 'razy', 'razy')}. Tekst skrócił się z ${TEKST.length} do ${L.po.length} tokenów.`],
  ],
  stanyTestu: [{ r: 3, wpis: 'żółw 🙂 kot' }, { r: 7, wpis: '' }, { r: ILE - 1, wpis: 'kotki i koty' }],
};
Object.assign(CZ.opisy, dym({ jedenM: ['stała', '1', 'Prosimy tylko o jedną, najczęstszą.'], pierwszyM: ['stała', '0', 'Pierwszy, tu jedyny element listy: para razem ze swoim licznikiem.'], samaP: ['stała', '0', 'Sama para, bez licznika.'] }));
start();

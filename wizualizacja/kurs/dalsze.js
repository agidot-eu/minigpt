// Wspólne dla części 15-19: kod Pythona z dymkami dodawanymi automatycznie, tabele, wykresy, równania i sekcje pod pulpitem.
// Wczytuje się między silnik.js a plikiem części. Części 5-14 tego pliku nie używają.
const klon = v => structuredClone(v), pc = (v, n = 1) => `${fx(v * 100, n)}%`, cz = s => `„${s}”`, wid = s => s.replace(/ /g, '␣').replace(/\n/g, '↵');
const ile_ = (n, a, b, c) => `${n} ${n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c}`;      // 1 token, 2 tokeny, 5 tokenów

// ---------- kod: każdy znak dostaje dymek o nazwie z tabeli; nad = wyjątki w tej linii ----------
const RE_PY = /(#.*$)|("(?:[^"\\]|\\.)*")|(\d+(?:\.\d+)?(?:e-?\d+)?)|([A-Za-z_]\w*)|(\*\*|==|\+=|-=|[^\s\w])|(\s+)/gu;
const ZNAKI = { '=': 'rowna', '@': 'malpa', '(': 'nawias', ')': 'nawias', '[': 'indeks', ']': 'indeks', ',': 'przecinek', '.': 'kropka', ':': 'dwukropek', '+': 'plus', '-': 'minus', '*': 'razy', '/': 'dziel', '**': 'potega', '==': 'rowne', '+=': 'plusR', '-=': 'minusR', '<': 'mniejsze', '>': 'wieksze' };
const kluczN = t => 'n' + t.replace(/\W/g, '_');
function py(linia, nad = {}) {
  const ile = {};
  return linia.replace(RE_PY, (t, kom, nap, li, id, znak, sp) => {
    if (sp) return t; if (kom) return `<span class="kom2">${esc(t)}</span>`;
    ile[t] = (ile[t] ?? 0) + 1; const k = nad[`${t}#${ile[t]}`] ?? nad[t] ?? (nap ? 'napis' : li ? kluczN(t) : id ? id : ZNAKI[t] ?? 'znak');
    return `{${k}|${t}}`;
  });
}
const pyBlok = (linie, nad = {}) => linie.map(l => (Array.isArray(l) ? py(l[0], { ...nad, ...l[1] }) : py(l, nad)));
const liniePy = l => l.map(([id, t, ksz, nad], i) => [i + 1, t ? `<b data-k="${id}">${typeof t === 'function' ? t() : py(t, nad)}</b>` : '', ksz ? (ksz === '-' ? h('skal', '[ ]') : kszH(ksz)) : '', id]);
// tensor wpisany w kodzie: każda liczba ma dymek @n:wiersz,kolumna
const listaPy = (n, M) => (Array.isArray(M[0]) ? `{listaW|[}${M.map((r, i) => `{listaW|[}${r.map((v, j) => `{@${n}:${i},${j}|${kod(v)}}`).join('{przecinek|,} ')}{listaW|]}`).join('{przecinek|,} ')}{listaW|]}` : `{listaW|[}${M.map((v, i) => `{@${n}:${i}|${Number.isInteger(v) && n === 'tekst' ? v : kod(v)}}`).join('{przecinek|,} ')}{listaW|]}`);
const wpisz = (n, M, k = n) => () => `{${k}|${n}} {rowna|=} {torch}{kropka|.}{tensor}{nawias|(}${listaPy(k, M())}{nawias|)}`;
const dym = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'function' ? v : () => [v[0], v[1], v.slice(2)]]));
const wym = o => Object.fromEntries(Object.entries(o).map(([k, [co, ...d]]) => [k, { co, d: d.map(([n, t]) => [n, [t]]) }]));
const opisK = opis;
opis = function (klucz) {                                      // kształty z trzema i więcej wymiarami
  if (klucz.startsWith('@ks:')) { const n = klucz.slice(4), o = CZ.wymiary[n], d = o.d.map(x => x[0]); if (d.length > 2) return ['kształt tensora', `[${d.join(', ')}]`, [`${o.co} ${d.length === 3 ? 'Trzy' : 'Cztery'} wymiary, po kolei: ${d.map((v, i) => `{@d:${n},${i}|${v}}`).join(', ')}. Razem ${d.join(' × ')} = ${d.reduce((a, b) => a * b, 1)} liczb.`]]; }
  return opisK(klucz);
};

// ---------- rysunki ----------
// tabela liczb; kl(r, c): dymek pola, on(r, c): mocna ramka, wr/kn: podpisy wierszy i kolumn jako [dymek, napis]
function mac({ n, M, x, y, kw = KW, kh = KH, cyfr = 2, kl = (r, c) => `@${n}:${r},${c}`, on, wr, kn, napis, jest = () => true }) {
  const mx = Math.max(1e-9, ...M.flat().filter(Number.isFinite).map(Math.abs)); let t = '', ram = '';
  M.forEach((wi, r) => wi.forEach((v, c) => {
    const X = x + c * kw, Y = y + r * kh; if (!jest(r, c)) { t += `<rect x="${X}" y="${Y}" width="${kw}" height="${kh}" class="pusta"/>`; return; }
    const moc = Number.isFinite(v) ? Math.round(Math.sqrt(Math.abs(v) / mx) * 46) : 0;
    t += w(kl(r, c), `<rect x="${X}" y="${Y}" width="${kw}" height="${kh}" class="kom" style="fill:color-mix(in srgb, var(${v < 0 ? '--neg' : '--pos'}) ${moc}%, var(--bg))"/>` + (cyfr === null ? '' : txt(X + kw / 2, Y + kh / 2 + 5, napis ? napis(v, r, c) : v === -Infinity ? '−∞' : fx(v, cyfr), 'cyf')));
    if (on?.(r, c)) ram += `<rect x="${X}" y="${Y}" width="${kw}" height="${kh}" class="ramkaT"/>`;
  }));
  if (wr) wr.forEach(([k, s], r) => { t += w(k, txt(x - 8, y + (r + .5) * kh + 5, s, 'os', 'text-anchor="end"')); });
  if (kn) kn.forEach(([k, s], c) => { t += w(k, txt(x + (c + .5) * kw, y - 8, s, 'os', 'text-anchor="middle"')); });
  return t + ram;
}
const pasm = (x, y, sz, kh = KH) => `<rect id="pasmo" data-y="${y}" x="${x - 3}" width="${sz + 6}" height="${kh}"/>`;
// macierz razy macierz: druga leży nad wynikiem, pole wyniku na przecięciu wiersza i kolumny
function mnoz({ l, g, w: wy, wr, x = 96, kw = 58, od = 80, dop = '' }) {
  const K = l.M[0].length, R = l.M.length, G = g.M.length, C = g.M[0].length, Yg = 34, Y = Yg + G * KH + 40, Xw = x + K * kw + od;
  return svg(Math.max(560, Xw + C * kw + 20), Y + R * KH + 12, tyt(Xw - 10, Yg + 22, g.n, g.nap, 'text-anchor="end"') + mac({ ...g, x: Xw, y: Yg, kw }) + tyt(x, Y - 10, l.n, l.nap) + mac({ ...l, x, y: Y, kw, wr }) + tyt(Xw, Y - 10, wy.n, wy.nap) + mac({ ...wy, x: Xw, y: Y, kw }) + pasm(x, Y, Xw + C * kw - x) + owal(x + K * kw + (od - 40) / 2, Y + R * KH / 2, 40, '@', 'malpa', 'akt') + dop, 'Mnożenie macierzy');
}
const slupki = (r, { x = 130, sz = 330, kh = 28, max, opisR = 'Słupki' } = {}) => {      // r: [dymek, napis, wartość, napis wartości, wyróżniony]
  const mx = max ?? Math.max(1e-9, ...r.map(v => v[2]));
  return svg(x + sz + 110, r.length * kh + 8, r.map(([k, n, v, nv, on], i) => w(k, txt(x - 8, 4 + (i + .5) * kh + 5, n, 'os', 'text-anchor="end"') + `<rect class="slupD ${on ? 'on' : ''}" x="${x}" y="${6 + i * kh}" width="${Math.max(1.5, v / mx * sz).toFixed(1)}" height="${kh - 6}"/>` + txt(x + Math.max(1.5, v / mx * sz) + 8, 4 + (i + .5) * kh + 5, nv ?? fx(v), 'os'))).join(''), opisR);
};
// wykres: serie {n: dymek, nap, x: [], y: [], kl: klasa}, z: pionowy znacznik
function wykres({ serie, z, W = 520, H = 230, osX = 'osX', osY = 'osY', nx = '', maxY, minY = 0, kx, ky, opisR = 'Wykres' }) {
  const L_ = 52, R_ = 12, G = 16, D = 40, X1 = Math.max(...serie.flatMap(s => s.x)), X0 = Math.min(...serie.flatMap(s => s.x)), mY = maxY ?? Math.max(...serie.flatMap(s => s.y)) * 1.05;
  const px = v => L_ + (v - X0) / (X1 - X0 || 1) * (W - L_ - R_), py_ = v => H - D - (Math.min(v, mY) - minY) / (mY - minY) * (H - D - G);
  const KX = kx ?? [0, .25, .5, .75, 1].map(q => X0 + q * (X1 - X0)), KY = ky ?? [0, .25, .5, .75, 1].map(q => minY + q * (mY - minY));
  let t = w(osY, KY.map(v => `<path class="siatka" d="M${L_} ${py_(v).toFixed(1)}H${W - R_}" opacity=".45"/>` + txt(L_ - 6, py_(v) + 4, fx(v, mY < 1 ? 2 : mY < 20 ? 1 : 0), 'osm', 'text-anchor="end"')).join('')) + w(osX, KX.map((v, i) => txt(px(v), H - D + 15, fx(v, 0), 'osm', `text-anchor="${i === KX.length - 1 ? 'end' : 'middle'}"`)).join('') + (nx ? txt((L_ + W) / 2, H - 6, nx, 'osm', 'text-anchor="middle"') : ''));
  if (z !== undefined) t += `<path class="znacz" style="stroke-width:1.5" d="M${px(z).toFixed(1)} ${G}V${H - D}"/>`;
  for (const s of serie) { const d = 'M' + s.x.map((v, i) => `${px(v).toFixed(1)} ${py_(s.y[i]).toFixed(1)}`).join('L'); t += w(s.n, `<path class="traf" fill="none" d="${d}"/><path class="${s.kl ?? 'seria0'}" d="${d}"/>`); }
  return svg(W, H, t, opisR);
}
const legenda = s => `<p class="legenda">${s.map(([k, kl, n]) => `<span><svg viewBox="0 0 26 10" aria-hidden="true" class="kresL"><path class="${kl}" d="M1 5H25"/></svg>${h(k, esc(n))}</span>`).join('')}</p>`;

// ---------- równania: 'klucz|q_m' daje literę z dymkiem; _ indeks dolny, ^ górny, wielka litera albo ! to wektor lub macierz ----------
const mAt = t => (/^[−\d,½]+$/.test(t) ? mn(t) : /^[a-ząćęłńóśźż]+\d?$/i.test(t) || /^[α-ωΘ]$/.test(t) ? (/^[A-Z]/.test(t) ? mWek(t) : `<mi${t.length > 1 ? ' mathvariant="normal"' : ''}>${t}</mi>`) : t[0] === '!' ? mWek(t.slice(1)) : mo(t));
const mCz = t => { const m = t.match(/^([^_^]+)(?:_([^^]+))?(?:\^(.+))?$/); if (!m) return mo(t); const [, a, d, g] = m, r = v => `<mrow>${v.split('.').map(mAt).join('')}</mrow>`; return d && g ? `<msubsup>${r(a)}${r(d)}${r(g)}</msubsup>` : d ? `<msub>${r(a)}${r(d)}</msub>` : g ? `<msup>${r(a)}${r(g)}</msup>` : mAt(a); };
const eq = t => t.split(' ').filter(Boolean).map(q => { const i = q.indexOf('|'); return i < 0 ? q : mw(q.slice(0, i), mCz(q.slice(i + 1))); }).join('');
const ulamek = (a, b) => `<mfrac><mrow>${eq(a)}</mrow><mrow>${eq(b)}</mrow></mfrac>`;
const pierw = a => `<msqrt>${eq(a)}</msqrt>`;

// ---------- sekcje pod pulpitem ----------
const tabela = (nag, w_, kl = '') => `<div class="przewin"><table class="${kl}"><tr>${nag.map(n => `<th>${n}</th>`).join('')}</tr>${w_.map(r => `<tr>${r.map(c => (Array.isArray(c) ? `<td class="k">${zn(c[0])}</td>` : `<td>${zn(c)}</td>`)).join('')}</tr>`).join('')}</table></div>`;
const zapisyH = z => '<h2>Inne zapisy tego samego</h2>' + z.map(([t, o, wi]) => `<h3>${esc(t)}</h3><p class="tekst">${zn(o)}</p>${wi.map(([kod_, nad, op]) => `<div class="para"><div class="kod2">${pyBlok(kod_, nad).map(zn).join('\n')}</div><p class="tekst">${zn(op)}</p></div>`).join('')}`).join('');
const wzoryH = (wstep, r) => `<h2>Zapis matematyczny</h2><p class="tekst">${zn(wstep)}</p><div class="przewin"><table class="wzory"><tr><th>Równanie</th><th>Kod</th><th>Teraz na stronie</th></tr>${r.map(([m, k, t]) => `<tr><td>${math(m, 1)}</td><td class="k">${zn(Array.isArray(k) ? py(k[0], k[1]) : py(k))}</td><td>${zn(t)}</td></tr>`).join('')}</table></div>`;
const wst = (id, html) => { const e = $('#' + id); if (e && e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; } };       // nie rusza strony, gdy nic się nie zmieniło
const przyciski = (id, napis, lista, ktory, ustaw) => { const e = $('#' + id); if (!e.podp) { e.podp = true; e.addEventListener('click', q => { const b = q.target.closest('button'); if (b) { e.ustaw(+b.dataset.i); odswiez(); } }); } e.ustaw = ustaw; wst(id, `${napis ? `<span>${esc(napis)}</span>` : ''}${lista.map((n, i) => `<button type="button" class="jasny" data-i="${i}" aria-pressed="${i === ktory}">${esc(n)}</button>`).join('')}`); };
function suwak(id, klucz, napis, a, b, krok, czytaj, pisz, format = v => fx(v)) {      // jeden suwak z odczytem; odświeża się razem ze stroną
  const e = $('#' + id); e.classList.add('los', 'suwaki'); e.style.display = 'block'; e.innerHTML = `${h(klucz, esc(napis))} <output></output><input type="range" min="${a}" max="${b}" step="${krok}" aria-label="${esc(napis)}">`;
  const p = e.querySelector('input'); p.addEventListener('input', () => { pisz(+p.value); odswiez(); }); e.odswiez = () => { p.value = czytaj(); e.querySelector('output').textContent = format(czytaj()); };
}
function podepnijProby() {
  const e = $('#proby'); e.innerHTML = CZ.proby.map((q, i) => `<button type="button" class="jasny" data-i="${i}">${esc(q[0])}</button>`).join('');
  e.addEventListener('click', z => { const b = z.target.closest('button'); if (!b) return; const q = CZ.proby[b.dataset.i], k = S.k; Object.assign(S, klon(CZ.start)); q[1](S); S.k = k; odswiez(); $('#proba').innerHTML = zn(q[2]()); });
}
const oknoKodu = () => {                                       // kod przewija się tylko we własnym oknie
  const K = $('#kod'), a = K.querySelector('.akt'); if (!a || KR.l === CZ.przew) return; CZ.przew = KR.l; const y = a.offsetTop - K.offsetTop;
  if (y < K.scrollTop + 40 || y > K.scrollTop + K.clientHeight - 80) K.scrollTop = y - Math.max(40, K.clientHeight / 3);
};

// ---------- pojęcia ----------
const POJ = dym({
  przecinek: ['składnia Pythona', ',', 'Oddziela kolejne elementy.'], dwukropek: ['składnia Pythona', ':', 'Na końcu linii: niżej stoją wcięte linie, które do niej należą. W nawiasie kwadratowym: zakres, od do. Sam dwukropek znaczy „wszystko z tego wymiaru”.'],
  indeks: ['nawias kwadratowy', '[ ]', 'Za nazwą: weź element albo wiersz o tym numerze. Sam: lista. {strona0|Liczymy od zera}.'], nawias: ['nawias', '( )', 'Za nazwą funkcji: uruchamia ją i podaje to, co w środku. W rachunku: najpierw policz środek.'],
  plus: ['działanie', '+', 'Dodawanie. Dla tensorów pole po polu, dla napisów i list: sklejenie.'], minus: ['działanie', '−', 'Odejmowanie, a przed liczbą znak minus. Dla tensorów pole po polu.'], razy: ['działanie', '*', 'Mnożenie pole po polu, bez dodawania. Jedna liczba mnoży każde pole.'], dziel: ['działanie', '/', 'Dzielenie, dla tensorów każde pole osobno.'], potega: ['działanie', '**', 'Potęga. ** 2 to kwadrat, a ** 0.5 to pierwiastek.'],
  rowne: ['porównanie', '==', 'Pyta, czy obie strony są takie same. Odpowiedź to prawda albo fałsz. Jeden znak = robi co innego: nadaje nazwę.'], mniejsze: ['porównanie', '<', 'Pyta, czy lewa strona jest mniejsza.'], wieksze: ['porównanie', '>', 'Pyta, czy lewa strona jest większa.'], plusR: ['dodanie w miejscu', '+=', 'Dodaj do tego, co już tam jest, i zapisz pod tą samą nazwą.'], minusR: ['odjęcie w miejscu', '-=', 'Odejmij od tego, co już tam jest, i zapisz pod tą samą nazwą.'],
  malpa: ['działanie', '@', 'Mnożenie macierzy: każdy wiersz lewej spotyka się z każdą kolumną prawej, pary mnożą się i dodają.', 'Gdy tensory mają więcej wymiarów, mnożą się dwa ostatnie, a reszta mówi, ile takich mnożeń zrobić.'],
  skal: ['kształt tensora', '[ ]', 'Puste nawiasy: brak wymiarów, czyli {skalar|jedna liczba}.'],
  for: ['pętla', 'for', 'Powtarza to samo dla każdego elementu z listy. Na początku linii powtarza wcięte linie pod spodem, a w nawiasie to, co stoi przed słowem for.'], in: ['pętla', 'in', 'Skąd brać kolejne elementy.'], while: ['pętla', 'while', 'Powtarza wcięte linie tak długo, jak długo warunek jest prawdą.'], if: ['warunek', 'if', 'Wcięte linie wykonają się tylko wtedy, gdy warunek jest prawdą.'], else: ['warunek', 'else', 'Te linie wykonają się wtedy, gdy warunek z if był fałszem.'], break: ['instrukcja', 'break', 'Kończy pętlę od razu.'], def: ['definicja funkcji', 'def', 'Zapisuje kilka linii pod nazwą. Nic się jeszcze nie liczy, dopiero gdy ktoś tę nazwę zawoła.'], return: ['instrukcja', 'return', 'Oddaje wynik funkcji.'], with: ['instrukcja', 'with', 'Wcięte linie działają w podanym trybie, a po nich tryb się wyłącza.'], from: ['instrukcja', 'from', 'Skąd wziąć to, co stoi za słowem import.'],
  len: ['funkcja', 'len', 'Ile elementów ma lista albo ile wierszy ma tensor.'], range: ['funkcja', 'range', 'Kolejne liczby całkowite od zera. Podana liczba już się w nich nie mieści.'], print: ['funkcja', 'print', 'Wypisuje na ekran.'], append: ['metoda listy', '.append', 'Dopisuje jeden element na końcu listy.'], int: ['funkcja', 'int', 'Zamienia na zwykłą liczbę całkowitą.'], join: ['metoda napisu', '.join', 'Skleja kawałki w jeden napis i wstawia między nie to, co stoi przed kropką.'], index: ['metoda listy', '.index', 'Szuka elementu na liście i oddaje jego numer.'], split: ['metoda napisu', '.split', 'Tnie napis tam, gdzie są spacje.'],
  softmax: ['funkcja', 'softmax', 'Zamienia oceny na udziały: e do potęgi każdej oceny, podzielone przez sumę. Wychodzą liczby dodatnie, które razem dają 1.'], dim: ['parametr funkcji', 'dim', 'Wymiar, wzdłuż którego funkcja ma liczyć.'], arange: ['funkcja', 'torch.arange', 'Wektor kolejnych liczb: 0, 1, 2 i tak dalej.'], cos: ['funkcja', 'torch.cos', 'Cosinus każdej liczby. Dla kąta mówi, ile strzałka o długości 1 sięga w prawo.'], sin: ['funkcja', 'torch.sin', 'Sinus każdej liczby. Dla kąta mówi, ile strzałka o długości 1 sięga w górę.'], stack: ['funkcja', 'torch.stack', 'Układa tensory obok siebie w nowym wymiarze.'], tril: ['funkcja', 'torch.tril', 'Zostawia dolny trójkąt tabeli, a resztę zamienia na zera.'], ones: ['funkcja', 'torch.ones', 'Tensor z samymi jedynkami.'], zeros: ['funkcja', 'torch.zeros', 'Tensor z samymi zerami.'], masked_fill: ['metoda tensora', '.masked_fill', 'Wstawia podaną liczbę tam, gdzie warunek jest prawdą.'], float: ['funkcja', 'float', 'Zamienia napis na liczbę. float("-inf") to minus nieskończoność.'], multinomial: ['funkcja', 'torch.multinomial', 'Losuje numer z podanymi prawdopodobieństwami.'], mT: ['obrót macierzy', '.mT', 'Zamienia wiersze z kolumnami, czyli dwa ostatnie wymiary. Reszta zostaje na miejscu.'], T: ['obrót macierzy', '.T', 'Zamienia wiersze z kolumnami.'], sum: ['metoda tensora', '.sum', 'Dodaje liczby.'], mean: ['metoda tensora', '.mean', 'Średnia liczb.'], log: ['metoda tensora', '.log', 'Logarytm naturalny. Dla 1 daje 0, a im bliżej zera, tym bardziej ujemny.'], reshape: ['metoda tensora', '.reshape', 'Te same liczby w tej samej kolejności, tylko w innym kształcie. −1 znaczy „policz sam, ile”.'], transpose: ['metoda tensora', '.transpose', 'Zamienia miejscami dwa podane wymiary.'], flatten: ['metoda tensora', '.flatten', 'Zlewa wymiary od podanego do ostatniego w jeden.'], randn: ['funkcja', 'torch.randn', 'Przypadkowe liczby, najczęściej bliskie zera.'], manual_seed: ['funkcja', 'torch.manual_seed', 'Ustawia początek losowania. Dzięki temu za każdym razem wychodzą te same „przypadkowe” liczby.'], pow: ['metoda tensora', '.pow', 'Podnosi każdą liczbę do potęgi.'],
  listaW: ['lista', '[ ]', 'Lista liczb. Nawiasy w nawiasach to kolejne wiersze macierzy.'], rowna: ['przypisanie', '=', 'Najpierw liczy się prawa strona, a potem wynik dostaje nazwę z lewej. W nawiasie funkcji ustawia parametr.'], relu: ['funkcja', 'relu', 'Liczbę dodatnią oddaje bez zmian, a zamiast ujemnej daje 0.'],
  napis: ['napis', '" "', 'Tekst w cudzysłowie.'], None: ['składnia PyTorcha', 'None', 'W nawiasie kwadratowym dokłada w tym miejscu wymiar o długości 1.'], n0: ['stała', '0', 'Zero: pierwszy numer, pierwszy wymiar albo wartość na start.'], n1: ['stała', '1', 'Jeden: drugi numer, drugi wymiar albo „o jeden dalej”.'], n2: ['stała', '2', 'Dwa.'],
  strz: ['graf', 'strzałka', 'Wynik jednego działania wchodzi do następnego.'], osX: ['oś wykresu', 'oś pozioma', 'Rośnie w prawo.'], osY: ['oś wykresu', 'oś pionowa', 'Rośnie w górę.'],
  sumM: ['działanie', '∑', 'Dodaje to, co stoi dalej, dla każdej wartości indeksu.'], plusM: ['działanie', '+', 'Dodawanie.'], minusM: ['działanie', '−', 'Odejmowanie.'], razyM: ['działanie', '·', 'Mnożenie.'], strzN: ['przypisanie', '←', 'Policz prawą stronę i zapisz pod nazwą z lewej. W kodzie to zwykłe =.'], nawM: ['nawias', '( )', 'Najpierw to, co w środku.'], odotM: ['działanie', '⊙', 'Mnożenie pole po polu. W kodzie to zwykła gwiazdka.'], pierwM: ['działanie', '√', 'Pierwiastek.'],
});

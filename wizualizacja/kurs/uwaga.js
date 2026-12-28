// Część 9: udziały w macierzy A liczą się ze słów. Ostatnie słowo zadaje pytanie q, każde słowo ma klucz k, a softmax z ocen q · k daje udziały.
// Zapis 0: jedno pytanie, ostatniego słowa. Zapis 1: wszystkie słowa pytają naraz, z maską. Liczby pochodzą z nauki pokazanej niżej (TOR), zaokrąglone do jednego miejsca.
// E0, WQ0, WK0 to torch.randn(7, 2), torch.randn(2, 2), torch.randn(2, 2) po torch.manual_seed(51).
ZP = 8; KRESKI = [-6, -4, -2, 2, 4, 6];
const RUND = 2000, CO = 10, KROK = 0.05, ZIARNO = 51, OBR = 10;
const E0 = [[1.0419306, -0.7777227], [2.1168783, 1.268342], [0.6799989, 0.3107502], [1.0883037, -0.7050769], [-0.0377688, 0.1008095], [1.793763, 0.6490248], [-1.4235071, -0.3169837]];
const WQ0 = [[0.6266764, 1.523164], [-0.7397786, -0.7577586]], WK0 = [[0.3296172, 1.0300636], [-1.0104129, 0.0036648]];
const ZDN = ZDANIA.map(z => z.split(' ').map(s => SL.indexOf(s)));
const PRZYK = ZDN.flatMap(z => z.map((c, i) => [[0, ...z.slice(0, i)], c]));                 // przykłady do nauki: cały początek zdania i to, co stoi dalej
const razW = (W, v) => W.map(r => r[0] * v[0] + r[1] * v[1]), il = (u, v) => u.reduce((s, a, i) => s + a * v[i], 0), softU = z => { const m = Math.max(...z); return soft(z.map(v => v - m)); };
const uwaga = (M, t) => { const e = t.map(i => M.E[i]), q = razW(M.Wq, e.at(-1)), K = e.map(v => razW(M.Wk, v)), o = K.map(k => il(k, q)), a = softU(o), x = [0, 1].map(k => a.reduce((s, v, i) => s + v * e[i][k], 0)), p = softU(razW(M.W, x).map((v, j) => v + M.b[j])); return { e, q, K, o, a, x, p }; };
const pS = (M, t) => uwaga(M, t).p, ocenyS = (x, W, b) => W.map((r, j) => r[0] * x[0] + r[1] * x[1] + b[j]);
const poprawkaS = (M, t, cel) => {                                                           // gradient policzony ręcznie, w tej samej kolejności co w kodzie na stronie
  const u = uwaga(M, t), { e, q, K, a, x, p } = u, kol2 = f => [0, 1].map(f), dz = p.map((v, j) => v - (j === cel)), dx = kol2(k => dz.reduce((s, v, j) => s + v * M.W[j][k], 0)), da = e.map(v => il(v, dx)), sr = il(a, da), dO = a.map((v, i) => v * (da[i] - sr)), dq = kol2(k => dO.reduce((s, v, i) => s + v * K[i][k], 0));
  const qk = kol2(k => q[0] * M.Wk[0][k] + q[1] * M.Wk[1][k]), qq = kol2(k => dq[0] * M.Wq[0][k] + dq[1] * M.Wq[1][k]), doe = kol2(k => dO.reduce((s, v, i) => s + v * e[i][k], 0));
  return { ...u, dz, dx, da, sr, dO, dq, qk, qq, doe, de: e.map((_, i) => kol2(k => a[i] * dx[k] + dO[i] * qk[k] + (i === t.length - 1 ? qq[k] : 0))), dWq: dq.map(v => e.at(-1).map(w_ => v * w_)), dWk: q.map(v => doe.map(w_ => v * w_)) };
};
const bladS = M => PRZYK.reduce((s, [t, c]) => s - Math.log(pS(M, t)[c]), 0) / PRZYK.length;
const szansaS = f => ZDN.reduce((a, z) => a + z.reduce((q, c, i) => q * f([0, ...z.slice(0, i)])[c], 1), 0);
const NAJS = PRZYK.reduce((s, [t, c]) => { const w_ = PRZYK.filter(q => q[0] + '' === t + ''); return s - Math.log(w_.filter(q => q[1] === c).length / w_.length); }, 0) / PRZYK.length;      // najmniejszy możliwy błąd
const TOR = (() => {                                                                         // stan co 10 rund: TOR[r / CO]
  const M = { E: structuredClone(E0), Wq: structuredClone(WQ0), Wk: structuredClone(WK0), W: SL.map(() => [0, 0]), b: SL.map(() => 0) }, o = [], stan = () => o.push({ ...structuredClone(M), blad: bladS(M), sz: szansaS(t => pS(M, t)) }); stan();
  const minus = (W, d) => d.forEach((r, i) => r.forEach((v, k) => { W[i][k] -= KROK * v; }));
  for (let r = 1; r <= RUND; r++) {
    for (const [t, cel] of PRZYK) { const u = poprawkaS(M, t, cel); minus(M.W, u.dz.map(v => u.x.map(y => v * y))); u.dz.forEach((v, j) => { M.b[j] -= KROK * v; }); minus(M.Wq, u.dWq); minus(M.Wk, u.dWk); M.E = M.E.map(v => [...v]); t.forEach((i, n) => { M.E[i][0] -= KROK * u.de[n][0]; M.E[i][1] -= KROK * u.de[n][1]; }); }
    if (r % CO === 0) stan();
  }
  return o;
})();
const jedno = v => (Array.isArray(v) ? v.map(jedno) : zao(v, 1)), poR = r => TOR[r / CO], WAGI = Object.fromEntries(['E', 'Wq', 'Wk', 'W', 'b'].map(k => [k, jedno(poR(RUND)[k])]));
const SREDNIA = {      // nauczony program z części 8 (kod/srednia.py)
  E: [[-0.9, -1.5], [-3.5, 0.7], [5.7, 1.2], [5.1, -4.2], [-3.0, 5.3], [6.4, -6.1], [1.8, 1.0]],
  W: [[9.1, -5.5], [-2.2, -4.8], [-4.6, 3.8], [3.2, 0.0], [-2.2, -4.9], [4.6, 7.3], [-7.9, 4.1]],
  b: [-1.2, -0.8, 3.0, 5.7, -0.8, -2.2, -3.8],
};
const pSrednia = t => { const x = [0, 1].map(k => t.reduce((s, i) => s + SREDNIA.E[i][k], 0) / t.length); return softU(razW(SREDNIA.W, x).map((v, j) => v + SREDNIA.b[j])); };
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
    const t = s.tekst, T = t.length, u = uwaga(s, t), l = { E: s.E, Wq: s.Wq, Wk: s.Wk, W: s.W, b: s.b, T: [T], krok: [T - 1], los: [s.los], tekst: t, token: [t.at(-1)], ...u, el: u.e.at(-1) }, tr = M => M[0].map((_, k) => M.map(r => r[k]));
    l.ea = l.o.map(Math.exp); l.sa = [l.ea.reduce((a, b) => a + b, 0)]; l.u = l.e.map((r, i) => r.map(v => v * l.a[i]));
    l.m = razW(s.W, l.x); l.z = l.m.map((v, j) => v + s.b[j]); l.ex = l.z.map(Math.exp); l.suma = [l.ex.reduce((a, b) => a + b, 0)];
    l.WqT = tr(s.Wq); l.WkT = tr(s.Wk); l.WT = tr(s.W); l.KT = tr(l.K); l.Q = l.e.map(v => razW(s.Wq, v)); l.O = l.Q.map(q => l.K.map(k => il(q, k))); l.M = t.map((_, i) => t.map((_, j) => +(j <= i))); l.Om = l.O.map((r, i) => r.map((v, j) => (j <= i ? v : null)));
    l.A = l.O.map((r, i) => { const a = softU(r.slice(0, i + 1)); return r.map((_, j) => a[j] ?? 0); }); l.A8 = l.M.map((r, i) => r.map(v => v / (i + 1))); l.X = l.A.map(r => [0, 1].map(k => r.reduce((a, v, j) => a + v * l.e[j][k], 0))); l.Z = l.X.map(x => razW(s.W, x).map((v, j) => v + s.b[j]));
    l.Qs = SL.map((_, i) => razW(s.Wq, s.E[i])); l.Ks = SL.map((_, i) => razW(s.Wk, s.E[i])); l.OO = l.Qs.map(q => l.Ks.map(k => il(q, k)));
    const c = narast(l.p); l.nowy = [c.filter((v, j) => j < 6 && v < s.los).length]; l.po = [...t, l.nowy[0]]; l.szansa = [szansaS(q => pS(s, q))];
    return l;
  },
  get wymiary() {
    const T = S.tekst.length, c = (this.wymC ??= {}); if (c[T]) return c[T];
    const s7 = ['Siedem, bo tyle tokenów ma słownik. Po jednej liczbie na każdy token, który może być następny.'], dt = [`${T}, bo tyle tokenów ma teraz tekst. W następnym obrocie będzie ${T + 1}.`], dwie = ['Dwie liczby na token, jak w częściach 6, 7 i 8. To wybór człowieka.'], v = co => ({ co, d: [[7, s7]] }), nast = ['Siedem: po jednym na każdy token, który może być następny.'], dq = ['Dwie liczby w pytaniu i w kluczu. To też wybór człowieka, byle w obu tyle samo.'], ee = ['Dwie, bo embedding ma dwie liczby.'], pyta = ['Wiersze: kto pyta. Po jednym na każdy token.', ...dt], odp = ['Kolumny: kogo pyta. Po jednej na każdy token.', ...dt], tt = co => ({ co, d: [[T, pyta], [T, odp]] });
    return (c[T] = { E: { co: 'Tabela embeddingów.', d: [[7, ['Siedem wierszy: po jednym na każdy token słownika.']], [2, dwie]] }, e: { co: 'Embeddingi tekstu, jeden pod drugim.', d: [[T, dt], [2, dwie]] }, el: { co: 'Embedding ostatniego tokenu.', d: [[2, dwie]] },
      Wq: { co: 'Wagi pytania.', d: [[2, dq], [2, ee]] }, Wk: { co: 'Wagi klucza.', d: [[2, dq], [2, ee]] }, WqT: { co: 'Wagi pytania, obrócone.', d: [[2, ee], [2, dq]] }, WkT: { co: 'Wagi klucza, obrócone.', d: [[2, ee], [2, dq]] },
      q: { co: 'Pytanie ostatniego tokenu.', d: [[2, dq]] }, K: { co: 'Klucze tokenów, jeden pod drugim.', d: [[T, dt], [2, dq]] }, KT: { co: 'Klucze ustawione w kolumnach.', d: [[2, dq], [T, dt]] }, Q: { co: 'Pytania tokenów, jedno pod drugim.', d: [[T, dt], [2, dq]] },
      o: { co: 'Oceny tokenów z tekstu.', d: [[T, dt]] }, ea: { co: 'Potęgi ocen.', d: [[T, dt]] }, a: { co: 'Udziały tokenów.', d: [[T, dt]] }, a1: { co: 'Udziały ustawione w kolumnę.', d: [[T, dt], [1, ['Jedna kolumna.']]] }, eT: { co: 'Embeddingi tekstu w kolumnach.', d: [[2, dwie], [T, dt]] }, O: tt('Oceny: każdy token pyta każdy.'), M: tt('Maska.'), Om: tt('Oceny po nałożeniu maski.'), A: tt('Udziały policzone ze słów.'), A8: tt('Równe udziały z części 8.'),
      W: { co: 'Wagi warstwy.', d: [[7, nast], [2, ['Dwie, bo x ma zawsze dwie liczby.']]] }, WT: { co: 'Wagi z zamienionymi wierszami i kolumnami.', d: [[2, ['Dwa wiersze, bo x ma dwie liczby.']], [7, nast]] }, X: { co: 'Średnia ważona po każdym słowie.', d: [[T, dt], [2, dwie]] }, Z: { co: 'Oceny następnych tokenów po każdym słowie.', d: [[T, dt], [7, nast]] },
      b: v('Przesunięcia.'), x: { co: 'Średnia ważona embeddingów tekstu.', d: [[2, ['Dwie liczby, tyle samo co jeden embedding, przy każdej długości tekstu.']]] }, m: v('Wynik mnożenia.'), z: v('Oceny następnych tokenów.'), ex: v('Potęgi ocen.'), p: v('Prawdopodobieństwa następnych tokenów.') });
  },
  kod() {
    const T = '{torch}{kropka|.}', l = []; let nr = 0;
    const d = (k = '', n, id) => l.push([++nr, k, n ? kszH(n) : '', id]);
    const mac = (n, M) => { const sz = M[0].map((_, j) => Math.max(...M.map(r => kod(r[j]).length))), kon = M.length - 1; M.forEach((r, i) => d(`${i ? ' '.repeat(n.length + 17) : `{${n}} {rowna|=} ${T}{tensor}{nawias|(}{lista2|[}`}{lista2|[}${r.map((a, j) => ' '.repeat(sz[j] - kod(a).length) + `{@${n}:${i},${j}|${kod(a)}}`).join(', ')}{lista2|]}${i === kon ? '{lista2|]}{nawias|)}' : ','}${kon === 6 ? `  <span class="kom2">{@sl:${i}|# ${SL[i]}}</span>` : ''}`, i ? '' : n, n)); };
    const smax = (co, k) => `${T}{softmax}{nawias|(}${co}, {dim}{rownaP|=}${k}{nawias|)}`;
    d('{import|import} {torch}'); d();
    d(`{slownik} {rowna|=} {listaS|[}${SL.map((s, i) => `{@sl:${i}|"${s}"}`).join(', ')}{listaS|]}`, '', 'slownik'); d();
    mac('E', S.E); d(); mac('Wq', S.Wq); mac('Wk', S.Wk); d(); mac('W', S.W);
    d(`{b} {rowna|=} ${T}{tensor}{nawias|(}{lista|[}${S.b.map((a, i) => `{@b:${i}|${kod(a)}}`).join(', ')}{lista|]}{nawias|)}`, 'b', 'b'); d();
    d('{tekst} {rowna|=} {listaT|[}{zeroT|0}{listaT|]}', '', 'tekst'); d();
    d(`{pFor|for} {krok} {pFor|in} {range}{nawias|(}{s10|${OBR}}{nawias|)}{pFor|:}`, '', 'petla');
    d('    {e} {rowna|=} {E}{wierszeT|[}{tekst}{wierszeT|]}', 'e', 'e');
    if (S.wer) {
      d('    {Q} {rowna|=} {e} {malpaM|@} {Wq}{transp|.T}', 'Q', 'Q');
      d('    {K} {rowna|=} {e} {malpaM|@} {Wk}{transp|.T}', 'K', 'K');
      d('    {O} {rowna|=} {Q} {malpaO|@} {K}{transp|.T}', 'O', 'O');
      d(`    {maska} {rowna|=} ${T}{tril}{nawias|(}${T}{ones}{nawias|(}{len}{nawias|(}{tekst}{nawias|)}, {len}{nawias|(}{tekst}{nawias|)}{nawias|)}{nawias|)}`, 'M', 'maska');
      d('    {O} {rowna|=} {O}{fill|.masked_fill}{nawias|(}{maska} {rowneM|==} {zeroM|0}, {float}{nawias|(}{minf|"-inf"}{nawias|)}{nawias|)}', 'Om', 'O2');
      d(`    {A} {rowna|=} ${smax('{O}', '{dim1|1}')}`, 'A', 'A');
      d('    {X} {rowna|=} {A} {malpaA|@} {e}', 'X', 'X');
      d('    {Z} {rowna|=} {X} {malpaX|@} {W}{transp|.T} {plusZ|+} {b}', 'Z', 'Z');
      d(`    {p} {rowna|=} ${smax('{Z}{ostatniW|[-1]}', '{dim0|0}')}`, 'p', 'p');
    } else {
      d('    {q} {rowna|=} {Wq} {malpaq|@} {e}{ostatniE|[-1]}', 'q', 'q');
      d('    {K} {rowna|=} {e} {malpaM|@} {Wk}{transp|.T}', 'K', 'K');
      d('    {o} {rowna|=} {K} {malpao|@} {q}', 'o', 'o');
      d(`    {a} {rowna|=} ${smax('{o}', '{dim0|0}')}`, 'a', 'a');
      d('    {x} {rowna|=} {a} {malpaa|@} {e}', 'x', 'x');
      d('    {z} {rowna|=} {W} {malpa|@} {x} {plus|+} {b}', 'z', 'z');
      d(`    {p} {rowna|=} ${smax('{z}', '{dim0|0}')}`, 'p', 'p');
    }
    d(`    {nowy} {rowna|=} {int}{nawias|(}${T}{multi|multinomial}{nawias|(}{p}, {jedenL|1}{nawias|)}{nawias|)}`, '', 'nowy');
    d('    {tekst}{append|.append}{nawias|(}{nowy}{nawias|)}', '', 'dodaj');
    d('    {jesli|if} {nowy} {rowne|==} {zeroK|0}{jesli|:}', '', 'stop'); d('        {break}', '', 'stop'); d();
    d('{print}{nawias|(}{spacja|" "}{join|.join}{nawias|(}{slownik}{indeks|[}{tPetli|t}{indeks|]} {pForG|for} {tPetli|t} {pForG|in} {tekst}{wycinek|[}{od1|1}{wycinek|:]}{nawias|)}{nawias|)}', '', 'druk');
    return l;
  },
  warstwaLinii: l => (l === 'z' ? 1 : l),
  sledzone(n) { return ({ slownik: ['sl'], Wq: ['Wq'], Wk: ['Wk'], W: ['W'], b: ['b'], e: ['e'], q: ['Wq', 'q'], K: ['e', 'K'], o: ['K', 'o'], a: ['o', 'ea', 'a'], x: ['a', 'e', 'u'], z: ['W', 'm', 'b', 'z'], p: ['z', 'ex', 'p'], nowy: ['p'], Q: ['e', 'Q'], O: ['Q', 'O'], maska: ['M'], O2: ['Om'], A: ['A'], X: ['A', 'X'], Z: ['X', 'Z'] }[KR.l] ?? []).includes(n); },
  liniaS: () => (['e', 'K', 'o', 'a', 'x'].includes(KR.l) ? 's' : ['Q', 'O', 'maska', 'O2', 'A', 'X', 'Z'].includes(KR.l) ? 'm' : ['q', 'Wq', 'Wk'].includes(KR.l) ? 'q' : ''),      // co znaczy śledzony wiersz: słowo tekstu, pytające słowo, wiersz wag

  get kroki() { return S.wer ? this.krokiA : this.krokiS; },
  poczatekK: () => [
    { t: () => (S.wer ? 'Wszystkie słowa pytają naraz' : 'Słowa same ustalają udziały'), h: () => (S.wer ? 'Ten program daje dokładnie te same prawdopodobieństwa co zapis z jednym pytaniem. Tu jednak pyta każde słowo, a nie tylko ostatnie, i wychodzi cała macierz {A}, jak w części 8. Trzy ostatnie rachunki, {X}, {Z} i {p}, są takie same jak tam. Zmieniło się tylko to, skąd bierze się {A}.' : `W części 8 każde słowo miało w średniej ten sam udział. Teraz ostatnie słowo zadaje {q|pytanie}, każde słowo ma swój {K|klucz}, a im lepiej klucz pasuje, tym większy {a|udział}. Po „kot bardzo lubi” słowo „lubi” szuka zwierzęcia i pomija „bardzo”. To jest {uwaga}.`) },
    { l: 'slownik', t: () => 'slownik: te same siedem tokenów', h: () => '{tok|Tokeny} i ich numery nie zmieniły się od części 5. Kropka zaczyna tekst i kończy zdanie.' },
    { l: 'E', t: () => 'E: dwie liczby na token', h: () => 'Tabela embeddingów, jak wcześniej. Teraz pracuje aż trzy razy: robi się z niej pytanie, klucze i sama średnia. {@pE:3|„mleko”} i {@pE:5|„kość”} zeszły się w jedno miejsce, bo po obu stoi zawsze kropka.' },
    { l: 'Wq', t: () => 'Wq: jak słowo pyta', h: () => 'Nowa macierz, 2 × 2. Zamienia embedding słowa w jego {q|pytanie}. Litera q to skrót od „query”, czyli zapytanie. Nikt nie wpisuje, o co pytać: te cztery liczby ustaliła nauka.' },
    { l: 'Wk', t: () => 'Wk: jak słowo się przedstawia', h: () => 'Druga nowa macierz, też 2 × 2. Zamienia embedding słowa w jego {K|klucz}, po angielsku „key”. Pytanie i klucz to osobne macierze, bo słowo może szukać czegoś innego, niż samo ma do zaoferowania.' },
    { l: 'W', t: () => 'W: dwie wagi na każdego następcę', h: () => 'Bez zmian względem części 8: ten sam kształt i ta sama rola. Inne są tylko liczby, bo program uczył się od nowa.' },
    { l: 'b', t: () => 'b: ocena na start', h: () => 'Wszystkie liczby do nauczenia to {ileP|43}: 35 jak w części 8 i osiem nowych, w {Wq} i {Wk}. Od długości tekstu nadal nic nie zależy.' },
    { l: 'tekst', t: () => 'tekst: zaczyna się od kropki', h: () => 'Jak w części 8: na początku stoi jedna {zeroT|kropka}. Na razie może zapytać tylko samą siebie.' },
    { l: 'petla', t: () => 'Pętla: jeden obrót to jeden nowy token', h: () => `Najwyżej {s10|${OBR}} obrotów. Teraz oglądasz obrót numer {@krok:0|${L.krok[0]}}, a tekst ma ${ile(S.tekst.length, 'token', 'tokeny', 'tokenów')}.` },
    { l: 'e', t: () => 'e: embeddingi całego tekstu', h: () => `Po jednym wierszu na każdy token, ${ks('e')}. W części 8 pisaliśmy E[tekst] tylko raz, teraz użyjemy tego kilka razy, więc dostaje krótką nazwę.` },
  ],
  koniecK: () => [
    { l: 'nowy', t: () => 'nowy: losowanie', h: () => `{multi|multinomial} losuje numer z podanymi prawdopodobieństwami. Przy {los|losie} {@los:0|${fx(S.los)}} wypada {@nowy:0|${q_(L.nowy[0])}}.` },
    { l: 'dodaj', t: () => 'Nowy token trafia na koniec i teraz on będzie pytał', h: () => `Tekst rośnie do ${ile(L.po.length, 'tokenu', 'tokenów', 'tokenów')}. W następnym obrocie ostatnim słowem będzie ${q_(L.nowy[0])}, więc pytanie będzie inne i wszystkie udziały policzą się od nowa.` },
    { l: 'stop', t: () => 'Kropka kończy zdanie', h: () => `Gdy wypadła kropka, czyli numer {zeroK|0}, {break} przerywa pętlę. Teraz wypadło ${q_(L.nowy[0])}, więc ${L.nowy[0] ? 'pętla idzie dalej' : 'zdanie jest gotowe'}.` },
    { l: 'druk', t: () => 'Z powrotem na słowa', h: () => 'Pomijamy kropkę z początku, resztę numerów zamieniamy na słowa ze {slownik|słownika} i łączymy spacjami.' },
    { t: () => 'Teraz Twoja kolej', h: () => (S.wer ? 'Zmieniaj tekst i patrz na ostatni wiersz macierzy {A}. Potem wróć do zapisu z jednym pytaniem: udziały pod słowami będą te same.' : 'Dokładaj słowa i patrz na paski pod nimi. Potem w „Spróbuj” kliknij „Wyłącz uwagę”: gdy pytanie to same zera, wraca zwykła średnia z części 8.') },
  ],
  get krokiS() {
    const naj = () => L.a.map((v, j) => [v, j]).sort((a, b) => b[0] - a[0]), ud = i => `{@a:${i}|${pc(L.a[i], 0)}}`, ost = () => q_(S.tekst.at(-1));
    return (this._kS ??= [...this.poczatekK(),
      { l: 'q', t: () => 'q: o co pyta ostatnie słowo', h: () => `Bierzemy {ostatniE|ostatni wiersz} e, czyli embedding słowa ${ost()}, i mnożymy przez {Wq}. Wychodzi {q}, dwie liczby. Pyta ostatnie słowo, bo to po nim ma stanąć następne.` },
      { l: 'K', t: () => 'K: klucz każdego słowa', h: () => `To samo mnożenie, tylko przez {Wk} i dla wszystkich słów naraz. Embeddingi stoją w wierszach, dlatego są z lewej, a macierz jest {transp|obrócona}. Wychodzi po jednym kluczu na słowo, ${ks('K')}.` },
      { l: 'o', t: () => 'o: jak dobrze klucz pasuje do pytania', h: () => `Każdy klucz mnożymy parami z pytaniem i dodajemy. To {iloczyn|iloczyn skalarny}: duży, gdy oba wektory wskazują w tę samą stronę, ujemny, gdy w przeciwne. Wychodzi jedna ocena na słowo, ${ks('o')}.` },
      { l: 'a', t: () => 'a: oceny stają się udziałami', h: () => { const [n, d] = naj(); return `Ten sam {softmax} co przy wyborze następnego słowa, tylko tu wybiera między słowami tekstu. Udziały są dodatnie i dają razem 1. Najwięcej dostaje ${q_(S.tekst[n[1]])}, ${ud(n[1])}${d ? `, potem ${q_(S.tekst[d[1]])}, ${ud(d[1])}` : ', bo nie ma nikogo innego'}.`; } },
      { l: 'x', t: () => 'x: średnia, ale ważona', h: () => `Każdy embedding mnożymy przez jego udział i dodajemy. W części 8 udział był zawsze równy, teraz byłoby to {rowny|1/${S.tekst.length}}. Kształt {x} jest ten sam, ${ks('x')}, więc dalsza część programu niczego nie zauważa.` },
      { l: 'z', e: 2, t: () => 'z: warstwa bez zmian', h: () => 'Dokładnie ta sama linia co w części 8: {x} razy {W} plus {b} daje siedem ocen.' },
      { l: 'p', t: () => 'p: prawdopodobieństwa następnego słowa', h: () => `Drugi {softmax} w tym programie. Pierwszy wybierał, kogo słuchać, ten wybiera, co napisać. Najwyższą szansę ma ${q_(L.p.indexOf(Math.max(...L.p)))}, {@p:${L.p.indexOf(Math.max(...L.p))}|${pc(Math.max(...L.p))}}.` },
      ...this.koniecK()]);
  },
  get krokiA() {
    const T = () => S.tekst.length;
    return (this._kA ??= [...this.poczatekK(),
      { l: 'Q', t: () => 'Q: pytanie każdego słowa', h: () => `Zamiast jednego wiersza e bierzemy wszystkie. Wychodzi po jednym pytaniu na słowo, ${ks('Q')}. {@Q:${T() - 1},0|Ostatni wiersz} to {q} z zapisu z jednym pytaniem.` },
      { l: 'K', t: () => 'K: klucz każdego słowa', h: () => `Ta sama linia w obu zapisach. Kluczy jest tyle, ile słów, ${ks('K')}.` },
      { l: 'O', t: () => 'O: każdy pyta każdego', h: () => `Pytania stoją w wierszach, a klucze po {transp|obróceniu} w kolumnach, więc mnożenie daje ocenę dla każdej pary. Tabela ma kształt ${ks('O')}. Wiersz: kto pyta. Kolumna: kogo.` },
      { l: 'maska', t: () => 'maska: na dalsze słowa nie wolno patrzeć', h: () => 'Ta sama tabela co w części 8: jedynki na przekątnej i pod nią, zera nad nią. Tam była podstawą udziałów, tu tylko mówi, które oceny wolno zostawić.' },
      { l: 'O2', t: () => 'Zakazane oceny dostają minus nieskończoność', h: () => 'Tam, gdzie w masce jest {zeroM|zero}, wpisujemy {minf|−∞}. Samo zero by nie wystarczyło, bo softmax z oceny 0 daje całkiem spory udział. Za to e do potęgi minus nieskończoność to dokładnie 0.' },
      { l: 'A', t: () => 'A: udziały, wiersz po wierszu', h: () => 'Softmax liczony osobno w każdym wierszu, dlatego {dim1|dim=1}. Kształt i zera nad przekątną są takie jak w części 8, każdy wiersz też daje razem 1. Tylko udziały nie są już równe.' },
      { l: 'X', t: () => 'A @ e: linia z części 8', h: () => `Tu nie zmieniło się nic: wiersz {A} mówi, ile wziąć z każdego słowa, a mnożenie to wykonuje. {@X:${T() - 1},0|Ostatni wiersz} to {x} z zapisu z jednym pytaniem.` },
      { l: 'Z', t: () => 'X @ W.T + b: oceny po każdym słowie', h: () => `Też bez zmian. Ta sama warstwa działa na każdy wiersz osobno, ${ks('Z')}.` },
      { l: 'p', t: () => 'Z[-1]: do losowania wystarczy ostatni wiersz', h: () => 'Bierzemy oceny po całym tekście. Pozostałe wiersze przydają się w nauce: jedno zdanie daje od razu tyle przykładów, ile ma tokenów.' },
      ...this.koniecK()]);
  },

  opisy: {
    ...TEKSTOWE.opisy,
    tekst: () => ['lista numerów', 'tekst', [`Tokeny napisane do tej pory: [${S.tekst.join(', ')}]. Pierwszy to kropka wstawiona na start.`]], zeroT: () => ['numer tokenu', '0', ['Kropka. Znaczy „tu zaczyna się zdanie”. Tak samo zaczynało się każde zdanie w nauce.']], krok: () => ['zmienna pętli', 'krok', [`Numer obrotu, od 0 do ${OBR - 1}. Teraz {@krok:0|${L.krok[0]}}. Żadna linia go nie używa, służy tylko do liczenia obrotów.`]], range: () => ['funkcja', 'range', ['Daje kolejne liczby całkowite. range(10) to liczby od 0 do 9. Z dwiema liczbami, range(a, b), zaczyna od a i kończy przed b.']], s10: () => ['stała', String(OBR), ['Najwięcej tokenów, ile wolno dopisać. Zabezpieczenie na wypadek, gdyby kropka długo nie wypadała.']], len: () => ['funkcja', 'len', ['Mówi, ile elementów ma lista.']], ones: () => ['funkcja', 'torch.ones', ['Tensor z samymi jedynkami o podanym kształcie.']], plusZ: () => ['działanie', '+', ['Przesunięcia dodają się do każdego wiersza osobno. PyTorch sam powtarza je dla wszystkich wierszy.']], transp: () => ['obrót macierzy', '.T', [`Zamienia wiersze z kolumnami. Na przykład z W o kształcie ${ks('W')} robi ${ks('WT')}.`]], wiersz: () => ['wybór wiersza', '[ ]', ['Bierze z macierzy cały wiersz o podanym numerze. Zostaje wektor z dwiema liczbami.']], wycinek: () => ['wycinek listy', '[ : ]', ['Dwukropek w nawiasie bierze kawałek listy. Przed nim stoi początek, za nim koniec, który już się nie liczy. Puste miejsce znaczy „od samego początku” albo „do samego końca”.']], od1: () => ['początek wycinka', '1', ['Pomija element numer 0, czyli kropkę wstawioną na start.']], m: () => ['wektor, wynik mnożenia', 'W @ x', ['Siedem liczb, zanim dodamy {b}.']], ex: () => ['wektor, w środku softmax', 'exp(z)', ['Liczba e ≈ 2,718 podniesiona do potęgi każdej oceny. W kodzie jej nie widać, bo {softmax} liczy ją w środku.']], malpa: () => ['działanie', '@', [`Macierz razy wektor: każdy wiersz {W} mnoży się parami z {x}, a iloczyny się dodaje. ${ks('W')} razy ${ks('x')} daje ${ks('m')}.`]], plus: () => ['działanie', '+', ['Dodaje pole po polu: do każdej z siedmiu liczb jej przesunięcie.']], p: () => ['wektor, prawdopodobieństwa', 'p', ['Siedem liczb od 0 do 1, razem 1. Każda mówi, jak często ten token ma się pojawić po takim tekście.']], multi: () => ['funkcja', 'torch.multinomial', ['Losuje numery z podanymi prawdopodobieństwami. Oddaje tensor, więc int zamienia go potem na zwykłą liczbę.', 'Można to sobie wyobrazić jako pasek od 0 do 1 pocięty na odcinki o długościach z p. Losujemy punkt i patrzymy, w który odcinek trafił. Na stronie robi to {los}.']], los: () => ['liczba przypadkowa', 'los', [`Teraz {@los:0|${fx(S.los)}}. W kodzie jej nie widać, bo losuje ją {multi|multinomial}.`]], jesli: () => ['instrukcja', 'if … :', ['Wykonuje wcięte linie pod spodem tylko wtedy, gdy warunek jest prawdziwy.']], rowne: () => ['porównanie', '==', ['Pyta, czy obie strony są równe. Pojedynczy znak = nadaje nazwę, a podwójny sprawdza.']], zeroK: () => ['numer tokenu', '0', ['Kropka, czyli koniec zdania.']], break: () => ['instrukcja', 'break', ['Kończy pętlę od razu, bez czekania na resztę obrotów.']], petlaR: () => ['pętla', 'dopisz i powtórz', ['Wylosowany token trafia na koniec tekstu. Nic z niego nie wypada. Kropka kończy pętlę.']], calosc: () => ['wejście', 'cały tekst', ['Program widzi wszystkie tokeny od początku.']], wyj: () => ['wynik programu', 'print', [`Program wypisze: ${L.po.slice(1).map(t => SL[t]).join(' ')}`]], heat: () => ['płaszczyzna', `szansa, że dalej stoi ${q_(CZ.nast())}`, ['Kolor mówi, jaka byłaby szansa, gdyby średnia {x} wypadła w tym miejscu.']], ukrzywa: () => ['wykres', 'średni błąd', [`Na początku ${fx(TOR[0].blad, 3)}, czyli tyle, ile wynosi −log(1/7), po ${RUND} rundach ${fx(poR(RUND).blad, 3)}.`]],
    uwaga: () => ['pojęcie', 'uwaga', ['Sposób na średnią, w której udziały zależą od samych słów. Po angielsku „attention”. To główna część każdego dużego modelu językowego.']],
    ileP: () => ['liczba parametrów', '43', ['E: 7 × 2 = 14, Wq: 2 × 2 = 4, Wk: 2 × 2 = 4, W: 7 × 2 = 14, b: 7. Nie zależy od długości tekstu.']],
    E: () => ['macierz, parametr, uczy się', 'E', [`Tabela embeddingów, kształt ${ks('E')}. Wiersz: token. W wierszu dwie liczby, czyli jego punkt.`]],
    Wq: () => ['macierz, parametr, uczy się', 'Wq', [`Wagi pytania, kształt ${ks('Wq')}. Razy embedding daje pytanie słowa.`]], Wk: () => ['macierz, parametr, uczy się', 'Wk', [`Wagi klucza, kształt ${ks('Wk')}. Razy embedding daje klucz słowa.`]], WqT: () => ['macierz obrócona', 'Wq.T', ['Te same wagi pytania, z zamienionymi wierszami i kolumnami.']], WkT: () => ['macierz obrócona', 'Wk.T', ['Te same wagi klucza, z zamienionymi wierszami i kolumnami.']],
    W: () => ['macierz, parametr, uczy się', 'W', [`Wagi warstwy, kształt ${ks('W')}. Wiersz: token, który może być następny. Dwie kolumny, bo {x} ma dwie liczby.`]], b: () => ['wektor, parametr, uczy się', 'b', ['Przesunięcia, po jednym na każdego następcę. Dodają się zawsze tak samo, bez względu na tekst.']],
    e: () => ['macierz, embeddingi tekstu', 'e', [`Wiersze tabeli {E} dla kolejnych tokenów tekstu, kształt ${ks('e')}.`]], el: () => ['wektor', 'e[-1]', [`Embedding ostatniego tokenu, ${q_(S.tekst.at(-1))}.`]], ostatniE: () => ['wybór wiersza', '[-1]', [`Ujemny numer liczy od końca: −1 to ostatni wiersz, czyli embedding słowa ${q_(S.tekst.at(-1))}.`]], wierszeT: () => ['wybór wierszy', '[ ]', ['Zamiast jednego numeru stoi cała lista, więc wychodzi po jednym wierszu na numer.']],
    q: () => ['wektor, pytanie', 'q', [`Pytanie ostatniego słowa: {@q:0|${fx(L.q[0])}} i {@q:1|${fx(L.q[1])}}. Same liczby nic nie mówią, ważne jest dopiero, do których kluczy pasują.`]], K: () => ['macierz, klucze', 'K', [`Kształt ${ks('K')}. Wiersz to klucz jednego słowa.`]], KT: () => ['macierz obrócona', 'K.T', ['Te same klucze, tylko każdy stoi teraz w swojej kolumnie.']], Q: () => ['macierz, pytania', 'Q', [`Kształt ${ks('Q')}. Wiersz to pytanie jednego słowa.`]],
    o: () => ['wektor, oceny słów', 'o', ['Jedna liczba na słowo tekstu: jak dobrze jego klucz pasuje do pytania. Dowolna, także ujemna.']], O: () => ['macierz, oceny par', 'O', [`Kształt ${ks('O')}. Wiersz: kto pyta. Kolumna: kogo pyta.`]], Om: () => ['macierz, oceny po masce', 'O', ['Te same oceny, tylko nad przekątną stoi minus nieskończoność.']], iloczyn: () => ['pojęcie', 'iloczyn skalarny', ['Pary liczb pomnożone i dodane. Tak samo liczył neuron w części 1.']],
    a: () => ['wektor, udziały', 'a', ['Ile każde słowo wnosi do średniej. Liczby od 0 do 1, razem 1. Nie są zapisane w programie, liczą się od nowa dla każdego tekstu.']], ea: () => ['wektor, w środku softmax', 'exp(o)', ['Liczba e ≈ 2,718 podniesiona do potęgi każdej oceny. W kodzie jej nie widać, bo {softmax} liczy ją w środku.']], rowny: () => ['dla porównania', `1/${S.tekst.length}`, ['Tyle miałoby każde słowo w zwykłej średniej z części 8.']], A: () => ['macierz udziałów, liczona ze słów', 'A', [`Kształt ${ks('A')}. Wiersz: kto pyta. Kolumna: z którego słowa bierze. Każdy wiersz daje razem 1.`]], A8: () => ['macierz z części 8', 'A', ['Równe udziały: w wierszu i każde słowo ma 1/(i + 1). Nie zależą od tego, jakie to słowa.']],
    maska: () => ['macierz zer i jedynek', 'maska', [`Kształt ${ks('M')}. Jedynka: wolno patrzeć. Zero: to słowo stoi dalej.`]], M: () => ['macierz zer i jedynek', 'maska', ['Jedynka: wolno patrzeć. Zero: to słowo stoi dalej.']], tril: () => ['funkcja', 'torch.tril', ['Zostawia przekątną i to, co pod nią, a resztę zeruje.']], fill: () => ['metoda tensora', '.masked_fill', ['Wpisuje podaną liczbę wszędzie tam, gdzie warunek jest prawdziwy. Reszta zostaje bez zmian.']], rowneM: () => ['porównanie pole po polu', '==', ['Daje tabelę prawd i fałszów: prawda tam, gdzie w masce stoi 0.']], zeroM: () => ['stała', '0', ['Zero w masce znaczy „nie wolno patrzeć”.']], float: () => ['funkcja', 'float', ['Zamienia napis na liczbę. Tak w Pythonie zapisuje się nieskończoność.']], minf: () => ['napis', '"-inf"', ['Minus nieskończoność. e do tej potęgi to 0, więc softmax da takiemu słowu udział równy zero.']],
    x: () => ['wektor, wejście warstwy', 'x', [`Średnia ważona embeddingów: {@x:0|${fx(L.x[0])}} i {@x:1|${fx(L.x[1])}}. Zawsze dwie liczby.`]], u: () => ['w środku mnożenia', 'udział × embedding', ['Tyle każde słowo dokłada do x. Dodane w dół dają x. W kodzie tego kroku nie widać.']], X: () => ['macierz, średnie ważone', 'X', [`Kształt ${ks('X')}. Wiersz i to średnia, którą dostało słowo na miejscu i.`]], Z: () => ['macierz, oceny', 'Z', [`Kształt ${ks('Z')}. Wiersz i to siedem ocen tego, co może stać po miejscu i.`]], z: () => ['wektor, oceny', S.wer ? 'Z[-1]' : 'z', ['Siedem ocen, po jednej na każdy token, który może być następny.']], WT: () => ['macierz obrócona', 'W.T', ['Te same wagi, tylko następcy stoją teraz w kolumnach.']], ostatniW: () => ['wybór wiersza', '[-1]', ['Ujemny numer liczy od końca: −1 to ostatni wiersz, czyli oceny po całym tekście.']],
    malpaq: () => ['działanie', '@', [`Macierz razy wektor. ${ks('Wq')} razy ${ks('el')} daje ${ks('q')}.`]], malpao: () => ['działanie', '@', [`Macierz razy wektor: każdy klucz spotyka się z pytaniem. ${ks('K')} razy ${ks('q')} daje ${ks('o')}.`]], malpaa: () => ['działanie', '@', [`Wektor razy macierz: udziały mnożą się parami z każdą kolumną e. ${ks('a')} razy ${ks('e')} daje ${ks('x')}.`]], malpaM: () => ['działanie', '@', [`Każdy embedding mnoży się przez tę samą macierz. ${ks('e')} razy ${ks('WkT')} daje ${ks('K')}.`]], malpaO: () => ['działanie', '@', [`Każde pytanie z każdym kluczem. ${ks('Q')} razy ${ks('KT')} daje ${ks('O')}: środkowe liczby muszą być równe i znikają.`]], malpaA: () => ['działanie', '@', [`Każdy wiersz {A} mnoży się parami z każdą kolumną e. ${ks('A')} razy ${ks('e')} daje ${ks('X')}.`]], malpaX: () => ['działanie', '@', [`Każdy wiersz {X} spotyka się z każdą kolumną W.T. ${ks('X')} razy ${ks('WT')} daje ${ks('Z')}.`]],
    dim1: () => ['wartość parametru', '1', ['Wymiar 1 to kolumny. Idziemy w prawo, więc każdy wiersz daje osobno razem 1.']], warstwa: () => ['pojęcie', 'warstwa', ['Macierz razy wektor plus przesunięcie, jak w części 2.']],
    droga: () => ['płaszczyzna', 'droga średniej', ['Kolejne wiersze {X}: średnia, którą dostał pierwszy token, drugi i dalej, aż do ostatniego.']], OO: () => ['tabela wszystkich par', 'oceny', ['Pytanie słowa z wiersza razy klucz słowa z kolumny.']],
    rozOs: () => ['wykres', 'ile razy „bardzo”', ['W prawo: ile razy słowo „bardzo” stoi w zdaniu. W górę: szansa na „mleko”.']], roz0: () => ['linia wykresu', 'uwaga', ['Program z tej części.']], roz1: () => ['linia wykresu', 'średnia', ['Program z części 8.']],
  },
  komorka(n, a) {
    const [i, j] = a, c = (t, q, v, k = 2) => `{@${t}:${q}|${nw(v, k)}}`, pol = ['w prawo', 'w górę'], O = L.tekst, T = O.length, para = (t1, k1, v1, t2, k2, v2) => [0, 1].map(k => `${c(t1, k1(k), v1(k))} × ${c(t2, k2(k), v2(k))}`).join(' + ');
    switch (n) {
      case 'sl': return [`token numer ${i}`, `"${SL[i]}"`, [`Jego punkt to {@pE:${i}|${pt(S.E[i])}}.${i ? '' : ' Kropka zaczyna i kończy zdanie.'}`]];
      case 'E': return [`token ${q_(i)}, liczba ${j}`, `E[${i}, ${j}] = ${fx(S.E[i][j], 4)}`, [`Położenie ${q_(i)} ${pol[j]}. Obie liczby razem to punkt {@pE:${i}|${pt(S.E[i])}}.`]];
      case 'W': return [`następca ${q_(i)}, waga ${j}`, `W[${i}, ${j}] = ${fx(S.W[i][j], 4)}`, [`Mnoży {@x:${j}|x[${j}]}, czyli położenie średniej ${pol[j]}.`]];
      case 'WT': return this.komorka('W', [j, i]);
      case 'neu': return [`wiersz ${j} warstwy`, `następca ${q_(j)}`, [`Dwie wagi i przesunięcie {@b:${j}|${fx(S.b[j], 4)}}. Ocena: {@z:${j}|${fx(L.z[j], 4)}}.`]];
      case 'b': return [`przesunięcie dla ${q_(i)}`, `b[${i}] = ${fx(S.b[i], 4)}`, [`Dodaje się do oceny ${q_(i)} zawsze, bez względu na tekst.`]];
      case 'krok': return ['numer obrotu', `krok = ${L.krok[0]}`, [`Obrót ${L.krok[0] + 1}, najwyżej ${OBR}. {strona0|Liczymy od zera}.`]];
      case 'T': return ['długość tekstu', `T = ${T}`, [`Kropka na start i ${ile(T - 1, 'token', 'tokeny', 'tokenów')} po niej.`]];
      case 'token': return this.komorka('tk', [T - 1]);
      case 'm': return [`W @ x dla ${q_(i)}`, fx(L.m[i], 4), [`${[0, 1].map(k => `${c('W', `${i},${k}`, S.W[i][k])} × ${c('x', k, L.x[k])}`).join(' + ')} ${row(L.m[i])}`]];
      case 'z': return [`ocena dla ${q_(i)}`, `${S.wer ? `Z[-1, ${i}]` : `z[${i}]`} = ${fx(L.z[i], 4)}`, [`${c('m', i, L.m[i])} + ${c('b', i, S.b[i])} ${row(L.z[i])}`]];
      case 'ex': return ['w środku softmax', fx(L.ex[i], 4), [`e do potęgi ${c('z', i, L.z[i])} ${row(L.ex[i])}`]];
      case 'suma': return ['w środku softmax', fx(L.suma[0], 4), [`${L.ex.map((v, k) => c('ex', k, v)).join(' + ')} ${row(L.suma[0])}`]];
      case 'p': return [`prawdopodobieństwo ${q_(i)}`, `p[${i}] ${row(L.p[i])}`, [`${c('ex', i, L.ex[i])} ÷ ${c('suma', 0, L.suma[0])} ${row(L.p[i])}`, `Na pasku ten odcinek ma długość ${pc(L.p[i])} całości.`]];
      case 'los': return ['liczba przypadkowa', `los = ${fx(S.los)}`, ['Zmień ją suwakiem, a zobaczysz, w czyj odcinek trafi.']];
      case 'nowy': return ['wylosowany token', `nowy = ${L.nowy[0]}`, [`Los ${c('los', 0, S.los)} trafił w odcinek tokenu ${q_(L.nowy[0])}, który ma szansę {@p:${L.nowy[0]}|${pc(L.p[L.nowy[0]])}}.`]];
      case 'wq': return [`punkt ${q_(this.wybrany())}`, `${pol[i]}: ${fx(S.E[this.wybrany()][i])}`, [`Suwak przesuwa punkt ${q_(this.wybrany())}, czyli zmienia {@E:${this.wybrany()},${i}|E[${this.wybrany()}, ${i}]}, a przez to także średnią.`]];
      case 'szansa': return ['policzone dokładnie', pc(L.szansa[0]), ['Dla każdego z czterech zdań mnożymy prawdopodobieństwa kolejnych tokenów, zaczynając od kropki, a cztery wyniki dodajemy.']];
      case 'ub': return [`średni błąd po rundzie ${S.n}`, fx(poR(S.n).blad, 4), [`Błędy ${PRZYK.length} przykładów dodane i podzielone przez ${PRZYK.length}. Błąd jednego to minus logarytm prawdopodobieństwa, jakie dostał prawdziwy następny token.`]];
      case 'us': return [`szansa na poprawne zdanie po rundzie ${S.n}`, pc(poR(S.n).sz), ['Szansa, że od kropki na starcie do końcowej kropki wyjdzie jedno z czterech zdań z nauki.']];
      case 'uE': return [`punkt po rundzie ${S.n}`, `${SL[i]}: ${pt(poR(S.n).E[i])}`, [`Zaczynał w ${pt(E0[i])}, a skończył w ${pt(poR(RUND).E[i])}. Linia to jego droga.`]];
      case 'pE': return ['token jako punkt', `${SL[i]}: ${pt(S.E[i])}`, [`Wiersz ${i} tabeli {E}: {@E:${i},0|${fx(S.E[i][0])}} w prawo i {@E:${i},1|${fx(S.E[i][1])}} w górę.`, O.includes(i) ? `W tym tekście ma udział ${pc(L.a.reduce((s, v, k) => s + v * (O[k] === i), 0), 1)}.` : 'Nie ma go teraz w tekście, więc nie wpływa na wynik.']];
      case 'tekst': case 'tk': { const v = L.po[i]; return [i === 0 ? 'kropka na start' : i === T ? 'właśnie wylosowany' : i === T - 1 ? 'ostatni, to on pyta' : 'napisany wcześniej', `tekst[${i}] = ${v}`, [i === T ? `Token ${q_(v)}. W następnym obrocie to on będzie pytał.` : `Token ${q_(v)}. Udział w średniej: {@a:${i}|${pc(L.a[i])}}. Jego punkt: {@pE:${v}|${pt(S.E[v])}}.`]]; }
      case 'e': case 'el': { const r = n === 'el' ? T - 1 : i, k = n === 'el' ? i : j; return [`miejsce ${r} w tekście, ${q_(O[r])}`, `e[${n === 'el' ? -1 : r}, ${k}] = ${fx(L.e[r][k], 4)}`, [`Przepisana z tabeli: {@E:${O[r]},${k}|E[${O[r]}, ${k}]}.`]]; }
      case 'Wq': case 'Wk': { const q = n === 'Wq'; return [`waga ${q ? 'pytania' : 'klucza'}`, `${n}[${i}, ${j}] = ${fx(S[n][i][j], 4)}`, [`Mnoży ${j ? 'drugą' : 'pierwszą'} liczbę embeddingu i dokłada się do ${i ? 'drugiej' : 'pierwszej'} liczby ${q ? 'pytania' : 'klucza'}.`]]; }
      case 'WqT': return this.komorka('Wq', [j, i]); case 'WkT': return this.komorka('Wk', [j, i]);
      case 'q': return [`pytanie ${q_(O[T - 1])}, liczba ${i}`, `q[${i}] = ${fx(L.q[i], 4)}`, [`${para('Wq', k => `${i},${k}`, k => S.Wq[i][k], 'el', k => k, k => L.el[k])} ${row(L.q[i])}`]];
      case 'Q': return [`pytanie ${q_(O[i])}, liczba ${j}`, `Q[${i}, ${j}] = ${fx(L.Q[i][j], 4)}`, [`${para('e', k => `${i},${k}`, k => L.e[i][k], 'WqT', k => `${k},${j}`, k => S.Wq[j][k])} ${row(L.Q[i][j])}`]];
      case 'K': return [`klucz ${q_(O[i])}, liczba ${j}`, `K[${i}, ${j}] = ${fx(L.K[i][j], 4)}`, [`${para('e', k => `${i},${k}`, k => L.e[i][k], 'WkT', k => `${k},${j}`, k => S.Wk[j][k])} ${row(L.K[i][j])}`]];
      case 'KT': return this.komorka('K', [j, i]);
      case 'o': return [`ocena ${q_(O[i])}`, `o[${i}] = ${fx(L.o[i], 4)}`, [`${para('K', k => `${i},${k}`, k => L.K[i][k], 'q', k => k, k => L.q[k])} ${row(L.o[i])}`, `Klucz ${q_(O[i])} razy pytanie ${q_(O[T - 1])}.`]];
      case 'O': case 'Om': return n === 'Om' && j > i ? [`${q_(O[i])} pyta ${q_(O[j])}`, '−∞', [`Miejsce ${j} stoi dalej niż ${i}, więc maska zakryła ocenę {@O:${i},${j}|${fx(L.O[i][j])}}.`]] : [`${q_(O[i])} pyta ${q_(O[j])}`, `O[${i}, ${j}] = ${fx(L.O[i][j], 4)}`, [`${para('Q', k => `${i},${k}`, k => L.Q[i][k], 'KT', k => `${k},${j}`, k => L.K[j][k])} ${row(L.O[i][j])}`]];
      case 'ea': return ['w środku softmax', fx(L.ea[i], 4), [`e do potęgi ${c('o', i, L.o[i])} ${row(L.ea[i])}`]];
      case 'sa': return ['w środku softmax', fx(L.sa[0], 4), [`${L.ea.map((v, k) => c('ea', k, v)).join(' + ')} ${row(L.sa[0])}`]];
      case 'a': return [`udział ${q_(O[i])}, miejsce ${i}`, `a[${i}] ${row(L.a[i])}`, [`${c('ea', i, L.ea[i])} ÷ ${c('sa', 0, L.sa[0])} ${row(L.a[i])}`, `Do średniej wchodzi ${pc(L.a[i])} tego słowa. W części 8 byłoby to ${pc(1 / T)}.`]];
      case 'u': return [`co dokłada ${q_(O[i])}`, fx(L.u[i][j], 4), [`${c('a', i, L.a[i], 4)} × ${c('e', `${i},${j}`, L.e[i][j])} ${row(L.u[i][j])}`]];
      case 'x': return [`średnia ważona, liczba ${i}`, `x[${i}] ${row(L.x[i])}`, [`${L.a.map((v, k) => `${c('a', k, v)} × ${c('e', `${k},${i}`, L.e[k][i])}`).join(' + ')} ${row(L.x[i])}`, `Położenie średniej ${pol[i]}.`]];
      case 'px': return ['średnia ważona tekstu', `x: ${pt(L.x)}`, [`{@x:0|${fx(L.x[0])}} w prawo, {@x:1|${fx(L.x[1])}} w górę. Leży najbliżej słów z największym udziałem. Kolor pod nią mówi, jaka jest szansa na ${q_(this.nast())}.`]];
      case 'pX': return [`średnia dla miejsca ${i}`, pt(L.X[i]), [`Wiersz ${i} macierzy {X}: tu pytało słowo ${q_(O[i])}.`]];
      case 'M': return [`wiersz ${i}, kolumna ${j}`, String(L.M[i][j]), [j <= i ? `${q_(O[i])} może patrzeć na ${q_(O[j])}, bo stoi ono na miejscu ${j}, nie dalej niż ${i}.` : `${q_(O[i])} nie może patrzeć na ${q_(O[j])}, bo stoi ono dalej, na miejscu ${j}.`]];
      case 'A': { const m = L.O[i].slice(0, i + 1); return [`${q_(O[i])} bierze z ${q_(O[j])}`, `A[${i}, ${j}] ${row(L.A[i][j])}`, j > i ? ['e do potęgi −∞ to 0, więc udział też jest równy 0.'] : [`e do potęgi ${c('Om', `${i},${j}`, L.O[i][j])} ${row(Math.exp(L.O[i][j]))}. Podzielone przez sumę potęg w tym wierszu, ${fx(m.reduce((s, v) => s + Math.exp(v), 0), 4)}, daje ${fx(L.A[i][j], 4)}.`]]; }
      case 'A8': return [`część 8: ${q_(O[i])} bierze z ${q_(O[j])}`, fx(L.A8[i][j], 4), [j <= i ? `Równy udział: 1 ÷ ${i + 1} ${row(L.A8[i][j])}` : 'To słowo stoi dalej, więc nic z niego nie bierzemy.']];
      case 'X': return [`średnia dla miejsca ${i}, liczba ${j}`, `X[${i}, ${j}] = ${fx(L.X[i][j], 4)}`, [`${O.slice(0, i + 1).map((_, k) => `${c('A', `${i},${k}`, L.A[i][k])} × ${c('e', `${k},${j}`, L.e[k][j])}`).join(' + ')} ${row(L.X[i][j])}`]];
      case 'Z': return [`po miejscu ${i}, następca ${q_(j)}`, `Z[${i}, ${j}] = ${fx(L.Z[i][j], 4)}`, [`${para('X', k => `${i},${k}`, k => L.X[i][k], 'WT', k => `${k},${j}`, k => S.W[j][k])} + ${c('b', j, S.b[j])} ${row(L.Z[i][j])}`]];
      case 'OO': return [`${q_(i)} pyta ${q_(j)}`, fx(L.OO[i][j], 4), [`Pytanie (${nw(L.Qs[i][0], 2)}; ${nw(L.Qs[i][1], 2)}), klucz (${nw(L.Ks[j][0], 2)}; ${nw(L.Ks[j][1], 2)}): ${[0, 1].map(k => `${nw(L.Qs[i][k], 2)} × ${nw(L.Ks[j][k], 2)}`).join(' + ')} ${row(L.OO[i][j])}`]];
      case 'roz': { const t = dolicz(j), v = (i ? pSrednia(t) : pS(S, t))[3]; return [`${i ? 'średnia' : 'uwaga'}, ${ile(j, 'raz', 'razy', 'razy')} „bardzo”`, pc(v), [`Szansa na „mleko”. „Kot” ma tu udział ${pc(i ? 1 / t.length : uwaga(S, t).a[1])}.`]]; }
      default: return this.komorkaU(n, i, j);
    }
  },
  przyklad: [[0, 1, 2], 3],                                  // „kot lubi” z kropką na start, dalej „mleko”
  komorkaU(n, i, j) {                                        // liczby przykładowej poprawki, w równaniach nauki
    const M = poR(S.n), [o, cel] = this.przyklad, u = poprawkaS(M, o, cel), f = v => nw(v, 4), par = (a, b) => a.map((v, k) => `${f(v)} × ${f(b[k])}`).join(' + '), k2 = (W, k) => W.map(r => r[k]);
    switch (n) {
      case 'np': return [`prawdopodobieństwo ${q_(i)} po ${bezK(o)}`, fx(u.p[i], 4), [`Tyle program daje po rundzie ${S.n}.`]];
      case 'nt': return ['prawidłowa odpowiedź', i === cel ? '1' : '0', [i === cel ? `Jedynka przy ${q_(cel)}, bo tak jest w zdaniu.` : `Zero przy ${q_(i)}, bo w zdaniu stoi dalej ${q_(cel)}.`]];
      case 'nd': return [`dz dla ${q_(i)}`, fx(u.dz[i], 4), [`{@np:${i}|${f(u.p[i])}} − {@nt:${i}|${+(i === cel)}} ${row(u.dz[i])}`]];
      case 'nW': return [`W po rundzie ${S.n}`, fx(M.W[i][j], 4), [`Następca ${q_(i)}, waga ${j}.`]];
      case 'ng': return [`dx[${i}]`, fx(u.dx[i], 4), [`${par(u.dz, k2(M.W, i))} ${row(u.dx[i])}`]];
      case 'nx': return [`x[${i}]`, fx(u.x[i], 4), [`Średnia ważona po rundzie ${S.n}: ${par(u.a, k2(u.e, i))} ${row(u.x[i])}`]];
      case 'nw': return [`dW[${i}, ${j}]`, fx(u.dz[i] * u.x[j], 4), [`{@nd:${i}|${f(u.dz[i])}} × {@nx:${j}|${f(u.x[j])}} ${row(u.dz[i] * u.x[j])}`]];
      case 'ne': return [`${q_(o[i])} po rundzie ${S.n}`, fx(u.e[i][j], 4), [`e[${i}, ${j}] przed tą poprawką.`]];
      case 'na': return [`udział ${q_(o[i])}`, fx(u.a[i], 4), [`Tyle uwagi „lubi” daje słowu ${q_(o[i])} po rundzie ${S.n}.`]];
      case 'nA': return [`da dla ${q_(o[i])}`, fx(u.da[i], 4), [`${par(u.e[i], u.dx)} ${row(u.da[i])}`, 'Dodatnie: większy udział tego słowa zwiększyłby błąd. Ujemne: zmniejszyłby.']];
      case 'ns': return ['a @ da', fx(u.sr, 4), [`${par(u.a, u.da)} ${row(u.sr)}`, 'Średnie da, ważone udziałami.']];
      case 'no': return [`do dla ${q_(o[i])}`, fx(u.dO[i], 4), [`{@na:${i}|${f(u.a[i])}} × ({@nA:${i}|${f(u.da[i])}} − {@ns:0|${f(u.sr)}}) ${row(u.dO[i])}`]];
      case 'nK': return [`klucz ${q_(o[i])}, liczba ${j}`, fx(u.K[i][j], 4), [`Po rundzie ${S.n}.`]];
      case 'nq': return [`dq[${i}]`, fx(u.dq[i], 4), [`${par(u.dO, k2(u.K, i))} ${row(u.dq[i])}`]];
      case 'nQ': return [`q[${i}]`, fx(u.q[i], 4), [`Pytanie „lubi” po rundzie ${S.n}.`]];
      case 'nf': return [`(do @ e)[${i}]`, fx(u.doe[i], 4), [`${par(u.dO, k2(u.e, i))} ${row(u.doe[i])}`]];
      case 'nG': return [`dWq[${i}, ${j}]`, fx(u.dWq[i][j], 4), [`{@nq:${i}|${f(u.dq[i])}} × {@ne:2,${j}|${f(u.e[2][j])}} ${row(u.dWq[i][j])}`]];
      case 'nH': return [`dWk[${i}, ${j}]`, fx(u.dWk[i][j], 4), [`{@nQ:${i}|${f(u.q[i])}} × {@nf:${j}|${f(u.doe[j])}} ${row(u.dWk[i][j])}`]];
      case 'nr': return [`(q @ Wk)[${i}]`, fx(u.qk[i], 4), [`${par(u.q, k2(M.Wk, i))} ${row(u.qk[i])}`]];
      case 'nR': return [`(dq @ Wq)[${i}]`, fx(u.qq[i], 4), [`${par(u.dq, k2(M.Wq, i))} ${row(u.qq[i])}`]];
      case 'nE': return [`de dla ${q_(o[i])}, liczba ${j}`, fx(u.de[i][j], 4), [`Przez średnią: {@na:${i}|${f(u.a[i])}} × {@ng:${j}|${f(u.dx[j])}}. Przez klucz: {@no:${i}|${f(u.dO[i])}} × {@nr:${j}|${f(u.qk[j])}}.${i === 2 ? ` Przez pytanie: {@nR:${j}|${f(u.qq[j])}}.` : ''} Razem ${fx(u.de[i][j], 4)}.`]];
      case 'nn': return [`${q_(o[i])} po poprawce`, fx(u.e[i][j] - KROK * u.de[i][j], 4), [`{@ne:${i},${j}|${f(u.e[i][j])}} − 0,05 × {@nE:${i},${j}|${f(u.de[i][j])}} ${row(u.e[i][j] - KROK * u.de[i][j])}`]];
    }
  },
  rachunek() {
    const l = KR.l, i = S.i, c = (t, q, v) => `{@${t}:${q}|${nw(v)}}`, O = L.tekst, T = O.length, r = Math.min(i, T - 1), k1 = Math.min(i, 1), lista = `[${O.map((v, k) => `{@tk:${k}|${v}}`).join(', ')}]`, dwa = f => [0, 1].map(f).join('<br>');
    if (l === 'slownik') return `{@sl:${i}|"${SL[i]}"} ma numer ${i} i leży w punkcie {@pE:${i}|${pt(S.E[i])}}`;
    if (l === 'E') return [...new Set(O)].map(t => `${q_(t)} {@pE:${t}|${pt(S.E[t])}}`).join(', ');
    if (l === 'Wq' || l === 'Wk') return `${k1 ? 'druga' : 'pierwsza'} liczba ${l === 'Wq' ? 'pytania' : 'klucza'} = {@${l}:${k1},0|${nw(S[l][k1][0])}} × pierwsza liczba embeddingu + {@${l}:${k1},1|${nw(S[l][k1][1])}} × druga`;
    if (l === 'W') return `następca ${q_(i)}: wagi {@W:${i},0|${fx(S.W[i][0])}} i {@W:${i},1|${fx(S.W[i][1])}}`;
    if (l === 'b') return `następca ${q_(i)}: na start {@b:${i}|${fx(S.b[i])}}`;
    if (l === 'tekst') return 'tekst = [{@tk:0|0}], sama kropka';
    if (l === 'petla') return `krok = {@krok:0|${L.krok[0]}}, obrót ${L.krok[0] + 1} z najwyżej ${OBR}, tekst: ${lista}`;
    if (l === 'e') return `e[${r}] = E[{@tk:${r}|${O[r]}}] = [{@e:${r},0|${fx(L.e[r][0])}}; {@e:${r},1|${fx(L.e[r][1])}}], czyli ${q_(O[r])}`;
    if (l === 'q') return `q[${k1}] = ${[0, 1].map(k => `${c('Wq', `${k1},${k}`, S.Wq[k1][k])} × ${c('el', k, L.el[k])}`).join(' + ')} ${rowK(`@q:${k1}`, L.q[k1])}`;
    if (l === 'Q' || l === 'K') { const W = l === 'Q' ? 'Wq' : 'Wk'; return dwa(j => `${l}[${r}, ${j}] = ${[0, 1].map(k => `${c('e', `${r},${k}`, L.e[r][k])} × ${c(W + 'T', `${k},${j}`, S[W][j][k])}`).join(' + ')} ${rowK(`@${l}:${r},${j}`, L[l][r][j])}`); }
    if (l === 'o') return `${q_(O[r])}: ${[0, 1].map(k => `${c('K', `${r},${k}`, L.K[r][k])} × ${c('q', k, L.q[k])}`).join(' + ')} ${rowK(`@o:${r}`, L.o[r])}`;
    if (l === 'a') return `${q_(O[r])}: ${c('ea', r, L.ea[r])} ÷ ${c('sa', 0, L.sa[0])} ${rowK(`@a:${r}`, L.a[r])}`;
    if (l === 'x') return dwa(k => `x[${k}] = ${L.a.map((v, m) => `${c('a', m, v)} × ${c('e', `${m},${k}`, L.e[m][k])}`).join(' + ')} ${rowK(`@x:${k}`, L.x[k])}`);
    if (l === 'z') return `${q_(i)}: ${[0, 1].map(k => `${c('W', `${i},${k}`, S.W[i][k])} × ${c('x', k, L.x[k])}`).join(' + ')} + ${c('b', i, S.b[i])} ${rowK(`@z:${i}`, L.z[i])}`;
    if (l === 'O') return `${q_(O[r])} pyta: ${O.map((v, j) => `${q_(v)} ${c('O', `${r},${j}`, L.O[r][j])}`).join(', ')}`;
    if (l === 'maska') return `${q_(O[r])} może patrzeć na ${ile(r + 1, 'token', 'tokeny', 'tokenów')}: ${slowa_(O.slice(0, r + 1))}`;
    if (l === 'O2') return `${q_(O[r])} pyta: ${O.map((v, j) => `${q_(v)} {@Om:${r},${j}|${j > r ? '−∞' : fx(L.O[r][j])}}`).join(', ')}`;
    if (l === 'A') return `${q_(O[r])} bierze: ${O.slice(0, r + 1).map((v, j) => `${q_(v)} {@A:${r},${j}|${pc(L.A[r][j])}}`).join(', ')}`;
    if (l === 'X') return dwa(k => `X[${r}, ${k}] = ${O.slice(0, r + 1).map((_, m) => `${c('A', `${r},${m}`, L.A[r][m])} × ${c('e', `${m},${k}`, L.e[m][k])}`).join(' + ')} ${rowK(`@X:${r},${k}`, L.X[r][k])}`);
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
    const l = KR.l, stan = [l, S.tekst, S.los, S.wer] + '', wier = this.liniaS();
    if (stan !== this.stan) S.i = l === 'slownik' ? L.token[0] : wier === 'm' ? S.tekst.length - 1 : wier === 's' ? L.a.indexOf(Math.max(...L.a)) : wier === 'q' ? 0 : L.nowy[0];
    this.stan = stan; this.kolor = null;
    this.rysTekst(); this.rysPasek(); $('#tytul-pasek').textContent = `Co po ${bezK(S.tekst)}: los trafia w „${SL[L.nowy[0]]}”`;
    this.rysUdzialy(); this.rysKto(); this.rysRoz(); this.rysPorownanie(); this.rysZapisy(); this.rysWzory(); this.rysUczenie();
    const T = 'miejscaT', mm = (lewa, gora, wynik, r = {}) => this.rysMM({ lewa, gora, wynik, ...r }), wx = (g, M, wyn, r = {}) => this.rysWx({ g, M, wyn, ...r });
    const [tytul, rys] = {
      slownik: () => ['Słownik: numer i słowo', this.rysSlownik()], E: () => ['Tabela embeddingów, zaznaczone tokeny z tekstu', this.rysE()], W: () => ['Warstwa: dwie wagi i przesunięcie na następcę', this.rysW()], b: () => ['Warstwa: dwie wagi i przesunięcie na następcę', this.rysW()],
      Wq: () => ['Dwie małe macierze: pytanie i klucz', this.rysWqk()], Wk: () => ['Dwie małe macierze: pytanie i klucz', this.rysWqk()], tekst: () => ['Tekst rośnie, program widzi go w całości', this.rysCaly()], dodaj: () => ['Tekst rośnie, program widzi go w całości', this.rysCaly()],
      e: () => ['Każdy token tekstu wybiera swój wiersz', this.rysEt()], q: () => ['Pytanie: embedding ostatniego słowa razy Wq', wx('el', 'Wq', 'q')], K: () => ['Klucze: każdy embedding razy ta sama macierz', mm('e', 'WkT', 'K')], Q: () => ['Pytania: każdy embedding razy ta sama macierz', mm('e', 'WqT', 'Q')],
      o: () => ['Każdy klucz spotyka się z pytaniem', wx('q', 'K', 'o', { slowa: T })], O: () => ['Każde pytanie z każdym kluczem', mm('Q', 'KT', 'O', { kol: 1, cyfr: 1 })], a: () => ['Softmax: z ocen robią się udziały', this.rysSoftA()], x: () => ['Udział razy embedding, dodane w dół', this.rysSrW()], z: () => ['Dwie liczby wchodzą, siedem ocen wychodzi', wx('x', 'W', 'z', { slowa: 'nast', b: 1 })],
      maska: () => ['Maska: jedynka tam, gdzie wolno patrzeć', this.rysTT('M', 'maska')], O2: () => ['Oceny po masce', this.rysTT('Om', 'O')], A: () => ['Udziały: każdy wiersz daje razem 1', this.rysTT('A', 'A')], X: () => ['Wiersz A wybiera, z czego zrobić średnią', this.rysAE()], Z: () => ['Ta sama warstwa dla każdego wiersza X', mm('X', 'WT', 'Z', { kol: 7, cyfr: 1, b: 1 })],
      p: () => ['softmax', this.rysKol([['z', S.wer ? 'Z[−1]' : 'z'], ['exp', 'softmax', 50], ['ex', 'exp(z)'], ['÷ suma', '@suma:0', 84], ['p']])], nowy: () => ['Losowanie', this.rysKol([['p'], ['multinomial', 'multi', 112], ['nowy']])],
    }[l]?.() ?? ['Jeden obrót pętli', this.rysPetla()];
    $('#tytul-rys').textContent = tytul; $('#rys').innerHTML = rys; $('#gr-wniosek').innerHTML = zn(this.granice());
    const K = $('#kod'), akt = K.querySelectorAll('.akt');                  // kod przewija się tylko we własnym oknie
    if (akt.length && l !== this.przewiniete) { const a = akt[0].offsetTop - K.offsetTop, b = akt[akt.length - 1].offsetTop - K.offsetTop + 23; if (a < K.scrollTop + 40 || b > K.scrollTop + K.clientHeight - 60) K.scrollTop = a - Math.max(40, (K.clientHeight - (b - a)) / 3); }
    this.przewiniete = l;
  },
  slad() { const j = this.nast(); if (this.kolor !== j) { this.kolor = j; this.rysPlansza(j); } },
  gotoweZdanie: () => L.nowy[0] === 0 || L.krok[0] >= OBR - 1,
  rysTekst() {
    const D = S.tekst.length; $('#tekst').innerHTML = L.po.map((v, i) => `<span class="klocek w ${i === D ? 'nowy' : i === D - 1 ? 'pyta' : ''}" tabindex="0" data-w="@tk:${i}">${esc(SL[v])}<small>${v}</small>${i < D ? `<i class="miara"><i style="width:${(L.a[i] * 100).toFixed(1)}%"></i></i><small>${pc(L.a[i], 0)}</small>` : ''}</span>`).join('');
    $('#nastepny').textContent = this.gotoweZdanie() ? 'Nowe zdanie' : 'Następny token'; $('#dokonca').disabled = this.gotoweZdanie();
    document.querySelectorAll('[data-wersja]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.wersja === S.wer));
    const t = S.tekst.slice(1) + ''; $('#start').innerHTML = `<span>Ustaw tekst:</span>${this.poczatki.map((p, i) => `<button type="button" class="jasny" data-start="${i}" aria-pressed="${p + '' === t}">${p.length ? p.map(v => SL[v]).join(' ') : 'pusty'}</button>`).join('')}`;
    $('#miejsca').innerHTML = `<span>Suwaki dla:</span>${[...new Set(S.tekst)].map(v => `<button type="button" class="jasny" data-tok="${v}" aria-pressed="${v === this.wybrany()}">${v ? esc(SL[v]) : 'kropka'}</button>`).join('')}`;
    const p = $('#los input'); if (p) { p.value = S.los; $('#los output').textContent = fx(S.los); }
  },
  poczatki: [[], [1, 2], [4, 2], [1, 6, 2], [4, 6, 2], [1, 6, 6, 6, 2]],
  cieplo(j, N = 60) {                                        // szansa na następcę j, gdy średnia wypadnie w danym punkcie
    const k = [j, S.W, S.b] + '', m = (this.ciepla ??= new Map()); if (m.has(k)) return m.get(k); if (m.size > 60) m.clear();
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) d.data.set([226, 84, 74, Math.round(soft(ocenyS([-ZP + (i + .5) * 2 * ZP / N, ZP - (y + .5) * 2 * ZP / N], S.W, S.b))[j] * 165)], (y * N + i) * 4);
    g.putImageData(d, 0, 0); m.set(k, c.toDataURL()); return m.get(k);
  },
  rysPlansza(j) {
    const q = v => v.toFixed(1), [a, b] = [q(uX(L.x[0])), q(uY(L.x[1]))], zaj = S.E.flatMap(e => [[uX(e[0]), uY(e[1])], [uX(e[0]), uY(e[1]) - 14]]).concat(L.X.map(r => [uX(r[0]), uY(r[1])])),
      [nx, ny] = [[13, -8], [13, 16], [-21, -8], [-21, 16], [-4, -15], [-4, 25]].map(([p, r]) => [+a + p, +b + r]).filter(([p, r]) => p > 4 && p < BP - 12 && r > 14 && r < BP - 4).map(p => [Math.min(...zaj.map(t => Math.hypot(t[0] - p[0] - 4, t[1] - p[1] + 5))), p]).sort((p, r) => r[0] - p[0])[0][1];      // napis „x” tam, gdzie najdalej do innych punktów
    $('#tytul-plansza').textContent = `Dalej „${SL[j]}”, zależnie od x`;
    $('#plansza').innerHTML = this.plansza(w('heat', `<rect width="${BP}" height="${BP}" fill="transparent"/><image href="${this.cieplo(j)}" width="${BP}" height="${BP}" preserveAspectRatio="none"/>`) + this.osieP()
      + L.e.map((e, i) => w(`@a:${i}`, `<path class="traf" fill="none" d="M${q(uX(e[0]))} ${q(uY(e[1]))}L${a} ${b}"/><path class="nitka" style="stroke-width:${(.6 + 5 * L.a[i]).toFixed(1)}" d="M${q(uX(e[0]))} ${q(uY(e[1]))}L${a} ${b}"/>`)).join('') + [...new Set(L.tekst)].map(t => `<circle class="wOknie" cx="${q(uX(S.E[t][0]))}" cy="${q(uY(S.E[t][1]))}" r="10"/>`).join('')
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
  kolT: (X, Y, kw) => L.tekst.map((v, j) => w(`@tk:${j}`, txt(X + (j + .5) * kw, Y, SL[v], kw < 50 ? 'osm' : 'os', 'text-anchor="middle"'))).join(''),
  rysWqk() {
    const kw = 72, Y = 60; let t = '';
    [['Wq', 150, 'embedding → pytanie'], ['Wk', 480, 'embedding → klucz']].forEach(([n, X, nap]) => { t += tyt(X + kw, 18, n, null, 'text-anchor="middle"') + w(n, txt(X + kw, 42, nap, 'os', 'text-anchor="middle"')) + tens({ n, M: S[n], x: X, y: Y, kw }) + [0, 1].map(i => `<rect class="kolw" data-wiersz="${i}" data-war="${n}" x="${X - 2}" y="${Y + i * KH - 1}" width="${2 * kw + 4}" height="${KH + 2}"/>` + w(`@d:${n},0`, txt(X - 10, Y + (i + .5) * KH + 5, `liczba ${i}`, 'os', 'text-anchor="end"'))).join(''); });
    return svg(720, Y + 2 * KH + 10, t, 'Macierze pytania i klucza');
  },
  rysEt() {
    const kh = this.wys, kw = 76, X = 330, Y = 34, T = L.tekst.length; let t = tyt(X + kw, 18, 'e', null, 'text-anchor="middle"');
    t += L.tekst.map((v, i) => { const y = Y + (i + .5) * kh; return w(`@tk:${i}`, `<rect class="kom" x="150" y="${y - kh / 2}" width="96" height="${kh}" style="fill:var(--bg)"/>${txt(198, y + 5, `${v}  ${SL[v]}`, 'cyf')}`) + strz(`M250 ${y}H${X - 4}`, 'lekka') + (i ? '' : w('E', txt(287, y - 6, 'z tabeli', 'osm', 'text-anchor="middle"'))); }).join('') + tens({ n: 'e', M: L.e, x: X, y: Y, kw, kh });
    return svg(780, Y + T * kh + 10, t + L.e.map((_, i) => `<rect class="kolw" data-wiersz="${i}" data-war="e" x="${X - 2}" y="${Y + i * kh - 1}" width="${2 * kw + 4}" height="${kh + 2}"/>`).join(''), 'Embeddingi tekstu');
  },
  rysWx({ g, M, wyn, slowa, b }) {                              // wektor nad kolumnami macierzy, wynik po prawej: jeden wiersz to cały rachunek
    const kw = 66, X = 170, Y = 98, mac = L[M], R = mac.length, sr = Y + R * KH / 2, xr = X + 2 * kw; let t = tyt(X - 8, 32, g, g === 'el' ? 'e[−1]' : null, 'text-anchor="end"') + tens({ n: g, M: [L[g]], x: X, y: 10, os: 'r', kw }) + [0, 1].map(i => strz(`M${X + (i + .5) * kw} 46V${Y - 3}`, 'lekka')).join('') + tyt(X - 8, Y - 12, M, null, 'text-anchor="end"') + tens({ n: M, M: mac, x: X, y: Y, kw });
    t += slowa === 'nast' ? this.slowa(X - 8, Y, 'neu') : slowa ? this.miejscaT(X - 8, Y, KH) : '';
    const kolu = (n, x, nap) => tyt(x + kw / 2, Y - 12, n, nap, 'text-anchor="middle"') + tens({ n, M: kol(L[n]), x, y: Y, os: 'p', kw }), a = xr + 96, klm = { Wq: 'malpaq', K: 'malpao', W: 'malpa' }[M]; let kon = a + kw;
    t += strz(`M${xr + 3} ${sr}H${xr + 24}`) + strz(`M${xr + 68} ${sr}H${a - 3}`); let ow = owal(xr + 26, sr, 40, '@', klm, 'akt');
    if (b) { const bx = a + kw + 74, z = bx + kw + 40; t += kolu('m', a, 'W @ x') + kolu('b', bx) + strz(`M${bx + kw + 3} ${sr}H${z - 3}`) + kolu('z', z); ow += owal(a + kw + 20, sr, 34, '+', 'plus', 'akt'); kon = z + kw; } else t += kolu(wyn, a);
    return svg(Math.max(720, kon + 10), Y + R * KH + 12, t + `<rect id="pasmo" data-y="${Y}" x="${X - 3}" width="${kon - X + 6}" height="${KH}"/>` + ow, 'Macierz razy wektor');
  },
  rysMM({ lewa, gora, wynik, kol: kolumny, cyfr = 2, b }) {      // macierz razy macierz: lewa z lewej, druga nad wynikiem, pole wyniku leży na przecięciu
    const T = L.tekst.length, n = L[gora][0].length, kw = 62, kw2 = n > 7 ? 50 : kw, X = 96, Xz = X + 2 * kw + 70, Yw = 46, Yb = Yw + 2 * KH + 22, Y = (b ? Yb + KH : Yw + 2 * KH) + 38, podp = { WqT: 'Wq.T', WkT: 'Wk.T', KT: 'K.T', WT: 'W.T' }[gora]; let t = tyt(Xz - 8, Yw + 22, gora, podp, 'text-anchor="end"');
    t += kolumny === 7 ? SL.map((s, j) => w(`@sl:${j}`, txt(Xz + (j + .5) * kw2, Yw - 9, s, 'os', 'text-anchor="middle"'))).join('') : kolumny ? this.kolT(Xz, Yw - 9, kw2) : ''; t += tens({ n: gora, M: L[gora], x: Xz, y: Yw, kw: kw2 });
    if (b) t += tyt(Xz - 30, Yb + 22, 'b', null, 'text-anchor="end"') + w('plusZ', txt(Xz - 14, Yb + 23, '+', '', 'text-anchor="middle"')) + tens({ n: 'b', M: [S.b], x: Xz, y: Yb, os: 'r', kw: kw2 });
    t += tyt(X, Y - 10, lewa) + this.miejscaT(X - 8, Y, KH) + tens({ n: lewa, M: L[lewa], x: X, y: Y, kw }) + tyt(Xz, Y - 10, wynik) + tens({ n: wynik, M: L[wynik], x: Xz, y: Y, kw: kw2, cyfr });
    return svg(Math.max(720, Xz + n * kw2 + 10), Y + T * KH + 10, t + `<rect id="pasmo" data-y="${Y}" x="${X - 3}" width="${Xz + n * kw2 - X + 6}" height="${KH}"/>` + owal(X + 2 * kw + 14, Y + T * KH / 2, 40, '@', { Z: 'malpaX', O: 'malpaO' }[wynik] ?? 'malpaM', 'akt'), 'Macierz razy macierz');
  },
  rysSoftA() {
    const T = L.tekst.length, Y = 40, kw = 92, sr = Y + T * KH / 2; let x = 110, t = this.miejscaT(x - 8, Y, KH);
    const kolu = (n, nap, cyfr) => { t += tyt(x + kw / 2, Y - 14, n, nap, 'text-anchor="middle"') + tens({ n, M: kol(L[n]), x, y: Y, os: 'p', kw, cyfr }); x += kw; }, dz = (nap, kl, sz) => { t += strz(`M${x + 3} ${sr}H${x + 18}`) + strz(`M${x + 20 + sz} ${sr}H${x + 37 + sz}`) + owal(x + 20, sr, sz, nap, kl, 'akt'); x += sz + 40; };
    kolu('o', null, 2); dz('exp', 'softmax', 50); kolu('ea', 'exp(o)', 3); dz('÷ suma', '@sa:0', 84); kolu('a', null, 3);
    return svg(Math.max(720, x + 20), Y + T * KH + 12, t + `<rect id="pasmo" data-y="${Y}" x="107" width="${x - 104}" height="${KH}"/>`, 'Softmax z ocen słów');
  },
  rysSrW() {
    const T = L.tekst.length, Y = 40, kw = 70, Yx = Y + T * KH + 40, xa = 110, xe = xa + kw + 60, xu = xe + 2 * kw + 60, mx = Math.max(...L.u.flat().map(Math.abs), .01), sr = Y + T * KH / 2; let t = this.miejscaT(xa - 8, Y, KH) + tyt(xa + kw / 2, Y - 14, 'a', null, 'text-anchor="middle"') + tens({ n: 'a', M: kol(L.a), x: xa, y: Y, os: 'p', kw, cyfr: 3 }) + tyt(xe + kw, Y - 14, 'e', null, 'text-anchor="middle"') + tens({ n: 'e', M: L.e, x: xe, y: Y, kw }) + w('u', txt(xu + kw, Y - 14, 'udział × embedding', 'os', 'text-anchor="middle"')) + tens({ n: 'u', M: L.u, x: xu, y: Y, kw });
    t += strz(`M${xe + 2 * kw + 6} ${sr}H${xu - 6}`) + [0, 1].map(k => strz(`M${xu + (k + .5) * kw} ${Y + T * KH + 3}V${Yx - 4}`) + this.pole(`@x:${k}`, xu + k * kw, Yx, kw, L.x[k], Math.max(mx, ...L.x.map(Math.abs)))).join('') + tyt(xu - 10, Yx + 22, 'x', null, 'text-anchor="end"') + w('u', txt(xu + 2 * kw + 12, Yx - 14, 'dodane w dół', 'os'));
    return svg(780, Yx + KH + 10, t + `<rect id="pasmo" data-y="${Y}" x="${xa - 3}" width="${xu + 2 * kw - xa + 6}" height="${KH}"/>` + owal(xa + kw + 10, sr, 40, '@', 'malpaa', 'akt'), 'Średnia ważona');
  },
  tabT(n, X, Y, kw, cyfr = 2) {                                  // tabela słowo na słowo; null to minus nieskończoność
    return this.kolT(X, Y - 9, kw) + this.miejscaT(X - 8, Y, KH) + tens({ n, M: L[n].map(r => r.map(v => v ?? 0)), x: X, y: Y, kw, cyfr, jest: (r, c) => L[n][r][c] !== null }) + L[n].flatMap((r, i) => r.map((v, j) => (v === null ? w(`@${n}:${i},${j}`, `<rect class="kom" x="${X + j * kw}" y="${Y + i * KH}" width="${kw}" height="${KH}" style="fill:var(--plane)"/>${txt(X + (j + .5) * kw, Y + (i + .5) * KH + 5, '−∞', 'cyf')}`) : ''))).join('');
  },
  rysTT(n, nap) {
    const T = L.tekst.length, kw = T > 7 ? 50 : 64, X = 150, Y = 62;
    return svg(Math.max(720, X + T * kw + 20), Y + T * KH + 10, tyt(X, 18, n, nap) + w('OO', txt(X + 150, 18, 'wiersz: kto pyta, kolumna: kogo', 'os')) + this.tabT(n, X, Y, kw, n === 'A' ? 2 : 1) + `<rect id="pasmo" data-y="${Y}" x="${X - 3}" width="${T * kw + 6}" height="${KH}"/>`, 'Tabela: kto pyta kogo');
  },
  rysAE() {
    const T = L.tekst.length, kw = T > 7 ? 46 : 54, X = 70, Y = 62, sr = Y + T * KH / 2, a = X + T * kw, e = a + 128, x = e + 176, k2 = 58; let t = tyt(X, 18, 'A') + this.tabT('A', X, Y, kw);
    t += tyt(e, 18, 'e') + this.miejscaT(e - 8, Y, KH) + tens({ n: 'e', M: L.e, x: e, y: Y, kw: k2 }) + strz(`M${e + 2 * k2 + 4} ${sr}H${x - 4}`) + tyt(x, 18, 'X') + tens({ n: 'X', M: L.X, x, y: Y, kw: k2 }) + owal(a + 12, sr, 40, '@', 'malpaA', 'akt');
    return svg(Math.max(720, x + 2 * k2 + 24), Y + T * KH + 10, t + `<rect id="pasmo" data-y="${Y}" x="${X - 3}" width="${T * kw + 6}" height="${KH}"/>` + L.tekst.map((_, i) => `<rect class="kolw" data-wiersz="${i}" data-war="X" x="${x - 3}" y="${Y + i * KH}" width="${2 * k2 + 6}" height="${KH}"/>`).join(''), 'Macierz udziałów razy embeddingi tekstu');
  },
  rysPetla() {
    const T = L.tekst.length, kh = Math.min(KH, 270 / T), Y = 34, sr = Y + 3.5 * KH + 14, D = Math.max(sr + 3.5 * KH, sr + T * kh / 2); let x = 8, t = '';
    const pole = (n, kw, cyfr = 2, kh_ = KH, nap) => { const M = L[n], y = sr - M.length * kh_ / 2; t += tyt(x + kw / 2, y - 10, n, nap, 'text-anchor="middle"') + tens({ n, M: kol(M), x, y, os: 'p', kw, kh: kh_, cyfr }); x += kw; }, dz = (nap, kl, sz) => { t += strz(`M${x} ${sr}H${x + 14}`) + owal(x + 14, sr, sz, nap, kl) + strz(`M${x + 14 + sz} ${sr}H${x + 28 + sz}`); x += 28 + sz; };
    pole('tekst', 54, 2, kh); dz('q · k', 'uwaga', 60); pole('a', 60, 2, kh, S.wer ? 'A[−1]' : 'a'); dz('@ e', S.wer ? 'malpaA' : 'malpaa', 44); pole('x', 56, 2, KH, S.wer ? 'X[−1]' : 'x'); dz('W, b', 'warstwa', 56); x += 60; t += this.slowa(x - 6, sr - 3.5 * KH);
    pole('z', 58, 2, KH, S.wer ? 'Z[−1]' : 'z'); dz('softmax', 'softmax', 74); pole('p', 60, 3); dz('losuj', 'multi', 60); const nx = x; pole('nowy', 54);
    t += strz(`M${nx + 27} ${sr + KH / 2 + 3}V${D + 26}H35V${sr + T * kh / 2 + 4}`) + w('petlaR', txt(440, D + 20, 'dopisz do tekstu i powtórz', 'os', 'text-anchor="middle"'));
    return svg(x + 10, D + 36, t, 'Jeden obrót pętli: tekst, udziały, średnia ważona, warstwa, oceny, prawdopodobieństwa, nowy token');
  },

  // ---------- sekcje pod pulpitem ----------
  rysUdzialy() {
    const T = L.tekst.length, kw = 56, X = 76, X2 = X + T * kw + 130, Y = 62;
    $('#udzialy').innerHTML = svg(Math.max(780, X2 + T * kw + 10), Y + T * KH + 10, w('A8', txt(X, 18, 'część 8: po równo', 'tyt')) + this.tabT('A8', X, Y, kw) + w('A', txt(X2, 18, 'część 9: policzone ze słów', 'tyt')) + this.tabT('A', X2, Y, kw), 'Równe udziały i udziały z uwagi');
    const i = L.a.indexOf(Math.max(...L.a)); $('#ud-wniosek').innerHTML = zn(`W ostatnim wierszu pyta ${q_(S.tekst.at(-1))}. Najwięcej bierze ze słowa ${q_(S.tekst[i])}, {@a:${i}|${pc(L.a[i])}}, a po równo byłoby ${pc(1 / T)}.`);
  },
  rysKto() {
    const k = [S.E, S.Wq, S.Wk] + ''; if (k === this.ktoK) return; this.ktoK = k;
    $('#kto').innerHTML = svg(620, 44 + 7 * KH + 34, this.tabela({ n: 'OO', M: L.OO, X: 100, Y: 58, kw: 70 }) + w('OO', txt(100, 18, 'wiersz: kto pyta, kolumna: czyj klucz', 'os')), 'Oceny wszystkich par słów');
    const r = L.OO[2], f = j => `{@OO:2,${j}|${fx(r[j], 1)}}`; $('#kto-wniosek').innerHTML = zn(`Spójrz na wiersz „lubi”: „kot” ma ${f(1)}, „pies” ${f(4)}, a „bardzo” ${f(6)}. Softmax podnosi e do tych potęg, więc różnica kilku punktów znaczy już „prawie wszystko” i „prawie nic”. Najwyżej są „mleko” i „kość”, ale one stoją dopiero za „lubi”, więc ta ocena w poprawnym zdaniu nigdy się nie przydaje i nauka jej nie pilnowała.`);
  },
  rysRoz() {
    const k = [S.E, S.Wq, S.Wk, S.W, S.b] + ''; if (k === this.rozK) return; this.rozK = k;
    const A = 56, B = 690, G = 24, D = 230, N = 20, xx = n => A + 14 + n / N * (B - A - 28), yy = v => D - v * (D - G), P = [t => pS(S, t), pSrednia].map(f => Array.from({ length: N + 1 }, (_, n) => f(dolicz(n))[3]));
    let t = w('rozOs', `<path class="siatka" d="M${A} ${G - 6}V${D}H${B}"/>` + [0, .5, 1].map(v => txt(A - 8, yy(v) + 4, pc(v), 'os', 'text-anchor="end"')).join('') + [0, 5, 10, 15, 20].map(n => txt(xx(n), D + 18, n, 'os', 'text-anchor="middle"')).join('') + txt((A + B) / 2, D + 38, 'ile razy „bardzo” między „kot” a „lubi”', 'os', 'text-anchor="middle"'));
    P.forEach((r, s) => { t += `<path class="seria${s}" d="M${r.map((v, n) => `${xx(n).toFixed(1)} ${yy(v).toFixed(1)}`).join('L')}"/>` + r.map((v, n) => w(`@roz:${s},${n}`, `<circle cx="${xx(n).toFixed(1)}" cy="${yy(v).toFixed(1)}" r="4.5"/>`, `kr${s}`)).join(''); });
    t += [0, 1].map(s => w(`roz${s}`, `<circle cx="${B + 18}" cy="${60 + s * 28}" r="5"/>` + txt(B + 30, 65 + s * 28, s ? 'średnia (8)' : 'uwaga (9)', 'os'), `kr${s}`)).join('');
    $('#roz').innerHTML = svg(840, 278, t, 'Szansa na mleko zależnie od liczby słów bardzo');
    $('#roz-wniosek').innerHTML = zn(`Przy 20 słowach „bardzo” średnia daje „mleku” ${pc(P[1][N])}, a uwaga ${pc(P[0][N])}. „Kot” ma wtedy udział ${pc(uwaga(S, dolicz(N)).a[1])}, a nie 1/23. W nauce program widział „bardzo” najwyżej raz. Nauczył się nie tego, gdzie stoi zwierzę, tylko po czym je poznać.`);
  },

  // ---------- inne zapisy ----------
  zapisy: [
    ['Oceny o', 'Pytanie razy każdy klucz.', [
      ['{K} {malpao|@} {q}', ['K', 'q', 'o'], 'Zapis z programu.'], ['{q} {malpaL|@} {K}{transp|.T}', ['q', 'KT', 'o'], 'Wektor z lewej, więc macierz trzeba obrócić. Tak samo wygląda jeden wiersz tabeli O.'],
      ['{nawiasG|(}{K} {razyP|*} {q}{nawiasG|)}{sum|.sum}{nawias|(}{dimS|dim}{rownaP|=}{dimP|1}{nawias|)}', ['K', 'q', 'o'], 'Pole po polu i suma w każdym wierszu, bez znaku @.']]],
    ['Średnia ważona x', 'Udział razy embedding, wszystko dodane.', [
      ['{a} {malpaa|@} {e}', ['a', 'e', 'x'], 'Zapis z programu.'], ['{nawiasG|(}{a}{wKol|[:, None]} {razyP|*} {e}{nawiasG|)}{sum|.sum}{nawias|(}{dimS|dim}{rownaP|=}{dimW|0}{nawias|)}', ['a1', 'e', 'x'], 'Dokładnie to, co pokazuje rysunek: przemnóż wiersze, dodaj w dół.'], ['{e}{transp|.T} {malpaE|@} {a}', ['eT', 'a', 'x'], 'Macierz z lewej, więc to ona się obraca.']]],
    ['Wszystkie średnie X', 'Ostatnia wersja to gotowa funkcja. Duże modele zwykle korzystają właśnie z niej.', [
      ['{torch}{kropka|.}{softmax}{nawias|(}{Om|O}, {dim}{rownaP|=}{dim1|1}{nawias|)} {malpaA|@} {e}', ['Om', 'e', 'X'], 'Dwie linie z programu w jednej.'],
      ['{torch}{kropka|.}{stack}{nawias|(}{listaE|[}{torch}{kropka|.}{softmax}{nawias|(}{K}{wycinek|[:}{iR|i} {plusJ|+} {jedenA|1}{wycinek|]} {malpao|@} {Q}{wiersz|[}{iR|i}{wiersz|]}, {dim}{rownaP|=}{dim0|0}{nawias|)} {malpaa|@} {e}{wycinek|[:}{iR|i} {plusJ|+} {jedenA|1}{wycinek|]} {pForO|for} {iR|i} {pForO|in} {range}{nawias|(}{len}{nawias|(}{tekst}{nawias|)}{nawias|)}{listaE|]}{nawias|)}', ['Q', 'K', 'e', 'X'], 'Pętla: każde słowo pyta tylko te, które już stoją, więc maska nie jest potrzebna.'],
      ['{torch}{kropka|.}{nnF|nn.functional}{kropka|.}{sdpa|scaled_dot_product_attention}{nawias|(}{Q}, {K}, {e}, {isc|is_causal}{rownaP|=}{prawda|True}, {scale}{rownaP|=}{jedenS|1.0}{nawias|)}', ['Q', 'K', 'e', 'X'], 'Maska, softmax i mnożenie w jednym wywołaniu.']]],
  ],
  rysZapisy() {
    if (this.zapT === S.tekst.length) return; this.zapT = S.tekst.length;
    $('#zapisy').innerHTML = '<h2>Inne zapisy tego samego</h2>' + this.zapisy.map(([t, o, w_]) => `<h3>${esc(t)}</h3><p class="tekst">${esc(o)}</p><div class="przewin"><table class="wzory"><tr><th>Kod</th><th>Kształty po drodze</th><th>Co się dzieje</th></tr>${w_.map(([a, b, c]) => `<tr><td class="k">${zn(a)}</td><td class="k">${zn(b.slice(0, -1).map(ks).join(', ') + ' {strzK|→} ' + ks(b.at(-1)))}</td><td>${esc(c)}</td></tr>`).join('')}</table></div>`).join('');
  },

  // ---------- równania ----------
  rysWzory() {
    const J = mw('jM', mi('j')), I = mw('iM', mi('i')), R = mw('rownaM', mo('=')), OK = mw('okolo', mo('≈')), PL = mw('plusM', mo('+')), n = (k, v, cy = 3) => mw(k, mn(fx(v, cy))), wek = q => mw(q + 'M', mWek(q)), od = '<mspace width="0.2em"/>', Tt = (q) => mw(q + 'TM', `<msup>${q.length > 1 ? `<msub><mrow>${mWek('W')}</mrow><mrow>${mi(q[1])}</mrow></msub>` : mWek(q)}<mo>⊤</mo></msup>`);
    const el = (a, ind) => `<msub><mrow>${mi(a)}</mrow><mrow>${ind}</mrow></msub>`, wier = (q, cy = 2) => mMac([L[q].map((v, i) => n(`@${q}:${i}`, v, cy))]), macM = (q, cy = 2) => mMac(L[q].map((r, a) => r.map((v, b) => (v === null ? mw(`@${q}:${a},${b}`, mn('−∞')) : n(`@${q}:${a},${b}`, v, cy))))), exp = t => `<msup>${mw('eM', mi('e'))}${t}</msup>`, et = mw('eEM', mWek('e')), eo = mw('eoM', `<msub><mrow>${mWek('e')}</mrow><mrow>${mi('T') + mo('−') + mn(1)}</mrow></msub>`), ei = mw('eiM', `<msub><mrow>${mWek('e')}</mrow><mrow>${mi('i')}</mrow></msub>`), smax = mw('softM', '<mi mathvariant="normal">softmax</mi>'), nL = mo('('), nP = mo(')');
    const r = (a, c, k) => `<tr><td>${math(a, 1)}<div class="k podR">${zn(k)}</div></td><td><div>${math(c, 1)}</div></td></tr>`, s = L.a.indexOf(Math.max(...L.a)), ai = mw('aiM', el('a', mi('i')));
    let t = r(wek('q') + R + eo + od + Tt('Wq'), wek('q') + R + wier('el') + macM('WqT') + OK + wier('q'), '{Wq} {malpaq|@} {e}{ostatniE|[-1]}');
    t += r(wek('K') + R + et + od + Tt('Wk'), wek('K') + R + macM('e') + macM('WkT') + OK + macM('K'), '{e} {malpaM|@} {Wk}{transp|.T}');
    t += r(wek('o') + R + wek('q') + od + Tt('K'), wek('o') + OK + wier('q') + macM('KT') + OK + wier('o'), '{K} {malpao|@} {q}');
    t += r(ai + R + `<mfrac>${exp(mw('oiM', el('o', mi('i'))))}<mrow><munder>${mw('sigma', mo('∑'))}<mrow>${J}</mrow></munder>${exp(mw('ojM', el('o', mi('j'))))}</mrow></mfrac>`, mw(`@a:${s}`, el('a', mn(s))) + OK + `<mfrac>${n('@ea:' + s, L.ea[s])}${n('@sa:0', L.sa[0])}</mfrac>` + OK + n('@a:' + s, L.a[s]), '{torch}{kropka|.}{softmax}{nawias|(}{o}, {dim}{rownaP|=}{dim0|0}{nawias|)}');
    t += r(wek('x') + R + `<munder>${mw('sigma', mo('∑'))}<mrow>${I}</mrow></munder>` + ai + od + ei + R + wek('a') + od + et, wek('x') + OK + wier('a') + macM('e') + OK + wier('x'), '{a} {malpaa|@} {e}');
    t += r(wek('z') + R + wek('x') + od + Tt('W') + PL + wek('b'), wek('z') + OK + wier('x') + macM('WT') + PL + wier('b') + OK + wier('z', 1), '{x} {malpaL|@} {W}{transp|.T} {plus|+} {b}');
    t += '<tr class="grupa"><th colspan="2">Wszystkie słowa naraz</th></tr>';
    t += r(wek('O') + R + wek('Q') + od + Tt('K') + PL + wek('M'), wek('O') + OK + macM('Q') + macM('KT') + PL + wek('M') + OK + macM('Om'), '{nawiasG|(}{Q} {malpaO|@} {K}{transp|.T}{nawiasG|)}{fill|.masked_fill}{nawias|(}{maska} {rowneM|==} {zeroM|0}, {float}{nawias|(}{minf|"-inf"}{nawias|)}{nawias|)}');
    t += r(wek('X') + R + smax + nL + wek('Q') + od + Tt('K') + PL + wek('M') + nP + od + et, wek('X') + OK + macM('A') + macM('e') + OK + macM('X'), '{torch}{kropka|.}{softmax}{nawias|(}{Om|O}, {dim}{rownaP|=}{dim1|1}{nawias|)} {malpaA|@} {e}').replace(/<mo>[()]<\/mo>/g, m => mw('nawM', m));
    $('#wzory').innerHTML = `<h2>Zapis matematyczny</h2><p class="tekst">Wektory są wierszami, a numery liczą się od zera, jak w kodzie. ${math(wek('M'))} to maska: zera tam, gdzie wolno patrzeć, i minus nieskończoność tam, gdzie nie wolno. Ostatnie równanie to słynny wzór na uwagę, bez dwóch rzeczy, o których piszemy na końcu strony.</p><div class="przewin"><table class="wzory szer"><tr class="naglowek"><th>Równanie, a pod nim kod</th><th>Z obecnymi liczbami</th></tr>${t}</table></div>`;
  },

  // ---------- nauka ----------
  uczKod: (() => {
    const T = '{torch}{kropka|.}', zd = i => `{zdN${i}|"${ZDANIA[i]}"}`, P = '            ', rn = a => `${T}{randn}{nawias|(}${a}, {dwaS|2}{nawias|)}`, lr = `{minusG|-} {lr|${KROK}} {razyL|*}`, out = (a, b) => `${T}{outer}{nawias|(}${a}, ${b}{nawias|)}`;
    return [`{zdania} {rowna|=} {listaS|[}${zd(0)}, ${zd(1)},`, `          ${zd(2)}, ${zd(3)}{listaS|]}`, '',
      `${T}{seed|manual_seed}{nawias|(}{ziarno|${ZIARNO}}{nawias|)}`, `{E}, {Wq}, {Wk} {rowna|=} ${rn('{siedem|7}')}, ${rn('{dwaS|2}')}, ${rn('{dwaS|2}')}`, `{W}, {b} {rowna|=} ${T}{zeros}{nawias|(}{siedem|7}, {dwaS|2}{nawias|)}, ${T}{zeros}{nawias|(}{siedem|7}{nawias|)}`, '',
      `{pFor|for} {runda} {pFor|in} {range}{nawias|(}{sRund|${RUND}}{nawias|)}{pFor|:}`, '    {pFor|for} {zdanie} {pFor|in} {zdania}{pFor|:}', '        {numeryZ|numery} {rowna|=} {listaT|[}{zeroT|0}{listaT|]} {plusL|+} {listaN|[}{slownik}{kropkaL|.}{index}{nawias|(}{sPetli|s}{nawias|)} {pForG|for} {sPetli|s} {pForG|in} {zdanie}{split|.split()}{listaN|]}',
      '        {pFor|for} {iU|i} {pFor|in} {range}{nawias|(}{jedenI|1}, {len}{nawias|(}{numeryZ|numery}{nawias|)}{nawias|)}{pFor|:}', `${P}{tokenyU|tokeny}, {celU|cel} {rowna|=} {numeryZ|numery}{wycinek|[:}{iU|i}{wycinek|]}, {numeryZ|numery}{indeks|[}{iU|i}{indeks|]}`,
      `${P}{eU|e} {rowna|=} {E}{wierszeU|[}{tokenyU|tokeny}{wierszeU|]}`, `${P}{qU|q}, {KU|K} {rowna|=} {Wq} {malpaq|@} {eU|e}{ostatniU|[-1]}, {eU|e} {malpaM|@} {Wk}{transp|.T}`, `${P}{aU|a} {rowna|=} ${T}{softmax}{nawias|(}{KU|K} {malpao|@} {qU|q}, {dim}{rownaP|=}{dim0|0}{nawias|)}`, `${P}{xU|x} {rowna|=} {aU|a} {malpaa|@} {eU|e}`, `${P}{pU|p} {rowna|=} ${T}{softmax}{nawias|(}{W} {malpa|@} {xU|x} {plus|+} {b}, {dim}{rownaP|=}{dim0|0}{nawias|)}`, '',
      `${P}{dzU|dz} {rowna|=} {pU|p} {minusT|-} ${T}{eye}{nawias|(}{siedem|7}{nawias|)}{wierszE|[}{celU|cel}{wierszE|]}`, `${P}{dxU|dx} {rowna|=} {dzU|dz} {malpaL|@} {W}`, `${P}{daU|da} {rowna|=} {eU|e} {malpaE|@} {dxU|dx}`, `${P}{doU|do} {rowna|=} {aU|a} {razyP|*} {nawiasG|(}{daU|da} {minusS|-} {aU|a} {malpaW|@} {daU|da}{nawiasG|)}`, `${P}{dqU|dq} {rowna|=} {doU|do} {malpaL|@} {KU|K}`,
      `${P}{deU|de} {rowna|=} ${out('{aU|a}', '{dxU|dx}')} {plusD|+} ${out('{doU|do}', '{qU|q} {malpaL|@} {Wk}')}`, `${P}{deU|de}{ostatniU|[-1]} {plusR|+=} {dqU|dq} {malpaL|@} {Wq}`, '',
      `${P}{W}, {b} {rowna|=} {W} ${lr} ${out('{dzU|dz}', '{xU|x}')}, {b} ${lr} {dzU|dz}`, `${P}{Wq} {rowna|=} {Wq} ${lr} ${out('{dqU|dq}', '{eU|e}{ostatniU|[-1]}')}`, `${P}{Wk} {rowna|=} {Wk} ${lr} ${out('{qU|q}', '{doU|do} {malpaL|@} {eU|e}')}`,
      `${P}{pFor|for} {jU|j}, {tU|t} {pFor|in} {enum|enumerate}{nawias|(}{tokenyU|tokeny}{nawias|)}{pFor|:}`, `${P}    {E}{wierszZ|[}{tU|t}{wierszZ|]} {rowna|=} {E}{wiersz|[}{tU|t}{wiersz|]} ${lr} {deU|de}{wiersz|[}{jU|j}{wiersz|]}`];
  })(),
  rysUczenie() {
    const o = poR(S.n); $('#runda').value = S.n; $('#ucz-runda').innerHTML = `${h('runda', 'po rundzie')} <b>${S.n}</b>, średni błąd: ${h('@ub:0', fx(o.blad, 3))}, poprawne zdania: ${h('@us:0', pc(o.sz))}`;
    if (this.uczN === S.n) return; this.uczN = S.n;
    const kr = TOR.slice(0, S.n / CO + 1).filter((_, i) => i % 2 === 0 || i === S.n / CO);
    $('#ucz-plansza').innerHTML = this.plansza(this.osieP() + SL.map((_, i) => w(`@uE:${i}`, `<path class="slad" d="M${kr.map(q => `${uX(q.E[i][0]).toFixed(1)} ${uY(q.E[i][1]).toFixed(1)}`).join('L')}"/>`)).join('') + this.punkty(o.E, 'uE', -1, [0, 4, 5]), 'Droga tokenów w czasie nauki');
    const A = 44, B = 420, G = 30, D = 190, mx = TOR[0].blad, xx = i => A + i / RUND * (B - A), yy = v => D - v / mx * (D - G);
    $('#ucz-blad').innerHTML = svg(430, 214, w('ukrzywa', txt(8, 16, 'średni błąd', 'os') + `<path class="siatka" d="M${A} ${G - 6}V${D}H${B}"/>` + txt(A - 6, G + 5, fx(mx), 'osm', 'text-anchor="end"') + txt(A - 6, D + 4, '0', 'osm', 'text-anchor="end"') + [0, 500, 1000, 1500, 2000].map(v => txt(v === RUND ? B - 6 : xx(v), D + 16, v, 'osm', 'text-anchor="middle"')).join('') + `<path class="wek cienka" d="M${TOR.map((q, i) => `${xx(i * CO).toFixed(1)} ${yy(Math.min(q.blad, mx * 1.1)).toFixed(1)}`).join('L')}"/>`)
      + w('minimum', `<path class="minim" d="M${A} ${yy(NAJS)}H${B}"/>` + txt(B, yy(NAJS) + 17, `najmniej, ile się da: ${fx(NAJS, 3)}`, 'os', 'text-anchor="end"')) + w('@ub:0', `<circle class="pkt" cx="${xx(S.n)}" cy="${yy(Math.min(o.blad, mx * 1.1))}" r="6"/>`), 'Średni błąd po kolejnych rundach');
    const [ok, cel] = this.przyklad, u = poprawkaS(o, ok, cel), M = mw('minusM', mo('−')), R = mw('rownaM', mo('=')), OK = mw('okolo', mo('≈')), PL = mw('plusM', mo('+')), LE = mw('strzM', mo('←')), LR = mw('lrM', mn(fx(KROK))), od = '<mspace width="0.2em"/>', d = (k, t) => mw(k, mWek(t)), T_ = (k, t) => mw(k, `<msup>${mWek(t)}<mo>⊤</mo></msup>`), dz = d('ndzM', 'dz'), dx = d('ndxM', 'dx'), da = d('ndaM', 'da'), dO = d('ndoM', 'do'), dq = d('ndqM', 'dq'), de = d('ndeM', 'de'), W = d('WM', 'W'), x = d('xM', 'x'), aw = d('aM', 'a'), qw = d('qM', 'q'), K = d('KM', 'K'), et = d('eEM', 'e'), eo = mw('eoM', `<msub><mrow>${mWek('e')}</mrow><mrow>${mn(2)}</mrow></msub>`), wq = d => mw(`${d}M`, `<msub><mrow>${mWek('W')}</mrow><mrow>${mi(d[1])}</mrow></msub>`), pw = mw('odotM', mo('⊙')), nl = mw('nawM', mo('(')), np = mw('nawM', mo(')'));
    const n = (k, v) => mw(k, mn(fx(v, 3))), wi = (k, v) => mMac([v.map((a, i) => n(`@${k}:${i}`, a))]), ma = (k, V) => mMac(V.map((q, a) => q.map((v, b) => n(`@${k}:${a},${b}`, v)))), kolu = (k, v) => mMac(v.map((a, i) => [n(`@${k}:${i}`, a)])), code = p => this.uczKod.map(q => q.trim()).find(q => q.startsWith(p)), r = (a, c, k) => `<tr><td>${math(a, 1)}<div class="k podR">${zn(code(k))}</div></td><td><div>${math(c, 1)}</div></td></tr>`;
    $('#ucz-wzory').innerHTML = `<table class="wzory szer"><tr class="naglowek"><th>Poprawka: po ${esc(bezK(ok))} stoi ${esc(q_(cel))}</th><th>Z liczbami po rundzie ${S.n}</th></tr>`
      + r(dz + R + d('pM', 'p') + M + d('tM', 't'), dz + OK + wi('np', u.p) + M + wi('nt', SL.map((_, i) => +(i === cel))), '{dzU|dz} {rowna') + r(dx + R + dz + od + W, dx + OK + wi('nd', u.dz) + ma('nW', o.W) + OK + wi('ng', u.dx), '{dxU|dx} {rowna')
      + r(da + R + dx + od + T_('eTM', 'e'), da + OK + wi('ng', u.dx) + mMac([0, 1].map(k => u.e.map((q, i) => n(`@ne:${i},${k}`, q[k])))) + OK + wi('nA', u.da), '{daU|da} {rowna') + r(dO + R + aw + pw + nl + da + M + aw + od + T_('daTM', 'da') + np, dO + OK + wi('na', u.a) + pw + nl + wi('nA', u.da) + M + (u.sr < 0 ? nl + n('@ns:0', u.sr) + np : n('@ns:0', u.sr)) + np + OK + wi('no', u.dO), '{doU|do} {rowna')
      + r(dq + R + dO + od + K, dq + OK + wi('no', u.dO) + ma('nK', u.K) + OK + wi('nq', u.dq), '{dqU|dq} {rowna') + r(de + R + T_('aTM', 'a') + dx + PL + T_('doTM', 'do') + nl + qw + od + wq('Wk') + np, de + OK + kolu('na', u.a) + wi('ng', u.dx) + PL + kolu('no', u.dO) + wi('nr', u.qk), '{deU|de} {rowna')
      + r(mw('deoM', `<msub><mrow>${mWek('de')}</mrow><mrow>${mn(2)}</mrow></msub>`) + LE + mw('deoM', `<msub><mrow>${mWek('de')}</mrow><mrow>${mn(2)}</mrow></msub>`) + PL + dq + od + wq('Wq'), dq + od + wq('Wq') + OK + wi('nR', u.qq) + mw('strzP', '<mtext>,&nbsp;więc&nbsp;</mtext>') + de + OK + ma('nE', u.de), '{deU|de}{ostatniU')
      + r(wq('Wq') + LE + wq('Wq') + M + LR + T_('dqTM', 'dq') + eo, T_('dqTM', 'dq') + eo + OK + kolu('nq', u.dq) + mMac([u.e[2].map((v, k) => n(`@ne:2,${k}`, v))]) + OK + ma('nG', u.dWq), '{Wq} {rowna') + r(wq('Wk') + LE + wq('Wk') + M + LR + T_('qTM', 'q') + nl + dO + od + et + np, T_('qTM', 'q') + nl + dO + od + et + np + OK + kolu('nQ', u.q) + wi('nf', u.doe) + OK + ma('nH', u.dWk), '{Wk} {rowna')
      + r(W + LE + W + M + LR + T_('dzTM', 'dz') + x, T_('dzTM', 'dz') + x + OK + kolu('nd', u.dz) + wi('nx', u.x) + OK + mMac(u.dz.map((v, i) => u.x.map((y, k) => n(`@nw:${i},${k}`, v * y)))), '{W}, {b} {rowna|=} {W}')
      + r(mw('EiM', `<msub><mrow>${mWek('E')}</mrow><mrow>${mi('t')}</mrow></msub>`) + LE + mw('EiM', `<msub><mrow>${mWek('E')}</mrow><mrow>${mi('t')}</mrow></msub>`) + M + LR + mw('dejM', `<msub><mrow>${mWek('de')}</mrow><mrow>${mi('j')}</mrow></msub>`), ma('ne', u.e) + M + LR + ma('nE', u.de) + OK + ma('nn', u.e.map((q, i) => q.map((v, k) => v - KROK * u.de[i][k]))), '{E}{wierszZ') + '</table>';
    $('#ucz-wniosek').innerHTML = zn(`Po ${RUND} rundach błąd to ${fx(poR(RUND).blad, 3)} przy granicy {minimum|${fx(NAJS, 3)}}. Tak dobrze nie idzie z każdego startu. Sprawdziliśmy 300 kolejnych ziaren: z dziewięciu program doszedł powyżej 95% poprawnych zdań, a z 282 nie przekroczył 52%. Zwykle po „lubi” miał prawie to samo x dla kota i dla psa, więc zgadywał. Dwie liczby na słowo to bardzo ciasno. Duże modele mają ich setki i tysiące, więc utykają dużo rzadziej. Poniżej jedna poprawka rozpisana w równaniach. Pod koniec nauki są już małe, wyraźniej widać je na przykład po rundzie 200.`);
  },
  granice: () => `Szansa na poprawne zdanie to {@szansa:0|${pc(L.szansa[0])}}, a długość tekstu przestała przeszkadzać. Pyta ostatnie słowo, więc „lubi kot” i „kot lubi” nie dają już tego samego x. Kolejność wcześniejszych słów nadal jednak ginie: „kot pies lubi” i „pies kot lubi” to dla programu jedno. Od dużego modelu dzieli nas już niewiele nowych pomysłów. Miejsce w tekście dopisuje się do embeddingu. Słowo dostaje trzecią macierz, na to, co oddaje do średniej; u nas oddaje po prostu swój embedding. Oceny dzieli się przez pierwiastek z długości klucza, żeby przy setkach liczb softmax nie wybierał od razu jednego słowa. Takich uwag liczy się kilka obok siebie, wynik dodaje się do embeddingu zamiast go zastępować, a potem idzie zwykła sieć z części 2. Całość powtarza się warstwa po warstwie.`,

  // ---------- okno, średnia, uwaga ----------
  rysPorownanie() {
    const k = [S.E, S.Wq, S.Wk, S.W, S.b] + ''; if (k === this.porK) return; this.porK = k;
    const f = p => `mleko ${pc(p[3], 0)}, kość ${pc(p[5], 0)}`, w3 = [pOkno3, pSrednia, t => pS(S, t)];
    $('#por-tabela').innerHTML = `<table><tr><th>Program</th><th>Liczb razem</th><th>Ile słów widzi</th><th>Udział słowa</th><th>Poprawne zdania</th></tr>${[['okno na 3 słowa, część 7', 63, '3', 'osobne wagi dla miejsca'], ['średnia, część 8', 35, 'wszystkie', 'równy'], ['uwaga', 43, 'wszystkie', 'policzony ze słów']].map((q, i) => `<tr>${q.map(v => `<td>${v}</td>`).join('')}<td><b>${pc(szansaS(w3[i]), 0)}</b></td></tr>`).join('')}</table>`;
    $('#por-okna').innerHTML = `<table><tr><th>Tekst</th><th>Okno na 3 słowa</th><th>Średnia</th><th>Uwaga</th></tr>${[[1, 2], [1, 6, 2], [1, 6, 6, 2], [4, 6, 6, 2], dolicz(6).slice(1), dolicz4(6).slice(1)].map(t => `<tr><td>${esc(t.length > 5 ? `„${SL[t[0]]}, 6 razy bardzo, lubi”` : slowa_(t))}</td>${w3.map(g => `<td>${f(g([0, ...t]))}</td>`).join('')}</tr>`).join('')}</table>`;
  },
  zdanie(f) { const t = [0]; for (let k = 0; k < OBR; k++) { const los = Math.random(), n = narast(f(t)).filter((v, j) => j < 6 && v < los).length; t.push(n); if (!n) break; } return t.slice(1).map(v => SL[v]).join(' '); },
  losujZdania() {
    $('#por-zdania').innerHTML = [['Okno na 3 słowa', pOkno3], ['Średnia', pSrednia], ['Uwaga', t => pS(S, t)]].map(([n, f]) => { const z = Array.from({ length: 10 }, () => this.zdanie(f)), d = z.map(v => ZDANIA.includes(v)); return `<div><h3>${n}, dobrych ${d.filter(Boolean).length} z 10</h3><ul class="zdania">${z.map((v, i) => `<li class="${d[i] ? '' : 'nie'}">${d[i] ? '✓' : '✗'} ${esc(v)}</li>`).join('')}</ul></div>`; }).join('');
  },

  proby: [
    ['Sześć razy „bardzo”', s => { s.tekst = dolicz(6); }, () => `„Kot” ma udział ${pc(L.a[1])}, a wszystkie „bardzo” razem ${pc(L.a.slice(2, 8).reduce((x, y) => x + y, 0))}. Szansa na „mleko”: ${pc(L.p[3])}. Średnia z części 8 dawała tu ${pc(pSrednia(dolicz(6))[3])}.`],
    ['Wyłącz uwagę', s => { s.Wq = [[0, 0], [0, 0]]; }, () => `Pytanie to teraz same zera, więc każda ocena też jest zerem, a softmax z równych ocen daje równe udziały: po ${pc(1 / S.tekst.length)}. To dokładnie średnia z części 8, tylko z innymi embeddingami. „Mleko” ma ${pc(L.p[3])}, „kość” ${pc(L.p[5])}.`],
    ['Odwrotnie: „lubi kot”', s => { s.tekst = [0, 2, 1]; }, () => { const p = pS(S, [0, 1, 2]); return `Teraz pyta „kot”, a nie „lubi”, więc udziały i x są inne niż przy „kot lubi”. „Mleko” ma ${pc(L.p[3])}, a tam miało ${pc(p[3])}. W części 8 obie liczby były równe.`; }],
    ['Kot i pies, w obu kolejnościach', s => { s.tekst = s.tekst + '' === '0,1,4,2' ? [0, 4, 1, 2] : [0, 1, 4, 2]; }, () => `Tekst: ${bezK(S.tekst)}. „Kot” ma udział ${pc(L.a[S.tekst.indexOf(1)])}, „pies” ${pc(L.a[S.tekst.indexOf(4)])}, a „mleko” szansę ${pc(L.p[3])}. Kliknij jeszcze raz: zwierzęta zamienią się miejscami, a liczby zostaną. Program nie wie, które stoi bliżej.`, 1],
    ['Zamień klucze kota i „bardzo”', s => { [s.E[1], s.E[6]] = [s.E[6], s.E[1]]; }, () => `Embeddingi „kot” i „bardzo” zamieniły się miejscami, a wraz z nimi klucze. „Lubi” pyta o to samo co wcześniej i teraz ${pc(L.a[2])} uwagi daje słowu „bardzo”. Uwaga nie zna słów, tylko ich punkty.`],
    ['Przed nauką', s => { const z2 = M => M.map(r => r.map(v => zao(v, 2))); s.E = z2(E0); s.Wq = z2(WQ0); s.Wk = z2(WK0); s.W = SL.map(() => [0, 0]); s.b = SL.map(() => 0); }, () => 'Pytania i klucze są przypadkowe, więc udziały też. W i b to same zera, dlatego każdy token ma jedną siódmą.'],
  ],
  stanyTestu: [{ wer: 1 }, { tekst: [0], los: 0.9, n: 0 }, { tekst: [0], los: 0, n: 10, wer: 1 }, { tekst: [0, 1, 2, 3], los: 0.5, n: 200 }, { tekst: [0, 1, 6, 6, 6, 6, 6, 6, 2], los: 0.99, wer: 1 }, { tekst: [0, 4, 6, 6, 6, 6, 6, 6, 6, 2], los: 0.6 }, { E: E0, Wq: WQ0, Wk: WK0, W: SL.map(() => [0, 0]), b: SL.map(() => 0), los: 0.86, wer: 1 }, { tekst: [0, 2, 1], Wq: [[0, 0], [0, 0]], los: 0.01 }, { tekst: [0, 4, 1, 2], E: SL.map((_, i) => [i * 2 - 7, 7 - i * 2]), los: 0.4, wer: 1 }],
  ustawWersje(v) { const l = KR.l, na = { x: 'X', z: 'Z', q: 'Q', o: 'O', a: 'A', X: 'x', Z: 'z', Q: 'q', O: 'o', maska: 'o', O2: 'o', A: 'a' }; S.wer = v; const k = this.kroki, i = l ? k.findIndex(q => q.l === l) : S.k && k.length - 1; S.k = i >= 0 ? i : k.findIndex(q => q.l === na[l]); odswiez(); },
  gotowe() {
    for (let i = 0; i < 4; i++) this.opisy[`zdN${i}`] = () => ['napis', `"${ZDANIA[i]}"`, ['Jedno z czterech zdań. Każde kończy się kropką, bo program ma się nauczyć także tego, kiedy skończyć.']];
    Object.assign(this.opisy, {
      stack: () => ['funkcja', 'torch.stack', ['Układa wektory z listy jeden pod drugim, w macierz. torch.cat z części 7 ustawiał je w jednym rzędzie.']], iR: () => ['zmienna pętli', 'i', ['Numer miejsca w tekście, od 0.']], jedenA: () => ['stała', '1', ['Jedynka, bo {strona0|liczymy od zera}, a tokenów w wierszu i jest i + 1.']], plusJ: () => ['działanie', '+', ['Zwykłe dodawanie dwóch liczb.']], malpaL: () => ['działanie', '@', ['Wektor stoi po lewej, przed macierzą, więc liczy się kolumnami: każda kolumna mnoży się parami z wektorem, a iloczyny się dodaje.']], malpaW: () => ['działanie', '@', ['Wektor razy wektor: pary liczb pomnożone i dodane, wychodzi jedna liczba. Tutaj to średnie da, ważone udziałami.']], bM: () => ['wektor wierszowy', 'b', ['Przesunięcia. W kodzie to {b}.']], zM: () => ['wektor wierszowy', 'z', ['Siedem ocen w jednym wierszu. W kodzie to {z}.']], WM: () => ['macierz', 'W', [`Wagi warstwy, ${ks('W')}. W kodzie to {W}.`]], WTM: () => ['macierz', 'W⊤', [`W z zamienionymi wierszami i kolumnami, ${ks('WT')}.`]], zdania: () => ['lista napisów', 'zdania', ['Cały materiał do nauki: cztery zdania, te same co od części 5.']], zdanie: () => ['zmienna pętli', 'zdanie', ['Po kolei każde z czterech zdań.']], numeryZ: () => ['lista numerów', 'numery', [`Zdanie jako numery, z kropką z przodu. Pierwsze: [${[0, ...ZDN[0]].join(', ')}].`]], plusL: () => ['działanie na listach', '+', ['Skleja dwie listy w jedną.']], iU: () => ['zmienna pętli', 'i', ['Miejsce w zdaniu, które program ma odgadnąć. To zarazem liczba tokenów, które stoją przed nim.']], jedenI: () => ['początek zakresu', '1', ['Zaczynamy od miejsca 1, bo na miejscu 0 stoi kropka na start, której nikt nie zgaduje.']], tokenyU: () => ['lista numerów', 'tokeny', ['Wszystko, co stoi przed odgadywanym miejscem: raz jeden token, raz pięć.']], celU: () => ['liczba', 'cel', ['Token, który w zdaniu naprawdę stoi dalej. Prawidłowa odpowiedź.']], wierszeU: () => ['wybór wierszy', '[ ]', ['Lista numerów w nawiasie, więc wychodzi po jednym wierszu na numer.']], pU: () => ['wektor, prawdopodobieństwa', 'p', ['Co program sądzi teraz o tym, co stoi dalej.']], tU: () => ['zmienna pętli', 't', ['Po kolei każdy numer z listy tokenów.']], minusT: () => ['działanie', '−', ['Prawdopodobieństwa minus prawidłowa odpowiedź.']], minusG: () => ['działanie', '−', ['Odejmujemy gradient, bo chcemy, żeby błąd malał.']], lr: () => ['stała, wybiera ją człowiek', fx(KROK), ['Wielkość kroku.']], razyL: () => ['działanie', '*', ['Jedna liczba razy cały tensor: mnoży każde pole osobno.']], outer: () => ['funkcja', 'torch.outer', [`Każda liczba pierwszego wektora razy każda liczba drugiego. Z [7] i ${ks('x')} robi ${ks('W')}, czyli kształt {W}.`]], wierszZ: () => ['zapis do wiersza', '[ ]', ['Po lewej stronie znaku = nawias mówi, który wiersz podmienić.']], seed: () => ['funkcja', 'torch.manual_seed', ['Ustawia początek losowania, więc za każdym razem wychodzą te same „przypadkowe” liczby.']], randn: () => ['funkcja', 'torch.randn', ['Tabela przypadkowych liczb, najczęściej bliskich zera. Punkty muszą zacząć w różnych miejscach, a pytania i klucze nie mogą być zerami, bo wtedy żadna poprawka by ich nie ruszyła.']], dwaS: () => ['stała, wybiera ją człowiek', '2', ['Ile liczb dostaje jeden token.']], zeros: () => ['funkcja', 'torch.zeros', ['Tensor z samymi zerami o podanym kształcie. Na starcie każdy następca jest tak samo prawdopodobny.']], runda: () => ['zmienna pętli', 'runda', [`Jedno przejście przez cztery zdania, czyli ${PRZYK.length} przykładów.`]], sRund: () => ['stała', String(RUND), [`Liczba rund. Razem ${RUND} × ${PRZYK.length} = ${RUND * PRZYK.length} poprawek.`]], minimum: () => ['granica', fx(NAJS, 3), ['Mniejszego błędu nie da się osiągnąć. Zera nie będzie nigdy, bo zdanie może zacząć się od „kot” albo od „pies”, a dalej może stać „lubi” albo „bardzo”.']], strzM: () => ['przypisanie', '←', ['Policz prawą stronę i wstaw pod nazwę z lewej.']], minusM: () => ['działanie', '−', ['Odejmowanie pole po polu.']], lrM: () => ['stała', fx(KROK), ['Wielkość kroku.']], pM: () => ['wektor wierszowy', 'p', ['Prawdopodobieństwa po tych tokenach.']], tM: () => ['wektor wierszowy', 't', ['Prawidłowa odpowiedź: jedynka przy właściwym tokenie. W kodzie to torch.eye(7)[cel].']], ndzM: () => ['wektor wierszowy', 'dz', ['Gradient ocen. W kodzie to {dzU|dz}.']], dzTM: () => ['kolumna', 'dz⊤', ['Gradient ocen ustawiony w kolumnę. W kodzie robi to {outer|torch.outer}.']], sum: () => ['metoda tensora', '.sum', ['Dodaje liczby wzdłuż podanego wymiaru.']], dimS: () => ['parametr funkcji', 'dim', ['Wymiar, który ma zniknąć: wzdłuż niego funkcja dodaje.']], dimW: () => ['wartość parametru', '0', ['Wymiar 0 to wiersze. Idziemy w dół, przez wszystkie tokeny, osobno w każdej kolumnie. Zostają dwie kolumny.']], prawda: () => ['wartość parametru', 'True', ['Znaczy „tak”.']], pForO: () => ['pętla w nawiasie', 'for … in …', ['Dla każdej wartości z pętli liczy to, co stoi przed słowem for.']],
      listaE: () => ['lista z pętli', '[ … for … ]', ['Lista średnich, po jednej na każde miejsce w tekście.']], ziarno: () => ['stała, wybiera ją człowiek', String(ZIARNO), ['Dowolna liczba całkowita. Ta została wybrana, bo z większości startów nauka tego małego programu utyka. Więcej niżej.']],
      razyP: () => ['działanie', '*', ['Mnoży pole po polu, bez dodawania. Krótszy tensor powtarza się tyle razy, ile trzeba.']], dimP: () => ['wartość parametru', '1', ['Wymiar 1 to kolumny: dodajemy w prawo, więc zostaje jedna liczba na wiersz.']], wKol: () => ['wycinek z nowym wymiarem', '[:, None]', [`Ustawia wektor w kolumnę: zamiast ${ks('a')} jest ${ks('a1')}.`]], malpaE: () => ['działanie', '@', ['Macierz razy wektor: każdy wiersz macierzy mnoży się parami z wektorem, a iloczyny się dodaje.']],
      nnF: () => ['część biblioteki', 'nn.functional', ['Zbiór gotowych funkcji używanych w sieciach neuronowych.']], sdpa: () => ['funkcja', 'scaled_dot_product_attention', ['Gotowa uwaga. Dostaje pytania, klucze i to, co uśrednić. Duże modele używają jej, bo jest bardzo szybka.']], isc: () => ['parametr funkcji', 'is_causal', ['Czy nałożyć maskę, która zakrywa dalsze słowa.']], scale: () => ['parametr funkcji', 'scale', ['Przez co pomnożyć oceny przed softmaxem. Bez podania byłoby to 1 podzielone przez pierwiastek z długości klucza, u nas 1/√2.']], jedenS: () => ['wartość parametru', '1.0', ['Oceny zostają bez zmian, jak w naszym programie.']],
      jM: () => ['indeks', 'j', ['Numer, po którym biegnie suma: wszystkie miejsca w tekście. W ostatniej linii nauki to numer miejsca, którego embedding poprawiamy.']], iM: () => ['indeks', 'i', ['Numer miejsca w tekście, liczony od zera.']], nawM: () => ['nawias', '( )', ['Najpierw to, co w środku.']], odotM: () => ['działanie', '⊙', ['Mnożenie pole po polu. W kodzie to zwykła gwiazdka.']], softM: () => ['funkcja', 'softmax', ['Tutaj liczona w każdym wierszu osobno.']],
      qM: () => ['wektor wierszowy', 'q', ['Pytanie ostatniego słowa. W kodzie to {q}.']], KM: () => ['macierz', 'K', ['Klucze, po jednym w wierszu. W kodzie to {K}.']], KTM: () => ['macierz', 'K⊤', ['Klucze ustawione w kolumnach.']], QM: () => ['macierz', 'Q', ['Pytania, po jednym w wierszu. W kodzie to {Q}.']], oM: () => ['wektor wierszowy', 'o', ['Oceny słów. W kodzie to {o}.']], OM: () => ['macierz', 'O', ['Oceny par po nałożeniu maski. W kodzie to {O}.']], MM: () => ['macierz', 'M', ['Maska do dodania: 0 zostawia ocenę, −∞ ją kasuje. W kodzie robi to {fill|.masked_fill}.']], aM: () => ['wektor wierszowy', 'a', ['Udziały słów. W kodzie to {a}.']], aiM: () => ['jedna liczba z wektora', 'aᵢ', ['Udział słowa na miejscu i.']], oiM: () => ['jedna liczba z wektora', 'oᵢ', ['Ocena słowa na miejscu i.']], ojM: () => ['jedna liczba z wektora', 'oⱼ', ['Ocena słowa na miejscu j.']],
      eEM: () => ['macierz', 'e', [`Embeddingi tekstu, jeden pod drugim, ${ks('e')}. W kodzie to {e}.`]], eoM: () => ['wektor wierszowy', 'ostatni wiersz e', ['Embedding ostatniego słowa. W kodzie to e[-1].']], eiM: () => ['wektor wierszowy', 'eᵢ', ['Embedding słowa na miejscu i, czyli wiersz i macierzy e.']], xM: () => ['wektor wierszowy', 'x', ['Średnia ważona. W kodzie to {x}.']], XM: () => ['macierz', 'X', [`Średnie ważone dla każdego miejsca, ${ks('X')}. W kodzie to {X}.`]], WqTM: () => ['macierz', 'Wq⊤', ['Wagi pytania z zamienionymi wierszami i kolumnami.']], WkTM: () => ['macierz', 'Wk⊤', ['Wagi klucza z zamienionymi wierszami i kolumnami.']], WqM: () => ['macierz', 'Wq', ['Wagi pytania. W kodzie to {Wq}.']], WkM: () => ['macierz', 'Wk', ['Wagi klucza. W kodzie to {Wk}.']],
      eU: () => ['macierz', 'e', ['Embeddingi tokenów z przykładu, jeden pod drugim.']], qU: () => ['wektor', 'q', ['Pytanie ostatniego tokenu z przykładu.']], KU: () => ['macierz', 'K', ['Klucze tokenów z przykładu.']], aU: () => ['wektor', 'a', ['Udziały tokenów z przykładu.']], xU: () => ['wektor', 'x', ['Średnia ważona, [2].']], ostatniU: () => ['wybór wiersza', '[-1]', ['Ostatni wiersz, czyli token, który pyta.']], jU: () => ['zmienna pętli', 'j', ['Miejsce tokenu w przykładzie.']], enum: () => ['funkcja', 'enumerate', ['Daje pary: numer kolejny i element listy.']],
      dzU: () => ['wektor, gradient', 'dz', ['Jak błąd zależy od każdej z siedmiu ocen, [7]. Ten sam wzór co w części 4.']], dxU: () => ['wektor, gradient', 'dx', ['Jak błąd zależy od średniej {x}, [2].']], daU: () => ['wektor, gradient', 'da', ['Jak błąd zależy od udziału każdego słowa. Większy udział przesuwa x w stronę tego słowa, więc wystarczy jego embedding razy dx.']], doU: () => ['wektor, gradient', 'do', ['Jak błąd zależy od każdej oceny. Tu gradient przechodzi przez softmax: gdy jeden udział rośnie, pozostałe muszą zmaleć, dlatego odejmujemy średnią.', 'Jeśli jakiś udział jest bliski zera, to jego do też: na słowo, którego nikt nie słucha, poprawka prawie nie działa.']], dqU: () => ['wektor, gradient', 'dq', ['Jak błąd zależy od pytania. Każdy klucz ciągnie je w swoją stronę z siłą do.']], deU: () => ['macierz, gradient', 'de', ['Jak błąd zależy od embeddingów. Każdy pracuje na dwa sposoby, w średniej i jako klucz, więc są dwa składniki.']],
      minusS: () => ['działanie', '−', ['Odejmuje jedną liczbę od każdego pola.']], plusD: () => ['działanie', '+', ['Dodaje oba wpływy: przez średnią i przez klucz.']], plusR: () => ['dopisanie', '+=', ['Dodaj do tego, co już tam jest. Ostatni token pracuje jeszcze jako pytanie, więc dostaje trzeci składnik.']],
      ndxM: () => ['wektor wierszowy', 'dx', ['Gradient średniej. W kodzie to {dxU|dx}.']], ndaM: () => ['wektor wierszowy', 'da', ['Gradient udziałów. W kodzie to {daU|da}.']], ndoM: () => ['wektor wierszowy', 'do', ['Gradient ocen słów. W kodzie to {doU|do}.']], ndqM: () => ['wektor wierszowy', 'dq', ['Gradient pytania. W kodzie to {dqU|dq}.']], ndeM: () => ['macierz', 'de', ['Gradient embeddingów, po jednym wierszu na token. W kodzie to {deU|de}.']], deoM: () => ['wiersz macierzy', 'de₂', ['Gradient ostatniego tokenu przykładu, „lubi”. Stoi na miejscu 2.']], dejM: () => ['wiersz macierzy', 'deⱼ', ['Gradient tokenu z miejsca j.']], EiM: () => ['wiersz macierzy', 'Eₜ', ['Embedding tokenu numer t. Z prawej poprawiamy trzy wiersze naraz: kropkę, „kot” i „lubi”.']],
      eTM: () => ['macierz', 'e⊤', ['Embeddingi ustawione w kolumnach.']], aTM: () => ['kolumna', 'a⊤', ['Udziały ustawione w kolumnę.']], daTM: () => ['kolumna', 'da⊤', ['Gradient udziałów w kolumnie. Wiersz razy kolumna daje jedną liczbę.']], doTM: () => ['kolumna', 'do⊤', ['Gradient ocen ustawiony w kolumnę.']], dqTM: () => ['kolumna', 'dq⊤', ['Gradient pytania ustawiony w kolumnę.']], qTM: () => ['kolumna', 'q⊤', ['Pytanie ustawione w kolumnę.']], strzP: () => ['objaśnienie', 'więc', ['Po dodaniu tego do ostatniego wiersza cała macierz wygląda tak jak z prawej.']],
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
    $('#por-wstep').innerHTML = zn('Trzy programy, te same cztery zdania. Każdy widział „bardzo” najwyżej raz w zdaniu.');
    $('#ud-wstep').innerHTML = zn('Dla tekstu, który stoi na górze strony. Obie tabele mają zera w tych samych miejscach i obie dają w każdym wierszu razem 1. Różnią się tylko tym, jak dzielą.');
    $('#kto-wstep').innerHTML = zn('Ocena zależy tylko od pary słów, więc wszystkie zmieszczą się w jednej tabeli 7 × 7. Dla każdego tekstu program bierze z niej potrzebne pola i liczy {softmax}.');
    $('#roz-wstep').innerHTML = zn('Wykres z części 8 raz jeszcze. Do „kot … lubi” wstawiamy coraz więcej słów „bardzo”.');
    $('#ucz-wstep').innerHTML = zn('Przykłady są te same co w części 8. Nowe są linie, w których gradient wraca przez {softmax} do ocen, a z nich do pytania i kluczy. Przesuwaj {runda|rundy} i patrz na punkty.');
    $('#ucz-kod').innerHTML = this.uczKod.map(zn).join('\n');
    $('#runda').oninput = e => { S.n = +e.target.value; odswiez(); }; $('#losuj10').onclick = () => this.losujZdania(); this.losujZdania();
  },
};
start();

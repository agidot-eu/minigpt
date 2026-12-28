// Wspólny silnik części kursu: kod z pojęciami, kroki, dymki i rysowanie tensorów.
// Część (neuron.js, siec.js) ustawia obiekt CZ: treść, rachunki i rysunki. Opis pól jest w README.md.
const $ = q => document.querySelector(q);
const esc = t => String(t).replace(/[&<>"]/g, z => `&#${z.charCodeAt(0)};`);
const zao = (v, n) => { const r = +(+v).toFixed(n); return r === 0 ? 0 : r; };
const POT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const fx = (v, n = 2) => (Math.abs(v) >= 1e5 ? `${(v / 10 ** Math.floor(Math.log10(Math.abs(v)))).toFixed(1)}·10${String(Math.floor(Math.log10(Math.abs(v)))).replace(/\d/g, c => POT[c])}` : String(zao(v, n))).replace('-', '−').replace('.', ',');
const row = (v, n = 4) => `${Math.abs(v - zao(v, n)) < 1e-9 ? '=' : '≈'} ${fx(v, n)}`;      // "= 1,45" albo "≈ 0,8797"
const rowK = (klucz, v, n = 4) => row(v, n).replace(/ (.*)/, ` {${klucz}|$1}`);              // to samo, ale wynik ma dymek
const nw = (v, n = 4) => (zao(v, n) < 0 ? `(${fx(v, n)})` : fx(v, n));                       // liczba ujemna w nawiasie
const kod = v => (Number.isInteger(zao(v, 4)) ? v.toFixed(1) : String(zao(v, 4)));             // zapis w Pythonie
const w = (klucz, srodek, inne = '') => `<g class="w ${inne}" data-w="${klucz}">${srodek}</g>`;
const h = (klucz, napis) => `<span class="w" tabindex="0" data-w="${klucz}">${napis}</span>`;
const txt = (x, y, t, kl = '', a = '') => `<text x="${x}" y="${y}" class="${kl}" ${a}>${esc(t)}</text>`;
const zn = t => t.replace(/\{([@\w:,]+)(?:\|([^}]*))?\}/g, (_, k, n) => h(k, esc(n ?? k)));   // {klucz|napis} -> pojęcie z dymkiem

// Równania w MathML (przeglądarka rysuje je sama). mw: część równania z dymkiem, mWek: litera wektora, mMac: tabela w nawiasach.
const mw = (klucz, srodek) => `<mrow class="w" tabindex="0" data-w="${klucz}">${srodek}</mrow>`;
const mi = t => `<mi>${t}</mi>`, mn = t => `<mn>${esc(t)}</mn>`, mo = t => `<mo>${t}</mo>`, mWek = t => `<mi mathvariant="normal" class="wek2">${t}</mi>`;
const mMac = wiersze => `<mrow><mo>[</mo><mtable>${wiersze.map(r => `<mtr>${r.map(k => `<mtd>${k}</mtd>`).join('')}</mtr>`).join('')}</mtable><mo>]</mo></mrow>`;
const mWynik = (klucz, v, n = 4) => { const [znak, t] = row(v, n).split(' '); return mw(znak === '=' ? 'rownaM' : 'okolo', mo(znak)) + mw(klucz, mn(t)); };
const math = (t, duze = 0) => `<math${duze ? ' displaystyle="true"' : ''}>${t}</math>`;

let S, L, KR;      // S: stan (dane i krok), L: policzone liczby, KR: bieżący krok

// ---------- kształty: [4, 2] z osobnym dymkiem dla każdej liczby ----------
const kszH = n => { const d = CZ.wymiary[n].d; return h('@ks:' + n, `[${d.map((x, i) => h(`@d:${n},${i}`, x[0])).join(', ')}]`); };
const kszS = n => `<tspan class="w" data-w="@ks:${n}">[${CZ.wymiary[n].d.map((x, i) => `<tspan class="w" data-w="@d:${n},${i}">${x[0]}</tspan>`).join(', ')}]</tspan>`;

// ---------- rysowanie tensorów ----------
const KW = 54, KH = 34;
// o: {n: nazwa, M: tablica wierszy, x, y, os: 'm' macierz | 'p' wektor pionowy | 'r' wektor poziomy, jest(r, c)}
function tens({ n, M, x, y, os = 'm', jest = () => true, kw = KW, kh = KH, cyfr = 2 }) {
  const mx = Math.max(1e-9, ...M.flat().map(Math.abs));
  return M.map((wr, r) => wr.map((v, c) => {
    const p = `<rect x="${x + c * kw}" y="${y + r * kh}" width="${kw}" height="${kh}"`;
    if (!jest(r, c)) return p + ' class="pusta"/>';
    const kl = `@${n}:${os === 'm' ? `${r},${c}` : os === 'p' ? r : c}`, moc = Math.round(Math.sqrt(Math.abs(v) / mx) * 46);
    return w(kl, `${p} class="kom" style="fill:color-mix(in srgb, var(${v < 0 ? '--neg' : '--pos'}) ${zao(v, 3) ? moc : 0}%, var(--bg))"/>${txt(x + (c + .5) * kw, y + (r + .5) * kh + 5, fx(v, cyfr), 'cyf')}`);
  }).join('')).join('');
}
const kol = v => v.map(a => [a]);
const tyt = (x, y, n, napis, a = '') => `<text x="${x}" y="${y}" ${a}><tspan class="w tyt" data-w="${n}">${esc(napis ?? n)}</tspan>${CZ.wymiary[n] ? ` <tspan class="os">${kszS(n)}</tspan>` : ''}</text>`;
const owal = (x, y, sz, t, klucz, kl = '') => w(klucz, `<rect x="${x}" y="${y - 16}" width="${sz}" height="32" rx="16"/>${txt(x + sz / 2, y + 5, t)}`, 'owal ' + kl);
const strz = (d, kl = '') => `<path class="strz ${kl}" d="${d}" marker-end="url(#g)"/>`;
const svg = (W, H, srodek, opis, kl = '') => `<svg viewBox="0 0 ${W} ${H}" style="max-width:${Math.round(W * 1.12)}px" class="${kl}" role="img" aria-label="${esc(opis)}">${srodek}</svg>`;
const GROT = '<svg width="0" height="0" style="position:absolute"><defs><marker id="g" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path class="grot" d="M0 0L8 4L0 8z"/></marker></defs></svg>';

// Jedna warstwa: wejście leży nad kolumnami wag, wiersz = neuron, więc cały rachunek neuronu biegnie w jednym wierszu.
// o: {W, x, b, m, s, h (albo null), i: nazwy tensorów; e: etap 1 = mnożenie, 2 = dodanie b, 3 = relu; do: ostatni policzony wiersz}
function rysWarstwa(o) {
  const M = L[o.W], R = M.length, K = M[0].length, Y = 92, X = 298 - K * KW, H = Y + R * KH + 14, sr = Y + R * KH / 2;
  let t = '', ow = '';     // owale na wierzchu, żeby ramka śledzonego wiersza nie szła po ich napisach
  t += tyt(X - 10, 32, o.x, null, 'text-anchor="end"') + tens({ n: o.x, M: [L[o.x]], x: X, y: 10, os: 'r' });
  for (let j = 0; j < K; j++) t += strz(`M${X + (j + .5) * KW} ${12 + KH}V${Y - 3}`, 'lekka');
  for (let i = 0; i < R; i++) t += w(`@neu:${o.nr},${i}`, txt(X - 10, Y + (i + .5) * KH + 5, o.nazwy ? o.nazwy[i] : `neuron ${i}`, 'os', 'text-anchor="end"'));
  t += tyt(X - 10, Y - 10, o.W, null, 'text-anchor="end"') + tens({ n: o.W, M, x: X, y: Y });
  const ma = e => o.e > e || (o.e === e), wid = (e, r) => (o.e === e && o.do !== undefined ? r <= o.do : ma(e));
  const kolumna = (n, x, e, pokaz = true) => tyt(x + KW / 2, Y - 10, n, o.podpis?.[n], 'text-anchor="middle"') + tens({ n, M: kol(L[n]), x, y: Y, os: 'p', jest: r => pokaz === 'zawsze' || wid(e, r) });
  t += strz(`M300 ${sr}H316`) + strz(`M358 ${sr}H374`);
  ow += owal(318, sr, 40, '@', 'malpa', o.e === 1 ? 'akt' : '') + owal(442, sr, 34, '+', 'plus', o.e === 2 ? 'akt' : '');
  t += kolumna(o.m, 378, 1) + kolumna(o.b, 488, 2, 'zawsze');
  t += strz(`M544 ${sr}H564`) + kolumna(o.s, 570, 2);
  if (o.h) ow += owal(644, sr, 56, 'relu', 'relu', o.e === 3 ? 'akt' : '');
  if (o.h) t += strz(`M626 ${sr}H642`) + strz(`M700 ${sr}H718`) + kolumna(o.h, 724, 3);
  t += `<rect id="pasmo" data-y="${Y}" x="${X - 3}" width="${[300, 435, 627, 781][o.e] - X + 2}" height="${KH}"/>`;
  return svg(792, H, t + ow, 'Rachunek warstwy: wejście razy wagi, plus przesunięcie, potem relu');
}

// ---------- płaszczyzna: kolor w każdym miejscu + punkt ----------
const ZAK = 2.5;
function tlo(f, N = 60) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const k = f(-ZAK + (j + .5) * 2 * ZAK / N, ZAK - (i + .5) * 2 * ZAK / N); for (let q = 0; q < 4; q++) d.data[(i * N + j) * 4 + q] = k[q]; }
  g.putImageData(d, 0, 0); return c.toDataURL();
}
const pX = v => (v + ZAK) * 50, pY = v => (ZAK - v) * 50;
function rysPlaszczyzna(obraz, dodatki, opisTla) {
  let t = w(opisTla, `<rect width="250" height="250" fill="transparent"/><image href="${obraz}" width="250" height="250" preserveAspectRatio="none"/>`);
  t += w('osie', `<path class="siatka" d="M0 125H250M125 0V250"/>`);
  for (const v of [-2, -1, 1, 2]) t += w('osie', txt(pX(v), 137, fx(v), 'osm', 'text-anchor="middle"') + txt(121, pY(v) + 4, fx(v), 'osm', 'text-anchor="end"'));
  t += w('@x:0', txt(244, 119, 'x[0]', 'osm', 'text-anchor="end"')) + w('@x:1', txt(130, 11, 'x[1]', 'osm')) + dodatki;
  t += w('punkt', `<circle cx="${pX(S.x[0])}" cy="${pY(S.x[1])}" r="7" class="pkt"/>`);
  return `<svg viewBox="0 0 250 250" class="plansza" role="img" aria-label="Płaszczyzna z punktem x">${t}<rect x=".5" y=".5" width="249" height="249" class="ramka"/></svg>`;
}
function przeciaganie(el) {
  const ustaw = e => { const b = el.querySelector('svg').getBoundingClientRect(), z = v => zao(Math.max(-ZAK, Math.min(ZAK, v)), 1); S.x = [z((e.clientX - b.left) / b.width * 2 * ZAK - ZAK), z(ZAK - (e.clientY - b.top) / b.height * 2 * ZAK)]; odswiez(); };
  el.addEventListener('pointerdown', e => { if (!e.target.closest('svg')) return; el.setPointerCapture(e.pointerId); el.ciag = true; ustaw(e); e.preventDefault(); });
  el.addEventListener('pointermove', e => { if (el.ciag) { e.stopPropagation(); ustaw(e); } });
  for (const z of ['pointerup', 'pointercancel']) el.addEventListener(z, () => { el.ciag = false; });
}

// ---------- suwaki ----------
function suwaki(el, lista) {       // lista: [klucz dymka, napis, odczyt, zapis, od, do]
  el.innerHTML = lista.map(([k, n, , , a, b], i) => `<label>${h(k, esc(n))} <output></output><input type="range" min="${a}" max="${b}" step="0.1" data-i="${i}" aria-label="${esc(n)}"></label>`).join('');
  el.addEventListener('input', e => { lista[e.target.dataset.i][3](zao(+e.target.value, 1)); odswiez(); });
  el.odswiez = () => el.querySelectorAll('input').forEach((p, i) => { const v = lista[i][2](); p.value = v; p.previousElementSibling.textContent = fx(v); });
}

// ---------- strona ----------
function odswiez() {
  const byla = KR?.l;
  zamknij(); L = CZ.licz(S); KR = CZ.kroki[S.k];
  if (KR.i !== undefined || KR.l !== byla) S.i = KR.i ?? 0;       // nowa linia: śledzimy od wiersza 0
  const linie = CZ.kod();
  $('#kod').innerHTML = linie.map(([nr, k, ksz, id]) => `<div class="linia ${id ? 'idz' : ''} ${id && id === KR.l ? 'akt' : ''}" ${id ? `data-linia="${id}"` : ''}>${h('@nr:' + nr, nr)}<span>${k ? zn(k) : ' '}</span><span>${ksz || ''}</span></div>`).join('');
  $('#kod').querySelectorAll(`.akt b[data-k="${KR.k}"]`).forEach(b => b.classList.add('on'));
  $('#opis').innerHTML = `<h2>${esc(KR.t())}</h2><p>${zn(KR.h())}</p>`;
  $('#licznik').textContent = S.k ? `krok ${S.k} z ${CZ.kroki.length - 1}` : '';
  $('#wstecz').disabled = S.k === 0; $('#dalej').disabled = S.k === CZ.kroki.length - 1; $('#calosc').disabled = S.k === 0;
  CZ.rysuj(); document.querySelectorAll('.suwaki').forEach(e => e.odswiez?.()); slad(); kopie();
}
function idz(k) { S.k = Math.max(0, Math.min(CZ.kroki.length - 1, k)); odswiez(); }
function slad() {
  const p = $('#pasmo'); if (p) { p.setAttribute('y', +p.dataset.y + S.i * KH); p.style.visibility = KR.i === null ? 'hidden' : ''; }
  document.querySelectorAll('[data-wiersz]').forEach(e => e.classList.toggle('on', +e.dataset.wiersz === S.i && e.dataset.war === String(CZ.warstwaLinii?.(KR.l))));
  CZ.slad?.();
  const r = $('#rachunek'); if (r && CZ.rachunek) { const t = zn(CZ.rachunek()); if (r.dataset.t !== t) { r.dataset.t = t; r.innerHTML = t; } }
}

// ---------- kopiowanie kodu ----------
// Sam kod, bez numerów linii i kształtów, z liczbami, które są teraz na stronie.
const tekstKodu = el => (el.id === 'kod' ? [...el.children].map(l => l.children[1].textContent) : el.textContent.split('\n')).map(t => t.trimEnd()).join('\n').trim() + '\n';
function kopie() {       // każdy blok kodu dostaje ramkę z przyciskiem; blok, który już ją ma, zostaje
  document.querySelectorAll('.kod, .kod2').forEach(el => {
    if (el.parentElement.matches('.zkopia')) return;
    const r = document.createElement('div'); r.className = 'zkopia'; el.replaceWith(r);
    r.innerHTML = '<button type="button" class="kopiuj" aria-live="polite">Kopiuj kod</button>'; r.append(el);
  });
}
async function kopiuj(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* zwykłe http albo brak zgody: starszy sposób */ }
  const p = document.createElement('textarea'); p.value = t; p.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(p); p.select();
  try { return document.execCommand('copy'); } catch { return false; } finally { p.remove(); }
}
document.addEventListener('click', async e => {
  const b = e.target.closest?.('.kopiuj'); if (!b) return;
  const ok = await kopiuj(tekstKodu(b.nextElementSibling)); b.focus({ preventScroll: true });
  b.textContent = ok ? 'Skopiowano' : 'Nie udało się'; clearTimeout(b.zegar); b.zegar = setTimeout(() => { b.textContent = 'Kopiuj kod'; }, 1800);
});

// ---------- dymki ----------
function opis(klucz) {
  if (klucz[0] !== '@') return CZ.opisy[klucz]?.() ?? WSPOLNE[klucz]?.();
  const [n, reszta] = klucz.slice(1).split(':'), a = reszta.split(',');
  if (n === 'nr') return ['numer linii', a[0], ['Numer linii w pliku. Python wykonuje linie po kolei, od góry do dołu.', 'Kliknięcie linii pokazuje jej rachunek.']];
  if (n === 'ks') { const o = CZ.wymiary[a[0]], d = o.d.map(x => x[0]); return ['kształt tensora', `[${d.join(', ')}]`, d.length === 1 ? [`${o.co} Jeden wymiar, więc to {wektor}: {@d:${a[0]},0|${d[0]}} liczby jedna za drugą.`.replace('liczby', d[0] === 1 ? 'liczba' : d[0] < 5 ? 'liczby' : 'liczb')] : [`${o.co} Dwa wymiary, więc to {macierz}: najpierw liczba wierszy {@d:${a[0]},0|${d[0]}}, potem liczba kolumn {@d:${a[0]},1|${d[1]}}. Razem ${d[0]} × ${d[1]} = ${d[0] * d[1]} liczb.`]]; }
  if (n === 'd') { const o = CZ.wymiary[a[0]], x = o.d[a[1]]; return [`kształt ${a[0]}, wymiar ${a[1]}`, String(x[0]), x[1]]; }
  return CZ.komorka(n, a.map(Number));
}
const stos = []; let zegar, zegar2;
function zamknij(od = 0) { while (stos.length > od) { const d = stos.pop(); d.zrodlo?.classList?.remove('zrodlo'); d.el.remove(); } }
function otworz(klucz, zrodlo) {
  const poz = stos.findIndex(d => d.el.contains(zrodlo)) + 1;
  if (stos[poz]?.klucz === klucz && stos[poz].zrodlo === zrodlo) return zamknij(poz + 1);
  const o = opis(klucz); if (!o) return;
  zamknij(poz);
  const el = document.createElement('div'); el.className = 'dymek'; el.setAttribute('role', 'tooltip'); el.style.zIndex = 20 + poz;
  el.innerHTML = `<span class="rodzaj">${esc(o[0])}</span><strong>${esc(o[1])}</strong>${o[2].map(p => `<p>${zn(p)}</p>`).join('')}`;
  document.body.append(el);
  const pr = zrodlo.getBoundingClientRect(), d = el.getBoundingClientRect(), sz = document.documentElement.clientWidth;
  const pod = pr.bottom + 8 + d.height <= innerHeight - 8, nad = pr.top - 8 - d.height >= 8;
  let x = Math.max(8, Math.min(pr.left - 12, sz - d.width - 8)), y = pod ? pr.bottom + 8 : nad ? pr.top - 8 - d.height : Math.max(8, innerHeight - d.height - 8);
  if (!pod && !nad) { const p = pr.right + 10; x = p + d.width < sz - 8 ? p : Math.max(8, pr.left - d.width - 10); }
  el.style.left = x + 'px'; el.style.top = y + 'px';
  zrodlo.classList?.add('zrodlo'); stos.push({ el, klucz, zrodlo });
}
const cel = e => e.target.closest?.('[data-w]');
function sledz(c) {
  const m = c.dataset.w.match(/^@(\w+):(\d+)(?:,(\d+))?$/); if (!m || !CZ.sledzone) return;
  const i = m[1] === 'neu' ? (CZ.warstwaLinii(KR.l) === +m[2] ? +m[3] : null) : CZ.sledzone(m[1]) ? +m[2] : null;
  if (i !== null && i !== S.i && KR.i !== null && !(KR.i !== undefined && i > KR.i && KR.e === 1)) { S.i = i; slad(); }
}
document.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' || e.buttons) return;
  clearTimeout(zegar2);
  const c = cel(e);
  if (c) { clearTimeout(zegar); zegar = null; sledz(c); zegar2 = setTimeout(() => { if (c.isConnected) otworz(c.dataset.w, c); }, stos.length ? 110 : 60); return; }
  const n = stos.findIndex(d => d.el.contains(e.target));
  if (n >= 0) { clearTimeout(zegar); zegar = null; if (stos.length > n + 1) zegar2 = setTimeout(() => zamknij(n + 1), 250); return; }
  if (stos.length && !zegar) zegar = setTimeout(() => { zamknij(); zegar = null; }, 300);
});
let dotyk = false;
document.addEventListener('pointerdown', e => { dotyk = e.pointerType === 'touch'; }, true);
document.addEventListener('click', e => {
  clearTimeout(zegar2);
  const l = e.target.closest?.('[data-linia]'), c = cel(e);
  if (l && !(dotyk && c && !c.dataset.w.startsWith('@nr'))) return idz(CZ.kroki.findIndex(k => k.l === l.dataset.linia));
  if (e.target.closest?.('#plansza')) return;
  if (c) { sledz(c); otworz(c.dataset.w, c); } else if (!stos.some(d => d.el.contains(e.target))) zamknij();
});
document.addEventListener('focusin', e => { if (e.target.matches('.w:focus-visible')) otworz(e.target.dataset.w, e.target); });
addEventListener('scroll', e => { if (e.target === document) zamknij(); }, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') return zamknij();
  if (e.target.matches('input') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); idz(S.k + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); idz(S.k - 1); }
});

function start() {
  S = { ...structuredClone(CZ.start), k: 0, i: 0 };
  document.body.insertAdjacentHTML('beforeend', GROT);
  $('#dalej').onclick = () => idz(S.k + 1); $('#wstecz').onclick = () => idz(S.k - 1); $('#calosc').onclick = () => idz(0);
  CZ.gotowe?.(); odswiez();
}

// ---------- pojęcia wspólne dla wszystkich części ----------
const WSPOLNE = {
  import: () => ['instrukcja', 'import torch', ['Wczytuje bibliotekę {torch}. Bez tej linii Python nie znałby żadnej nazwy zaczynającej się od torch.']],
  torch: () => ['biblioteka', 'torch', ['PyTorch: biblioteka do rachunków na {tensor|tensorach}. Kropka po niej znaczy „weź to ze środka biblioteki”.']],
  kropka: () => ['składnia Pythona', '.', ['Kropka znaczy „weź to ze środka”: funkcję, która należy do biblioteki torch.']],
  tensor: () => ['funkcja i pojęcie', 'tensor', ['Tensor to liczby ułożone w regularnym kształcie: {skalar|jedna liczba}, {wektor}, {macierz} albo więcej wymiarów.', 'torch.tensor(…) robi tensor z tego, co stoi w nawiasie. Potem można na nim liczyć całymi blokami, bez pisania pętli.']],
  skalar: () => ['pojęcie', 'skalar', ['Tensor bez wymiarów, czyli jedna liczba. Jego kształt zapisuje się jako puste nawiasy [ ].']],
  wektor: () => ['pojęcie', 'wektor', ['Tensor z jednym wymiarem: lista liczb. W PyTorchu nie jest ani poziomy, ani pionowy. Rysujemy go tak, jak wygodniej.']],
  macierz: () => ['pojęcie', 'macierz', ['Tensor z dwoma wymiarami: tabela z wierszami i kolumnami. Zawsze najpierw podaje się wiersz, potem kolumnę.']],
  nawias: () => ['wywołanie funkcji', '( )', ['Nawiasy okrągłe uruchamiają funkcję, której nazwa stoi przed nimi. W środku jest to, co jej podajemy.']],
  lista: () => ['lista', '[ ]', ['Nawiasy kwadratowe tworzą listę liczb. Przecinek oddziela kolejne elementy, a ułamki pisze się w kodzie z kropką: 0.5 to nasze 0,5.']],
  lista2: () => ['lista list', '[ [ ], [ ] ]', ['Nawiasy w nawiasach. Każdy wewnętrzny nawias to jeden wiersz {macierz|macierzy}.']],
  rowna: () => ['przypisanie', '=', ['Najpierw liczy się to, co po prawej, a potem wynik dostaje nazwę z lewej. To nie jest równanie z matematyki.']],
  strona0: () => ['numeracja', 'od zera', ['Python liczy od zera: pierwszy element ma numer 0, drugi numer 1.']],
  rownaM: () => ['równanie', '=', ['Obie strony są równe. W kodzie ten sam znak robi co innego: liczy prawą stronę i zapisuje ją pod nazwą z lewej.']],
  okolo: () => ['równanie', '≈', ['W przybliżeniu równe: liczba po prawej jest zaokrąglona.']],
  osie: () => ['płaszczyzna', 'osie', ['Oś pozioma to {@x:0|x[0]}, pionowa to {@x:1|x[1]}. Obie pokazują zakres od −2,5 do 2,5, a przecinają się w zerze.']],
  punkt: () => ['wejście', `(${fx(S.x[0], 1)}; ${fx(S.x[1], 1)})`, ['Punkt x. Przeciągnij go, a wszystkie liczby na stronie policzą się od nowa.']],
  pFor: () => ['pętla', 'for … in …:', ['Powtarza wcięte linie pod spodem, raz dla każdej liczby. Dwukropek kończy nagłówek pętli.']],
  indeks: () => ['wybór elementu', '[ ]', ['Nawias kwadratowy za nazwą bierze jeden element o podanym numerze. {strona0|Liczymy od zera}.']],
  razy: () => ['działanie', '*', ['Zwykłe mnożenie dwóch liczb.']],
  max: () => ['funkcja', 'max', ['Oddaje większą z dwóch liczb. max(0.0, z) to dokładnie {relu}: gdy z jest ujemne, wygrywa zero.']],
};

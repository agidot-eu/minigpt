// Strona jednej linii kodu. Treść jest w opisy.js, dane w dane.js. Tu: rysowanie, kroki i dymki.
const $ = q => document.querySelector(q);
const esc = t => String(t).replace(/[&<>"]/g, z => `&#${z.charCodeAt(0)};`);
const ST = { skala: 'maly', ids: null, k: 0, i: 0 };   // k: krok 0..5 (0 = cała linia), i: śledzone miejsce w oknie

const slowo = n => { const d = DANE[ST.skala], t = d.slownik[n < 0 ? n + d.V : n]; return t === '\n' ? '⏎' : t.replace(/ /g, '·'); };
function stan() {
  const d = DANE[ST.skala], wlasne = ST.ids.join() !== d.ids.join();
  return { V: d.V, T: ST.ids.length, ids: ST.ids, maly: ST.skala === 'maly', sl: slowo,
    tekst: wlasne ? ST.ids.map(n => d.slownik[n]).join(ST.skala === 'maly' ? ' ' : '').replace(/ \./g, '.').replace(/\n/g, '⏎').trim() : d.tekst };
}
// {klucz|napis} -> pojęcie z dymkiem
const zn = t => t.replace(/\{(\w+)(?:\|([^}]*))?\}/g, (_, k, n) => `<span class="w" tabindex="0" data-w="${k}">${esc(n ?? k)}</span>`);
const w = (klucz, srodek, inne = '') => `<g class="w ${inne}" data-w="${klucz}">${srodek}</g>`;
const txt = (x, y, t, kl = '', a = '') => `<text x="${x}" y="${y}" class="${kl}" ${a}>${esc(t)}</text>`;

// ---------- kod ----------
function rysujKod(s) {
  $('#kod').innerHTML = KOD(s).map(([nr, kod, ksz]) => `<div class="linia ${nr === 37 ? 'duza' : ''}"><span class="w" tabindex="0" data-w="@nr:${nr}">${nr}</span><span>${zn(kod)}</span><span>${zn(ksz)}</span></div>`).join('');
  $('#zwykly').innerHTML = ZWYKLY(s).map(zn).join('\n');
  $('#poco').innerHTML = zn(POCO(s));
  const el = $(`#kod b[data-k="${ST.k}"]`); if (el) el.classList.add('on');
}

// ---------- graf działań ----------
function rysujGraf(s) {
  const Y1 = 34, Y2 = 118, h = 48, wez = [], strz = [];
  const W = (klucz, krok, x, y, sz, t, pod, dz) => wez.push(w(klucz, `<rect x="${x}" y="${y - h / 2}" width="${sz}" height="${h}" rx="${dz ? 24 : 2}"/>${txt(x + sz / 2, y - 2, t)}${txt(x + sz / 2, y + 15, pod, 'pod')}`,
    `wezel ${dz ? 'dz' : ''} ${ST.k && krok === ST.k ? 'on' : ''} ${ST.k && krok > ST.k ? 'cien' : ''}`));
  const S = (d, krok) => strz.push(w('strzalka', `<path class="traf" d="${d}"/><path class="strz" d="${d}" marker-end="url(#g)"/>`, ST.k && krok > ST.k ? 'cien' : ''));
  W('V', 1, 2, Y1, 90, s.V, 'stała');
  S(`M92 ${Y1}H128`, 2);
  W('eye', 2, 130, Y1, 130, 'torch.eye', 'buduje tabelę', 1);
  S(`M260 ${Y1}H296`, 2);
  W('gEye', 2, 298, Y1, 160, `[${s.V}, ${s.V}]`, 'tabela bez nazwy');
  S(`M458 ${Y1}H564`, 4);
  W('nawiasK', 4, 566, Y1, 150, '[ ]', 'wybiera wiersze', 1);
  S(`M716 ${Y1}H752`, 4);
  W('gWynik', 4, 754, Y1, 140, `[${s.T}, ${s.V}]`, 'nowa tabela');
  S(`M894 ${Y1}H930`, 5);
  W('rowna', 5, 932, Y1, 70, '=', 'nazywa', 1);
  S(`M1002 ${Y1}H1038`, 5);
  W('O', 5, 1040, Y1, 80, 'O', 'wynik');
  W('gIds', 3, 130, Y2, 130, 'ids', 'cały tekst');
  S(`M260 ${Y2}H296`, 3);
  W('gWycinek', 3, 298, Y2, 160, '[-64:]', 'linia 33', 1);
  S(`M458 ${Y2}H564`, 3);
  W('okno', 3, 566, Y2, 150, 'okno', `lista: ${numery(s.T)}`);
  S(`M641 ${Y2 - 24}V${Y1 + 26}`, 4);
  const leg = w('prostokat', `<rect class="tab" x="800" y="${Y2 - 9}" width="26" height="18"/>${txt(834, Y2 + 5, 'dane', 'os')}`) + w('owal', `<rect class="tab" x="890" y="${Y2 - 9}" width="30" height="18" rx="9"/>${txt(928, Y2 + 5, 'działanie', 'os')}`);
  $('#graf').innerHTML = `<svg viewBox="0 0 1124 146" role="img" aria-label="Graf działań linii 37"><defs><marker id="g" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path class="grot" d="M0 0L8 4L0 8z"/></marker></defs>${strz.join('')}${wez.join('')}${leg}</svg>`;
}

// ---------- liczby ----------
let G = {};   // położenie tabel, do przeliczania myszy na pole
function rysujLiczby(s) {
  const { V, T } = s, c = V > 16 ? 2.75 : 36, rh = V > 16 ? 28 : 36, S = V * c, gora = 58, maly = V <= 16;
  const xN = 116, xE = 300, xO = xE + S + 150, hO = T * rh, H = gora + Math.max(S, hO) + 34, W = xO + S + 92;
  const yE = gora + (Math.max(S, hO) - S) / 2, yO = gora + (Math.max(S, hO) - hO) / 2;
  G = { eye: [xE, yE, c, c, V, V], O: [xO, yO, c, rh, T, V] };
  const k = ST.k, jest = krok => !k || k >= krok, ileO = k === 4 ? ST.i + 1 : T;
  let h = '';
  const tyt = (x, t, klucz, kk, ksz) => w(klucz, txt(x, 16, t, 'tyt')) + w(kk, ksz.map(([dx, kl, n]) => kl ? w(kl, txt(x + dx, 35, n, 'os')) : txt(x + dx, 35, n, 'os')).join(''));
  const ksz = (a, ka, b, kb) => [[0, '', '['], [8, ka, a], [8 + 7.3 * String(a).length, '', ', '], [22 + 7.3 * String(a).length, kb, b], [22 + 7.3 * String(a + '' + b).length, '', ']']];

  if (jest(3)) h += tyt(0, 'okno', 'okno', 'ksztaltOkno', [[0, '', '['], [8, 'T', T], [8 + 7.3 * String(T).length, '', ']']]);
  if (jest(2)) {
    h += tyt(xE, `torch.eye(${V})`, 'gEye', 'ksztaltEye', ksz(V, 'VwierEye', V, 'VkolEye'));
    h += tabela('eye', V, V, xE, yE, c, c, r => r, maly);
    if (maly) for (let r = 0; r < V; r++) h += w(`@wr:${r}`, txt(xE - 10, yE + r * c + 23, r, 'os', 'text-anchor="end"'));
    for (const n of maly ? Array(V).keys() : [0, 32, 64, 96, 127]) h += w(`@kol:${n}`, txt(xE + n * c + c / 2, yE - 6, n, 'os', 'text-anchor="middle"'));
  }
  if (jest(4)) {
    h += tyt(xO, 'O', 'O', 'ksztaltO', ksz(T, 'Twier', V, 'Vkol'));
    h += tabela('O', ileO, V, xO, yO, c, rh, r => norm(s.ids[r], V), maly);
    if (ileO < T) h += `<rect x="${xO}" y="${yO}" width="${S}" height="${hO}" fill="none" class="siatka" stroke-dasharray="4 4"/>`;
    for (const n of maly ? Array(V).keys() : [0, 32, 64, 96, 127]) h += w(`@kol:${n}`, txt(xO + n * c + c / 2, yO - 6, n, 'os', 'text-anchor="middle"'));
    if (maly) for (let n = 0; n < V; n++) h += w(`@kol:${n}`, txt(xO + n * c + c / 2, yO + hO + 18, slowo(n), 'os', 'text-anchor="middle" style="font-size:11px"'));
  }
  if (jest(3)) for (let i = 0; i < T; i++) {
    const y = yO + i * rh + rh / 2, n = norm(s.ids[i], V), yW = yE + n * c + c / 2;
    let g = '';
    if (jest(4) && i < ileO) {
      const d1 = `M${xN + 48} ${y}C${xN + 110} ${y} ${xE - 90} ${yW} ${xE - (maly ? 26 : 2)} ${yW}`, d2 = `M${xE + S + 2} ${yW}C${xE + S + 60} ${yW} ${xO - 80} ${y} ${xO - 26} ${y}`;
      g += `<path class="kab" d="${d1}"/><path class="kab" d="${d2}"/>` + w(`@kab1:${i}`, `<path class="traf" d="${d1}"/>`) + w(`@kab2:${i}`, `<path class="traf" d="${d2}"/>`);
      g += `<rect class="ramka" x="${xE - 2}" y="${yE + n * c - 2}" width="${S + 4}" height="${c + 4}"/><rect class="ramka" x="${xO - 2}" y="${yO + i * rh - 2}" width="${S + 4}" height="${rh + 4}"/>`;
      g += w(`@poz:${i}`, txt(xO - 10, y + 5, i, 'os', 'text-anchor="end"')) + w(`@ok:${i}`, txt(xO + S + 10, y + 5, slowo(s.ids[i]), 'slowo'));
    }
    g += w(`@poz:${i}`, txt(12, y + 5, i, 'os', 'text-anchor="end"')) + w(`@ok:${i}`, txt(24, y + 5, slowo(s.ids[i]), 'slowo') + `<rect class="pole" x="${xN}" y="${y - rh / 2 + 3}" width="48" height="${rh - 6}" rx="2"/>${txt(xN + 24, y + 5, s.ids[i], 'slowo', 'text-anchor="middle"')}`);
    h += `<g class="slad" data-i="${i}">${g}</g>`;
  }
  $('#liczby').innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="max-width:${W}px" role="img" aria-label="Numery z okna wybierają wiersze tabeli">${h}<rect id="ramka" visibility="hidden"/></svg>`;
  slad();
}
const norm = (n, V) => n < 0 ? n + V : n;
function tabela(id, R, K, x, y, kw, kh, gdzie, cyfry) {
  let h = `<rect class="tab" x="${x}" y="${y}" width="${K * kw}" height="${R * kh}"/>`;
  if (cyfry) { for (let r = 1; r < R; r++) h += `<path class="siatka" d="M${x} ${y + r * kh}h${K * kw}"/>`; for (let k = 1; k < K; k++) h += `<path class="siatka" d="M${x + k * kw} ${y}v${R * kh}"/>`; }
  for (let r = 0; r < R; r++) h += `<rect class="jed" x="${x + gdzie(r) * kw}" y="${y + r * kh + (id === 'O' && !cyfry ? 3 : 0)}" width="${kw}" height="${kh - (id === 'O' && !cyfry ? 6 : 0)}"/>`;
  if (cyfry) for (let r = 0; r < R; r++) for (let k = 0; k < K; k++) h += txt(x + (k + .5) * kw, y + (r + .5) * kh + 5, +(gdzie(r) === k), `cyf c${+(gdzie(r) === k)}`);
  return h + `<rect class="w" data-tab="${id}" x="${x}" y="${y}" width="${K * kw}" height="${R * kh}" fill="transparent"/>`;
}
function slad() { document.querySelectorAll('.slad').forEach(g => g.classList.toggle('on', +g.dataset.i === ST.i && (!ST.k || ST.k >= 4))); const g = $('.slad.on'); if (g) g.parentNode.insertBefore(g, $('#ramka')); }

// ---------- dymki ----------
// Klucze z @ dotyczą konkretnej liczby na rysunku.
function opis(klucz) {
  const s = stan(), V = s.V;
  if (klucz[0] !== '@') return OPISY[klucz]?.(s);
  const [typ, reszta] = klucz.slice(1).split(':'), [a, b] = reszta.split(',').map(Number), n = norm(s.ids[a], V);
  const ujemny = s.ids[a] < 0 ? ` Minus znaczy „od końca”: ${s.ids[a]} to wiersz ${V} − ${-s.ids[a]} = ${n}.` : '';
  switch (typ) {
    case 'nr': return ['numer linii', String(a), [`Numer linii w pliku model_macierze.py. ${a === 37 ? 'To linia, którą teraz rozbieramy.' : a === 38 ? 'To następna linia, która użyje naszego wyniku.' : 'Ta linia wykonuje się przed linią 37.'}`]];
    case 'eye': return [`tabela z torch.eye, wiersz ${a}, kolumna ${b}`, a === b ? '1' : '0', [
      a === b ? `Numer wiersza jest równy numerowi kolumny (${a} i ${b}), więc to pole leży na {przekatna|przekątnej} i {eye} wpisuje tu jedynkę.` : `Numer wiersza ${a} jest inny niż numer kolumny ${b}, więc {eye} wpisuje tu zero.`,
      `Cały wiersz ${a} to gotowy wiersz dla tokenu „${slowo(a)}”. ` + (s.ids.some(x => norm(x, V) === a) ? `Jest w oknie, na miejscu ${s.ids.flatMap((x, i) => norm(x, V) === a ? [i] : []).join(' i ')}, więc ten wiersz trafi do {O}.` : 'Nie ma go w oknie, więc ten wiersz zostanie pominięty.')]];
    case 'O': return [`O, wiersz ${a}, kolumna ${b}`, b === n ? '1' : '0', [
      `Wiersz ${a} to miejsce ${a} w tekście. Stoi tam „${slowo(n)}”, token numer ${n}. Kolumna ${b} należy do tokenu „${slowo(b)}”.`,
      b === n ? `To ten sam token (${n} = ${b}), dlatego 1. To jedyna jedynka w tym wierszu.` : `To inny token (${n} ≠ ${b}), dlatego 0.`,
      `Liczba nie została policzona, tylko skopiowana z wiersza ${n} tabeli {eye}.`]];
    case 'ok': return [`okno, miejsce ${a}`, String(s.ids[a]), [
      `{numer|Numer} tokenu „${slowo(n)}” w {slownik|słowniku}. Zawsze jest taki sam, niezależnie od tego, gdzie token stoi w tekście.${ujemny}`,
      `W tej linii mówi, który wiersz wziąć z tabeli {eye}: wiersz ${n}.`]];
    case 'poz': return ['miejsce w tekście', String(a), [`Które to miejsce w {okno|oknie}, licząc od zera. Ten sam {numer} ma wiersz w {O}. Nie myl go z numerem tokenu: na miejscu ${a} stoi token ${s.ids[a]}.`]];
    case 'wr': return ['numer wiersza', String(a), [`Wiersz ${a} tabeli {eye}. Należy do tokenu „${slowo(a)}”, bo to on ma numer ${a} w {slownik|słowniku}.`]];
    case 'kol': return ['numer kolumny', String(a), [`Kolumna ${a} należy do tokenu „${slowo(a)}”. Jedynka w tej kolumnie znaczy: w tym wierszu jest „${slowo(a)}”.`]];
    case 'kab1': return ['wskazanie wiersza', `${s.ids[a]} → wiersz ${n}`, [`Numer z miejsca ${a} w {okno|oknie} wskazuje wiersz ${n} w tabeli {eye}.${ujemny}`]];
    case 'kab2': return ['kopia wiersza', `wiersz ${n} → wiersz ${a}`, [`Wiersz ${n} tabeli {eye} trafia do {O} jako wiersz ${a}, bo jego numer stoi w {okno|oknie} na miejscu ${a}. Przenosi się cały, wszystkie ${V} liczb.`]];
  }
}
const stos = []; let zegar, zegar2;
function zamknij(od = 0) { while (stos.length > od) { const d = stos.pop(); d.zrodlo?.classList?.remove('zrodlo'); d.el.remove(); } if (!od) $('#ramka')?.setAttribute('visibility', 'hidden'); }
function otworz(klucz, prost, zrodlo) {
  const poz = stos.findIndex(d => d.el.contains(zrodlo)) + 1;
  if (stos[poz]?.klucz === klucz && stos[poz].zrodlo === zrodlo && klucz[0] !== '@') return zamknij(poz + 1);
  if (stos[poz]?.klucz === klucz) return;
  const o = opis(klucz); if (!o) return;
  zamknij(poz);
  const el = document.createElement('div'); el.className = 'dymek'; el.setAttribute('role', 'tooltip'); el.style.zIndex = 20 + poz;
  el.innerHTML = `<span class="rodzaj">${esc(o[0])}</span><strong>${esc(o[1])}</strong>${o[2].map(p => `<p>${zn(p)}</p>`).join('')}`;
  document.body.append(el);
  const d = el.getBoundingClientRect(), pod = prost.bottom + 8 + d.height <= innerHeight - 8, x = Math.max(8, Math.min(prost.left - 12, document.documentElement.clientWidth - d.width - 8));
  const nad = prost.top - 8 - d.height >= 8;
  el.style.left = x + 'px'; el.style.top = (pod ? prost.bottom + 8 : nad ? prost.top - 8 - d.height : Math.max(8, innerHeight - d.height - 8)) + 'px';
  if (!pod && !nad) { const l = prost.right + 10; el.style.left = (l + d.width < innerWidth - 8 ? l : Math.max(8, prost.left - d.width - 10)) + 'px'; }
  zrodlo.classList?.add('zrodlo'); stos.push({ el, klucz, zrodlo });
  if (/^@(eye|O):/.test(klucz)) $('#ramka').setAttribute('visibility', 'visible');
}
function pokaz(e) {
  const c = e.target.closest?.('[data-w], [data-tab]');
  if (!c) return null;
  if (c.dataset.w) { const m = c.dataset.w.match(/^@(ok|poz|kab1|kab2):(\d+)/); if (m) sledz(+m[2]); return [c.dataset.w, c.getBoundingClientRect(), c]; }
  const [x, y, kw, kh, R, K] = G[c.dataset.tab], b = c.getBoundingClientRect(), sk = b.width / (K * kw);
  const kol = Math.max(0, Math.min(K - 1, Math.floor((e.clientX - b.left) / sk / kw))), wr = Math.max(0, Math.min(R - 1, Math.floor((e.clientY - b.top) / sk / kh)));
  const r = $('#ramka'); for (const [a, v] of Object.entries({ x: x + kol * kw - 1.5, y: y + wr * kh - 1.5, width: kw + 3, height: kh + 3, visibility: 'visible' })) r.setAttribute(a, v);
  const s = stan(), i = c.dataset.tab === 'O' ? wr : s.ids.findIndex(n => norm(n, s.V) === wr); if (i >= 0) sledz(i);
  return [`@${c.dataset.tab}:${wr},${kol}`, new DOMRect(b.left + kol * kw * sk, b.top + wr * kh * sk, kw * sk, kh * sk), c];
}
function sledz(i) { if (ST.k === 4 || i === ST.i) return; ST.i = i; slad(); }
document.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  clearTimeout(zegar2);
  const p = pokaz(e);
  if (p) { clearTimeout(zegar); zegar = null; const wDymku = stos.length > 0; zegar2 = setTimeout(() => { if (p[2].isConnected) otworz(...p); }, wDymku ? 110 : 60); return; }
  const w = stos.findIndex(d => d.el.contains(e.target));
  if (w >= 0) { clearTimeout(zegar); zegar = null; if (stos.length > w + 1) zegar2 = setTimeout(() => zamknij(w + 1), 250); return; }
  if (stos.length && !zegar) zegar = setTimeout(() => { zamknij(); zegar = null; }, 300);
});
document.addEventListener('click', e => { clearTimeout(zegar2); const p = pokaz(e); if (p) otworz(...p); else if (!stos.some(d => d.el.contains(e.target))) zamknij(); });
document.addEventListener('focusin', e => { if (e.target.matches('.w:focus-visible')) { const p = pokaz(e); if (p) otworz(...p); } });
addEventListener('scroll', e => { if (e.target === document) zamknij(); }, true);

// ---------- kroki ----------
function idz(k, i = ST.i) {
  zamknij(); ST.k = k; ST.i = Math.min(i, ST.ids.length - 1);
  const s = stan(), [t, h] = KROKI[k](s, ST.i);
  $('#opis').innerHTML = `<h2>${esc(t)}</h2><p>${zn(h)}</p>`;
  $('#wstecz').disabled = k === 0; $('#dalej').disabled = k === 5; $('#calosc').disabled = k === 0;
  rysujKod(s); rysujGraf(s); rysujLiczby(s);
}
const dalej = () => ST.k === 5 ? 0 : ST.k === 4 && ST.i < ST.ids.length - 1 ? idz(4, ST.i + 1) : idz(ST.k + 1, ST.k === 3 ? 0 : ST.i);
const wstecz = () => ST.k === 0 ? 0 : ST.k === 4 && ST.i > 0 ? idz(4, ST.i - 1) : idz(ST.k - 1, ST.k === 5 ? ST.ids.length - 1 : 0);
$('#dalej').onclick = dalej; $('#wstecz').onclick = wstecz; $('#calosc').onclick = () => idz(0, 0);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') return zamknij();
  if (e.target.matches('input') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); dalej(); } if (e.key === 'ArrowLeft') { e.preventDefault(); wstecz(); }
});

// ---------- własne okno ----------
const MAKS = 12;
function ustaw(ids) { ST.ids = ids; $('#pole').value = `[${ids.join(', ')}]`; $('#blad').textContent = ''; idz(ST.k, 0); }
function sprawdz(t) {
  const { V } = DANE[ST.skala], cz = t.replace(/[[\]]/g, ' ').split(/[\s,;]+/).filter(Boolean);
  if (cz.some(x => !/^-?\d+$/.test(x))) return 'Wpisz same liczby całkowite, na przykład [3, 0, 3]. Numer wiersza nie może być słowem ani ułamkiem.';
  const n = cz.map(Number), zly = n.find(x => x >= V || x < -V);
  if (zly !== undefined) return `PyTorch przerwałby program błędem „IndexError: index ${zly} is out of bounds for dimension 0 with size ${V}”. Tabela ma wiersze od 0 do ${V - 1}, więc wiersza ${zly} nie ma.`;
  if (!n.length) return `Puste okno jest dozwolone: wynik miałby kształt [0, ${V}], czyli zero wierszy. Nie ma czego rysować, więc wpisz choć jeden numer.`;
  if (n.length > MAKS) return `Na rysunku mieści się ${MAKS} numerów. Model przyjmuje do 64.`;
  return n;
}
$('#form').onsubmit = e => { e.preventDefault(); const r = sprawdz($('#pole').value); if (Array.isArray(r)) ustaw(r); else $('#blad').textContent = r; };
$('#reset').onclick = () => ustaw([...DANE[ST.skala].ids]);
$('#slownik').onclick = e => { const b = e.target.closest('button'); if (!b) return; const r = sprawdz([...ST.ids, b.dataset.n].join(' ')); if (Array.isArray(r)) ustaw(r); else $('#blad').textContent = r; };
function skala(n) {
  ST.skala = n; document.querySelectorAll('[data-skala]').forEach(b => b.setAttribute('aria-pressed', b.dataset.skala === n));
  ST.ids = [...DANE[n].ids];
  $('#slownik').innerHTML = DANE[n].slownik.map((_, i) => `<button type="button" data-n="${i}">${esc(slowo(i))}<small>${i}</small></button>`).join('');
  ustaw(ST.ids);
}
document.querySelectorAll('[data-skala]').forEach(b => { b.onclick = () => skala(b.dataset.skala); });
skala('maly');

// spojrzenia.js - fundamenty: dwa sposoby czytania z = W @ e + b.
// Kolumnami: przeniesienie punktu do innej przestrzeni. Wierszami: zestaw filtrów (iloczyny skalarne).
'use strict';

// Mały wytrenowany model: 7 słów, embedding 2 liczby. Dla obecnego słowa daje ocenę każdego możliwego następnego.
const SP_SL = ['.', 'kot', 'lubi', 'mleko', 'pies', 'kość', 'bardzo'];
const SP_E = [[1.6, -1.6], [0.4, 0.6], [-1.7, 1.7], [-1.3, -2.2], [0.4, 0.6], [-1.2, -2.4], [2.6, 2.5]];
const SP_W = [[-2.2, -3.2], [2.6, -2.6], [1.7, 1.8], [-2.6, 3.0], [2.6, -2.6], [-2.6, 3.0], [0.5, 0.6]];
const SP_B = [0, -0.7, 1.9, -1.9, -0.6, -1.9, 3.1];
const SP_OSIE = [1, 2, 3];   // słowa, których osie widać na rysunku 3D: kot, lubi, mleko
const spN = j => (j === 0 ? 'kropka' : SP_SL[j]);
Object.assign(P, { spE: [1.6, -1.6], spF: 1, spKat: 35, spB: true });

const spWe = (e = P.spE) => SP_W.map(w => wDot(w, e));
const spZ = (e = P.spE) => spWe(e).map((v, j) => v + SP_B[j]);
const spSlowo = () => SP_E.findIndex(e => e[0] === P.spE[0] && e[1] === P.spE[1]);

// strzałka w pikselach: linia z grotem
function spStrz(x1, y1, x2, y2, kl, atr = '') {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy), f = v => v.toFixed(1);
  if (d < 2) return `<circle cx="${f(x2)}" cy="${f(y2)}" r="3" class="pl-g ${kl}"/>`;
  const ux = dx / d, uy = dy / d, L = Math.min(12, d * 0.5), w = L * 0.42, bx = x2 - ux * L, by = y2 - uy * L;
  return `<g${atr}><line x1="${f(x1)}" y1="${f(y1)}" x2="${f(bx)}" y2="${f(by)}" class="pl-l ${kl}"/><polygon points="${f(x2)},${f(y2)} ${f(bx - uy * w)},${f(by + ux * w)} ${f(bx + uy * w)},${f(by - ux * w)}" class="pl-g ${kl}"/></g>`;
}
const SP_R = 3.6;   // zakres płaszczyzny embeddingu
const spBok = () => Math.min(340, Math.max(270, (window.innerWidth || 800) - 48));

// Płaszczyzna embeddingu. co: 'kol' (e rozłożone na osie) albo 'fil' (7 filtrów jako kierunki)
function spPlaszczyzna(co) {
  const S0 = spBok(), k = S0 / (2 * SP_R), X = x => S0 / 2 + x * k, Y = y => S0 / 2 - y * k, e = P.spE;
  const lin = (a, b, kl) => `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" class="${kl}"/>`;
  let s = '';
  for (let i = -3; i <= 3; i++) s += lin([i, -3], [i, 3], `pl-s${i ? '' : ' os'}`) + lin([-3, i], [3, i], `pl-s${i ? '' : ' os'}`);
  s += `<text x="${X(3)}" y="${Y(0) - 6}" text-anchor="end" class="pl-sk">e[0]</text><text x="${X(0) + 6}" y="${Y(3) + 4}" class="pl-sk">e[1]</text>`;
  if (co === 'kol') {
    s += spStrz(X(0), Y(0), X(e[0]), Y(0), 'a') + spStrz(X(e[0]), Y(0), X(e[0]), Y(e[1]), 'b');
  } else {
    // kierunki filtrów; te same wiersze (kot i pies, mleko i kość) dzielą jedną strzałkę
    const grupy = [[0], [1, 4], [2], [3, 5], [6]], obok = { 6: [34, 14] }, w = SP_W[P.spF], dl = wDl(w), u = w.map(v => v / dl), t = wDot(u, e);
    s += lin(u.map(v => -v * 3.4), u.map(v => v * 3.4), 'pl-l kier') + lin(e, u.map(v => v * t), 'pl-l pom');
    s += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(u[0] * t)}" y2="${Y(u[1] * t)}" class="pl-l rzut sp-rz ${t < 0 ? 'neg' : 'pos'}"/>`;
    grupy.forEach(g => {
      const v = SP_W[g[0]], q = 0.85, akt = g.includes(P.spF), d = wDl(v), kx = X(v[0] * q), ky = Y(v[1] * q);
      s += spStrz(X(0), Y(0), kx, ky, akt ? 'sp-fa' : 'sp-f', ` data-spf="${akt ? P.spF : g[0]}"`);
      s += `<text x="${(kx + (obok[g[0]]?.[0] ?? v[0] / d * 16)).toFixed(1)}" y="${(ky + (obok[g[0]]?.[1] ?? 4 - v[1] / d * 14)).toFixed(1)}" text-anchor="middle" class="pl-t ${akt ? 'sp-fa' : 'pom'}">${g.map(spN).join(', ')}</text>`;
    });
    s += spStrz(X(0), Y(0), X(e[0]), Y(e[1]), 'w');
  }
  s += `<circle cx="${X(e[0])}" cy="${Y(e[1])}" r="6" class="pl-g w"/><circle cx="${X(e[0])}" cy="${Y(e[1])}" r="12" class="pl-u sp-u"/>`;
  const lewo = co === 'fil' ? e[0] > -2.5 : e[0] > 2;   // przy filtrach po lewej, żeby nie wchodzić na strzałkę wzorca
  s += `<text x="${X(e[0]) + (lewo ? -15 : 15)}" y="${Y(e[1]) + (e[1] < 0 ? 18 : -10)}" text-anchor="${lewo ? 'end' : 'start'}" class="pl-t w">e</text>`;
  return `<svg viewBox="0 0 ${S0} ${S0}" width="${S0}" height="${S0}" class="pl-svg" data-sp-pl role="img" aria-label="Płaszczyzna embeddingu, e = ${wW(e)}">${s}</svg>`;
}

// Ta sama siatka po przeniesieniu: trzy z siedmiu osi wyniku w rzucie równoległym
function spPrzestrzen() {
  const S0 = spBok(), k = S0 / 46, a = P.spKat * Math.PI / 180, f = 0.42, e = P.spE;
  const b = SP_OSIE.map(j => (P.spB ? SP_B[j] : 0));
  const rz = ([x, y, z]) => [S0 / 2 + (x * Math.cos(a) - y * Math.sin(a)) * k, S0 / 2 + ((x * Math.sin(a) + y * Math.cos(a)) * Math.sin(f) - z * Math.cos(f)) * k];
  const na = (u, v) => rz(SP_OSIE.map((j, i) => SP_W[j][0] * u + SP_W[j][1] * v + b[i]));
  const lin = (p, q, kl) => `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" class="${kl}"/>`;
  const rogi = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([u, v]) => na(u, v).map(x => x.toFixed(1)).join(',')).join(' ');
  let s = `<polygon points="${rogi}" class="sp-kartka"/>`;
  for (let i = -3; i <= 3; i++) s += lin(na(i, -3), na(i, 3), `sp-siatka${i ? '' : ' os'}`) + lin(na(-3, i), na(3, i), `sp-siatka${i ? '' : ' os'}`);
  const O = rz([0, 0, 0]);
  [[14, 0, 0], [0, 14, 0], [0, 0, 14]].forEach((v, i) => {
    const p = rz(v), d = Math.hypot(p[0] - O[0], p[1] - O[1]) || 1;
    s += spStrz(O[0], O[1], p[0], p[1], 'sp-os');
    s += `<text x="${(p[0] + (p[0] - O[0]) / d * 14).toFixed(1)}" y="${(p[1] + (p[1] - O[1]) / d * 12 + 4).toFixed(1)}" text-anchor="middle" class="pl-t">${spN(SP_OSIE[i])}</text>`;
  });
  const p0 = na(0, 0), p1 = na(e[0], 0), p2 = na(e[0], e[1]);
  if (P.spB) s += lin(O, p0, 'pl-l pom');
  s += spStrz(p0[0], p0[1], p1[0], p1[1], 'a') + spStrz(p1[0], p1[1], p2[0], p2[1], 'b') + `<circle cx="${p2[0].toFixed(1)}" cy="${p2[1].toFixed(1)}" r="6" class="pl-g w"/>`;
  s += `<text x="${(p2[0] + 12).toFixed(1)}" y="${(p2[1] - 8).toFixed(1)}" class="pl-t w">z</text>`;
  return `<svg viewBox="0 0 ${S0} ${S0}" width="${S0}" height="${S0}" class="pl-svg sp-3d" role="img" aria-label="Płaska kartka z punktami w przestrzeni ocen: osie kot, lubi, mleko">${s}</svg>`;
}

function spKolumny() {
  const e = P.spE, z = spZ();
  return `<div class="scroll"><table class="sp-tab"><thead><tr><th>oś wyniku</th><th class="sp-a">e[0] · kolumna 0</th><th class="sp-b">+ e[1] · kolumna 1</th><th>+ b</th><th>= z</th></tr></thead>
    <tbody>${SP_W.map((w, j) => `<tr><td>${spN(j)}</td><td class="sp-a">${lc(e[0])} · ${lp(w[0])} = ${lc(e[0] * w[0])}</td><td class="sp-b">${lc(e[1])} · ${lp(w[1])} = ${lc(e[1] * w[1])}</td><td>${lc(SP_B[j])}</td><td><b>${lc(z[j])}</b></td></tr>`).join('')}</tbody></table></div>`;
}
function spFiltry() {
  const e = P.spE, j = P.spF, w = SP_W[j], we = spWe(), dw = wDl(w), de = wDl(e), s = we[j];
  const kier = de < 1e-9 ? 'e ma długość 0, więc każdy filtr daje 0' : Math.abs(s) < 0.005 ? 'e jest prostopadłe do wzorca: filtr nic nie wykrył' : s > 0 ? 'e wskazuje w stronę wzorca: pasuje' : 'e wskazuje w przeciwną stronę: nie pasuje';
  return `<p>Dopasowanie W[j] · e dla każdego filtra. Kliknij filtr:</p>
    ${slupki(we.map((v, i) => ({ eh: `W[${i}] ${spN(i)}`, v, t: lc(v), kl: i === j ? 'sp-akt' : '', attr: ` data-spf="${i}" role="button" tabindex="0"` })), { max: 19 })}
    <p class="wzor">W[${j}] · e = ${lc(w[0])}·${lp(e[0])} + ${lp(w[1])}·${lp(e[1])} = <b>${lc(s)}</b><br>${de < 1e-9 ? '' : `długość wzorca · długość e · cos = ${lc(dw)} · ${lc(de)} · ${lp(s / (dw * de))}<br>`}z[${j}] = ${lc(s)} + ${lp(SP_B[j])} = <b>${lc(s + SP_B[j])}</b></p>
    <p>Filtr „${spN(j)}”: ${kier}.</p>`;
}
function spStan() {
  const i = spSlowo(), z = spZ(), m = z.indexOf(Math.max(...z)), kto = i < 0 ? '' : i === 1 || i === 4 ? ' („kot” i „pies” mają ten sam embedding)' : ` (słowo „${spN(i)}”)`;
  return `<p class="wzor">e = <b>${wW(P.spE)}</b>${kto}<br>z = W @ e + b = [${z.map(v => lc(v)).join(', ')}]<br>najwyższa ocena: <b>${spN(m)}</b></p>`;
}
const SP_ZYWE = { 'sp-stan': spStan, 'sp-pk': () => spPlaszczyzna('kol'), 'sp-3d': spPrzestrzen, 'sp-kol': spKolumny, 'sp-pf': () => spPlaszczyzna('fil'), 'sp-fil': spFiltry };
const spBlok = id => `<div id="${id}">${SP_ZYWE[id]()}</div>`;
const spSlowa = () => `<div class="przelaczniki"><span>e dla słowa:</span>${SP_SL.map((_, i) => `<button class="mini${spSlowo() >= 0 && SP_E[i].join() === P.spE.join() ? ' akt' : ''}" data-spe="${i}">${spN(i)}</button>`).join('')}</div>`;

strona({
  id: 'spojrzenia', t: 'Macierz: przestrzeń czy filtry', g: 'podstawy', rodzic: 'podstawy', za: 'neuron',
  r() {
    return `<h1>Macierz: przestrzeń czy filtry</h1>
    <p class="lead">Rachunek <code>z = W @ e + b</code> można czytać na dwa sposoby. Kolumnami: macierz przenosi punkt do innej przestrzeni. Wierszami: macierz to zestaw filtrów, a każdy mierzy, jak dobrze wektor do niego pasuje. Liczby wychodzą te same.</p>
    ${intuicja('Film oceniasz na dwa sposoby. Możesz zaznaczyć go na mapie „ile humoru, ile akcji” i patrzeć, gdzie wylądował. Możesz też dać go siedmiu krytykom, z których każdy szuka czegoś innego i wystawia jedną ocenę. Komplet ocen to zarazem nowe miejsce na mapie, tylko o siedmiu osiach.')}
    <h2>Przykład: 2 liczby na wejściu, 7 na wyjściu</h2>
    <p>Mały model zna 7 słów. Embedding <b>e</b> obecnego słowa to 2 liczby, a wynik <b>z</b> to 7 ocen: jak bardzo każde słowo pasuje jako następne.</p>
    <pre class="kod-wycinek">z = W @ e + b      # [7, 2] @ [2] + [7] = [7]</pre>
    ${spSlowa()}
    ${spBlok('sp-stan')}

    <h2>Sposób 1. Kolumnami: przeniesienie do innej przestrzeni</h2>
    <p>Tak działa macierz świata w grafice 3D: bierze punkt lokalny i mówi, gdzie leży w świecie. Tutaj <code>W</code> bierze punkt z płaszczyzny 2D i przenosi go do przestrzeni o 7 osiach, po jednej na słowo. <span class="sp-a">Kolumna 0</span> mówi, gdzie trafia krok o 1 w prawo, <span class="sp-b">kolumna 1</span>, gdzie trafia krok o 1 w górę, a <code>b</code> przesuwa całość.</p>
    <p>Przeciągnij punkt <span class="sp-w">e</span> po lewej. Po prawej widać tę samą siatkę po przeniesieniu, na 3 z 7 osi, bo siedmiu nie da się narysować.</p>
    <div class="pl-uklad"><div><p class="sp-n">przed: płaszczyzna e, 2 osie</p><div class="sp-wrap">${spBlok('sp-pk')}</div></div>
      <div><p class="sp-n">po: przestrzeń ocen, 3 z 7 osi</p>${spBlok('sp-3d')}
        <label for="sp-kat">obróć widok</label><input type="range" id="sp-kat" min="-80" max="80" step="1" value="${P.spKat}">
        <label class="sp-check"><input type="checkbox" id="sp-b"${P.spB ? ' checked' : ''}> dodaj przesunięcie b</label></div></div>
    ${spBlok('sp-kol')}
    <p><b>Więcej osi to nie więcej informacji.</b> Z 2 liczb nie powstanie 7 niezależnych, więc wszystkie wyniki leżą na płaskiej kartce wewnątrz przestrzeni 7D. Obróć widok, a zobaczysz ją z boku. Kartkę dopiero wygina <a href="#aktywacja">funkcja aktywacji</a>.</p>

    <h2>Sposób 2. Wierszami: zestaw filtrów</h2>
    <p>Każdy z 7 wierszy <code>W</code> to 2 liczby, czyli też kierunek na płaszczyźnie e. To wzorzec, którego filtr szuka. Wynik filtra to <a href="#wektory">iloczyn skalarny</a> wzorca i e: duży, gdy wskazują w tę samą stronę, ujemny, gdy w przeciwne. Taki filtr to <a href="#neuron">neuron</a> bez funkcji aktywacji.</p>
    ${spSlowa()}
    <div class="pl-uklad"><div><p class="sp-n">7 wzorców (strzałki skrócone) i e</p><div class="sp-wrap">${spBlok('sp-pf')}</div></div><div class="sp-obok">${spBlok('sp-fil')}</div></div>
    <p>„Kot” i „pies” mają taki sam wzorzec, bo w tekstach treningowych stoją w podobnych miejscach. Różni je tylko b. Tak samo „mleko” i „kość”.</p>
    <p>Trzy rzeczy, o których łatwo zapomnieć:</p>
    <ul><li><b>Filtr niczego nie wycina.</b> Nie przepuszcza części wektora, tylko daje jedną liczbę. Bliższe słowa to „detektor” albo „wzorzec”.</li>
      <li><b>Liczy się też długość.</b> Dłuższe e albo dłuższy wiersz daje większy wynik przy tym samym kierunku.</li>
      <li><b>b to próg.</b> Podnosi albo obniża ocenę filtra niezależnie od e.</li></ul>

    <h2>Ten sam wynik, trzy zapisy</h2>
    <pre class="kod-wycinek">z = W @ e + b                                  # naraz
z = e[0] * W[:, 0] + e[1] * W[:, 1] + b        # kolumnami: przestrzeń
z = torch.stack([w @ e for w in W]) + b        # wierszami: filtry</pre>
    <div class="scroll"><table><thead><tr><th></th><th>przestrzeń</th><th>filtry</th></tr></thead><tbody>
      <tr><td>czytasz W</td><td>kolumnami: 2 kolumny po 7 liczb</td><td>wierszami: 7 wierszy po 2 liczby</td></tr>
      <tr><td>pytanie</td><td>gdzie trafia punkt e?</td><td>jak mocno e pasuje do każdego wzorca?</td></tr>
      <tr><td>rachunek</td><td>suma kolumn z wagami e[0] i e[1]</td><td>7 osobnych iloczynów skalarnych</td></tr>
      <tr><td>przydaje się</td><td>gdy patrzysz na wiele punktów naraz: co leży blisko czego</td><td>gdy pytasz, skąd wzięła się jedna konkretna ocena</td></tr></tbody></table></div>
    <p>W kodzie z wieloma tokenami wektory są wierszami i zapis się obraca: <code>X @ W.T + b</code>. Filtry są wtedy kolumnami <code>W.T</code>, ale to te same liczby.</p>
    ${this.model()}
    ${nizej(['neuron', 'matmul', 'aktywacja', 'wyjscie', 'atencja'])}`;
  },
  model() {
    const d = dane('prefill'), i = d.T - 1, x = wiersz(d.R.norm_f, i), Wl = W['lm_head.weight'], lm = wiersz(d.R.lm_head, i);
    const top = topk(lm, 5), t = top[0][0], il = Array.from(wiersz(Wl, t)).reduce((s, v, n) => s + v * x[n], 0);
    return `<h2>Oba sposoby w MiniGPT</h2>
    <p>Ostatnia warstwa, <code>lm_head</code>, robi to samo w większej skali: W ma kształt [${V}, ${C}]. Czytana kolumnami przenosi wektor tokenu z ${C} wymiarów do ${V}, po jednym na token słownika. Czytana wierszami to ${V} filtrów, a wzorzec każdego model wyuczył w tej macierzy.</p>
    <p>Prompt kończy się na „${esc(tt(d.wiersze[i]))}”. Najmocniej odpowiadają filtry:</p>
    ${slupki(top.map(([id, v]) => ({ eh: `<span class="chip">${esc(tt(id))}</span>`, v, t: fx(v, 2) })))}
    <p class="wzor">W[${t}] · x = suma ${C} iloczynów = <b>${fx(il, 3)}</b>&emsp;logit z modelu = ${fx(lm[t], 3)}</p>
    <div class="scroll"><table><thead><tr><th>warstwa</th><th>jako przestrzeń</th><th>jako filtry</th></tr></thead><tbody>
      <tr><td><a href="#atencja">Wq, Wk, Wv</a></td><td>z jednego wektora ${C} liczb robią zapytanie, klucz i wartość</td><td>3 razy po ${C} filtry, każdy ma ${C} wagi</td></tr>
      <tr><td><a href="#atencja">Q · Kᵀ</a></td><td>z ${HD} wymiarów zapytania do ocen, po jednej na token</td><td>każdy klucz to filtr przyłożony do zapytania</td></tr>
      <tr><td><a href="#mlp">MLP W1, W3</a></td><td>z ${C} wymiarów do ${NM}, potem SiLU wygina kartkę, a bramka mnoży cechę</td><td>2 razy po ${NM} filtry: jedne szukają cechy, drugie decydują, czy ją przepuścić</td></tr>
      <tr><td><a href="#wyjscie">lm_head</a></td><td>z ${C} wymiarów do ${V} ocen</td><td>${V} filtrów, po jednym na token</td></tr></tbody></table></div>`;
  },
  po(el) {
    const odrysuj = ids => ids.forEach(id => { el.querySelector('#' + id).innerHTML = SP_ZYWE[id](); });
    el.querySelectorAll('[data-spe]').forEach(b => b.onclick = () => { P.spE = SP_E[+b.dataset.spe].slice(); odswiez(); });
    el.querySelector('#sp-fil').onclick = e => { const t = e.target.closest('[data-spf]'); if (t) { P.spF = +t.dataset.spf; odswiez(); el.querySelector(`#sp-fil [data-spf="${P.spF}"]`).focus({ preventScroll: true }); } };
    el.querySelector('#sp-kat').oninput = e => { P.spKat = +e.target.value; odrysuj(['sp-3d']); };
    el.querySelector('#sp-b').onchange = e => { P.spB = e.target.checked; odrysuj(['sp-3d']); };
    // przeciąganie e: w trakcie odrysowujemy tylko żywe bloki, żeby nie zgubić wskaźnika
    el.querySelectorAll('.sp-wrap').forEach(wrap => {
      let ciag = false;
      const ustaw = e => {
        const b = wrap.querySelector('svg').getBoundingClientRect(), z = v => zakres(Math.round(v * 10) / 10, -3, 3);
        const p = [z(((e.clientX - b.left) / b.width - 0.5) * 2 * SP_R), z((0.5 - (e.clientY - b.top) / b.height) * 2 * SP_R)];
        if (p[0] === P.spE[0] && p[1] === P.spE[1]) return;
        P.spE = p; odrysuj(Object.keys(SP_ZYWE));
      };
      wrap.onpointerdown = e => {
        const f = e.target.closest('[data-spf]');
        if (f) { P.spF = +f.dataset.spf; odswiez(); return; }
        ciag = true; wrap.setPointerCapture(e.pointerId); ustaw(e); e.preventDefault();
      };
      wrap.onpointermove = e => { if (ciag) ustaw(e); };
      wrap.onpointerup = wrap.onpointercancel = () => { if (ciag) { ciag = false; odswiez(); } };
    });
  },
});

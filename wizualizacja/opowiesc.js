// opowiesc.js - główna opowieść w 7 rozdziałach: od czarnej skrzynki do prefill i decode.
// Każdy rozdział liczy prawdziwy model na żywo i pokazuje, gdzie zmieniają się wymiary.
'use strict';

// ---------- stan opowieści (domyślne wartości, jeśli przeglądarka nic nie pamięta) ----------
const OP0 = {
  opA: 'Ala ma', opB: 'Kot nazywa się', opZ: 'Ala ma kota. Kot śpi w kuchni.',
  opP: 'Ala ma kota. Kot śpi w kuchni. Gdzie jest kot? Kot jest', opK: 1,
};
for (const [k, v] of Object.entries(OP0)) if (S[k] == null) S[k] = v;

const ROZDZIALY = ['skrzynka', 'tokeny', 'wagi', 'wymiary', 'uczenie', 'czytanie', 'pisanie'];
const PRZYKLADY = ['Ala ma', 'Kot nazywa się', 'Ala ma kota. Kot śpi w kuchni. Gdzie jest kot? Kot jest'];
const OPH = [];   // historia „Dopisz” do cofania

// ---------- pomocnicze ----------
function wejscie(tekst) {
  const wszystkie = koduj(tekst), ids = wszystkie.slice(-BLOK);
  const pominiete = [...new Set([...tekst].filter(c => !ZNAK.has(c)))];
  return { ids, T: ids.length, uciete: wszystkie.length - ids.length, pominiete };
}
const nastepne = (R, k = 5) => topk(softmax(wiersz(R.lm_head, R.lm_head.s[0] - 1)), k);
const slupkiTop = top => slupki(top.map(([id, p]) => ({ eh: `<span class="chip">${esc(tt(id))}</span>`, v: p, t: proc(p) })), { max: 1 });
const etyk = (ids, od = 0) => ids.map((id, i) => `${od + i} ${tt(id)}`);
const slowo = s => s.replace(/ /g, '·').replace(/\n/g, '↵');
const chipySlow = kaw => `<span class="chipy">${kaw.map(k => `<span class="chip">${esc(slowo(k))}</span>`).join('')}</span>`;
// polska liczba mnoga: odm(2, 'token', 'tokeny', 'tokenów') -> '2 tokeny'
// Liczba z dymkiem: to samo okienko co pojęcia ze słowniczka (pojecia.js), tytuł i opis w atrybutach.
const tw = (v, t, o) => `<dfn class="pojecie wym" tabindex="0" role="button" data-tt="${esc(t)}" data-to="${esc(o)}">${typeof v === 'number' ? tysiace(v) : esc(v)}</dfn>`;
// Co znaczą stałe liczby w kształtach wag
const WYM_OPIS = {
  V: [V, `${V}: rozmiar słownika (vocab_size, V)`, `Tyle różnych tokenów zna model: ${NCH} pojedynczych znaków (litery, spacja, kropka, znak zapytania, nowa linia) i ${V - NCH} sklejek znaków, które tokenizer BPE wybrał z tekstu treningowego. GPT-3 zna ich około 50 tysięcy.`],
  C: [C, `${C}: wymiar wektora tokenu (n_embd, C)`, `Każdy token jest w środku modelu listą ${C} liczb, czyli punktem w przestrzeni o ${C} wymiarach. Tę szerokość dostaje i oddaje każda warstwa. W GPT-3 to 12 288.`],
  T: [BLOK, `${BLOK}: długość kontekstu (block_size)`, `Najwięcej tokenów, które model czyta naraz. Tabela ma wiersz dla każdej pozycji od 0 do ${BLOK - 1}; dalszy token nie miałby już wektora pozycji, więc dłuższy tekst trzeba przyciąć. GPT-3.5 czyta 4 096 albo 16 385 tokenów.`],
  QKV: [3 * C, `${3 * C} = 3 × ${C}: Q, K i V naraz`, `Jedna macierz liczy od razu pytanie Q (${C} liczby), klucz K (${C}) i treść V (${C}). Każde z nich dzieli się potem na ${NH} głowy po ${HD} liczb.`],
  H4: [4 * C, `${4 * C} = 4 × ${C}: neurony MLP`, `Liczba neuronów w warstwie ukrytej MLP. Taki zwyczaj jest od pierwszego transformera i od GPT: warstwa ukryta jest 4 razy szersza niż wektor tokenu. To nie jest rozmiar słownika, tylko przypadkiem ta sama liczba.`],
  LN2: [2, '2: waga γ i bias β', 'LayerNorm ma dwa wektory: γ mnoży każdą liczbę po normalizacji, a β ją przesuwa. Bez nich każdy wektor miałby zawsze średnią 0 i odchylenie 1.'],
  LNC: [C, `${C}: po jednej liczbie na wymiar`, `γ i β mają po ${C} liczby, po jednej na każdą z ${C} liczb wektora tokenu (n_embd).`],
};
const twW = k => tw(...WYM_OPIS[k]);
const krotko = (s, n = 34) => (s.length > n ? '…' + s.slice(-n) : s);
// „gdyby model kończył się tutaj”: wektor tokenu t z etapu nazwa → LayerNorm końcowy → logity → top 5 (logit lens)
function podgladPietra(R, nazwa, t) {
  const x = ten([1, C], Float32Array.from(wiersz(R[nazwa], t)));
  return topk(softmax(linear(layernorm(x, W['ln_f.weight'], W['ln_f.bias']), W['lm_head.weight'], null).d), 5);
}
function maskuj(wg) {
  const [T, Tk] = wg.s, M = ten(wg.s, Float32Array.from(wg.d));
  for (let i = 0; i < T; i++) for (let j = 0; j < Tk; j++) if (j > i + Tk - T) M.d[i * Tk + j] = -Infinity;
  return M;
}
// [H, T, D] -> [T, H*D]: obie głowy obok siebie
function glowyRazem(t) {
  const [H, T, D] = t.s, o = ten([T, H * D]);
  for (let h = 0; h < H; h++) for (let i = 0; i < T; i++) o.d.set(t.d.subarray((h * T + i) * D, (h * T + i + 1) * D), i * H * D + h * D);
  return o;
}
// kształt z wyróżnioną długością: kt([2, 'T', 16], {T: 5, Tk: 5})
const OPIS_WYM = { T: 'T: liczba tokenów na wejściu', Tk: 'liczba tokenów w pamięci (kluczy)' };
const kt = (wym, w) => `<span class="ksz">[${wym.map(x => (typeof x === 'string' ? `<b class="zm ${x}" title="${OPIS_WYM[x]}">${w[x]}</b>` : x)).join(', ')}]</span>`;

// losowe wagi jak na starcie treningu (model.py: normal(0, 0.02), biasy 0, LayerNorm 1)
let WLOS = null;
function losoweWagi() {
  if (WLOS) return WLOS;
  const rnd = mulberry32(42), n01 = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  WLOS = {};
  for (const [n, t] of Object.entries(W)) {
    if (n === 'lm_head.weight') continue;
    const d = new Float32Array(t.d.length);
    if (/(^|\.)ln(1|2|_f)\.weight$/.test(n)) d.fill(1);
    else if (!n.endsWith('.bias')) for (let i = 0; i < d.length; i++) d[i] = 0.02 * n01();
    WLOS[n] = ten(t.s, d);
  }
  WLOS['lm_head.weight'] = WLOS['tok_emb.weight'];
  return WLOS;
}
function zWagami(nowe, fn) {
  const stare = { ...W };
  Object.assign(W, nowe);
  try { return fn(); } finally { Object.assign(W, stare); }
}

// generacja dla rozdziałów 6 i 7, liczona raz na prompt
let OPG = { p: null, kroki: null };
function opGen() {
  if (OPG.p !== S.opP) OPG = { p: S.opP, kroki: wejscie(S.opP).T ? generuj(S.opP, 10, 0) : null };
  return OPG.kroki;
}

// ---------- klocki opowieści ----------
function polePromptu(klucz, id, etykieta, przyklady = PRZYKLADY) {
  return `<div class="pole-op"><label for="${id}">${etykieta}</label>
    <input id="${id}" data-klucz="${klucz}" value="${esc(S[klucz])}" autocomplete="off" spellcheck="false">
    <div class="przyklady"><span>Przykłady:</span>${przyklady.map(p => `<button class="mini${p === S[klucz] ? ' akt' : ''}" data-klucz-p="${klucz}" data-wart="${esc(p)}" title="${esc(p)}">${esc(p.length > 30 ? p.slice(0, 28) + '…' : p)}</button>`).join('')}</div></div>`;
}
function infoWejscia(w) {
  return (w.pominiete.length ? `<p class="mala">MiniGPT nie zna znaków ${w.pominiete.map(c => `„${esc(c)}”`).join(', ')}, bo nie było ich w tekście treningowym, więc je pomija.</p>` : '')
    + (w.uciete ? `<p class="mala">Tekst ma więcej niż ${BLOK} tokenów: model widzi tylko ostatnie ${BLOK}.</p>` : '');
}
function naglowekRozdz(id) {
  const i = ROZDZIALY.indexOf(id);
  return `<nav class="rozdzialy" aria-label="Rozdziały opowieści">${ROZDZIALY.map((r, j) => `<a href="#${r}" class="${j === i ? 'akt' : j < i ? 'byl' : ''}"${j === i ? ' aria-current="page"' : ''} title="${esc(STRONA[r].t)}"><b>${j + 1}</b><span>${esc(STRONA[r].t.replace(/^\d+\.\s*/, ''))}</span></a>`).join('')}</nav>`;
}
function stopkaRozdz(id) {
  const i = ROZDZIALY.indexOf(id), p = ROZDZIALY[i - 1], n = ROZDZIALY[i + 1];
  return `<nav class="rozdz-nav">${p ? `<a class="przycisk drugi" href="#${p}">◀ ${esc(STRONA[p].t)}</a>` : '<span></span>'}${n ? `<a class="przycisk" href="#${n}">${esc(STRONA[n].t)} ▶</a>` : '<a class="przycisk" href="#start">Mapa modelu ▶</a>'}</nav>`;
}
let OP_T = null;
function podepnij(el) {
  el.querySelectorAll('[data-klucz]').forEach(i => {
    i.oninput = () => { clearTimeout(OP_T); OP_T = setTimeout(() => { S[i.dataset.klucz] = i.value; S.opK = 1; odswiez(); }, 250); };
  });
  el.querySelectorAll('[data-klucz-p]').forEach(b => b.onclick = () => { S[b.dataset.kluczP] = b.dataset.wart; S.opK = 1; odswiez(); });
}

// Etapy przejścia przez model z kształtami. kv: pokaż zapis do pamięci KV (prefill, decode).
function etapy(kv) {
  return [
    { g: 'Wejście' },
    { e: 'Tokeny', o: 'numery z tokenizera', w: '', k: ['T'] },
    { e: 'Wektory tokenów', o: 'dla każdego numeru jego wiersz z tabeli tokenów', w: '[128, 32]', k: ['T', 32] },
    { e: '+ wektory pozycji', o: 'dla każdej pozycji jej wiersz z tabeli pozycji', w: '[64, 32]', k: ['T', 32] },
    { g: `Blok 0, potem blok 1: to samo na innych wagach` },
    { e: 'LayerNorm', o: 'każdy wiersz osobno', w: '2 × [32]', k: ['T', 32] },
    { e: 'Q, K, V', o: 'każdy wiersz razy ta sama macierz, potem podział na 2 głowy po 16 liczb', w: '32 → 96', k: [2, 'T', 16], pre: '3 × ' },
    kv && { e: 'K i V do pamięci', o: 'dopisujemy nowe wiersze; w pamięci są K i V wszystkich dotychczasowych tokenów', w: '', k: [2, 'Tk', 16], pre: '2 × ', kvr: true },
    { e: 'Q · Kᵀ: kto na kogo patrzy', o: 'każde Q z każdym K; tu tokeny pierwszy raz się spotykają', w: 'brak', k: [2, 'T', 'Tk'], mix: true },
    { e: 'Maska i softmax', o: 'przyszłość zakryta, każdy wiersz sumuje się do 1', w: 'brak', k: [2, 'T', 'Tk'], mix: true },
    { e: 'Średnia ważona V', o: 'każdy token bierze mieszankę wektorów V', w: 'brak', k: [2, 'T', 16], mix: true },
    { e: 'Sklejenie głów, projekcja, + wejście bloku', o: 'każdy wiersz osobno', w: '32 → 32', k: ['T', 32] },
    { e: 'LayerNorm, MLP w górę, GELU', o: 'każdy wiersz osobno', w: '32 → 128', k: ['T', 128] },
    { e: 'MLP w dół, + wejście', o: 'każdy wiersz osobno', w: '128 → 32', k: ['T', 32] },
    { g: 'Wyjście' },
    { e: 'LayerNorm końcowy', o: 'każdy wiersz osobno', w: '2 × [32]', k: ['T', 32] },
    { e: 'Logity', o: 'każdy wiersz razy tabela tokenów: ocena każdego ze 128 kandydatów', w: '32 → 128', k: ['T', 128] },
    { e: 'Ostatni wiersz i softmax', o: 'tylko ostatnia pozycja zgaduje następny token', w: '', k: [128] },
  ].filter(Boolean);
}
function tabelaEtapow(kolumny, kv) {
  return `<div class="scroll"><table class="wymiary"><thead><tr><th>Etap</th><th>Co się dzieje</th><th>Wagi (stałe)</th>${kolumny.map(k => `<th>${k.tyt}</th>`).join('')}</tr></thead><tbody>
    ${etapy(kv).map(r => (r.g ? `<tr class="grupa"><td colspan="${3 + kolumny.length}">${esc(r.g)}</td></tr>`
    : `<tr class="${r.mix ? 'mix' : ''}${r.kvr ? ' kvr' : ''}"><td>${esc(r.e)}</td><td class="mala">${esc(r.o)}</td><td>${r.w ? `<code>${esc(r.w)}</code>` : ''}</td>${kolumny.map(k => `<td>${r.pre || ''}${kt(kv ? r.k : r.k.map(x => (x === 'Tk' ? 'T' : x)), k.w)}</td>`).join('')}</tr>`)).join('')}
    </tbody></table></div>
    <p class="legenda"><span><i class="sw zm-sw"></i>długość tekstu</span><span><i class="sw mix-sw"></i>tu tokeny się mieszają</span>${kv ? '<span><i class="sw kv-sw"></i>pamięć KV</span>' : ''}</p>`;
}
function oknoPamieci(nP, nN, akt = -1) {
  return `<div class="okno64" role="img" aria-label="Pamięć KV: ${nP + nN} z ${BLOK} miejsc zajętych">${Array.from({ length: BLOK }, (_, i) => `<i class="${i === akt ? 'a' : i < nP ? 'p' : i < nP + nN ? 'n' : ''}"></i>`).join('')}</div>`;
}

// =====================================================================================
// 1. CZARNA SKRZYNKA
// =====================================================================================
strona({
  id: 'skrzynka', t: '1. Czarna skrzynka', g: 'opowiesc',
  r() {
    const w = wejscie(S.opA), R = w.T ? forward(w.ids, null, 0) : null, top = R ? nastepne(R, 5) : [];
    return `${naglowekRozdz('skrzynka')}
    <h1>Czarna skrzynka, która zgaduje następny token</h1>
    <p class="lead">Zacznijmy od celu i na razie nie zaglądajmy do środka. Chcemy funkcję, której dajemy tekst, a ona mówi, co powinno być dalej.
    Tak działa ChatGPT i każdy inny model językowy. Poniżej taka skrzynka działa naprawdę: to MiniGPT, liczony w tej chwili w przeglądarce.</p>
    <div class="skrzynka-rys">
      <div class="sk-we"><span class="mala">tekst</span><b>${esc(S.opA || '…')}</b></div>
      <span class="sk-str" aria-hidden="true">→</span>
      <div class="sk-box">MiniGPT<small>${tysiace(SLAD.parametry)} wag</small></div>
      <span class="sk-str" aria-hidden="true">→</span>
      <div class="sk-wy"><span class="mala">następny token</span><span>${top[0] ? `<span class="chip zazn">${esc(tt(top[0][0]))}</span> ${proc(top[0][1])}` : '…'}</span></div>
    </div>
    ${polePromptu('opA', 'op-a', 'Wpisz początek tekstu')}
    ${infoWejscia(w)}
    <div class="dwie">
      <div>
        <h3>Co zwraca skrzynka</h3>
        <p>Nie jedno słowo, tylko ocenę każdego z ${V} tokenów, które zna. Tu pięć najlepszych:</p>
        ${R ? slupkiTop(top) : '<p class="mala">Wpisz tekst.</p>'}
        <p class="przyciski"><button id="op-dopisz">Dopisz najlepszy</button> <button id="op-dopisz10" class="drugi">Dopisz 10</button> <button id="op-cofnij" class="drugi">Cofnij</button></p>
        <p class="mala">Kropka · oznacza spację. Skrzynka podaje kawałki słów, np. <span class="chip">·ko</span> jako początek „kota”. Dlaczego, wyjaśnia rozdział 2.</p>
      </div>
      <div>
        <h3>Pisanie odpowiedzi to pętla</h3>
        <p>Bierzemy najlepszy token (albo losujemy według procentów), doklejamy go do tekstu i pytamy skrzynkę znowu. Cała odpowiedź modelu powstaje w ten sposób, token po tokenie.</p>
        <pre class="kod-wycinek">tekst = "Ala ma"
for krok in range(10):
    oceny = skrzynka(tekst)      # ${V} liczb, po jednej na token
    tekst += najlepszy(oceny)    # dopisz i zapytaj znowu</pre>
        <p>Skrzynka zawsze odpowiada na to samo pytanie: <b>co jest następne?</b> Nie wie, czy pisze odpowiedź, czy czyta pytanie. Widzi tylko tekst.</p>
      </div>
    </div>
    <section>
      <h2>O czym jest reszta opowieści</h2>
      <ol class="sciezka">
        <li><a href="#tokeny">Jak tekst wchodzi do skrzynki?</a> Tniemy go na tokeny i każdy dostaje numer.</li>
        <li><a href="#wagi">Co jest w środku?</a> Sieć z głowami atencji i ${tysiace(SLAD.parametry)} stałych liczb, czyli wag.</li>
        <li><a href="#wymiary">Jak tekst o różnej długości przechodzi przez stałe wagi?</a> Wymiary na każdym etapie, dla dwóch promptów obok siebie.</li>
        <li><a href="#uczenie">Skąd wagi mają dobre wartości?</a> Uczenie na zdaniach, w których znamy następne słowo.</li>
        <li><a href="#czytanie">Jak skrzynkę uruchamia się szybko?</a> Prefill czyta prompt, decode dopisuje tokeny, pamięć KV rośnie.</li>
      </ol>
    </section>
    ${stopkaRozdz('skrzynka')}`;
  },
  po(el) {
    podepnij(el);
    const dopisz = n => {
      const stary = S.opA;
      for (let i = 0; i < n; i++) {
        const w = wejscie(S.opA);
        if (!w.T) break;
        S.opA += VOC[nastepne(forward(w.ids, null, 0), 1)[0][0]];
      }
      if (S.opA !== stary) OPH.push(stary);
      odswiez();
    };
    el.querySelector('#op-dopisz').onclick = () => dopisz(1);
    el.querySelector('#op-dopisz10').onclick = () => dopisz(10);
    el.querySelector('#op-cofnij').onclick = () => { if (OPH.length) { S.opA = OPH.pop(); odswiez(); } };
  },
});

// =====================================================================================
// 2. TOKENY
// =====================================================================================
strona({
  id: 'tokeny', t: '2. Tekst na tokeny', g: 'opowiesc',
  r() {
    const w = wejscie(S.opA), kaw = kawalki(S.opA).filter(k => k.trim());
    return `${naglowekRozdz('tokeny')}
    <h1>Tekst na tokeny: na razie myśl „token to wyraz”</h1>
    <p class="lead">Skrzynka liczy na liczbach, więc tekst trzeba pociąć na kawałki, a każdemu kawałkowi dać numer.
    Najprościej przyjąć, że kawałek to wyraz albo znak: kropka, przecinek, pytajnik. To dobre uproszczenie i wystarczy do końca opowieści.</p>
    ${polePromptu('opA', 'op-a2', 'Tekst')}
    <div class="scroll"><table class="tok-por">
      <tr><th>Uproszczenie: wyrazy i znaki</th><td>${chipySlow(kaw)}</td><td class="ile">${odm(kaw.length, 'kawałek', 'kawałki', 'kawałków')}</td></tr>
      <tr><th>MiniGPT naprawdę</th><td>${chipy(w.ids)}</td><td class="ile"><b class="zm T">T = ${w.T}</b></td></tr>
    </table></div>
    ${infoWejscia(w)}
    <h2>Czym prawdziwe tokeny różnią się od wyrazów</h2>
    <ul class="punkty">
      <li><b>Spacja dokleja się do następnego wyrazu.</b> „Ala ma” to <span class="chip">Ala</span> <span class="chip">·ma</span>, a nie trzy kawałki. Tak samo tnie tekst GPT.</li>
      <li><b>Częste wyrazy mają własny numer</b>, np. <span class="chip">·jest</span> albo <span class="chip">·Gdzie</span>. Rzadsze dzielą się na kawałki: „kota” to <span class="chip">·ko</span> <span class="chip">ta</span>.</li>
      <li><b>Wyraz, którego model nigdy nie widział</b>, jak „nazywa”, rozpada się prawie na litery. Model przeczyta go bez błędu, ale nic o nim nie wie.</li>
      <li><b>Znaków spoza tekstu treningowego</b> (przecinek, cyfry, „f”) MiniGPT nie zna wcale i je pomija. Duże modele mają w słowniku wszystkie znaki.</li>
    </ul>
    <p>Dlaczego nie całe wyrazy? Bo słownik wyrazów nie ma końca, zwłaszcza po polsku: kot, kota, kotu, kotem, kotami. Każdy nowy wyraz byłby dla modelu nieznany.
    Kawałki pozwalają zapisać każdy tekst. MiniGPT ma słownik ${V} tokenów, GPT-3.5 około 100 tysięcy, więc tam polski wyraz to zwykle 1 do 3 tokenów.</p>
    <div class="wazne"><p><b>Od teraz T to liczba tokenów na wejściu.</b> Dla „${esc(S.opA)}” <b class="zm T">T = ${w.T}</b>. Do skrzynki wchodzi lista ${w.T} liczb całkowitych, czyli tensor o kształcie [${w.T}]:</p>
      <pre class="kod-wycinek">ids = tokenizer.encode("${esc(S.opA)}")
# ${esc(JSON.stringify(w.ids))}   kształt [${w.T}]</pre>
      <p>Dla uproszczenia możesz dalej myśleć: T to liczba wyrazów i znaków. W MiniGPT T jest trochę większe, bo rzadkie wyrazy dzielą się na kawałki. Nic więcej się nie zmienia.</p></div>
    ${nizej(['tokenizer'], 'Jak działa tokenizer')}
    ${stopkaRozdz('tokeny')}`;
  },
  po: podepnij,
});

// =====================================================================================
// 3. WAGI
// =====================================================================================
strona({
  id: 'wagi', t: '3. Stałe wagi w środku', g: 'opowiesc',
  r() {
    const n = (...k) => k.reduce((s, x) => s + W[x].d.length, 0), p = 'blocks.0.';
    const blok = l => n(...Object.keys(SLAD.wagi).filter(k => k.startsWith(`blocks.${l}.`)));
    // każda liczba w kształcie i w liczbie wag ma dymek z wyjaśnieniem (tw)
    const lnW = n(p + 'ln1.weight', p + 'ln1.bias'), sumaBloku = blok(0);
    const wej = (v, o) => tw(v, `${v}: wejście warstwy`, o), wyj = (v, o) => tw(v, `${v}: wyjście warstwy`, o);
    const ln = `${twW('LN2')} × [${twW('LNC')}]`;
    const lin = (we, wy, nz) => { const m = we * wy, b = W[nz + '.bias'] ? wy : 0; return `${we} × ${wy} = ${odm(m, 'waga', 'wagi', 'wag')} macierzy${b ? ` + ${odm(b, 'bias', 'biasy', 'biasów')} = ${tysiace(m + b)}` : ''}.`; };
    const lnOpis = `${odm(C, 'waga', 'wagi', 'wag')} γ + ${odm(C, 'bias', 'biasy', 'biasów')} β = ${2 * C}.`;
    const wiersze = [
      ['Tabela tokenów (embedding)', `[${twW('V')}, ${twW('C')}]`, n('tok_emb.weight'), `każdy ze ${V} tokenów ma swój wektor ${C} liczb`, `${V} × ${C} = ${tysiace(V * C)}: ${V} wierszy, po jednym na token, każdy po ${odm(C, 'liczbie', 'liczby', 'liczb')}.`],
      ['Tabela pozycji', `[${twW('T')}, ${twW('C')}]`, n('pos_emb.weight'), `każda pozycja od 0 do ${BLOK - 1} ma swój wektor; stąd limit ${BLOK} tokenów`, `${BLOK} × ${C} = ${tysiace(BLOK * C)}: wiersz na każdą pozycję w tekście.`],
      { g: 'Blok 0, pierwszy blok transformera (co to jest, niżej pod tabelą)' },
      ['LayerNorm 1', ln, lnW, 'wyrównuje skalę wektora tokenu', lnOpis],
      ['Atencja: Q, K, V', `${wej(C, `Wektor tokenu po LayerNorm 1: ${odm(C, 'liczba', 'liczby', 'liczb')} (n_embd).`)} → ${twW('QKV')}`, n(p + 'attn.qkv.weight', p + 'attn.qkv.bias'), `z wektora tokenu robi pytanie Q, klucz K i treść V, po ${NH} głowy`, lin(C, 3 * C, p + 'attn.qkv')],
      ['Atencja: projekcja', `${wej(C, `Wyniki ${NH} głów po ${HD} liczb sklejone w jeden wektor: ${NH} × ${HD} = ${C}.`)} → ${wyj(C, `Znowu ${odm(C, 'liczba', 'liczby', 'liczb')}, bo wynik atencji jest dodawany do wektora tokenu, a dodawać można tylko wektory tej samej długości.`)}`, n(p + 'attn.proj.weight', p + 'attn.proj.bias'), 'skleja wyniki obu głów', lin(C, C, p + 'attn.proj')],
      ['LayerNorm 2', ln, n(p + 'ln2.weight', p + 'ln2.bias'), 'jak LayerNorm 1', lnOpis],
      ['MLP w górę', `${wej(C, `Wektor tokenu po LayerNorm 2: ${odm(C, 'liczba', 'liczby', 'liczb')} (n_embd).`)} → ${twW('H4')}`, n(p + 'mlp.fc.weight', p + 'mlp.fc.bias'), 'mała sieć neuronowa dla każdego tokenu osobno', lin(C, 4 * C, p + 'mlp.fc')],
      ['MLP w dół', `${wej(4 * C, `${4 * C} neuronów warstwy ukrytej, po GELU.`)} → ${wyj(C, `Z powrotem ${odm(C, 'liczba', 'liczby', 'liczb')}, żeby wynik MLP dało się dodać do wektora tokenu.`)}`, n(p + 'mlp.proj.weight', p + 'mlp.proj.bias'), `wraca do ${C} liczb`, lin(4 * C, C, p + 'mlp.proj')],
      { g: 'Blok 1, drugi blok, ta sama budowa' },
      ['Blok 1', 'jak blok 0', blok(1), 'te same kształty, inne liczby', `Tyle samo co blok 0: ${[lnW, n(p + 'attn.qkv.weight', p + 'attn.qkv.bias'), n(p + 'attn.proj.weight', p + 'attn.proj.bias'), n(p + 'ln2.weight', p + 'ln2.bias'), n(p + 'mlp.fc.weight', p + 'mlp.fc.bias'), n(p + 'mlp.proj.weight', p + 'mlp.proj.bias')].map(tysiace).join(' + ')} = ${tysiace(sumaBloku)}.`],
      { g: 'Wyjście' },
      ['LayerNorm końcowy', ln, n('ln_f.weight', 'ln_f.bias'), '', lnOpis],
      ['Logity', `${wej(C, 'Wektor tokenu po LayerNorm końcowym.')} → ${tw(V, `${V}: wyjście, jeden logit na token`, `Po jednej liczbie na każdy z ${V} tokenów słownika: im większa, tym bardziej model stawia na ten token. Softmax robi z nich prawdopodobieństwa.`)}`, 0, 'używa tabeli tokenów jeszcze raz, więc nie ma własnych wag', `lm_head mnoży przez tę samą macierz co tabela tokenów [${V}, ${C}] (weight tying) i nie ma biasu, więc nie dodaje ani jednej wagi.`],
    ];
    const razem = `${tysiace(n('tok_emb.weight'))} + ${tysiace(n('pos_emb.weight'))} + ${NL} × ${tysiace(sumaBloku)} + ${tysiace(n('ln_f.weight', 'ln_f.bias'))} = ${tysiace(SLAD.parametry)}.`;
    const w = wejscie(S.opA);
    const top = w.T ? nastepne(forward(w.ids, null, 0), 5) : [];
    const topL = w.T ? zWagami(losoweWagi(), () => nastepne(forward(w.ids, null, 0), 5)) : [];
    return `${naglowekRozdz('wagi')}
    <h1>W środku: ${tysiace(SLAD.parametry)} stałych liczb</h1>
    <p class="lead">Skrzynka to funkcja z parametrami, czyli wagami. Ich liczba i kształty są ustalone raz, kiedy budujemy model.
    Nie zależą od tekstu: tak samo wyglądają dla „Ala ma”, jak dla tekstu z 60 tokenami.</p>
    ${intuicja('Jak funkcja w kodzie: ma stałą liczbę linii i stałe parametry, a lista na wejściu może mieć dowolną długość. Wagi to stałe parametry, tokeny to elementy listy.')}
    <p class="mala">Najedź na liczbę w tabeli albo jej dotknij: dymek powie, co ta liczba znaczy i skąd się wzięła.</p>
    <div class="scroll"><table class="wagi-tab"><thead><tr><th>Część</th><th>Kształt</th><th>Liczba wag</th><th>Co robi</th></tr></thead><tbody>
      ${wiersze.map(r => (r.g ? `<tr class="grupa"><td colspan="4">${r.g}</td></tr>` : `<tr><td>${r[0]}</td><td><code>${r[1]}</code></td><td class="liczba">${tw(r[2], `${odm(r[2], 'waga', 'wagi', 'wag')}`, r[4])}</td><td class="mala">${r[3]}</td></tr>`)).join('')}
      <tr class="suma"><td>Razem</td><td></td><td class="liczba">${tw(SLAD.parametry, `${odm(SLAD.parametry, 'waga', 'wagi', 'wag')} w całym modelu`, razem)}</td><td></td></tr>
    </tbody></table></div>
    <div class="wazne">
      <p><b>Poszukaj w tej tabeli długości tekstu T. Nie ma jej.</b> Są tylko stałe liczby:</p>
      <ul class="punkty">
        <li><b>32</b>: szerokość wektora jednego tokenu (w kodzie <code>n_embd</code>, wymiar C),</li>
        <li><b>96</b> = 3 × 32: Q, K i V naraz; każde z nich to 2 głowy po 16 liczb,</li>
        <li><b>128</b>: rozmiar słownika albo szerokość warstwy MLP (4 × 32),</li>
        <li><b>64</b>: najdłuższy tekst, jaki model przeczyta, bo tyle wierszy ma tabela pozycji.</li>
      </ul>
      <p>Jak tekst o długości 2 albo 11 przechodzi przez te same macierze, pokazuje <a href="#wymiary">rozdział 4</a>.</p>
    </div>
    ${this.bloki(blok(0))}
    <h2>Tak wygląda jedna z tych macierzy</h2>
    <p>Wagi Q, K i V z bloku 0 po treningu: 32 wiersze (wejście, jedna liczba wektora tokenu) i 96 kolumn (wyjście: 32 dla Q, 32 dla K, 32 dla V). Najedź na komórkę.</p>
    ${mapa(transp(W[p + 'attn.qkv.weight']), { kom: 7 })}
    ${legenda(false)}
    <h2>Na starcie te liczby są losowe</h2>
    <p>Przed treningiem każda waga to mała losowa liczba. Skrzynka działa, ale zgaduje na ślepo: każdy ze 128 tokenów dostaje około 1/128, czyli 0,8%.
    Porównaj dla tekstu „${esc(S.opA)}”:</p>
    <div class="dwie">
      <div><h3>Wagi losowe, przed treningiem</h3>${w.T ? slupkiTop(topL) : ''}</div>
      <div><h3>Wagi po treningu</h3>${w.T ? slupkiTop(top) : ''}</div>
    </div>
    <p>Kod, kształty i liczba wag są w obu przypadkach te same. Różnią się tylko wartości. Trening to szukanie takich ${tysiace(SLAD.parametry)} liczb, żeby skrzynka dobrze zgadywała. O tym <a href="#uczenie">rozdział 5</a>.</p>
    ${nizej(['blok', 'neuron', 'matmul'], 'Głębiej')}
    ${stopkaRozdz('wagi')}`;
  },
  bloki(naBlok) {
    const w = wejscie(S.opA), R = w.T ? forward(w.ids, null, 0) : null, t = w.T - 1;
    const pietra = R ? [['x0', 'Bez bloków: sam embedding'], ['blocks.0', 'Po bloku 0'], ['blocks.1', 'Po bloku 1, czyli cały model']].map(([n, tyt]) => ({ n, tyt, top: podgladPietra(R, n, t) })) : [];
    const etapyW = [['x0', 'embedding'], ['blocks.0.po_attn', 'blok 0: po atencji'], ['blocks.0', 'blok 0: po MLP'], ['blocks.1.po_attn', 'blok 1: po atencji'], ['blocks.1', 'blok 1: po MLP']];
    const M = R ? ten([etapyW.length, C], Float32Array.from(etapyW.flatMap(([n]) => Array.from(wiersz(R[n], t))))) : null;
    const pierwszy = k => `„${esc(tt(pietra[k].top[0][0]))}” (${proc(pietra[k].top[0][1])})`;
    const blokBox = l => `<div class="pi-blok"><h4><a href="#blok">Blok ${l}</a><span>${odm(naBlok, 'waga', 'wagi', 'wag')}</span></h4>
      <p><a href="#atencja">atencja</a>: tokeny wymieniają się informacjami, wynik dodany do wektora</p>
      <p><a href="#mlp">MLP</a>: każdy token osobno przerabia swój wektor, wynik dodany do wektora</p></div>`;
    return `<h2>Co to jest Blok 0 i Blok 1</h2>
    <p><b>Blok</b> (blok transformera) to jeden komplet obliczeń: najpierw <b>atencja</b>, w której tokeny wymieniają się informacjami, potem <b>MLP</b>, w którym każdy token przerabia swój wektor osobno.
    MiniGPT ma dwa takie bloki ustawione jeden na drugim, jak piętra. Numerujemy je od zera, jak indeksy listy w Pythonie: <b>Blok 0</b> to pierwsze piętro, <b>Blok 1</b> drugie.</p>
    <div class="pietra">
      <div class="pi-et"><span>tekst zamieniony na tokeny</span><span class="ksz">[T]</span></div>
      <div class="pi-str">↓</div>
      <div class="pi-et"><span>embedding + pozycje</span><span class="ksz">[T, ${C}]</span></div>
      <div class="pi-str">↓</div>
      ${blokBox(0)}
      <div class="pi-str">↓ <span class="ksz">[T, ${C}]</span> wyjście bloku 0 to wejście bloku 1</div>
      ${blokBox(1)}
      <div class="pi-str">↓ <span class="ksz">[T, ${C}]</span></div>
      <div class="pi-et"><span>LayerNorm końcowy i logity</span><span class="ksz">[T, ${V}]</span></div>
    </div>
    <pre class="kod-wycinek"># model.py: n_layer = ${NL}, więc powstają Blok 0 i Blok 1
self.blocks = nn.ModuleList(Block(cfg, i) for i in range(cfg.n_layer))
...
for i, block in enumerate(self.blocks):     # najpierw blok 0, potem blok 1
    x = block(x, caches[i] if caches is not None else None)   # x: [B, T, ${C}]</pre>
    <ul class="punkty">
      <li><b>Ten sam kod, inne liczby.</b> Oba bloki to obiekty tej samej klasy <code>Block</code>, z wagami tych samych kształtów. Każdy ma jednak własne ${odm(naBlok, 'liczbę', 'liczby', 'liczb')}, więc po treningu każdy robi co innego.</li>
      <li><b>Kształt się nie zmienia.</b> Blok dostaje [T, ${C}] i oddaje [T, ${C}], więc bloki można układać jeden na drugim, ile się chce. GPT-2 ma 12 bloków, GPT-3 ma 96. W kodzie decyduje o tym jedna liczba, <code>n_layer</code>.</li>
      <li><b>Drugi blok buduje na pierwszym.</b> Blok niczego nie wymazuje, tylko dopisuje poprawkę do wektora tokenu. Blok 1 widzi więc to, co blok 0 zebrał już z innych tokenów, i może szukać zależności o krok dalej.</li>
    </ul>
    <h3>Co model powiedziałby po każdym piętrze</h3>
    ${polePromptu('opA', 'op-a3', 'Tekst')}
    ${R ? `<div class="trzy">${pietra.map(x => `<div><h4>${x.tyt}</h4>${slupkiTop(x.top)}</div>`).join('')}</div>
    <p>Dla „${esc(S.opA)}” po bloku 0 na pierwszym miejscu jest ${pierwszy(1)}, a po bloku 1 ${pierwszy(2)}. W MiniGPT blok 0 zwykle jeszcze „stoi” na bieżącym tokenie i zbiera informacje, a przewidywanie powstaje dopiero w bloku 1.
    Widać to też w neuronach: w bloku 0 reagują na kawałki słów, w bloku 1 na rolę tokenu w zdaniu (<a href="#mlp">strona MLP</a>).</p>
    <p class="mala">Podgląd robimy tak, jakby model kończył się po danym bloku: wektor ostatniego tokenu idzie od razu do LayerNorm końcowego i logitów. To przybliżenie, badacze nazywają je „logit lens”.</p>
    <p>Wektor ostatniego tokenu „${esc(tt(w.ids[t]))}” po kolejnych krokach. Każdy wiersz to ten sam wektor ${C} liczb, z dopisanymi kolejnymi poprawkami:</p>
    ${mapa(M, { w: etapyW.map(e => e[1]), kom: 18 })}` : '<p class="mala">Wpisz tekst, a zobaczysz podgląd.</p>'}
    <h3>Te same kształty, inne liczby</h3>
    <p>Projekcja atencji [${C}, ${C}] w obu blokach. Kod i kształt identyczne, liczby zupełnie inne:</p>
    <div class="dwie"><div><h4>Blok 0: attn.proj</h4>${mapa(W['blocks.0.attn.proj.weight'], { kom: 7 })}</div><div><h4>Blok 1: attn.proj</h4>${mapa(W['blocks.1.attn.proj.weight'], { kom: 7 })}</div></div>`;
  },
  po(el) { podepnij(el); },
});

// =====================================================================================
// 4. WYMIARY
// =====================================================================================
strona({
  id: 'wymiary', t: '4. Wymiary krok po kroku', g: 'opowiesc',
  r() {
    const A = wejscie(S.opA), B = wejscie(S.opB);
    const RA = A.T ? forward(A.ids, null, 0) : null, RB = B.T ? forward(B.ids, null, 0) : null;
    const nW = `blocks.${NL - 1}.attn.weights`;
    const kol = (w, R, nazwa) => (R ? `<div class="por-kol">
        <h3>${nazwa}: <b class="zm T">T = ${w.T}</b></h3>
        ${chipy(w.ids)}
        <h4>Po embeddingu ${kt(['T', 32], w)}</h4>
        <p class="mala">Każdy wiersz to jeden token. Wierszy jest T, kolumn zawsze 32.</p>
        ${mapa(R.x0, { w: etyk(w.ids), kom: 8, staly: true })}
        <h4>Atencja, blok ${NL - 1}, głowa 1 ${kt(['T', 'T'], w)}</h4>
        <p class="mala">Kto na kogo patrzy: kwadrat T × T, liczony na bieżąco. Każdy wiersz sumuje się do 100%.</p>
        ${mapa(maskuj(plaster(R[nW], 1)), { w: etyk(w.ids), k: w.ids.map(tt), typ: 'seq', max: 1, kom: 15, staly: true, opis: (r, c, v) => `${esc(tt(w.ids[r]))} → ${esc(tt(w.ids[c]))}<b>${v === -Infinity ? 'zakryte' : proc(v)}</b>` })}
        <h4>Ostatni wiersz logitów ${kt([128], w)} → następny token</h4>
        ${slupkiTop(nastepne(R, 3))}
      </div>` : `<div class="por-kol"><h3>${nazwa}</h3><p class="mala">Wpisz tekst.</p></div>`);
    return `${naglowekRozdz('wymiary')}
    <h1>Tekst ma różną długość, a wagi są stałe. Jak to działa?</h1>
    <p class="lead">Weźmy dwa prompty o różnej liczbie tokenów i prześledźmy kształt danych na każdym etapie.
    Żółta liczba to <b class="zm T">T</b>, liczba tokenów. Zmienia się tylko ona. Wagi są te same dla obu promptów.</p>
    <div class="dwie">
      ${polePromptu('opA', 'op-wa', 'Prompt A')}
      ${polePromptu('opB', 'op-wb', 'Prompt B')}
    </div>
    ${infoWejscia(A)}${infoWejscia(B)}
    <h2>Trzy zasady</h2>
    <div class="zasady">
      <article><h3>1. Wagi działają na każdy token osobno</h3>
        <p>Macierz Q, K, V (32 → 96) mnoży każdy wiersz [32] tą samą tabelą liczb. Dla A robi to ${odm(A.T, 'raz', 'razy', 'razy')}, dla B ${odm(B.T, 'raz', 'razy', 'razy')}. Tak samo embedding, LayerNorm, projekcja, MLP i logity.</p>
        <pre class="kod-wycinek">// jak map() w JavaScripcie
qkv = wiersze.map(x => razy(x, Wqkv))
// Wqkv jest jedna, wierszy dowolnie wiele</pre></article>
      <article class="mix"><h3>2. Tokeny mieszają się tylko w atencji</h3>
        <p>Tabela „kto na kogo patrzy” ma rozmiar T × T, ale to nie są wagi. Model liczy ją na bieżąco z Q i K. Softmax zamienia każdy wiersz na procenty, które sumują się do 1, obojętnie czy kolumn jest ${A.T}, czy ${B.T}.
        Wynik to średnia ważona wektorów V: zawsze 16 liczb na głowę.</p></article>
      <article><h3>3. Na końcu bierzemy ostatni wiersz</h3>
        <p>Wychodzi T wierszy logitów, po jednym na pozycję. Następny token zgaduje ostatni wiersz: zawsze 128 liczb, niezależnie od T. Pozostałe wiersze przydają się w treningu, o tym <a href="#uczenie">rozdział 5</a>.</p></article>
    </div>
    <p>Jedyne ograniczenie długości: tabela pozycji ma ${BLOK} wiersze, więc model przeczyta najwyżej ${BLOK} tokeny. To jest <b>okno kontekstu</b>. GPT-3.5 miał okno 4 096, a w nowszej wersji 16 385 tokenów.</p>
    <h2>Kształt na każdym etapie</h2>
    ${tabelaEtapow([{ tyt: `A: T = ${A.T}`, w: { T: A.T, Tk: A.T } }, { tyt: `B: T = ${B.T}`, w: { T: B.T, Tk: B.T } }], false)}
    <h2>To samo na prawdziwych liczbach</h2>
    <p>Mapy mają stały rozmiar kratki, więc widać, że prompt B daje więcej wierszy, a szerokość się nie zmienia.</p>
    ${legenda()}
    <div class="dwie por">${kol(A, RA, 'Prompt A')}${kol(B, RB, 'Prompt B')}</div>
    <h2>Cały model w sześciu liniach</h2>
    <pre class="kod-wycinek">x = tok_emb[ids] + pos_emb[0:T]     # [T, 32]   wiersze z dwóch tabel
for blok in bloki:                   # 2 razy
    x = x + atencja(ln1(x))          # [T, 32] → [T, 32]   tu tokeny się mieszają
    x = x + mlp(ln2(x))              # [T, 32] → [T, 32]   każdy token osobno
logity = ln_f(x) @ tok_emb.T         # [T, 128]
nastepny = logity[-1]                # [128]     ostatni wiersz</pre>
    <p class="mala">W kodzie PyTorcha jest jeszcze jeden wymiar z przodu: B, czyli ile tekstów liczymy naraz (batch). Przy pisaniu odpowiedzi B = 1, więc kształty to [1, T, 32]. Możesz go pominąć.</p>
    ${nizej(['tensor', 'matmul', 'atencja', 'blok'], 'Głębiej')}
    ${stopkaRozdz('wymiary')}`;
  },
  po: podepnij,
});

// =====================================================================================
// 5. UCZENIE
// =====================================================================================
strona({
  id: 'uczenie', t: '5. Uczenie na jednym zdaniu', g: 'opowiesc', tryb: 'trening',
  r() {
    const w = wejscie(S.opZ), kaw = kawalki(S.opZ).filter(k => k.trim());
    const glowa = `${naglowekRozdz('uczenie')}
    <h1>Uczenie na jednym zdaniu, bez batchy</h1>
    <p class="lead">Skąd wziąć dobre wagi? Z tekstu, w którym znamy odpowiedzi. Każde miejsce w zdaniu to jedno pytanie „co dalej?” z gotową odpowiedzią.
    Batch nie jest potrzebny, żeby to zrozumieć: to tylko kilka zdań liczonych naraz.</p>
    ${polePromptu('opZ', 'op-z', 'Zdanie do nauki', ['Ala ma kota. Kot śpi w kuchni.', 'Kot nazywa się Adam, od dziadka dziewczynki', 'Gdzie jest kot? Kot jest w kuchni.'])}
    ${infoWejscia(w)}`;
    if (w.T < 2) return glowa + '<p>Wpisz co najmniej dwa tokeny.</p>' + stopkaRozdz('uczenie');
    const x = w.ids.slice(0, -1), y = w.ids.slice(1), T = x.length;
    const R = forward(x, null, 0), RL = zWagami(losoweWagi(), () => forward(x, null, 0));
    const wiersze = x.map((_, t) => {
      const p = softmax(wiersz(R.lm_head, t))[y[t]], pl = softmax(wiersz(RL.lm_head, t))[y[t]];
      return { t, p, pl, s: -Math.log(p), sl: -Math.log(pl) };
    });
    const sr = k => wiersze.reduce((a, r) => a + r[k], 0) / T;
    // dowód: każdy przykład osobno daje te same logity co jedno przejście całego zdania
    let roz = 0;
    for (let t = 0; t < T; t++) {
      const a = wiersz(forward(x.slice(0, t + 1), null, 0).lm_head, t), b = wiersz(R.lm_head, t);
      for (let j = 0; j < a.length; j++) roz = Math.max(roz, Math.abs(a[j] - b[j]));
    }
    const pary = kaw.slice(1).map((k, i) => `<li>„${esc(kaw.slice(0, i + 1).join('').trim())}” → „${esc(k.trim())}”</li>`);
    const pasekP = p => `<span class="pbar"><i style="width:${(p * 100).toFixed(1)}%"></i></span>${proc(p)}`;
    return `${glowa}
    <h2>Twoja lista przykładów</h2>
    <p>Na wyrazach wygląda to tak: zdanie z ${kaw.length} wyrazami i znakami daje ${odm(kaw.length - 1, 'przykład', 'przykłady', 'przykładów')}. Wejście to początek zdania, poprawna odpowiedź to następny wyraz.</p>
    <ol class="pary">${pary.slice(0, 10).join('')}${pary.length > 10 ? `<li class="mala">… i jeszcze ${pary.length - 10}</li>` : ''}</ol>
    <h2>Te same przykłady na tokenach MiniGPT</h2>
    <p>Na prawdziwych tokenach jest ich ${T}. Dla każdego model podaje prawdopodobieństwo poprawnej odpowiedzi. Strata to −ln(p): 0, gdy model jest pewny i ma rację, dużo, gdy poprawna odpowiedź go zaskoczyła.</p>
    <div class="scroll"><table class="uczenie"><thead><tr><th>#</th><th>Wejście (to widzi skrzynka)</th><th>Poprawna odpowiedź</th><th>Przed treningiem</th><th>Po treningu</th><th>Strata</th></tr></thead><tbody>
      ${wiersze.map(r => `<tr><td>${r.t}</td><td class="pre">${esc(slowo(krotko(dekoduj(x.slice(0, r.t + 1)))))}</td><td><span class="chip cel">${esc(tt(y[r.t]))}</span></td><td>${pasekP(r.pl)}</td><td>${pasekP(r.p)}</td><td class="liczba">${fx(r.s)}</td></tr>`).join('')}
      <tr class="suma"><td></td><td>Średnio</td><td></td><td>strata ${fx(sr('sl'))}</td><td></td><td class="liczba">${fx(sr('s'))}</td></tr>
    </tbody></table></div>
    <p class="mala">Przed treningiem strata wynosi około ln(128) = ${fx(Math.log(V))} w każdym wierszu: zgadywanie na ślepo. Po treningu łatwe miejsca (koniec znanego wyrazu) mają stratę bliską 0, a trudne (które zwierzę? jakie miejsce?) większą.</p>

    <h2>Sztuczka: wszystkie przykłady w jednym przejściu</h2>
    <p>Nie trzeba puszczać skrzynki ${odm(T, 'raz', 'razy', 'razy')}. Wystarczy jedno przejście całego zdania: wejście to zdanie bez ostatniego tokenu, cel to zdanie bez pierwszego, czyli ten sam tekst przesunięty o 1.</p>
    <div class="przesuniecie"><div><span>x</span>${chipy(x)}</div><div><span>y</span>${chipy(y, { kl: () => 'cel' })}</div></div>
    <p>Skrzynka zwraca ${kt(['T', 128], { T })} logitów, wiersz na każdą pozycję. Wiersz <i>t</i> to dokładnie odpowiedź dla przykładu <i>t</i>, bo maska w atencji nie pozwala tokenowi patrzeć na tokeny dalej w zdaniu.
    Zakreskowane pola poniżej to zakryta przyszłość:</p>
    ${mapa(maskuj(plaster(R['blocks.0.attn.weights'], 0)), { w: etyk(x), k: x.map(tt), typ: 'seq', max: 1, kom: 15, staly: true, opis: (r, c, v) => `${esc(tt(x[r]))} → ${esc(tt(x[c]))}<b>${v === -Infinity ? 'zakryte, przyszłość' : proc(v)}</b>` })}
    <p class="zgodnosc">Sprawdzone na żywo: ${odm(T, 'osobne przejście', 'osobne przejścia', 'osobnych przejść')} (każdy przykład osobno) i jedno przejście całego zdania dają ${roz === 0 ? 'identyczne logity, co do bitu' : `logity różniące się najwyżej o ${fx(roz, 6)}`}.</p>
    <p>Dlatego trening jest tani: jedno przejście okna o długości T daje T przykładów naraz. To ta sama funkcja co przy pisaniu odpowiedzi; różni się tylko to, że bierzemy wszystkie wiersze logitów, a nie ostatni.</p>

    <h2>Jeden krok nauki</h2>
    <ol class="petla">
      <li><h3>1. Forward</h3><p>Jedno przejście zdania: logity ${kt(['T', 128], { T })} i jedna liczba, średnia strata z tabeli wyżej: <b>${fx(sr('s'), 3)}</b>.</p></li>
      <li><h3>2. Backward</h3><p>Dla każdej z ${tysiace(SLAD.parametry)} wag liczymy gradient: o ile zmieniłaby się strata, gdyby tę wagę lekko zwiększyć. Gradient ma ten sam kształt co waga, więc też nie zależy od T.</p></li>
      <li><h3>3. Krok</h3><p>Każdą wagę przesuwamy odrobinę w stronę mniejszej straty: <code>waga = waga − lr × gradient</code> (AdamW robi to trochę sprytniej). Potem następne zdanie.</p></li>
    </ol>
    <p>MiniGPT powtórzył tę pętlę ${tysiace(SLAD.historia.kroki)} razy. Średnia strata spadła z ${fx(SLAD.historia.ewaluacje[0].train)} do ${fx(SLAD.historia.ewaluacje[SLAD.historia.ewaluacje.length - 1].train)}.</p>
    <div class="wazne">
      <p><b>A batch?</b> To kilka okien tekstu liczonych naraz: wejście <span class="ksz">[B, T] = [${SLAD.historia.batch}, ${BLOK}]</span> zamiast [T]. Strata to średnia ze wszystkich B × T przykładów. Daje to dwie rzeczy: GPU liczy wszystko równolegle, a gradient z wielu przykładów mniej skacze.
      Z B = 1 trening działa tak samo, tylko wolniej i bardziej nerwowo.</p>
      <p>W <code>train.py</code> B = ${SLAD.historia.batch} okien po ${BLOK} tokeny, czyli ${tysiace(SLAD.historia.batch * BLOK)} przykładów w jednym kroku. Okna wycina się z ciągłego tekstu w losowych miejscach, nie po zdaniach.</p>
    </div>
    ${nizej(['trening', 'strata', 'gradient', 'backprop'], 'Głębiej')}
    ${stopkaRozdz('uczenie')}`;
  },
  po: podepnij,
});

// =====================================================================================
// 6. PREFILL
// =====================================================================================
const PRZYKLADY_P = ['Ala ma kota. Kot śpi w kuchni. Gdzie jest kot? Kot jest', 'Ola ma psa. Pies śpi na łące. Gdzie jest pies? Pies jest', 'Kot nazywa się'];
strona({
  id: 'czytanie', t: '6. Prefill: czytanie promptu', g: 'opowiesc', tryb: 'prefill',
  r() {
    const w = wejscie(S.opP), kroki = opGen();
    const glowa = `${naglowekRozdz('czytanie')}
    <h1>Prefill: model czyta prompt i zapisuje pamięć</h1>
    <p class="lead">Pisanie odpowiedzi zaczyna się od przeczytania promptu. Model robi to raz, w jednym przejściu, wszystkie T tokenów naraz.
    To jest dokładnie to samo przejście co w treningu, z tą samą maską. Różnice są trzy: nie ma straty, z logitów bierzemy tylko ostatni wiersz,
    a każda warstwa atencji zapisuje K i V każdego tokenu w pamięci.</p>
    ${polePromptu('opP', 'op-p', 'Prompt', PRZYKLADY_P)}
    ${infoWejscia(w)}`;
    if (!kroki) return glowa + '<p>Wpisz prompt.</p>' + stopkaRozdz('czytanie');
    const k0 = kroki[0], T = k0.wej.length, R = k0.R, top = nastepne(R, 5);
    const nKV = 2 * NL * NH * HD;
    return `${glowa}
    ${chipy(k0.wej)}
    <h2>Kształty w prefill: <b class="zm T">T = ${T}</b></h2>
    ${tabelaEtapow([{ tyt: `Prefill: T = ${T}`, w: { T, Tk: T } }], true)}
    <h2>Pamięć po prefill</h2>
    <p>W każdym bloku zostają K i V wszystkich ${T} tokenów: ${kt([2, 'Tk', 16], { Tk: T })} dla K i tyle samo dla V. Na każdy token to ${NL} bloki × (K + V) × ${NH} głowy × ${HD} = ${nKV} liczb, razem ${tysiace(nKV * T)}.
    Pamięć ma ${odm(BLOK, 'miejsce', 'miejsca', 'miejsc')}, bo tyle pozycji zna model:</p>
    ${oknoPamieci(T, 0)}
    <p class="legenda"><span><i class="sw" style="background:var(--pf)"></i>tokeny promptu</span><span><i class="sw"></i>wolne miejsca</span></p>
    <div class="kv">${Array.from({ length: NL }, (_, l) => `<div><h4>Blok ${l}: K ${kt([2, 'Tk', 16], { Tk: T })}</h4>${mapa(glowyRazem(R[`blocks.${l}.attn.k`]), { w: etyk(k0.wej), kom: 6 })}
      <h4>Blok ${l}: V ${kt([2, 'Tk', 16], { Tk: T })}</h4>${mapa(glowyRazem(R[`blocks.${l}.attn.v`]), { w: etyk(k0.wej), kom: 6 })}</div>`).join('')}</div>
    <p class="mala">Wiersz to token, kolumny 0 do 15 to głowa 0, 16 do 31 to głowa 1.</p>
    <h2>Dlaczego K i V, a nie Q?</h2>
    <p>W następnym kroku nowy token musi spojrzeć na wszystkie poprzednie. Potrzebuje ich kluczy K, żeby policzyć, na który patrzeć, i ich treści V, żeby coś od nich wziąć.
    Q starych tokenów nie jest już potrzebne, bo stare tokeny nie zadają już pytań. Ich logity też nie, bo następny token zgadujemy tylko z ostatniej pozycji.</p>
    <h2>Wynik prefill: pierwszy nowy token</h2>
    <p>Z ${T} wierszy logitów bierzemy ostatni (pozycja ${T - 1}, token <span class="chip">${esc(tt(k0.wej[T - 1]))}</span>):</p>
    ${slupkiTop(top)}
    <pre class="kod-wycinek">pamiec = nowa_pamiec()                  # K, V: [2, ${BLOK}, 16] w każdym bloku, pusta
logity = model(ids, pamiec)             # ids: [${T}] → logity: [${T}, 128], pamięć: ${T} wierszy
nastepny = argmax(logity[-1])           # ${esc(tt(top[0][0]))}</pre>
    ${nizej(['prefill', 'kv-cache'], 'Głębiej')}
    ${stopkaRozdz('czytanie')}`;
  },
  po: podepnij,
});

// =====================================================================================
// 7. DECODE
// =====================================================================================
let OP_GRA = null;
function opKrok(dk) {
  const kroki = opGen();
  if (!kroki || kroki.length < 2) return;
  S.opK = zakres(S.opK + dk, 1, kroki.length - 1);
  odswiez();
}
strona({
  id: 'pisanie', t: '7. Decode: pisanie odpowiedzi', g: 'opowiesc', tryb: 'decode',
  r() {
    const kroki = opGen();
    const glowa = `${naglowekRozdz('pisanie')}
    <h1>Decode: jeden token na wejściu, pamięć rośnie</h1>
    <p class="lead">Teraz pętla z rozdziału 1, tylko szybko. Na wejściu jest jeden token, ten wybrany w poprzednim kroku, więc <b class="zm T">T = 1</b>.
    Jego Q, K i V liczymy jak zwykle, K i V dopisujemy do pamięci, a jego Q patrzy na wszystkie zapamiętane klucze.</p>
    ${polePromptu('opP', 'op-p2', 'Prompt', PRZYKLADY_P)}`;
    if (!kroki || kroki.length < 2) return glowa + '<p>Wpisz prompt.</p>' + stopkaRozdz('pisanie');
    const nP = kroki[0].wej.length, s = zakres(S.opK, 1, kroki.length - 1), k = kroki[s], Tk = k.kontekst.length, pos = k.start;
    const nW = `blocks.${NL - 1}.attn.weights`, wg = plaster(k.R[nW], 1);
    const bez = kroki.reduce((a, q) => a + q.kontekst.length, 0), z = nP + kroki.length - 1;
    const odp = kroki.map(q => q.wybrany);
    return `${glowa}
    <div class="krokownik">
      <b>Krok decode</b>
      <button class="mini" id="op-wstecz" aria-label="poprzedni krok">◀</button>
      <output>${s} z ${kroki.length - 1}</output>
      <button class="mini" id="op-dalej" aria-label="następny krok">▶</button>
      <button class="mini" id="op-graj">${OP_GRA ? 'Stop' : 'Odtwórz'}</button>
      <span class="mala">albo strzałki ← →</span>
    </div>
    ${chipy(k.kontekst, { zazn: k.kontekst.length - 1, kl: i => (i >= nP ? 'nowy' : '') })}
    <p class="mala">Na wejściu tylko token <span class="chip zazn">${esc(tt(k.wej[0]))}</span> na pozycji ${pos}. K i V wszystkich wcześniejszych tokenów (pozycje 0 do ${pos - 1}) model bierze z pamięci. Podkreślone na zielono to tokeny dopisane przez model.</p>
    <h2>Pamięć KV po tym kroku: ${Tk} z ${BLOK} miejsc</h2>
    ${oknoPamieci(nP, Tk - nP, pos)}
    <p class="legenda"><span><i class="sw" style="background:var(--pf)"></i>z prefill</span><span><i class="sw" style="background:var(--dc)"></i>dopisane w decode</span><span><i class="sw" style="background:var(--zolty)"></i>dopisane w tym kroku</span></p>
    <h2>Prefill i ten krok decode obok siebie</h2>
    <p>W decode <b class="zm T">T = 1</b>, a rośnie <b class="zm Tk">liczba tokenów w pamięci</b>: o jeden na krok.</p>
    ${tabelaEtapow([{ tyt: `Prefill: T = ${nP}`, w: { T: nP, Tk: nP } }, { tyt: `Decode, krok ${s}: T = 1`, w: { T: 1, Tk } }], true)}
    <h2>Jeden wiersz atencji zamiast kwadratu</h2>
    <p>Nowy token ma jedno Q, więc tabela „kto na kogo patrzy” ma jeden wiersz i ${Tk} kolumn, po jednej na każdy klucz w pamięci. Maska nie jest potrzebna: w pamięci nie ma przyszłości. Blok ${NL - 1}, głowa 1:</p>
    ${mapa(wg, { w: [`${pos} ${tt(k.wej[0])}`], k: k.kontekst.map(tt), typ: 'seq', max: 1, kom: 15, staly: true, opis: (r, c, v) => `${esc(tt(k.wej[0]))} → ${esc(tt(k.kontekst[c]))}<b>${proc(v)}</b>` })}
    <p class="mala">Najwięcej uwagi dostają:</p>
    ${slupki(topk(wg.d, 5).map(([j, p]) => ({ eh: `<span class="chip">${esc(tt(k.kontekst[j]))}</span><small>poz. ${j}</small>`, v: p, t: proc(p) })), { max: 1 })}
    <p>Model wybrał <span class="chip nowy">${esc(tt(k.wybrany))}</span>. W następnym kroku ten token wejdzie na pozycję ${pos + 1}.</p>
    <h2>Wszystkie kroki</h2>
    <div class="scroll"><table class="kroki-tab"><thead><tr><th>Krok</th><th>Wejście</th><th>Pozycje</th><th>Q</th><th>K, V w pamięci</th><th>Q · Kᵀ</th><th>Wybrany</th></tr></thead><tbody>
      ${kroki.map((q, i) => `<tr class="${i === s ? 'akt' : ''}"><td>${i === 0 ? 'prefill' : i}</td><td>${i === 0 ? `${odm(q.wej.length, 'token', 'tokeny', 'tokenów')} promptu` : `<span class="chip">${esc(tt(q.wej[0]))}</span>`}</td><td>${i === 0 ? `0 do ${q.wej.length - 1}` : q.start}</td>
        <td>${kt([2, 'T', 16], { T: q.wej.length })}</td><td>${kt([2, 'Tk', 16], { Tk: q.kontekst.length })}</td><td>${kt([2, 'T', 'Tk'], { T: q.wej.length, Tk: q.kontekst.length })}</td><td><span class="chip nowy">${esc(tt(q.wybrany))}</span></td></tr>`).join('')}
    </tbody></table></div>
    <p>Odpowiedź modelu: <b>${esc(dekoduj(odp))}</b></p>
    <p>Bez pamięci każdy krok liczyłby cały tekst od nowa: razem ${odm(bez, 'wiersz', 'wiersze', 'wierszy')} przez cały model. Z pamięcią: ${odm(z, 'wiersz', 'wiersze', 'wierszy')} (${nP} w prefill i po 1 w każdym kroku decode).
    Za to pamięć rośnie z każdym tokenem. Gdy dojdzie do ${BLOK}, okno jest pełne: <code>generate.py</code> zostawia wtedy ostatnie ${BLOK / 2} tokeny i robi prefill od nowa.</p>
    <section>
      <h2>Cała opowieść w siedmiu zdaniach</h2>
      <ol class="sciezka">
        <li>Model językowy to skrzynka, która z tekstu zgaduje następny token; pisanie to pętla.</li>
        <li>Tekst tniemy na T tokenów, w przybliżeniu wyrazów i znaków.</li>
        <li>W środku jest ${tysiace(SLAD.parametry)} wag o stałych kształtach, bez T.</li>
        <li>Wagi działają na każdy token osobno, a tokeny mieszają się w atencji, której tabela T × T liczy się na bieżąco.</li>
        <li>Trening: każde miejsce w tekście to przykład, a jedno przejście z maską liczy wszystkie naraz.</li>
        <li>Prefill czyta prompt jednym przejściem i zapisuje K i V w pamięci.</li>
        <li>Decode liczy po jednym tokenie; pamięć rośnie o jeden wiersz na krok.</li>
      </ol>
      <p>Teraz możesz zejść w szczegóły każdego etapu:</p>
      ${nizej(['start', 'atencja', 'kv-cache', 'kod', 'uruchom'], 'Dalej')}
    </section>
    ${stopkaRozdz('pisanie')}`;
  },
  po(el) {
    podepnij(el);
    const b = id => el.querySelector(id);
    if (!b('#op-dalej')) return;
    b('#op-wstecz').onclick = () => opKrok(-1);
    b('#op-dalej').onclick = () => opKrok(1);
    b('#op-graj').onclick = () => {
      if (OP_GRA) { clearInterval(OP_GRA); OP_GRA = null; odswiez(); return; }
      const kroki = opGen();
      if (S.opK >= kroki.length - 1) S.opK = 0;
      OP_GRA = setInterval(() => {
        if (S.opK >= opGen().length - 1 || location.hash !== '#pisanie') { clearInterval(OP_GRA); OP_GRA = null; odswiez(); return; }
        opKrok(1);
      }, 900);
      opKrok(1);
    };
  },
});
document.addEventListener('keydown', e => {
  if (location.hash !== '#pisanie' || e.target.closest('input,textarea,select') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowLeft') opKrok(-1);
  if (e.key === 'ArrowRight') opKrok(1);
});

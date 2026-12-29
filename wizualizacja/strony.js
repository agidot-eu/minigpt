// strony.js - stan aplikacji, nawigacja i strony modelu (mapa, elementy, trening, prefill, decode, KV cache).
'use strict';

// ---------- stan ----------
const STAN0 = {
  tryb: 'prefill', prompt: SLAD.generacja.prompt, n: 12, temp: 0, seed: 1,
  krok: 1, pozTr: 18, pozPf: null, warstwa: 0, glowa: 0, plik: 'model.py', linia: null,
  tekstTok: null, kaw: 0, tempWy: 1, normTyp: 'norm1',
  neuron: null, mlpN: 8, mlpF: 'garb', mlpPokaz: true,   // strona MLP: wybrany neuron [blok, nr], funkcja z kawałków
};
let S = { ...STAN0 };
try { Object.assign(S, JSON.parse(localStorage.getItem('minigpt-stan') || '{}')); } catch (e) { /* brak pamięci przeglądarki */ }
function zapisz() { try { localStorage.setItem('minigpt-stan', JSON.stringify(S)); } catch (e) { /* trudno */ } }

let KROKI = null, TR_R = null;
function przelicz() {
  S.n = Math.max(2, Math.min(S.n, 30));
  KROKI = generuj(S.prompt, S.n, S.temp, S.seed);
  S.krok = Math.min(Math.max(1, S.krok), KROKI.length - 1);
}
const zakres = (x, a, b) => Math.min(b, Math.max(a, x));

// Dane dla trybu: R (tensory), wiersze (tokeny wejścia), klucze (tokeny w pamięci), od (pozycja pierwszego wiersza)
function dane(tryb = S.tryb) {
  if (tryb === 'trening') {
    TR_R = TR_R || forward(SLAD.trening.x, null, 0);
    const x = SLAD.trening.x;
    return { tryb, R: TR_R, wiersze: x, klucze: x, od: 0, T: x.length, Tk: x.length, cel: SLAD.trening.y, wybr: zakres(S.pozTr, 0, x.length - 1) };
  }
  if (tryb === 'prefill' || KROKI.length < 2) {
    const k = KROKI[0], T = k.wej.length;
    return { tryb: 'prefill', R: k.R, wiersze: k.wej, klucze: k.wej, od: 0, T, Tk: T, wybr: zakres(S.pozPf ?? T - 1, 0, T - 1), krok: k };
  }
  const k = KROKI[zakres(S.krok, 1, KROKI.length - 1)];
  return { tryb, R: k.R, wiersze: k.wej, klucze: k.kontekst, od: k.start, T: 1, Tk: k.kontekst.length, wybr: 0, krok: k };
}
// wagi atencji z polami zakrytymi maską jako −∞, żeby mapa je kreskowała
function zMaska(wg, d) {
  if (d.T < 2) return wg;
  const [T, Tk] = wg.s, M = ten(wg.s, Float32Array.from(wg.d));
  for (let i = 0; i < T; i++) for (let j = 0; j < Tk; j++) if (j > i + (Tk - T)) M.d[i * Tk + j] = -Infinity;
  return M;
}
const opisWagi = d => (r, c, v) => `${esc(etW(d)[r])} → ${esc(etK(d)[c])}<b>${v === -Infinity ? 'zakryte, waga 0' : proc(v)}</b>`;
const etW = d => d.wiersze.map((id, i) => `${d.od + i} ${tt(id)}`);
const etK = d => d.klucze.map(tt);
function topk(arr, k) { return Array.from(arr, (v, i) => [i, v]).sort((a, b) => b[1] - a[1]).slice(0, k); }
const wektor = (R, nazwa, i) => ten([1, R[nazwa].s[R[nazwa].s.length - 1]], wiersz(R[nazwa], i));
const transp = M => { const [r, k] = M.s, o = ten([k, r]); for (let i = 0; i < r; i++) for (let j = 0; j < k; j++) o.d[j * r + i] = M.d[i * k + j]; return o; };

// kształty w danym trybie
function wym(d) {
  if (d.tryb === 'trening') return { B: 32, T: 64, Tk: 64, opis: `w prawdziwym kroku; na ekranie 1 okno z ${d.T} tokenami` };
  if (d.tryb === 'prefill') return { B: 1, T: d.T, Tk: d.T, opis: 'cały prompt naraz' };
  return { B: 1, T: 1, Tk: d.Tk, opis: `1 nowy token, ${odm(d.Tk, 'klucz', 'klucze', 'kluczy')} w pamięci` };
}

// ---------- rejestr stron ----------
const STRONY = [], STRONA = {};
// def.za: id strony, za którą nowa ma stać w spisie (domyślnie na końcu)
const strona = def => {
  const i = def.za ? STRONY.findIndex(s => s.id === def.za) : -1;
  if (i >= 0) STRONY.splice(i + 1, 0, def); else STRONY.push(def);
  STRONA[def.id] = def;
};
const GRUPY = [['opowiesc', 'Opowieść od początku'], ['model', 'Model'], ['proces', 'Procesy'], ['kod', 'Kod'], ['python', 'Python i PyTorch'], ['podstawy', 'Fundamenty'], ['pomoc', 'Pomoc']];

function okruszki(st) {
  const sc = [];
  for (let s = st; s; s = STRONA[s.rodzic]) sc.unshift(s);
  return `<nav class="okruszki">${sc.map((s, i) => i < sc.length - 1 ? `<a href="#${s.id}">${esc(s.t)}</a>` : `<span>${esc(s.t)}</span>`).join(' › ')}</nav>`;
}

// Pasek trybu nad stronami modelu: przykład z treningu, prompt albo krok decode
function pasek() {
  const d = dane();
  if (d.tryb === 'trening') {
    return `<div class="pasek tr"><p><b>Trening</b>: model uczy się na gotowym tekście. Poniżej jedno okno tekstu z korpusu; kliknij token, żeby go wybrać.</p>
      ${chipy(d.wiersze, { zazn: d.wybr, klik: true })}
      <p class="mala">Cel to ten sam tekst przesunięty o 1 token. Dla wybranej pozycji poprawna odpowiedź to
      <span class="chip">${esc(tt(d.cel[d.wybr]))}</span>. W prawdziwym kroku treningu jest 32 takich okien po 64 tokeny.</p>${legenda()}</div>`;
  }
  if (d.tryb === 'prefill') {
    return `<div class="pasek pf"><p><label for="prompt"><b>Prefill</b>: model czyta prompt, czyli tekst od użytkownika. Zmień go i naciśnij Enter:</label></p>
      <input id="prompt" value="${esc(S.prompt)}" autocomplete="off" spellcheck="false">
      ${chipy(d.wiersze, { zazn: d.wybr, klik: true })}
      <p class="mala">Cały prompt, ${odm(d.T, 'token', 'tokeny', 'tokenów')}, idzie przez model jednym przejściem. Kliknij token, żeby go wybrać; następny token zależy od ostatniego.</p>${legenda()}</div>`;
  }
  const k = d.krok, nP = KROKI[0].wej.length;
  return `<div class="pasek dc"><div class="krokownik">
      <b>Decode</b>: model pisze odpowiedź, token po tokenie. Krok
      <button class="mini" data-krok="-1" aria-label="poprzedni krok">◀</button>
      <output>${S.krok} z ${KROKI.length - 1}</output>
      <button class="mini" data-krok="1" aria-label="następny krok">▶</button>
      <button class="mini" id="graj">${GRA ? 'Stop' : 'Odtwórz'}</button></div>
    ${chipy(k.kontekst, { zazn: k.kontekst.length - 1, klik: true, akcja: 'skok', kl: i => (i >= nP ? 'nowy' : 'stary') })}
    <p class="mala">Na wejściu tylko token <span class="chip zazn">${esc(tt(k.wej[0]))}</span> na pozycji ${k.start}.
    K i V wcześniejszych tokenów (${k.start}) model bierze z pamięci; po tym kroku jest w niej ${odm(d.Tk, 'wiersz', 'wiersze', 'wierszy')}.</p>${legenda()}</div>`;
}

// =====================================================================================
// MAPA MODELU
// =====================================================================================
strona({
  id: 'start', t: 'Mapa modelu', g: 'model',
  r() {
    const d = dane(), R = d.R, i = d.wybr, w = wym(d), nW = 'blocks.0.attn.weights';
    const pr = softmax(wiersz(R.lm_head, i)), top = topk(pr, 6);
    const zg = ZGODNOSC;
    const dp = dane('prefill'), topP = topk(softmax(wiersz(dp.R.lm_head, dp.T - 1)), 6);
    const etapy = [
      ['tokenizer', 'Tokenizer', 'Tekst zamienia się w liczby: id tokenów.', ksz([['B', w.B], ['T', w.T]]), chipy(d.wiersze, { zazn: d.wybr })],
      ['embedding', 'Embedding', 'Każde id dostaje wektor 32 liczb z tabeli. Wiersz mapy to token, kolumna to jedna z jego 32 liczb.', ksz([['B', w.B], ['T', w.T], ['C', C]]), mapa(R.x0, { w: etW(d), kom: 9, zw: i })],
      ['atencja', 'Blok 0 i blok 1: atencja', 'Tokeny wymieniają informacje. Wiersz to token, który patrzy, kolumna to token, na który patrzy; mocniejszy kolor to więcej uwagi. Miejsce w tekście model zna z obrotu Q i K. Tu blok 0, głowa 0.', ksz([['B', w.B], ['H', NH], ['T', w.T], ['Tk', w.Tk]]),
        mapa(zMaska(plaster(R[nW], 0), d), { w: etW(d), k: etK(d), typ: 'seq', max: 1, kom: 13, zw: i, opis: opisWagi(d) })],
      ['mlp', 'Blok 0 i blok 1: MLP', `Każdy token osobno przechodzi przez małą sieć neuronową ${C} → ${NM} → ${C}. Tu ${NM} neurony wybranego tokenu.`, ksz([['B', w.B], ['T', w.T], ['N', NM]]), mapa(wektor(R, `blocks.${NL - 1}.mlp.act`, i), { w: [etW(d)[i]], kom: 5 })],
      ['wyjscie', 'Logity', `Wektor zamienia się w ${V} liczb, po jednej na każdy token ze słownika. Tu logity wybranego tokenu.`, ksz([['B', w.B], ['T', w.T], ['V', V]]), '<div class="scroll">' + mapa(wektor(R, 'lm_head', i), { w: [etW(d)[i]], kom: 5, opis: (r, c, v) => `<span class="chip">${esc(tt(c))}</span> logit <b>${fx(v)}</b>` }) + '</div>'],
      ['wyjscie', d.tryb === 'trening' ? 'Strata' : 'Softmax i wybór', d.tryb === 'trening' ? 'Porównanie z poprawnym tokenem daje stratę, z niej gradienty.' : 'Logity stają się prawdopodobieństwami, z nich wybieramy następny token.', '',
        slupki(top.map(([id, p]) => ({ eh: `<span class="chip${d.cel && d.cel[i] === id ? ' cel' : ''}">${esc(tt(id))}</span>`, v: p, t: proc(p) })), { max: 1 })],
    ];
    return `
    <section class="bohater">
      <div class="wstep">
        <h1>Jak model językowy zgaduje następny token</h1>
        <p class="lead">LLM (duży model językowy, jak ChatGPT) robi jedną rzecz: patrzy na tekst i liczy, jaki token powinien być następny. Pisanie tekstu to powtarzanie tego w pętli.
        Poniżej działa prawdziwy model, MiniGPT: ${tysiace(SLAD.parametry)} wag, 2 bloki, 2 głowy atencji, wytrenowany w ${Math.round(SLAD.historia.czas_s / 60)} minuty.
        Przeglądarka liczy go na żywo.</p>
        <p>To dokładnie ten model, który powstaje w <a href="kurs/model.html">części 19 kursu</a>: ta sama budowa i te same wagi. Kurs dochodzi do niego po jednym elemencie, a tutaj widać całość naraz, razem z treningiem i pamięcią KV.</p>
        <p class="pierwszy">Pierwszy raz widzisz sieć neuronową? Najpierw przejdź <a href="kurs/index.html">kurs</a>. Jeśli podstawy znasz, zacznij od <a href="#skrzynka">opowieści w 7 rozdziałach</a>: od czarnej skrzynki, przez wymiary na każdym etapie, do treningu, prefill i decode. Słowa podkreślone kropkami mają wyjaśnienie: najedź albo kliknij.</p>
        <div class="pytanie">
          <label for="prompt-start">Tekst na wejściu</label>
          <textarea id="prompt-start" rows="3" spellcheck="false">${esc(S.prompt)}</textarea>
          <p class="mala">Model zna tylko swój mały świat: osoby, zwierzęta i miejsca z korpusu testowego. Zmień miejsce w drugim zdaniu i zobacz, czy odpowiedź się zmieni.</p>
          <h3>Następny token według modelu</h3>
          ${slupki(topP.map(([id, p]) => ({ eh: `<span class="chip">${esc(tt(id))}</span>`, v: p, t: proc(p) })), { max: 1 })}
          <p><button id="dopisz">Dopisz najlepszy token</button> <button id="cofnij" class="drugi">Cofnij</button></p>
          <p class="mala">Dopisanie i ponowne liczenie to cała generacja tekstu. Prawdziwe LLM robią dokładnie to, tylko z pamięcią KV, żeby nie liczyć promptu od nowa.</p>
        </div>
        <p class="zgodnosc">Zgodność z PyTorchem: największa różnica logitów ${fx(zg.maks, 5)}, ${zg.tokeny ? 'te same tokeny' : 'inne tokeny'}.</p>
      </div>
      <div class="rura">
        <p class="mala">Droga tekstu przez model, z góry na dół. Tryb: <b>${{ trening: 'trening', prefill: 'prefill', decode: 'decode' }[d.tryb]}</b>, ${esc(w.opis)}. Liczby w nawiasach to kształt danych. Kliknij etap, żeby zejść niżej.</p>
        ${legenda()}
        ${etapy.map(([id, t, o, k, viz]) => `<a class="etap" href="#${id}"><div class="etap-g"><h3>${t}</h3>${k}</div><p>${o}</p><div class="etap-v">${viz}</div></a>`).join('')}
      </div>
    </section>

    <section>
      <h2>Trzy tryby pracy tego samego kodu</h2>
      <p>Ten sam model i ta sama funkcja <code>forward</code> pracują na trzy sposoby. Przełącznik na górze zmienia tryb na każdej stronie.</p>
      ${trzyTryby({
        tr: `<p>Wejście: 32 okna po 64 tokeny, <b>[32, 64]</b>. Model liczy logity dla każdej pozycji naraz i porównuje je z tekstem przesuniętym o 1.</p>
             <p>Wynik: <b>strata</b> i gradienty dla każdej z ${tysiace(SLAD.parametry)} wag. Pamięć KV nie istnieje.</p>`,
        pf: `<p>Wejście: cały prompt, <b>[1, T]</b>. Jedno przejście przez model, wszystkie tokeny równolegle, z maską przyczynową jak w treningu.</p>
             <p>Wynik: K i V każdego tokenu zapisane w <b>pamięci KV</b> i logity ostatniej pozycji, z których wybieramy pierwszy nowy token.</p>`,
        dc: `<p>Wejście: <b>jeden</b> token, <b>[1, 1]</b>, ten wybrany w poprzednim kroku. Jego K i V dopisujemy do pamięci, a zapytanie Q patrzy na wszystkie zapamiętane klucze.</p>
             <p>Wynik: logity następnego tokenu. Pętla trwa, aż model skończy albo zabraknie kontekstu.</p>`,
      }, d.tryb)}
    </section>

    <section id="sciezka">
      <h2>Ścieżka nauki dla programisty</h2>
      <p>Jeśli programujesz, ale Python i LLM są dla Ciebie nowe, ta kolejność działa najlepiej. Każdy krok to kilka minut.</p>
      <ol class="sciezka">
        <li><a href="#skrzynka">Opowieść od początku</a>: 7 krótkich rozdziałów, cała historia w jednym ciągu.</li>
        <li><a href="#tokenizer">Tokenizer</a>: jak tekst staje się liczbami.</li>
        <li><a href="#wyjscie">Logity i wybór tokenu</a>: co dokładnie wychodzi z modelu.</li>
        <li><a href="#trening">Trening</a>: skąd model wie, co pisać. W razie potrzeby zejdź do <a href="#strata">straty</a> i <a href="#gradient">gradientu</a>.</li>
        <li><a href="#embedding">Embedding</a>, <a href="#atencja">atencja</a> i <a href="#obrot">obrót</a>: jak model widzi kontekst i kolejność słów. Pomoże <a href="#matmul">mnożenie macierzy</a>.</li>
        <li><a href="#prefill">Prefill</a>, <a href="#decode">decode</a> i <a href="#kv-cache">pamięć KV</a>: jak naprawdę działa generacja.</li>
        <li><a href="#python">Python dla programisty</a> i <a href="#pytorch">PyTorch w pigułce</a>, potem <a href="#kod">kod linia po linii</a>.</li>
        <li><a href="#uruchom">Uruchom u siebie</a> i zmieniaj.</li>
      </ol>
      <h3>Dla programisty: cały model to jedna funkcja</h3>
      <pre class="kod-wycinek">logity = model(ids)          # ids: lista numerów tokenów → dla każdej pozycji ${V} liczb

# generacja to zwykła pętla (bez pamięci KV, najprościej)
ids = tokenizer.encode("Ala ma ")
for _ in range(20):
    logity = model(ids)[-1]               # oceny kandydatów na następny token
    nastepny = wybierz(softmax(logity))   # najlepszy albo losowo według prawdopodobieństw
    ids.append(nastepny)
print(tokenizer.decode(ids))</pre>
      <p>Wszystko inne w tej aplikacji to odpowiedź na dwa pytania: co jest w środku funkcji <code>model</code> i jak ustawić jej ${tysiace(SLAD.parametry)} liczb (trening). Pamięć KV to tylko sposób, żeby ta pętla nie liczyła w kółko tego samego.</p>
    </section>

    <section>
      <h2>Pięć poziomów zrozumienia</h2>
      <p>Każdy poziom tłumaczy poprzedni. Zacznij od góry i schodź, gdy coś jest niejasne.</p>
      <ol class="drabina">
        <li><b>Poziom 0. LLM to funkcja.</b> Tekst wchodzi, wychodzi rozkład prawdopodobieństwa następnego tokenu. ${nizej(['wyjscie'], 'Zobacz')}</li>
        <li><b>Poziom 1. Mapa.</b> Tokenizer, embedding, bloki transformera, logity. ${nizej(['tokenizer', 'embedding', 'blok', 'wyjscie'], 'Etapy')}</li>
        <li><b>Poziom 2. Wnętrze bloku.</b> RMSNorm, atencja z głowami, obrotem i pamięcią KV, MLP, połączenia rezydualne. ${nizej(['rmsnorm', 'atencja', 'obrot', 'mlp'], 'Elementy')}</li>
        <li><b>Poziom 3. Operacje.</b> Tensory i ich kształty, mnożenie macierzy, softmax, funkcja aktywacji. ${nizej(['tensor', 'matmul', 'softmax', 'aktywacja', 'neuron'], 'Operacje')}</li>
        <li><b>Poziom 4. Uczenie.</b> Strata, pochodna, gradient, propagacja wsteczna, optymalizator. ${nizej(['strata', 'gradient', 'backprop', 'adam'], 'Matematyka')}</li>
      </ol>
      <p>Procesy osobno: ${nizej(['trening', 'prefill', 'decode', 'kv-cache'], 'Procesy')} Każda linia kodu z trzech perspektyw: ${nizej(['kod', 'python', 'pytorch'], 'Kod')}</p>
    </section>`;
  },
  po(el) {
    const ta = el.querySelector('#prompt-start');
    let t;
    ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { S.prompt = ta.value; przelicz(); odswiez(); }, 350); });
    el.querySelector('#dopisz').onclick = () => {
      const d = dane('prefill'), pr = softmax(wiersz(d.R.lm_head, d.T - 1));
      HIST.push(S.prompt); S.prompt += VOC[pr.indexOf(Math.max(...pr))]; S.pozPf = null; przelicz(); odswiez();
    };
    el.querySelector('#cofnij').onclick = () => { if (HIST.length) { S.prompt = HIST.pop(); przelicz(); odswiez(); } };
  },
});
const HIST = [];

// =====================================================================================
// TOKENIZER
// =====================================================================================
strona({
  id: 'tokenizer', t: 'Tokenizer', g: 'model', rodzic: 'start',
  r() {
    const tekst = S.tekstTok ?? S.prompt, kaw = kawalki(tekst), ki = zakres(S.kaw, 0, Math.max(0, kaw.length - 1));
    const ids = koduj(tekst), kroki = [];
    if (kaw.length) kodujKawalek(kaw[ki], kroki);
    const slownik = VOC.map((v, i) => i < NCH ? `<span class="chip" title="id ${i}: znak">${esc(tt(i))}<sub>${i}</sub></span>`
      : `<span class="chip zl" title="id ${i}: sklejenie nr ${i - NCH}">${esc(tt(i))}<sub>${i}</sub><small>${esc(tt(TOK.merges[i - NCH][0]))}+${esc(tt(TOK.merges[i - NCH][1]))}</small></span>`).join('');
    return `
    <h1>Tokenizer: tekst na liczby</h1>
    <p class="lead">Model nie widzi liter. Widzi liczby całkowite od 0 do ${V - 1}, po jednej na token. Token to znak albo często spotykany kawałek tekstu.
    MiniGPT ma słownik ${V} tokenów (GPT-3.5 ma około 100 tysięcy).</p>
    ${intuicja('Jak kompresja słownikowa w ZIP: często powtarzane kawałki tekstu dostają własne kody. Model widzi tylko kody, a tokenizer wie, który kod to który tekst.')}
    <div class="dwie">
      <div>
        <label for="tok-tekst">Wpisz dowolny tekst</label>
        <textarea id="tok-tekst" rows="3" spellcheck="false">${esc(tekst)}</textarea>
        <p class="mala">${tekst.length} znaków → <b>${ids.length} tokenów</b>. Znaki spoza korpusu (np. cyfry, „x”) są pomijane, bo model ich nie zna.</p>
        <h3>1. Podział na kawałki</h3>
        <p>Jak w GPT-2: najpierw cięcie wyrażeniem regularnym na słowa ze spacją z przodu i interpunkcję. Sklejenia działają tylko wewnątrz kawałka. Kliknij kawałek.</p>
        <div class="kawalki">${kaw.map((k, i) => `<button class="kaw${i === ki ? ' zazn' : ''}" data-kaw="${i}">${esc(k.replace(/ /g, '·').replace(/\n/g, '↵'))}</button>`).join('')}</div>
      </div>
      <div>
        <h3>2. Sklejanie par w kawałku „${esc((kaw[ki] || '').replace(/ /g, '·'))}”</h3>
        <p>Start: każdy znak to token. Potem w pętli sklejamy tę parę sąsiadów, której tokenizer nauczył się najwcześniej, aż nie ma czego sklejać.</p>
        <ol class="sklejenia">${kroki.map(k => `<li>${chipy(k.ids)}${k.para ? `<span class="mala">sklejenie nr ${k.rank}: ${esc(tt(k.para[0]))} + ${esc(tt(k.para[1]))} → id ${k.nowy}</span>` : '<span class="mala">same znaki</span>'}</li>`).join('')}</ol>
        <h3>3. Wynik dla całego tekstu</h3>
        ${chipy(ids)}
      </div>
    </div>
    <section>
      <h2>Jak powstał słownik</h2>
      <p>Trening tokenizera to zwykłe liczenie, bez sieci neuronowej: w korpusie (${tysiace(SLAD.historia.tokenow)} tokenów po zakodowaniu) szukamy najczęstszej pary sąsiednich tokenów, sklejamy ją w nowy token i powtarzamy.
      Pierwsze ${NCH} pozycji to pojedyncze znaki, następne ${V - NCH} to sklejenia w kolejności nauki. Częste słowa, jak <span class="chip">·jest</span>, stają się jednym tokenem; inne, jak „psa” albo „dachu”, zostają w kawałkach.</p>
      <div class="slownik">${slownik}</div>
    </section>
    <section>
      <h2>Tokenizer w trzech trybach</h2>
      ${trzyTryby({
        tr: `<p>Cały korpus koduje się <b>raz</b>, przed treningiem: ${tysiace(SLAD.historia.znakow)} znaków → ${tysiace(SLAD.historia.tokenow)} id w jednym długim tensorze. Okna do treningu wycina się z tej listy.</p>`,
        pf: `<p>Prompt → lista id, np. ${ids.length} tokenów. To jedyne <b>kodowanie</b> w czasie inferencji.</p>`,
        dc: `<p>Tokenizer niczego nie koduje. Model zwraca od razu id nowego tokenu, który wraca na wejście. Tokenizer tylko <b>dekoduje</b> id na tekst, żeby pokazać go człowiekowi. Dlatego „w kuchni” powstaje w 2 krokach (·w, ·kuchni), a „na dachu” w 5: ·na, ·d, a, ch, u.</p>`,
      }, S.tryb)}
      ${nizej(['embedding', 'tensor'])}
    </section>`;
  },
  po(el) {
    const ta = el.querySelector('#tok-tekst');
    let t;
    ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { S.tekstTok = ta.value; S.kaw = 0; odswiez(); }, 300); });
    el.querySelectorAll('[data-kaw]').forEach(b => b.onclick = () => { S.kaw = +b.dataset.kaw; odswiez(); });
  },
});

// =====================================================================================
// EMBEDDING
// =====================================================================================
// Rzut wektorów tokenów na płaszczyznę (PCA: dwa kierunki największej zmienności), liczony raz
let PCA = null;
function pca2() {
  if (PCA) return PCA;
  const E = W['tok_emb.weight'], mu = new Array(C).fill(0);
  for (let i = 0; i < V; i++) for (let j = 0; j < C; j++) mu[j] += E.d[i * C + j] / V;
  const X = Array.from({ length: V }, (_, i) => Array.from({ length: C }, (_, j) => E.d[i * C + j] - mu[j]));
  const cov = Array.from({ length: C }, () => new Array(C).fill(0));
  for (const r of X) for (let a = 0; a < C; a++) for (let b = 0; b < C; b++) cov[a][b] += r[a] * r[b];
  const kier = [];
  for (let k = 0; k < 2; k++) {           // metoda potęgowa z usuwaniem znalezionych kierunków
    let v = Array.from({ length: C }, (_, i) => Math.sin(i + 1 + k));
    for (let it = 0; it < 200; it++) {
      let w = cov.map(r => r.reduce((s, x, j) => s + x * v[j], 0));
      for (const c of kier) { const p = w.reduce((s, x, j) => s + x * c[j], 0); w = w.map((x, j) => x - p * c[j]); }
      const n = Math.hypot(...w); v = w.map(x => x / n);
    }
    kier.push(v);
  }
  PCA = X.map(r => kier.map(c => r.reduce((s, x, j) => s + x * c[j], 0)));
  return PCA;
}
const IMIONA = ['Ala', 'Ola', 'Ela', 'Zosia', 'Tomek', 'Kuba', 'Janek', 'Bartek'];
const ZWIERZ = ['kot', 'pies', 'koń', 'lis', 'jeż', 'ptak', 'kota', 'psa', 'konia', 'lisa', 'jeża', 'ptaka'];
const katTok = i => { const s = VOC[i].trim(); return IMIONA.includes(s) ? 'l-tr' : ZWIERZ.includes(s.toLowerCase()) ? 'l-val' : 'l-lr'; };
function mapaEmbeddingow() {
  const P = pca2(), pts = k => P.map((p, i) => [p[0], p[1], i]).filter(([, , i]) => katTok(i) === k);
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  return wykres(['l-lr', 'l-val', 'l-tr'].map(k => ({ p: pts(k), kl: k, krop: true, bez: true, r: 3 })), {
    h: 420, xmin: Math.min(...xs) - 0.05, xmax: Math.max(...xs) + 0.3, ymin: Math.min(...ys) - 0.05, ymax: Math.max(...ys) + 0.1, fx: x => fx(x, 1),
    extra: (X, Y) => P.map((p, i) => (i >= NCH || katTok(i) !== 'l-lr') ? `<text x="${X(p[0]) + 4}" y="${Y(p[1]) - 4}" class="${katTok(i)} etk">${esc(tt(i))}</text>` : '').join(''),
  });
}
strona({
  id: 'embedding', t: 'Embedding', g: 'model', rodzic: 'start',
  r() {
    const d = dane(), R = d.R, i = d.wybr, id = d.wiersze[i], w = wym(d);
    const tokE = transp(W['tok_emb.weight']);
    const uzyte = [...new Set(d.klucze)];
    const gE = transp(zJson(SLAD.trening.grad['tok_emb.weight'])), wPrz = [...new Set(SLAD.trening.x)];
    return `
    ${pasek()}
    <h1>Embedding: id tokenu na wektor</h1>
    <p class="lead">Liczba ${id} nic nie znaczy. Model zamienia ją na wektor ${C} liczb, biorąc wiersz nr ${id} z tabeli <code>tok_emb</code>.
    Tabela to wagi: na początku losowe, potem wyuczone. O miejscu tokenu w tekście ten wektor jeszcze nic nie mówi, tym zajmie się <a href="#obrot">obrót w atencji</a>.</p>
    ${intuicja('Jak współrzędne na mapie, tylko w 32 wymiarach zamiast 2. Trening przesuwa tokeny tak, że te, które grają podobną rolę w tekście, lądują blisko siebie. Niżej widać to na płaskiej mapie.')}
    <h3>x = tok_emb[ids], wejście do bloku 0</h3>
    ${mapa(R.x0, { w: etW(d), kom: 18, zw: i })}
    <p class="mala">Wiersz to token, kolumna to jedna z ${C} liczb jego wektora. Ten sam token w dwóch miejscach tekstu ma tu dwa identyczne wiersze, na przykład kropka.</p>
    <h2>Wybrany token <span class="chip zazn">${esc(tt(id))}</span> na pozycji ${d.od + i}</h2>
    <div class="paski">
      <div><span>tok_emb[${id}]</span>${mapa(wektor(R, 'tok_emb', i), { kom: 18 })}</div>
    </div>
    <section>
      <h2>Cała tabela tokenów: ${V} wierszy po ${C} liczb</h2>
      <p>Tu obrócona: kolumna to token. Zaznaczone są tokeny z bieżącego tekstu. Pobranie wiersza to to samo, co pomnożenie wektora „jeden-z-${V}” (same zera i jedna jedynka) przez tę macierz, ale bez liczenia.</p>
      <div class="scroll">${mapa(tokE, { k: VOC.map((_, j) => tt(j)), kom: 12, staly: true, zk: uzyte })}</div>
      <h3>Te same wektory na płaskiej mapie</h3>
      <p>32 liczb nie da się narysować, więc rzutujemy je na dwa kierunki, w których wektory różnią się najbardziej (PCA). Kolor: <span class="l-tr-t">imiona</span>, <span class="l-val-t">zwierzęta</span>, szare: reszta (pojedyncze znaki bez podpisów).
      Widać, że model grupuje tokeny według <b>roli w zdaniu</b>, nie znaczenia: imiona po spacji (·Kuba, ·Zosia) leżą obok zwierząt po spacji z wielkiej litery (·Pies, ·Koń), bo jedne i drugie zaczynają zdanie jako podmiot.</p>
      ${mapaEmbeddingow()}
      <p>Na końcu modelu pracuje druga macierz tego samego kształtu, <code>lm_head</code>, i ona ma własne wagi. Pierwsza mówi, co token znaczy, gdy model go czyta, druga, kiedy warto go wypisać. GPT-2 używał w obu miejscach jednej tabeli (weight tying), co oszczędza wagi.</p>
    </section>
    <section>
      <h2>Embedding w trzech trybach</h2>
      ${trzyTryby({
        tr: `<p>${ksz([['B', 32], ['T', 64]])} → ${ksz([['B', 32], ['T', 64], ['C', C]])}.</p>
             <p>Gradient trafia tylko do wierszy tych tokenów, które były w tekście. Poniżej gradient z przykładu, kolumna to token: w przykładzie jest ${wPrz.length} różnych tokenów, pozostałe kolumny są puste.</p>
             <div class="scroll">${mapa(gE, { kom: 6, staly: true, zk: wPrz })}</div>`,
        pf: `<p>${ksz([['B', 1], ['T', w.T]])} → ${ksz([['B', 1], ['T', w.T], ['C', C]])}. Każdy token promptu bierze swój wiersz.</p>`,
        dc: `<p>${ksz([['B', 1], ['T', 1]])} → ${ksz([['B', 1], ['T', 1], ['C', C]])}. Jeden token, jeden wiersz z tabeli.</p>`,
      }, d.tryb)}
      ${nizej(['blok', 'obrot', 'tensor', 'matmul'])}
    </section>`;
  },
});

// =====================================================================================
// BLOK
// =====================================================================================
strona({
  id: 'blok', t: 'Blok transformera', g: 'model', rodzic: 'start',
  r() {
    const d = dane(), R = d.R, i = d.wybr;
    const etapy = [['x0', 'wejście (embedding)']];
    for (let l = 0; l < NL; l++) etapy.push([`blocks.${l}.po_attn`, `blok ${l}: po atencji`], [`blocks.${l}`, `blok ${l}: po MLP`]);
    const M = ten([etapy.length, C]);
    etapy.forEach(([n], j) => M.d.set(wiersz(R[n], i), j * C));
    const wklady = [];
    for (let l = 0; l < NL; l++) {
      wklady.push({ e: `blok ${l}: atencja dodaje`, v: norma(wiersz(R[`blocks.${l}.attn`], i)) });
      wklady.push({ e: `blok ${l}: MLP dodaje`, v: norma(wiersz(R[`blocks.${l}.mlp`], i)) });
    }
    return `
    ${pasek()}
    <h1>Blok transformera</h1>
    <p class="lead">Blok to dwa kroki. Najpierw <b>atencja</b>: tokeny wymieniają się informacjami. Potem <b>MLP</b>: każdy token osobno przetwarza to, co zebrał.
    Przed każdym krokiem jest RMSNorm, a wynik jest <b>dodawany</b> do wektora, nie wstawiany w jego miejsce. MiniGPT ma ${NL} takie bloki, GPT-3 ma 96.</p>
    ${intuicja('Jak zebranie zespołu: najpierw wszyscy wymieniają się informacjami (atencja), potem każdy sam przemyśla to, co usłyszał (MLP). Każdy dopisuje swoje notatki do wspólnej kartki (dodawanie), nic nie jest wymazywane.')}
    <div class="schemat">
      <div class="sch-x">x <small>[B, T, C]</small></div>
      <div class="sch-gal"><a href="#rmsnorm">RMSNorm 1</a><span>→</span><a href="#atencja">Atencja</a><span>→</span><b>+ x</b></div>
      <div class="sch-gal"><a href="#rmsnorm">RMSNorm 2</a><span>→</span><a href="#mlp">MLP</a><span>→</span><b>+ x</b></div>
      <div class="sch-x">wyjście <small>[B, T, C], ten sam kształt</small></div>
    </div>
    <pre class="kod-wycinek">x = x + self.attn(self.norm1(x), start_pos, cache)    # residual: dodajemy, nie nadpisujemy
x = x + self.mlp(self.norm2(x))</pre>
    <h2>Strumień rezydualny tokenu <span class="chip zazn">${esc(tt(d.wiersze[i]))}</span></h2>
    <p>Wektor tokenu przechodzi przez wszystkie bloki. Każda podwarstwa dopisuje do niego poprawkę. Wiersze poniżej to ten sam wektor po kolejnych krokach.</p>
    ${mapa(M, { w: etapy.map(e => e[1]), kom: 18 })}
    <div class="dwie">
      <div><h3>Wielkość poprawek (długość wektora)</h3>${slupki(wklady.map(x => ({ ...x, t: fx(x.v) })))}</div>
      <div><h3>Dlaczego dodawanie</h3><p>Dzięki dodawaniu sygnał z embeddingu i gradient w treningu mają „autostradę” przez cały model. Każdy blok uczy się tylko poprawki. Bez tego głębokie sieci uczą się dużo gorzej.</p></div>
    </div>
    <section><h2>Blok w trzech trybach</h2>
    ${trzyTryby({
      tr: `<p>Wejście i wyjście ${ksz([['B', 32], ['T', 64], ['C', C]])}. Wszystkie pozycje liczą się równolegle.</p>`,
      pf: `<p>${ksz([['B', 1], ['T', KROKI[0].wej.length], ['C', C]])}. Tak samo jak w treningu, plus atencja zapisuje K i V do pamięci.</p>`,
      dc: `<p>${ksz([['B', 1], ['T', 1], ['C', C]])}. RMSNorm, MLP i dodawanie działają na jednym wektorze. Tylko atencja sięga do innych tokenów, przez pamięć KV.</p>`,
    }, d.tryb)}
    ${nizej(['rmsnorm', 'atencja', 'mlp'])}</section>`;
  },
});

// =====================================================================================
// RMSNORM
// =====================================================================================
strona({
  id: 'rmsnorm', t: 'RMSNorm', g: 'model', rodzic: 'blok',
  r() {
    const d = dane(), R = d.R, i = d.wybr, l = S.warstwa, typ = S.normTyp === 'norm2' ? 'norm2' : 'norm1';
    const wej = typ === 'norm1' ? (l === 0 ? 'x0' : `blocks.${l - 1}`) : `blocks.${l}.po_attn`;
    const x = Array.from(wiersz(R[wej], i)), rms = Math.sqrt(x.reduce((a, b) => a + b * b, 0) / C + 1e-5);
    const g = W[`blocks.${l}.${typ}.g`], pary = d.wiersze.map((id, j) => [id, norma(wiersz(R[wej], j))]);
    return `
    ${pasek()}
    <h1>RMSNorm: ta sama skala dla każdego wektora</h1>
    <p class="lead">Wektor tokenu po kilku dodawaniach może być długi albo krótki. RMSNorm dzieli go przez jedną liczbę, pierwiastek ze średniej kwadratów, a potem mnoży każdą pozycję przez jej wyuczoną wagę g.
    Działa na każdym tokenie osobno.</p>
    <div class="przelaczniki">
      <span>Blok:</span>${[0, 1].map(k => `<button class="mini${k === l ? ' akt' : ''}" data-warstwa="${k}">${k}</button>`).join('')}
      <span>Który:</span>${['norm1', 'norm2'].map(k => `<button class="mini${k === typ ? ' akt' : ''}" data-norm="${k}">${k === 'norm1' ? 'przed atencją' : 'przed MLP'}</button>`).join('')}
    </div>
    <div class="wzor">y = x / √(średnia x² + ε) · g</div>
    <div class="paski">
      <div><span>x</span>${mapa(ten([1, C], Float32Array.from(x)), { kom: 18 })}</div>
      <div><span>x / rms</span>${mapa(ten([1, C], Float32Array.from(x, v => v / rms)), { kom: 18 })}</div>
      <div><span>g (wagi)</span>${mapa(ten([1, C], g.d), { kom: 18 })}</div>
      <div><span>y</span>${mapa(wektor(R, `blocks.${l}.${typ}`, i), { kom: 18 })}</div>
    </div>
    <div class="liczby"><div><b>${fx(norma(x), 3)}</b><span>długość x</span></div><div><b>${fx(rms, 3)}</b><span>rms, przez tyle dzielimy</span></div><div><b>${fx(Math.sqrt(C), 2)}</b><span>długość po podzieleniu, zawsze √${C}</span></div></div>
    <h2>Długości przed normalizacją</h2>
    <p>Każdy token ma wektor innej długości. Po podzieleniu wszystkie mają √${C} ≈ ${fx(Math.sqrt(C), 2)}, zostaje tylko kierunek.</p>
    ${slupki(pary.map(([id, v], j) => ({ eh: `<span class="chip${j === i ? ' zazn' : ''}">${esc(tt(id))}</span><small>poz ${d.od + j}</small>`, v, t: fx(v) })))}
    <p>Bez normalizacji kolejne bloki dostawałyby liczby coraz większe albo coraz mniejsze, a trening byłby niestabilny. W <a href="kurs/blok.html">części 14 kursu</a> widać to na małym modelu: bez niej udaje się tylko 284 z 1000 prób nauki, z nią 765.</p>
    <p>RMSNorm to prostszy następca <b>LayerNorm</b> z GPT-2 i GPT-3. LayerNorm najpierw odejmuje od wektora jego średnią, a na końcu dodaje jeszcze jeden wyuczony wektor β. Okazało się, że bez tego działa równie dobrze i szybciej. Oba stawia się <b>przed</b> atencją i MLP (pre-norm); oryginalny transformer z 2017 r. normalizował po nich.</p>
    <section><h2>RMSNorm w trzech trybach</h2>
    ${trzyTryby({
      tr: `<p>${ksz([['B', 32], ['T', 64], ['C', C]])}, każdy z 2048 wektorów osobno. Wagi g dostają gradienty i się uczą. Na starcie to same jedynki.</p>`,
      pf: `<p>Każdy z ${KROKI[0].wej.length} wektorów promptu osobno. Wagi g stałe.</p>`,
      dc: `<p>Jeden wektor. Wynik nie zależy od innych tokenów, więc niczego nie trzeba pamiętać.</p>`,
    }, d.tryb)}
    ${nizej(['tensor'])}</section>`;
  },
});

// =====================================================================================
// ATENCJA
// =====================================================================================
strona({
  id: 'atencja', t: 'Atencja (Q, K, V)', g: 'model', rodzic: 'blok',
  r() {
    const d = dane(), R = d.R, i = d.wybr, l = S.warstwa, h = S.glowa, p = `blocks.${l}.attn.`, w = wym(d);
    const q = plaster(R[p + 'q'], h), k = plaster(R[p + 'k'], h), v = plaster(R[p + 'v'], h);
    const sc = plaster(R[p + 'scores'], h), wg = plaster(R[p + 'weights'], h), hd = plaster(R[p + 'heads'], h);
    const qi = wiersz(q, i), Tk = d.Tk;
    const rzad = d.klucze.map((id, j) => {
      let dot = 0;
      for (let t = 0; t < HD; t++) dot += qi[t] * k.d[j * HD + t];
      return { j, id, dot, s: sc.d[i * Tk + j], wg: wg.d[i * Tk + j] };
    });
    const najw = rzad.slice().sort((a, b) => b.wg - a.wg).slice(0, 3);
    const qkvEt = Array.from({ length: 3 * C }, (_, j) => ['Q', 'K', 'V'][Math.floor(j / C)] + ((j % C) < HD ? '0' : '1'));
    const wszystkie = [];
    for (let ll = 0; ll < NL; ll++) for (let hh = 0; hh < NH; hh++) wszystkie.push([ll, hh]);
    return `
    ${pasek()}
    <h1>Atencja: każdy token pyta, na które wcześniejsze tokeny patrzeć</h1>
    <p class="lead">Każdy token liczy trzy wektory: <b>Q</b> (zapytanie: czego szukam), <b>K</b> (klucz: co oferuję), <b>V</b> (wartość: co przekażę).
    Dopasowanie Q jednego tokenu do K innych mówi, ile z ich V wziąć. Dwie głowy robią to niezależnie, każda na swoich 16 liczbach. Przed porównaniem Q i K są <a href="#obrot">obracane o miejsce w tekście</a>, żeby liczyła się też kolejność.</p>
    ${intuicja('Jak wyszukiwarka: Q to wpisane hasło, K to tytuły stron, V to ich treść. Wynik to mieszanka treści wszystkich stron, w której więcej jest z tych, których tytuł lepiej pasuje do hasła. Tyle że każdy token jednocześnie szuka i jest szukany, a hasła i tytuły model wymyśla sam w treningu.')}
    <div class="przelaczniki">
      <span>Blok:</span>${[0, 1].map(x => `<button class="mini${x === l ? ' akt' : ''}" data-warstwa="${x}">${x}</button>`).join('')}
      <span>Głowa:</span>${[0, 1].map(x => `<button class="mini${x === h ? ' akt' : ''}" data-glowa="${x}">${x}</button>`).join('')}
    </div>

    <h2>1. Wagi atencji: kto na kogo patrzy</h2>
    <p>Wiersz to token, który pyta (zapytanie), kolumna to token, na który patrzy (klucz). Każdy wiersz sumuje się do 1.
    ${d.tryb === 'decode' ? 'W decode jest jeden wiersz: nowy token patrzy na wszystko w pamięci.' : 'Kreskowane pola nad przekątną to przyszłość, zakryta maską. Kliknij wiersz.'}</p>
    <div class="scroll">${mapa(zMaska(wg, d), { w: etW(d), k: etK(d), typ: 'seq', max: 1, kom: 18, zw: i, opis: opisWagi(d), klik: d.tryb === 'decode' ? null : r => wybierzPoz(r) })}</div>
    <p class="mala">Token <span class="chip zazn">${esc(tt(d.wiersze[i]))}</span> w bloku ${l}, głowie ${h} patrzy najmocniej na:
    ${najw.map(x => `<span class="chip">${esc(tt(x.id))}</span> (poz. ${x.j}, ${proc(x.wg, 0)})`).join(', ')}.</p>

    <h2>2. Rachunek dla jednego tokenu</h2>
    <p>Dla każdego klucza: iloczyn skalarny q·k (16 mnożeń i suma), dzielony przez √16 = 4, potem softmax po wszystkich kluczach.</p>
    <div class="scroll">${slupki(rzad.map(x => ({
      eh: `<span class="chip">${esc(tt(x.id))}</span><small>poz ${x.j}</small>`, v: x.wg,
      t: x.s === -Infinity ? 'zakryte' : `q·k ${fx(x.dot)} → /4 = ${fx(x.s)} → ${proc(x.wg)}`,
      kl: x.s === -Infinity ? 'wyl' : '',
    })), { max: 1 })}</div>
    <div class="paski">
      <div><span>q (zapytanie)</span>${mapa(ten([1, HD], qi), { kom: 22 })}</div>
      <div><span>wynik głowy = Σ waga · v</span>${mapa(ten([1, HD], wiersz(hd, i)), { kom: 22 })}</div>
    </div>

    <h2>3. Skąd Q, K i V</h2>
    <p>Trzy macierze <code>Wq</code>, <code>Wk</code>, <code>Wv</code>, każda ${C}×${C}, mnożą ten sam wektor po RMSNorm (${C} liczby). Każdy wynik dzielimy na 2 głowy po ${HD} liczb. Poniżej trzy wyniki obok siebie, jeszcze przed obrotem.</p>
    <div class="scroll">${mapa(R[p + 'qkv'], { w: etW(d), k: qkvEt, kom: 9, zw: i })}</div>
    <div class="trzy">
      <div><h3>Q głowy ${h} po obrocie ${ksz([['T', d.T], ['D', HD]])}</h3>${mapa(q, { w: etW(d), kom: 11, zw: i })}</div>
      <div><h3>K głowy ${h} po obrocie ${ksz([['Tk', Tk], ['D', HD]])}</h3>${mapa(k, { w: etK(d), kom: 11, zw: d.tryb === 'decode' ? Tk - 1 : null })}</div>
      <div><h3>V głowy ${h} ${ksz([['Tk', Tk], ['D', HD]])}</h3>${mapa(v, { w: etK(d), kom: 11, zw: d.tryb === 'decode' ? Tk - 1 : null })}</div>
    </div>
    ${d.tryb === 'decode' ? '<p class="mala">W decode K i V mają tyle wierszy, ile tokenów jest w pamięci. Zaznaczony wiersz to ten dopisany w tym kroku, reszta przyszła z pamięci.</p>' : ''}

    <h2>4. Wszystkie głowy</h2>
    <p>Każda głowa uczy się innego wzorca. Kliknij, żeby przełączyć.</p>
    <div class="glowy">${wszystkie.map(([ll, hh]) => `<div class="${ll === l && hh === h ? 'akt' : ''}" data-lh="${ll},${hh}"><h4>blok ${ll}, głowa ${hh}</h4>
      ${mapa(zMaska(plaster(R[`blocks.${ll}.attn.weights`], hh), d), { typ: 'seq', max: 1, kom: 7, zw: i, opis: opisWagi(d) })}</div>`).join('')}</div>

    <h2>5. Sklejenie głów i macierz Wo</h2>
    <p>Wyniki dwóch głów (po 16 liczb) sklejamy w wektor 32 liczb i mnożymy przez macierz <code>Wo</code> 32×32, która miesza je ze sobą. To wynik atencji, który blok dodaje do wektora tokenu.</p>
    <div class="dwie">
      <div><h3>sklejone głowy</h3>${mapa(R[p + 'y'], { w: etW(d), kom: 9, zw: i })}</div>
      <div><h3>po Wo</h3>${mapa(R[p + 'Wo'], { w: etW(d), kom: 9, zw: i })}</div>
    </div>
    <p>Kod liczy atencję czterema zwykłymi liniami, tak jak kurs. PyTorch ma na to gotową funkcję <code>F.scaled_dot_product_attention(q, k, v, is_causal=True)</code>: daje ten sam wynik, na GPU liczy szybkim jądrem (FlashAttention), ale nie zwraca wag, więc nie byłoby czego tu rysować.</p>
    <section><h2>Atencja w trzech trybach</h2>
    ${trzyTryby({
      tr: `<p>Q, K, V: ${ksz([['B', 32], ['H', NH], ['T', 64], ['D', HD]])}. Wagi ${ksz([['B', 32], ['H', NH], ['T', 64], ['T', 64]])} z maską przyczynową.</p>
           <p>Maska pozwala uczyć wszystkie pozycje naraz: pozycja 5 nie widzi 6, więc zgadywanie 6 jest uczciwe. Jedno okno daje 64 zadania.</p>`,
      pf: `<p>To samo co w treningu: ${ksz([['T', w.T], ['T', w.T]])} z maską. Różnica: K i V każdego tokenu trafiają do pamięci KV (<code>cache.update</code>).</p>`,
      dc: `<p>Q tylko dla nowego tokenu ${ksz([['H', NH], ['T', 1], ['D', HD]])}, K i V z pamięci ${ksz([['H', NH], ['Tk', d.tryb === 'decode' ? d.Tk : 'T+n'], ['D', HD]])}. Wagi mają jeden wiersz.</p>
           <p>Maski nie trzeba: w pamięci jest tylko przeszłość. Dlatego w kodzie stoi przed nią warunek <code>if T > 1</code>.</p>`,
    }, d.tryb)}
    ${nizej(['obrot', 'kv-cache', 'matmul', 'softmax', 'tensor'])}</section>`;
  },
  po(el) {
    el.querySelectorAll('[data-lh]').forEach(x => x.onclick = () => { [S.warstwa, S.glowa] = x.dataset.lh.split(',').map(Number); odswiez(); });
  },
});
function wybierzPoz(r) { if (S.tryb === 'trening') S.pozTr = r; else S.pozPf = r; odswiez(); }

// =====================================================================================
// OBRÓT (RoPE)
// =====================================================================================
// Osiem par liczb głowy jako strzałki: cienka przed obrotem, gruba po obrocie
function tarcze(v0, v1, poz) {
  const n = HD / 2, m = Math.max(1e-9, ...Array.from({ length: n }, (_, p) => Math.hypot(v0[2 * p], v0[2 * p + 1])));
  return `<div class="tarcze">${Array.from({ length: n }, (_, p) => {
    const xy = v => [50 + 42 * v[2 * p] / m, 50 - 42 * v[2 * p + 1] / m], a = xy(v0), b = xy(v1), st = poz * PREDKOSC[p] * 180 / Math.PI;
    return `<figure><svg viewBox="0 0 100 100" role="img" aria-label="para ${p}: obrót o ${fx(st, 0)} stopni"><circle cx="50" cy="50" r="46" class="ta-o"/><path d="M50 4V96M4 50H96" class="ta-os"/>
      <line x1="50" y1="50" x2="${a[0].toFixed(1)}" y2="${a[1].toFixed(1)}" class="ta-p"/><circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="2.5" class="ta-pk"/>
      <line x1="50" y1="50" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" class="ta-n"/><circle cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" r="4" class="ta-nk"/></svg>
      <figcaption>para ${p}<br><b>${fx(st, st < 10 ? 1 : 0)}°</b></figcaption></figure>`;
  }).join('')}</div>`;
}
const skalarnie = (a, b) => a.reduce((s, x, k) => s + x * b[k], 0);
const obroc1 = (v, poz) => Array.from(rope(ten([1, 1, HD], Float32Array.from(v)), poz).d);
function bezObrotu(fn) {
  const st = PREDKOSC.slice();
  PREDKOSC.fill(0);
  try { return fn(); } finally { st.forEach((v, k) => { PREDKOSC[k] = v; }); }
}
strona({
  id: 'obrot', t: 'Miejsce jako obrót (RoPE)', g: 'model', rodzic: 'atencja', za: 'atencja',
  r() {
    const d = dane(), i = d.wybr, l = S.warstwa, h = S.glowa, p = `blocks.${l}.attn.`, poz = d.od + i, s = zakres(S.obrS ?? 0, 0, 40);
    const v0 = Array.from(wiersz(plaster(d.R[p + 'q0'], h), i)), v1 = Array.from(wiersz(plaster(d.R[p + 'q'], h), i));
    // drugi token do pary: ten, na który wybrany patrzy najmocniej; jego klucz przed obrotem liczymy z całego tekstu
    const ids = d.klucze, cale = forward(ids, null, 0), Tk = ids.length, wg = wiersz(plaster(d.R[p + 'weights'], h), i);
    const j = Array.from(wg).indexOf(Math.max(...wg)), k0 = Array.from(wiersz(plaster(cale[p + 'k0'], h), j));
    const razem = skalarnie(obroc1(v0, poz + s), obroc1(k0, j + s)), bez = skalarnie(v0, k0), teraz = skalarnie(v1, obroc1(k0, j));
    const top = R => topk(softmax(wiersz(R.lm_head, Tk - 1)), 4), lista = t => slupki(t.map(([id, v]) => ({ eh: `<span class="chip">${esc(tt(id))}</span>`, v, t: proc(v) })), { max: 1 });
    const chip = x => `<span class="chip">${esc(tt(x))}</span>`;
    return `
    ${pasek()}
    <h1>Obrót: skąd model wie, co stoi wcześniej, a co później</h1>
    <p class="lead">Embedding mówi, <b>jaki</b> to token, ale nie <b>gdzie</b> stoi. Sama atencja też tego nie wie: porównuje pytanie z każdym kluczem tak samo, bez względu na kolejność.
    Dlatego przed porównaniem Q i K są obracane o kąt, który zależy od miejsca w tekście. To jest RoPE (rotary position embedding), używane w większości nowych modeli.</p>
    ${intuicja('Jak osiem wskazówek zegara, każda o innej prędkości. Token na miejscu 5 ma wskazówki przesunięte o 5 kroków. Gdy dwa tokeny się porównują, liczy się tylko różnica wskazań, czyli odległość między nimi.')}
    <div class="przelaczniki">
      <span>Blok:</span>${[0, 1].map(x => `<button class="mini${x === l ? ' akt' : ''}" data-warstwa="${x}">${x}</button>`).join('')}
      <span>Głowa:</span>${[0, 1].map(x => `<button class="mini${x === h ? ' akt' : ''}" data-glowa="${x}">${x}</button>`).join('')}
    </div>
    <h2>Pytanie tokenu <span class="chip zazn">${esc(tt(d.wiersze[i]))}</span> na miejscu ${poz}</h2>
    <p>${HD} liczb głowy to ${HD / 2} par. Para to strzałka na płaszczyźnie. Cienka strzałka jest przed obrotem, gruba po nim. Pierwsza para obraca się najszybciej, ostatnia prawie stoi. Długość strzałki się nie zmienia. Kliknij inny token w pasku u góry, a kąty się zmienią.</p>
    ${tarcze(v0, v1, poz)}
    <div class="paski">
      <div><span>q przed obrotem</span>${mapa(ten([1, HD], Float32Array.from(v0)), { kom: 22 })}</div>
      <div><span>q po obrocie o miejsce ${poz}</span>${mapa(ten([1, HD], Float32Array.from(v1)), { kom: 22 })}</div>
    </div>
    <div class="scroll"><table class="wagi-tab"><thead><tr><th>Para</th>${PREDKOSC.map((_, k) => `<th>${k}</th>`).join('')}</tr></thead><tbody>
      <tr><td>obrót na jeden token</td>${PREDKOSC.map(v => `<td>${fx(v * 180 / Math.PI, 1)}°</td>`).join('')}</tr>
      <tr><td>pełny obrót co</td>${PREDKOSC.map(v => `<td>${fx(2 * Math.PI / v, 0)} tok.</td>`).join('')}</tr></tbody></table></div>
    <p class="mala">Szybkie pary rozróżniają sąsiadów, wolne odległości rzędu całego tekstu. W kodzie: <code>kat = pozycja · 100^(−para / 8)</code>. To zwykłe liczby ze wzoru, nie wagi, więc obrót nie dodaje modelowi ani jednej liczby do nauczenia.</p>

    <h2>Liczy się tylko odległość</h2>
    <p>Token ${chip(d.wiersze[i])} (miejsce ${poz}) patrzy w tej głowie najmocniej na ${chip(ids[j])} (miejsce ${j}). Przesuń oba o tyle samo, jakby przed nimi stał dłuższy tekst:</p>
    <label for="obr-s">Przesunięcie: <b>${s}</b> tokenów, miejsca ${poz + s} i ${j + s}</label>
    <input type="range" id="obr-s" min="0" max="40" step="1" value="${s}">
    <div class="liczby"><div><b>${fx(razem, 3)}</b><span>q · k po przesunięciu obu</span></div><div><b>${fx(teraz, 3)}</b><span>q · k bez przesunięcia</span></div><div><b>${fx(bez, 3)}</b><span>q · k, gdyby obrotu nie było</span></div></div>
    <p>Dwie pierwsze liczby są zawsze równe: oba wektory obróciły się o tyle samo, więc kąt między nimi został. Dlatego wzorzec, którego model nauczył się na początku tekstu, działa też dalej.</p>

    <h2>Co się stanie, gdy obrót wyłączyć</h2>
    <p>Te same wagi, ten sam tekst z paska u góry, tylko wszystkie kąty równe zero:</p>
    <div class="dwie"><div><h3>Z obrotem</h3>${lista(top(cale))}</div><div><h3>Bez obrotu</h3>${lista(top(bezObrotu(() => forward(ids, null, 0))))}</div></div>
    <p class="mala">Model uczył się z obrotem, więc bez niego dostaje dane, jakich nigdy nie widział. To pokazuje, że z niego korzysta, a nie jak dobry byłby model uczony bez niego.</p>

    <h2>A tabela pozycji?</h2>
    <p>GPT-2 i GPT-3 robiły to inaczej: miały drugą tabelę, z wyuczonym wektorem dla każdego miejsca, i dodawały go do embeddingu. Taka tabela ma stałą liczbę wierszy, więc model nie przyjmie dłuższego tekstu, a miejsca 5 i 6 są dla niego dwoma niezwiązanymi wektorami. Obrót nie ma tych wad. MiniGPT i tak trzyma się okna ${BLOK} tokenów, bo tylko na takich się uczył i tyle miejsc ma jego pamięć KV.</p>
    <section><h2>Obrót w trzech trybach</h2>
    ${trzyTryby({
      tr: '<p>Miejsca 0 do 63 w każdym oknie. Obrót nie ma wag, ale gradient przez niego przechodzi do <code>Wq</code> i <code>Wk</code>.</p>',
      pf: `<p>Miejsca 0 do ${KROKI[0].wej.length - 1}. Do pamięci KV trafiają klucze już obrócone.</p>`,
      dc: '<p>Jeden token, ale jego miejsce nie jest 0, tylko <code>start_pos</code>: tyle, ile tokenów jest już w pamięci. Starych kluczy nie obracamy drugi raz, bo ich miejsce się nie zmieniło.</p>',
    }, d.tryb)}
    ${nizej(['atencja', 'kv-cache', 'wektory'])}</section>`;
  },
  po(el) {
    const r = el.querySelector('#obr-s');
    r.oninput = () => { S.obrS = +r.value; odswiez(); };
  },
});


// =====================================================================================
// MLP
// =====================================================================================
// strona MLP jest w mlp.js

// =====================================================================================
// WYJŚCIE: LOGITY
// =====================================================================================
strona({
  id: 'wyjscie', t: 'Logity i wybór tokenu', g: 'model', rodzic: 'start',
  r() {
    const d = dane(), R = d.R, i = d.wybr, lg = Array.from(wiersz(R.lm_head, i)), T_ = S.tempWy;
    const pr = softmax(lg, Math.max(T_, 0.01)), top = topk(pr, 12), topL = topk(lg, 12);
    const cel = d.cel ? d.cel[i] : null, tr = SLAD.trening;
    let blokTr = '';
    if (d.tryb === 'trening') {
      const gl = zJson(tr.grad_logity), g = Array.from(wiersz(gl, i)), Tn = tr.x.length;
      const gtop = Array.from(g, (v, j) => [j, v]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 8);
      blokTr = `<section><h2>Strata: jak bardzo model się pomylił</h2>
      <p>Poprawny następny token to <span class="chip cel">${esc(tt(cel))}</span>. Model dał mu prawdopodobieństwo <b>${proc(tr.p_cel[i])}</b>, więc strata na tej pozycji to −ln(${fx(tr.p_cel[i], 3)}) = <b>${fx(tr.strata_poz[i], 3)}</b>.
      Strata całego przykładu to średnia z ${Tn} pozycji: <b>${fx(tr.strata, 3)}</b> (liczona przez <code>F.cross_entropy</code>).</p>
      <h3>Prawdopodobieństwo poprawnego tokenu na każdej pozycji</h3>
      ${slupki(tr.x.map((id, j) => ({ eh: `<span class="chip${j === i ? ' zazn' : ''}">${esc(tt(id))}</span>→<span class="chip cel">${esc(tt(tr.y[j]))}</span>`, v: tr.p_cel[j], t: `${proc(tr.p_cel[j])}, strata ${fx(tr.strata_poz[j], 2)}`, attr: ` data-poz="${j}" role="button"` })), { max: 1 })}
      <p class="mala">Niskie słupki to miejsca, których nie da się przewidzieć: imię na początku historii, zwierzę, miejsce. Wysokie to gramatyka i kopiowanie, np. miejsce w odpowiedzi na pytanie.</p>
      <h3>Gradient straty po logitach dla tej pozycji (z PyTorcha)</h3>
      <p>Dla softmaksu ze stratą entropii krzyżowej pochodna jest prosta: <b>p − 1</b> dla poprawnego tokenu i <b>p</b> dla każdego innego, podzielone przez liczbę pozycji (${Tn}). Ujemny gradient podnosi logit, dodatni obniża.</p>
      ${slupki(gtop.map(([j, v]) => ({ eh: `<span class="chip${j === cel ? ' cel' : ''}">${esc(tt(j))}</span>`, v, t: fx(v * Tn, 3) + ' / ' + Tn })))}
      ${nizej(['strata', 'backprop'])}</section>`;
    }
    return `
    ${pasek()}
    <h1>Logity: ${V} liczb, po jednej na każdy token</h1>
    <p class="lead">Na końcu wektor tokenu przechodzi przez ostatni RMSNorm i warstwę <code>lm_head</code>. Logit tokenu v to iloczyn skalarny wektora z wierszem v tej macierzy:
    im bardziej wektor pasuje do wiersza tokenu, tym większy logit. Softmax zamienia logity na prawdopodobieństwa.</p>
    ${intuicja(`Jak głosowanie: każdy ze ${V} kandydatów dostaje punkty (logity), softmax zamienia punkty na procenty, a potem wybieramy zwycięzcę albo losujemy według procentów.`)}
    <div class="paski">
      <div><span>wektor po norm_f, ${C}</span>${mapa(wektor(R, 'norm_f', i), { kom: 18 })}</div>
      <div><span>logity, ${V}</span>${mapa(ten([1, V], Float32Array.from(lg)), { kom: 6, opis: (r, c, v) => `<span class="chip">${esc(tt(c))}</span> logit <b>${fx(v)}</b>` })}</div>
    </div>
    <div class="dwie">
      <div><h3>Największe logity</h3>${slupki(topL.map(([j, v]) => ({ eh: `<span class="chip${j === cel ? ' cel' : ''}">${esc(tt(j))}</span>`, v, t: fx(v) })))}</div>
      <div><h3>Prawdopodobieństwa po softmaksie</h3>
        <label for="temp-wy">Temperatura: <b>${fx(T_, 2)}</b></label>
        <input type="range" id="temp-wy" min="0.05" max="2" step="0.05" value="${T_}">
        ${slupki(top.map(([j, v]) => ({ eh: `<span class="chip${j === cel ? ' cel' : ''}">${esc(tt(j))}</span>`, v, t: proc(v) })), { max: 1 })}
        <p class="mala">Softmax: p = exp(logit / temperatura) / suma. Temperatura poniżej 1 wyostrza rozkład (model pewniejszy), powyżej 1 spłaszcza (więcej losowości). Temperatura 0 to zawsze najlepszy token.</p>
        <p><button id="losuj">Losuj token z tego rozkładu</button> <output id="los"></output></p>
      </div>
    </div>
    ${d.tryb === 'prefill' ? `<section><h2>W prefill logity są dla każdej pozycji, ale potrzebna jest tylko ostatnia</h2>
      <p>Model liczy ${ksz([['T', d.T], ['V', V]])} logitów. Do wyboru następnego tokenu używamy ostatniego wiersza. W produkcji liczy się tylko ten wiersz, bo reszta to strata czasu; tu zostawiamy wszystkie, żeby było widać, co model myśli na każdej pozycji.</p>
      <div class="scroll">${mapa(R.lm_head, { w: etW(d), kom: 5, zw: d.T - 1 })}</div></section>` : ''}
    ${blokTr}
    <section><h2>Logity w trzech trybach</h2>
    ${trzyTryby({
      tr: `<p>${ksz([['B', 32], ['T', 64], ['V', V]])}: 2048 rozkładów naraz, każdy porównany z poprawnym tokenem. Nikt niczego nie losuje.</p>`,
      pf: `<p>${ksz([['B', 1], ['T', KROKI[0].wej.length], ['V', V]])}, używamy ostatniego wiersza <code>logits[0, -1]</code>. Z niego <code>sample()</code> wybiera pierwszy nowy token.</p>`,
      dc: `<p>${ksz([['B', 1], ['T', 1], ['V', V]])}: jeden rozkład. Wybrany token wraca na wejście w następnym kroku. To jest pętla autoregresji.</p>`,
    }, d.tryb)}
    ${nizej(['softmax', 'strata', 'matmul'])}</section>`;
  },
  po(el) {
    const r = el.querySelector('#temp-wy');
    r.oninput = () => { S.tempWy = +r.value; odswiez(true); };
    el.querySelector('#losuj').onclick = () => {
      const d = dane(), pr = softmax(wiersz(d.R.lm_head, d.wybr), Math.max(S.tempWy, 0.01));
      let x = Math.random(), j = 0;
      while (j < pr.length - 1 && (x -= pr[j]) > 0) j++;
      el.querySelector('#los').innerHTML = `wylosowany: <span class="chip zazn">${esc(tt(j))}</span> (${proc(pr[j])})`;
    };
  },
});

// =====================================================================================
// TRENING
// =====================================================================================
strona({
  id: 'trening', t: 'Trening', g: 'proces', tryb: 'trening',
  r() {
    const h = SLAD.historia, tr = SLAD.trening, Tn = tr.x.length;
    const strata = h.historia.map(([k, s]) => [k, s]);
    const val = h.ewaluacje.map(e => [e.krok, e.val]);
    const lr = h.historia.map(([k, , l]) => [k, l * 1000]);
    const normy = Object.entries(tr.grad_norma).sort((a, b) => b[1] - a[1]);
    return `
    <h1>Trening: model zgaduje, mylimy się, poprawiamy wagi</h1>
    <p class="lead">Na początku wagi są losowe i model zgaduje na ślepo: strata ≈ ln(${V}) = ${fx(Math.log(V), 2)}.
    Trening to ${tysiace(h.kroki)} razy powtórzona pętla: pokaż kawałek tekstu, policz, jak bardzo model się pomylił, policz gradient, przesuń wagi.</p>
    ${intuicja('Jak nauka z kluczem odpowiedzi: model zgaduje następne słowo w każdym miejscu tekstu, sprawdzamy z prawdziwym tekstem i każdą z 30 880 gałek przekręcamy odrobinę w stronę, która zmniejszyłaby błąd.')}
    <div class="liczby">
      <div><b>${fx(h.ewaluacje[0].val, 2)} → ${fx(h.koniec.val, 2)}</b><span>strata na początku i na końcu</span></div>
      <div><b>${tysiace(h.kroki)}</b><span>kroków po ${h.batch} × ${BLOK} tokenów</span></div>
      <div><b>${Math.round(h.czas_s)} s</b><span>na ${esc(h.urzadzenie.toUpperCase())}</span></div>
      <div><b>${tysiace(SLAD.parametry)}</b><span>wag do nauczenia</span></div>
    </div>
    <h2>Krzywa straty</h2>
    ${wykres([{ p: strata, kl: 'l-tr', opis: 'trening' }, { p: val, kl: 'l-val', krop: true, opis: '' }], { h: 260, ymin: 0, ymax: 5.4, linie: [{ y: Math.log(V), opis: `ln ${V}: zgadywanie na ślepo` }] })}
    <p class="mala">Linia: strata na losowej porcji treningowej co 10 kroków. Kropki: strata na tekście, którego model nie widział (10% korpusu). Na końcu ${fx(h.koniec.train, 3)} na tekście z nauki i ${fx(h.koniec.val, 3)} na nowym, prawie tyle samo, więc model nie wkuwa na pamięć, tylko uczy się reguł.</p>
    <h2>Co model dopisuje do promptu w trakcie nauki</h2>
    <p>Prompt: <i>${esc(h.prompt)}</i></p>
    <div class="probki">${h.probki.filter((_, j) => j < 6 || j === h.probki.length - 1).map(p => `<div><b>krok ${p.krok}</b><span>${esc(p.tekst.replace(/\n/g, ' ↵ '))}</span></div>`).join('')}</div>
    <h2>Jeden krok treningu, na prawdziwych liczbach</h2>
    <p>Przykład z korpusu: wejście <code>x</code> i cel <code>y</code>, czyli ten sam tekst przesunięty o jeden token. Każda pozycja to osobne zadanie „zgadnij następny”, więc to okno daje ${Tn} zadań, a batch 32 × 64 = 2048.</p>
    <div class="przesuniecie"><div><span>x</span>${chipy(tr.x)}</div><div><span>y</span>${chipy(tr.y, { kl: () => 'cel' })}</div></div>
    <ol class="petla">
      <li><h3>1. forward</h3><pre class="kod-wycinek">logits, loss = model(x, y)</pre>
        <p>Model liczy logity ${ksz([['B', 32], ['T', 64], ['V', V]])} i jedną liczbę: średnią stratę. Dla przykładu wyżej strata = <b>${fx(tr.strata, 3)}</b>. ${nizej(['wyjscie', 'strata'], 'Szczegóły')}</p></li>
      <li><h3>2. zero_grad</h3><pre class="kod-wycinek">opt.zero_grad(set_to_none=True)</pre>
        <p>PyTorch <b>dodaje</b> gradienty do <code>.grad</code>, nie nadpisuje. Bez czyszczenia sumowałyby się z poprzednimi krokami.</p></li>
      <li><h3>3. backward</h3><pre class="kod-wycinek">loss.backward()</pre>
        <p>Autograd przechodzi graf obliczeń od straty wstecz i dla każdej wagi liczy, jak zmiana tej wagi zmieniłaby stratę. Wynik ląduje w <code>p.grad</code>, tego samego kształtu co waga. Długość gradientu dla każdej macierzy:</p>
        ${slupki(normy.map(([n, v]) => ({ e: n.replace('.weight', ''), v, t: fx(v, 4) })))}
        ${nizej(['backprop', 'gradient'], 'Jak to działa')}</li>
      <li><h3>4. step</h3><pre class="kod-wycinek">opt.step()</pre>
        <p>AdamW przesuwa każdą wagę o mały krok przeciwnie do gradientu, z uwzględnieniem historii poprzednich kroków. Krok uczenia (lr) rośnie przez 100 kroków, potem łagodnie maleje:</p>
        ${wykres([{ p: lr, kl: 'l-lr' }], { h: 140, ymin: 0, fx: x => Math.round(x), extra: () => '' })}
        <p class="mala">Oś pionowa: lr × 1000. ${nizej(['adam'], 'Optymalizator')}</p></li>
    </ol>
    <section><h2>Trening a inferencja</h2>
    <p>W treningu nie ma pamięci KV ani losowania. Cały tekst jest znany od razu, więc model zgaduje wszystkie pozycje równolegle, a maska w atencji pilnuje, żeby nie podglądał przyszłości.
    Przełącz tryb na górze na <b>Trening</b>, żeby zobaczyć ten przykład na każdej stronie modelu.</p>
    ${nizej(['wyjscie', 'atencja', 'embedding'], 'Ten przykład w')}</section>`;
  },
});

// =====================================================================================
// PREFILL
// =====================================================================================
strona({
  id: 'prefill', t: 'Prefill', g: 'proces', tryb: 'prefill',
  r() {
    const d = dane('prefill'), R = d.R, T = d.T;
    const pr = softmax(wiersz(R.lm_head, T - 1)), top = topk(pr, 5);
    const pary = [];
    for (let l = 0; l < NL; l++) for (let h = 0; h < NH; h++) pary.push([l, h]);
    const kv = pary.map(([l, h]) => `<div><h4>blok ${l}, głowa ${h}</h4><div class="kv2"><div><span>K</span>${mapa(plaster(R[`blocks.${l}.attn.k`], h), { kom: 6 })}</div><div><span>V</span>${mapa(plaster(R[`blocks.${l}.attn.v`], h), { kom: 6 })}</div></div></div>`).join('');
    const liczb = 2 * NL * C * T;
    return `
    ${pasek()}
    <h1>Prefill: cały prompt w jednym przejściu</h1>
    <p class="lead">Zanim model napisze pierwszy nowy token, musi „przeczytać” prompt. Robi to raz, ${odm(T, 'token', 'tokeny', 'tokenów')} równolegle, macierz ${ksz([['B', 1], ['T', T], ['C', C]])}.
    Po drodze każda warstwa atencji zapisuje K i V każdego tokenu w pamięci. Na końcu liczy się tylko logit ostatniej pozycji.</p>
    ${intuicja('Jak przeczytanie całego pytania przed odpowiedzią, z notatkami na marginesie. Czyta się szybko, bo wszystkie słowa naraz; notatki (pamięć KV) przydadzą się przy pisaniu.')}
    <div class="liczby">
      <div><b>${T}</b><span>tokenów w jednym przejściu</span></div>
      <div><b>${tysiace(liczb)}</b><span>liczb w pamięci KV po prefill</span></div>
      <div><b>${esc(tt(top[0][0]))}</b><span>pierwszy nowy token (${proc(top[0][1])})</span></div>
    </div>
    <h2>Atencja wszystkich głów: macierze ${T} × ${T}</h2>
    <p>Jak w treningu: każdy token patrzy na siebie i poprzednie. Najedź na komórkę; wiersz to pytający token, kolumna to klucz.</p>
    <div class="glowy">${pary.map(([l, h]) => `<div><h4>blok ${l}, głowa ${h}</h4>${mapa(zMaska(plaster(R[`blocks.${l}.attn.weights`], h), d), { w: etW(d), typ: 'seq', max: 1, kom: 8, opis: opisWagi(d) })}</div>`).join('')}</div>
    <h2>Pamięć KV po prefill</h2>
    <p>Dla każdego bloku i głowy: K i V każdego tokenu, ${T} wierszy po ${HD} liczb. Te wiersze się już nie zmienią, bo token nie widzi tego, co przyjdzie po nim.</p>
    <div class="kv">${kv}</div>
    <h2>Logity: używamy tylko ostatniego wiersza</h2>
    <div class="scroll">${mapa(R.lm_head, { w: etW(d), kom: 5, zw: T - 1 })}</div>
    ${slupki(top.map(([j, p]) => ({ eh: `<span class="chip">${esc(tt(j))}</span>`, v: p, t: proc(p) })), { max: 1 })}
    <section><h2>Koszt prefill</h2>
    <p>Prefill to mnożenie macierzy przez macierze: GPU liczy wiele tokenów naraz i jest dobrze wykorzystane. Czas prefill to głównie czas do pierwszego tokenu (TTFT, time to first token), który widzisz, czekając na początek odpowiedzi czatu.
    Dla MiniGPT to około ${tysiace(2 * SLAD.parametry * T)} mnożeń i dodawań; GPT-3 przy prompcie 1000 tokenów potrzebuje około 350 bilionów.</p>
    ${trzyTryby({
      tr: '<p>Ta sama funkcja forward, ale z celem (<code>targets</code>), stratą i backward. Bez pamięci KV.</p>',
      pf: `<p>Forward z pustą pamięcią i <code>start_pos=0</code>. Wynik: pamięć z ${T} wierszami i logity następnego tokenu.</p>`,
      dc: '<p>Następne przejścia mają po jednym tokenie i korzystają z pamięci, którą zostawił prefill.</p>',
    }, 'prefill')}
    ${nizej(['decode', 'kv-cache', 'atencja'])}</section>`;
  },
});

// =====================================================================================
// DECODE
// =====================================================================================
let GRA = null;
strona({
  id: 'decode', t: 'Decode', g: 'proces', tryb: 'decode',
  r() {
    const d = dane('decode'), R = d.R, k = d.krok, nP = KROKI[0].wej.length;
    const wiersze = [], et = [];
    for (let l = 0; l < NL; l++) for (let h = 0; h < NH; h++) {
      wiersze.push(wiersz(plaster(R[`blocks.${l}.attn.weights`], h), 0)); et.push(`blok ${l} głowa ${h}`);
    }
    const A = ten([wiersze.length, d.Tk]);
    wiersze.forEach((w, j) => A.d.set(w, j * d.Tk));
    const pr = softmax(k.logity), top = topk(pr, 6), l = S.warstwa;
    const kosztZ = KROKI.map((x, j) => [j, x.wej.length]);
    return `
    ${pasek()}
    <h1>Decode: jeden token na krok</h1>
    <p class="lead">Po prefill model pisze token po tokenie. W każdym kroku na wejściu jest <b>tylko</b> ostatnio wybrany token. Jego K i V dopisujemy do pamięci,
    a jego Q porównujemy ze wszystkimi kluczami w pamięci. Wynik to logity następnego tokenu. Strzałki ◀ ▶ albo klawisze ← → zmieniają krok.</p>
    ${intuicja('Jak pisanie odpowiedzi słowo po słowie: przed każdym słowem zaglądasz do notatek z czytania (pamięć KV), zamiast czytać całe pytanie od nowa. Każde napisane słowo też trafia do notatek.')}
    <div class="liczby">
      <div><b>${esc(tt(k.wej[0]))}</b><span>token na wejściu</span></div>
      <div><b>${k.start}</b><span>jego pozycja (start_pos)</span></div>
      <div><b>${d.Tk}</b><span>wierszy w pamięci KV</span></div>
      <div><b>${esc(tt(k.wybrany))}</b><span>wybrany następny token (${proc(pr[k.wybrany])})</span></div>
    </div>
    <h2>Na co patrzy nowy token</h2>
    <p>Jeden wiersz wag na każdą głowę: ${odm(d.Tk, 'klucz', 'klucze', 'kluczy')}, wszystkie z przeszłości, więc bez maski.</p>
    <div class="scroll">${mapa(A, { w: et, k: etK(d), typ: 'seq', max: 1, kom: 18, wys: 22, zk: d.Tk - 1 })}</div>
    <h2>Pamięć KV w tym kroku</h2>
    <div class="przelaczniki"><span>Blok:</span>${[0, 1].map(x => `<button class="mini${x === l ? ' akt' : ''}" data-warstwa="${x}">${x}</button>`).join('')}</div>
    <p>Wiersze 0..${nP - 1} zapisał prefill, kolejne poprzednie kroki decode. Zaznaczony wiersz został dopisany teraz. Nic z tego nie liczy się od nowa.</p>
    <div class="kv">${[0, 1].map(h => `<div><h4>blok ${l}, głowa ${h}</h4><div class="kv2"><div><span>K</span>${mapa(plaster(R[`blocks.${l}.attn.k`], h), { w: etK(d), kom: 7, zw: d.Tk - 1 })}</div><div><span>V</span>${mapa(plaster(R[`blocks.${l}.attn.v`], h), { kom: 7, wys: 15, zw: d.Tk - 1 })}</div></div></div>`).join('')}</div>
    <h2>Wybór następnego tokenu</h2>
    ${slupki(top.map(([j, p]) => ({ eh: `<span class="chip${j === k.wybrany ? ' zazn' : ''}">${esc(tt(j))}</span>`, v: p, t: proc(p) })), { max: 1 })}
    <div class="przelaczniki">
      <label for="temp-gen">Temperatura generacji: <b>${fx(S.temp, 2)}</b></label>
      <input type="range" id="temp-gen" min="0" max="1.5" step="0.1" value="${S.temp}">
      <label for="seed">ziarno losowania</label><input id="seed" type="number" min="1" max="999" value="${S.seed}">
    </div>
    <p class="mala">Temperatura 0 to zawsze najlepszy token (tak liczy też PyTorch w śladzie). Wyższa temperatura i inne ziarno dają inny tekst z tego samego modelu.</p>
    <h2>Ile tokenów przechodzi przez model w każdym przejściu</h2>
    ${slupki(kosztZ.map(([j, n]) => ({ e: j === 0 ? 'prefill' : 'decode ' + j, v: n, t: n + (n === 1 ? ' token' : ' tokenów'), kl: j === S.krok ? 'teraz' : '' })))}
    <section><h2>Koszt decode</h2>
    <p>Każdy krok to mnożenie macierzy przez wektor: dla jednego tokenu trzeba przeczytać z pamięci wszystkie wagi i całą pamięć KV. W dużych modelach to ograniczenie przepustowości pamięci, nie mocy liczenia;
    dlatego serwery łączą wiele rozmów w jeden batch, a szybkość podaje się w tokenach na sekundę. Gdy pamięć się zapełni (${BLOK} miejsca), <code>generate()</code> przesuwa okno i robi prefill od nowa dla ostatnich ${BLOK / 2} tokenów.</p>
    ${trzyTryby({
      tr: '<p>W treningu nie ma pętli decode. Model nigdy nie widzi własnych wyników, zawsze prawdziwy tekst (teacher forcing).</p>',
      pf: '<p>Prefill zostawia pamięć i logity, z których powstaje pierwszy nowy token. Decode zaczyna od niego.</p>',
      dc: `<p>Wejście ${ksz([['B', 1], ['T', 1]])}, pamięć rośnie o 1 wiersz na krok, wyjście ${ksz([['B', 1], ['T', 1], ['V', V]])}.</p>`,
    }, 'decode')}
    ${nizej(['kv-cache', 'atencja', 'wyjscie'])}</section>`;
  },
  po(el) {
    const t = el.querySelector('#temp-gen'), s = el.querySelector('#seed');
    t.onchange = () => { S.temp = +t.value; przelicz(); odswiez(); };
    t.oninput = () => { t.previousElementSibling.querySelector('b').textContent = fx(+t.value, 2); };
    s.onchange = () => { S.seed = zakres(+s.value || 1, 1, 999); przelicz(); odswiez(); };
  },
});

// =====================================================================================
// KV CACHE
// =====================================================================================
strona({
  id: 'kv-cache', t: 'KV cache', g: 'proces', rodzic: 'decode',
  r() {
    const T = KROKI[0].wej.length, n = KROKI.length;
    const zC = [], bC = [];
    let sz = 0, sb = 0;
    for (let j = 0; j < n; j++) { sz += j === 0 ? T : 1; sb += T + j; zC.push([j, sz]); bC.push([j, sb]); }
    // sprawdzenie: generacja bez pamięci daje te same logity
    let maks = 0;
    KROKI.forEach(k => {
      const R = forward(k.kontekst, null, 0), lg = wiersz(R.lm_head, k.kontekst.length - 1);
      k.logity.forEach((v, j) => { maks = Math.max(maks, Math.abs(v - lg[j])); });
    });
    const mT = S.kvT || 1000;
    const mini = 2 * NL * C * BLOK * 4, gpt3 = 2 * 96 * 12288 * mT * 2;
    return `
    <h1>KV cache: pamięć, która oszczędza liczenie</h1>
    <p class="lead">W atencji nowy token potrzebuje K i V wszystkich poprzednich. One się nie zmieniają, bo poprzednie tokeny nie widzą przyszłości.
    Bez pamięci model w każdym kroku liczyłby cały tekst od początku; z pamięcią liczy tylko nowy token.</p>
    <h2>Ile pozycji trzeba przeliczyć (łącznie, po kolejnych krokach)</h2>
    ${wykres([{ p: bC, kl: 'l-tr', krop: true, opis: 'bez pamięci' }, { p: zC, kl: 'l-dc', krop: true, opis: 'z pamięcią KV' }], { h: 240, ymin: 0, fx: x => Math.round(x) })}
    <p>Dla bieżącego promptu (${T} tokenów) i ${n} przejść trzeba policzyć pozycji: <b>${tysiace(sz)}</b> z pamięcią, <b>${tysiace(sb)}</b> bez. Koszt bez pamięci rośnie z kwadratem długości tekstu, z pamięcią liniowo.</p>
    <p class="zgodnosc">Sprawdzenie na żywo: generacja bez pamięci daje te same logity, największa różnica ${fx(maks, 6)}. W PyTorchu sprawdza to <code>python generate.py --porownaj</code>.</p>
    <h2>Ile to zajmuje</h2>
    <div class="wzor">pamięć = 2 (K i V) × bloki × C × tokeny × bajty na liczbę</div>
    <div class="liczby">
      <div><b>${tysiace(mini / 1024)} KB</b><span>MiniGPT, pełny kontekst ${BLOK} tokenów, float32</span></div>
      <div><b>${fx(gpt3 / 1e9, 1)} GB</b><span>GPT-3 175B, ${tysiace(mT)} tokenów, 16 bitów, jedna rozmowa</span></div>
    </div>
    <label for="kv-t">Długość tekstu dla GPT-3: <b>${tysiace(mT)}</b> tokenów</label>
    <input type="range" id="kv-t" min="100" max="2048" step="1" value="${mT}">
    <p>Dlatego prawdziwe systemy oszczędzają pamięć KV: dzielą ją na strony jak pamięć wirtualna (vLLM, PagedAttention), używają mniej głów dla K i V niż dla Q (GQA, MQA), kwantyzują ją albo zapominają stare tokeny (okno przesuwne).</p>
    <h2>Kod pamięci w MiniGPT</h2>
    <pre class="kod-wycinek">class KVCache:
    def update(self, k, v):
        t = k.size(2)
        self.k[:, :, self.len:self.len + t] = k     # dopisz nowe wiersze
        self.v[:, :, self.len:self.len + t] = v
        self.len += t
        return self.k[:, :, :self.len], self.v[:, :, :self.len]   # cała historia</pre>
    <p>Prefill wywołuje <code>update</code> raz z T wierszami, każdy krok decode z jednym. Pamięć jest zaalokowana od razu na ${BLOK} miejsca, jak w prawdziwych silnikach.</p>
    ${nizej(['decode', 'prefill', 'atencja', 'kod'])}`;
  },
  po(el) {
    const r = el.querySelector('#kv-t');
    r.onchange = () => { S.kvT = +r.value; odswiez(true); };
    r.oninput = () => { r.previousElementSibling.querySelector('b').textContent = tysiace(+r.value); };
  },
});

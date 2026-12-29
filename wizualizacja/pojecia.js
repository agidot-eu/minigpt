// pojecia.js - słowniczek: pierwsze wystąpienie pojęcia na stronie dostaje podpowiedź (najechanie, kliknięcie albo Enter).
'use strict';

// w: wzorzec (odmiana po polsku), t: hasło, o: wyjaśnienie, s: strona z szczegółami
const POJECIA = [
  { w: 'LLM', t: 'LLM', o: 'Large Language Model, duży model językowy: sieć neuronowa, która dla tekstu liczy prawdopodobieństwo następnego tokenu. ChatGPT, Claude i Gemini to LLM. MiniGPT działa tak samo, tylko jest milion razy mniejszy.', s: 'start' },
  { w: 'GPT(?:-\\d(?:[.,]\\d)?)?', t: 'GPT', o: 'Generative Pretrained Transformer: rodzina modeli OpenAI. GPT-2 (2019) miał 1,5 mld wag, GPT-3 (2020) 175 mld. MiniGPT ma tę samą zasadę działania, tylko jest maleńki, a kilka części wziął z nowszych modeli.', s: 'start' },
  { w: 'transformer\\p{L}*', t: 'Transformer', o: 'Budowa sieci z 2017 r. oparta na atencji. GPT to stos bloków transformera: w każdym atencja i MLP.', s: 'blok' },
  { w: 'prompt(?:u|em|cie|y|ów)?', t: 'Prompt', o: 'Tekst, który model ma dokończyć. W czacie to Twoja wiadomość razem z instrukcjami i wcześniejszą rozmową.', s: 'prefill' },
  { w: 'BPE', t: 'BPE', o: 'Byte Pair Encoding: sposób budowania słownika tokenów przez sklejanie najczęstszych par sąsiednich znaków. Używa go GPT.', s: 'tokenizer' },
  { w: 'słownik(?:a|u|iem|ie|i|ów)?', t: 'Słownik', o: 'W LLM: wszystkie tokeny, które zna model (160 w MiniGPT, około 100 tys. w GPT-3.5). W Pythonie: dict, czyli mapa klucz → wartość.', s: 'tokenizer' },
  { w: 'reguł\\p{L}* łańcuchow\\p{L}*', t: 'Reguła łańcuchowa', o: 'Pochodna złożenia funkcji to iloczyn pochodnych kolejnych kroków: jeśli L zależy od y, a y od w, to dL/dw = dL/dy · dy/dw. Na niej opiera się backward.', s: 'backprop' },
  { w: 'graf\\p{L}* obliczeń', t: 'Graf obliczeń', o: 'Zapis, która operacja wzięła które wyniki. PyTorch buduje go w trakcie forward, a backward przechodzi go od końca.', s: 'backprop' },
  { w: 'pochodn\\p{L}*', t: 'Pochodna', o: 'Jak szybko zmienia się wynik funkcji, gdy minimalnie zmienimy jej argument; nachylenie wykresu w danym punkcie.', s: 'gradient' },
  { w: 'wymiar(?:y|ów|em|ze|ach|ami|u)?', t: 'Wymiar', o: 'Jedna oś tensora: [B, T, C] ma 3 wymiary. Mówi się też „wektor 32-wymiarowy”, czyli 32 liczby.', s: 'tensor' },
  { w: 'projekcj\\p{L}*', t: 'Projekcja', o: 'Mnożenie wektora przez macierz, które daje nowy wektor (często innej długości). Inna nazwa warstwy liniowej.', s: 'matmul' },
  { w: 'nieliniow\\p{L}*', t: 'Nieliniowość', o: 'Funkcja, która nie jest zwykłym mnożeniem i dodawaniem, np. SiLU. Bez niej kolejne warstwy zlewają się w jedną.', s: 'aktywacja' },
  { w: 'pre-norm', t: 'Pre-norm', o: 'Normalizacja przed atencją i MLP, a nie po dodaniu ich wyniku. Głębokie modele uczą się wtedy stabilniej.', s: 'rmsnorm' },
  { w: 'TTFT', t: 'TTFT', o: 'Time to first token: czas od wysłania promptu do pierwszego tokenu odpowiedzi. Zależy głównie od prefill.', s: 'prefill' },
  { w: 'GQA|MQA', t: 'GQA i MQA', o: 'Grouped-Query i Multi-Query Attention: kilka głów Q korzysta z tych samych K i V, więc pamięć KV jest kilka razy mniejsza.', s: 'kv-cache' },
  { w: 'PagedAttention', t: 'PagedAttention', o: 'Pomysł z vLLM: pamięć KV w małych stronach, jak pamięć wirtualna w systemie operacyjnym, żeby nie marnować miejsca przy wielu rozmowach naraz.', s: 'kv-cache' },
  { w: 'kwantyz\\p{L}*', t: 'Kwantyzacja', o: 'Zapis liczb mniejszą liczbą bitów (np. 8 albo 4 zamiast 16), kosztem dokładności. Mniej pamięci, szybsze czytanie.', s: 'kv-cache' },
  { w: 'okn\\p{L}* przesuwn\\p{L}*', t: 'Okno przesuwne', o: 'Model pamięta tylko ostatnie N tokenów; starsze wypadają z pamięci.', s: 'kv-cache' },
  { w: 'przepustowo\\p{L}* pamięci', t: 'Przepustowość pamięci', o: 'Ile bajtów na sekundę karta czyta z pamięci. W decode to ona, a nie liczba mnożeń, ogranicza szybkość.', s: 'decode' },
  { w: 'jądr\\p{L}*', t: 'Jądro GPU (kernel)', o: 'Program wykonywany na karcie graficznej dla jednej operacji, np. mnożenia macierzy.', s: 'atencja' },
  { w: 'dystrybuant\\p{L}*', t: 'Dystrybuanta rozkładu normalnego', o: 'Φ(x): prawdopodobieństwo, że liczba losowana z „dzwonu” rozkładu normalnego jest mniejsza niż x. Rośnie łagodnie od 0 do 1.', s: 'aktywacja' },
  { w: 'pęd\\p{L}*', t: 'Pęd (momentum)', o: 'Krok liczony ze średniej z ostatnich gradientów, a nie tylko z bieżącego. Wygładza drogę jak kula tocząca się z górki.', s: 'adam' },
  { w: 'rozgrzewk\\p{L}*', t: 'Rozgrzewka (warmup)', o: 'Przez pierwsze kroki treningu krok uczenia rośnie od zera, żeby losowe wagi nie dostały od razu dużych zmian.', s: 'trening' },
  { w: 'przeuczeni\\p{L}*|wkuwa\\p{L}*', t: 'Przeuczenie (overfitting)', o: 'Model zapamiętuje dane treningowe zamiast uczyć się reguł. Widać to, gdy strata na nowym tekście (val) przestaje spadać, a na treningowym dalej spada.', s: 'trening' },
  { w: 'tokenizer(?:a|em|ze|y|ów)?', t: 'Tokenizer', o: 'Program, który tnie tekst na tokeny i zamienia je na numery (id). Działa przed modelem i po nim; sam nie jest siecią neuronową.', s: 'tokenizer' },
  { w: 'token(?:y|ów|u|em|ach|ami|om|a)?', t: 'Token', o: 'Kawałek tekstu, który model traktuje jako jedną jednostkę: znak, kilka liter albo całe słowo. Model widzi tylko numer tokenu (id), np. „·jest” to 51.', s: 'tokenizer' },
  { w: 'pamię(?:ć|ci) KV|KV cache', t: 'Pamięć KV (KV cache)', o: 'Zapamiętane klucze (K) i wartości (V) wszystkich wcześniejszych tokenów. Dzięki niej przy każdym nowym tokenie model nie liczy całego tekstu od nowa.', s: 'kv-cache' },
  { w: 'prefill', t: 'Prefill', o: 'Pierwsza faza generacji: model „czyta” cały prompt w jednym przejściu i zapisuje pamięć KV. Kończy się pierwszym nowym tokenem.', s: 'prefill' },
  { w: 'decode', t: 'Decode', o: 'Druga faza generacji: model pisze odpowiedź po jednym tokenie, za każdym razem dostając na wejściu tylko ostatni token i korzystając z pamięci KV.', s: 'decode' },
  { w: 'inferencj\\p{L}*', t: 'Inferencja', o: 'Używanie wytrenowanego modelu (bez uczenia): prefill i decode. Wagi się nie zmieniają.', s: 'prefill' },
  { w: 'embedding(?:u|i|iem|ów)?', t: 'Embedding', o: 'Zamiana numeru tokenu na wektor liczb, przez pobranie wiersza z tabeli. Podobne tokeny dostają z czasem podobne wektory.', s: 'embedding' },
  { w: 'wektor(?:a|y|ów|em|ze|ach|ami|om)?', t: 'Wektor', o: 'Lista liczb. W MiniGPT każdy token jest w środku modelu wektorem 32 liczb, czyli punktem w przestrzeni o 32 wymiarach.', s: 'tensor' },
  { w: 'tensor(?:a|y|ów|em|ze|ach|ami|om)?', t: 'Tensor', o: 'Tablica liczb o dowolnej liczbie wymiarów, z kształtem, np. [1, 23, 32]. Podstawowy typ danych w PyTorchu.', s: 'tensor' },
  { w: 'macierz(?:y|ą|e|ami|ach|om)?', t: 'Macierz', o: 'Tablica liczb w dwóch wymiarach: wiersze i kolumny. Wagi warstw sieci to macierze.', s: 'matmul' },
  { w: 'iloczyn\\p{L}* skalarn\\p{L}*', t: 'Iloczyn skalarny', o: 'Dwa wektory tej samej długości mnożone parami i zsumowane. Duży wynik znaczy, że wektory „wskazują w podobnym kierunku”.', s: 'matmul' },
  { w: 'logit(?:y|ów|u|ami|ach|om)?', t: 'Logit', o: 'Surowa ocena tokenu, zanim stanie się prawdopodobieństwem: dowolna liczba, im większa, tym bardziej model chce tego tokenu. Model daje 160 logitów, po jednym na każdy token ze słownika.', s: 'wyjscie' },
  { w: 'softmaks(?:u|em|ie)?|softmax', t: 'Softmax', o: 'Funkcja, która zamienia dowolne liczby na prawdopodobieństwa: dodatnie i sumujące się do 1. Kolejność zostaje.', s: 'softmax' },
  { w: 'rozkład\\p{L}* prawdopodobieństwa', t: 'Rozkład prawdopodobieństwa', o: 'Lista prawdopodobieństw dla wszystkich możliwości, sumująca się do 1, np. „·na” 99%, „·w” 1%.', s: 'softmax' },
  { w: 'temperatur(?:a|y|ę|ą|ze)', t: 'Temperatura', o: 'Liczba, przez którą dzieli się logity przed softmaksem. Niska: model wybiera pewniej, wysoka: bardziej losowo. 0 to zawsze najlepszy token.', s: 'softmax' },
  { w: 'top-k', t: 'Top-k', o: 'Losowanie tylko spośród k najlepszych tokenów; reszta dostaje prawdopodobieństwo 0.', s: 'wyjscie' },
  { w: 'atencj(?:a|i|ę|ą)', t: 'Atencja (attention)', o: 'Mechanizm, w którym każdy token „pyta” wcześniejsze tokeny i bierze od nich informację, ważoną tym, jak bardzo pasują. Dzięki niej model widzi kontekst.', s: 'atencja' },
  { w: 'głow(?:a|y|ie|ę|ą|ami|ach|om)|głów', t: 'Głowa atencji', o: 'Jeden niezależny „kanał” atencji z własnymi Q, K, V. Dwie głowy mogą patrzeć na różne rzeczy naraz, np. jedna na poprzedni token, druga na miejsce z pytania.', s: 'atencja' },
  { w: 'zapytani(?:e|a|em|u)', t: 'Zapytanie (Q)', o: 'Wektor, którym token mówi, czego szuka. Porównuje się go z kluczami (K) innych tokenów.', s: 'atencja' },
  { w: 'klucz(?:e|y|a|om|ami|ach)?', t: 'Klucz (K)', o: 'Wektor, którym token mówi, co oferuje. Dopasowanie zapytania do klucza decyduje, ile tego tokenu wziąć.', s: 'atencja' },
  { w: 'maska(?: przyczynowa)?|mask(?:i|ę|ą)(?: przyczynow\\p{L}*)?', t: 'Maska przyczynowa', o: 'Zakrycie przyszłych tokenów w atencji (wartość −∞ przed softmaksem). Token na pozycji 5 widzi pozycje 0 do 5, nigdy 6.', s: 'atencja' },
  { w: 'MLP', t: 'MLP', o: 'Multi-Layer Perceptron: mała sieć neuronowa z dwóch warstw liniowych i funkcji aktywacji. W bloku przetwarza każdy token osobno.', s: 'mlp' },
  { w: 'neuron(?:y|ów|u|em|ami|ach|om)?', t: 'Neuron', o: 'Suma ważona wejść plus bias, przepuszczona przez funkcję aktywacji. Warstwa to wiele neuronów liczonych naraz jako mnożenie macierzy.', s: 'neuron' },
  { w: 'SiLU', t: 'SiLU', o: 'Funkcja aktywacji x / (1 + e⁻ˣ): dodatnie liczby przepuszcza, ujemne prawie zeruje, z gładkim przejściem. W MiniGPT otwiera i zamyka bramki w MLP.', s: 'aktywacja' },
  { w: 'SwiGLU', t: 'SwiGLU', o: 'MLP z bramką: silu(W1 x) · (W3 x), potem W2. Pierwsza część mówi, ile przepuścić, druga co. Używa go Llama i większość nowych modeli.', s: 'mlp' },
  { w: 'GELU', t: 'GELU', o: 'Funkcja aktywacji bardzo podobna do SiLU. Używana w GPT-2 i GPT-3.', s: 'aktywacja' },
  { w: 'RMSNorm', t: 'RMSNorm', o: 'Dzieli wektor przez pierwiastek ze średniej kwadratów jego liczb, potem mnoży przez wyuczone wagi g. Pilnuje, żeby liczby w modelu nie rosły ani nie malały bez końca.', s: 'rmsnorm' },
  { w: 'LayerNorm', t: 'LayerNorm', o: 'Starsza normalizacja, z GPT-2 i GPT-3: odejmuje średnią, dzieli przez odchylenie, potem wyuczone skalowanie i przesunięcie.', s: 'rmsnorm' },
  { w: 'RoPE', t: 'RoPE', o: 'Rotary position embedding: pytania i klucze są obracane o kąt zależny od miejsca w tekście, więc ich iloczyn zależy od odległości między tokenami. Nie ma wag.', s: 'obrot' },
  { w: 'rezydualn\\p{L}*|residual', t: 'Połączenie rezydualne', o: 'Wynik podwarstwy jest dodawany do wejścia (x = x + f(x)), zamiast je zastępować. Dzięki temu informacja i gradient płyną przez cały model.', s: 'blok' },
  { w: 'warstw(?:a|y|ę|ą|ie|ami|ach|om)?', t: 'Warstwa', o: 'Jeden krok obliczeń sieci z własnymi wagami, np. warstwa liniowa: mnożenie przez macierz i dodanie biasu.', s: 'neuron' },
  { w: 'wag(?:a|i|ę|ą|ami|ach|om)?(?! atencji)', t: 'Waga (parametr)', o: 'Liczba, której model się uczy. MiniGPT ma ich 30 880, GPT-3 175 miliardów. Uwaga: „wagi atencji” to co innego, to procenty uwagi liczone na bieżąco.', s: 'neuron' },
  { w: 'parametr(?:y|ów|em|ami|u)?', t: 'Parametr', o: 'To samo co waga: liczba w modelu ustawiana przez trening.', s: 'neuron' },
  { w: 'bias(?:u|em|y|ów)?', t: 'Bias', o: 'Stała dodawana po mnożeniu przez wagi (y = x·W + b). Też się uczy.', s: 'neuron' },
  { w: 'batch(?:u|a|em|y|ów)?', t: 'Batch', o: 'Kilka przykładów liczonych razem jednym tensorem. W treningu MiniGPT: 32 okna tekstu naraz. GPU liczy batch prawie tak szybko jak jeden przykład.', s: 'tensor' },
  { w: 'kontekst(?:u|em|ie)?', t: 'Kontekst', o: 'Tekst, który model widzi naraz. MiniGPT ma okno 64 tokenów, duże modele od kilku tysięcy do miliona.', s: 'embedding' },
  { w: 'strat(?:a|y|ę|ą|cie)', t: 'Strata (loss)', o: 'Jedna liczba mówiąca, jak bardzo model się pomylił. Dla LLM: średnie −ln(prawdopodobieństwo poprawnego tokenu). Trening ją zmniejsza.', s: 'strata' },
  { w: 'entropi(?:a|i|ę|ą) krzyżow\\p{L}*', t: 'Entropia krzyżowa', o: 'Wzór na stratę: −ln p poprawnej odpowiedzi. Pewna dobra odpowiedź kosztuje 0, pewna zła bardzo dużo.', s: 'strata' },
  { w: 'perpleksj\\p{L}*', t: 'Perpleksja', o: 'e do potęgi straty: między iloma tokenami model średnio się waha. 1 to pewność, 160 to zgadywanie na ślepo.', s: 'strata' },
  { w: 'gradient(?:u|y|ów|em|ami|ach|om)?', t: 'Gradient', o: 'Dla każdej wagi: jak zmieni się strata, gdy trochę zwiększymy tę wagę. Trening przesuwa wagi w przeciwną stronę.', s: 'gradient' },
  { w: 'propagacj\\p{L}* wsteczn\\p{L}*|backward', t: 'Propagacja wsteczna (backward)', o: 'Liczenie gradientów od straty wstecz przez wszystkie operacje modelu, regułą łańcuchową. W PyTorchu: loss.backward().', s: 'backprop' },
  { w: 'forward', t: 'Forward', o: 'Przejście danych przez model od wejścia do wyjścia. W PyTorchu metoda forward, wywoływana przez model(x).', s: 'pytorch' },
  { w: 'autograd', t: 'Autograd', o: 'Mechanizm PyTorcha, który podczas forward zapisuje wykonane operacje, a w backward liczy z nich gradienty.', s: 'pytorch' },
  { w: 'AdamW|optymalizator\\p{L}*', t: 'Optymalizator (AdamW)', o: 'Algorytm, który na podstawie gradientów zmienia wagi. AdamW pamięta średnie gradientów i dla każdej wagi dobiera wielkość kroku.', s: 'adam' },
  { w: 'krok\\p{L}* uczenia', t: 'Krok uczenia (lr)', o: 'Learning rate: jak duży krok robimy w stronę przeciwną do gradientu. Za duży: trening wybucha, za mały: trwa wieki.', s: 'gradient' },
  { w: 'autoregresj\\p{L}*', t: 'Autoregresja', o: 'Generowanie, w którym każdy wybrany token wraca na wejście modelu jako część tekstu dla następnego kroku.', s: 'decode' },
  { w: 'teacher forcing', t: 'Teacher forcing', o: 'W treningu model zawsze dostaje prawdziwy tekst, nigdy własne wcześniejsze odpowiedzi. Dlatego wszystkie pozycje można uczyć naraz.', s: 'trening' },
  { w: 'weight tying', t: 'Weight tying', o: 'Ta sama macierz służy jako tabela embeddingów na wejściu i jako lm_head na wyjściu. Tak robi GPT-2; MiniGPT ma dwie osobne macierze.', s: 'embedding' },
  { w: 'FlashAttention', t: 'FlashAttention', o: 'Szybki sposób liczenia atencji na GPU, który nie zapisuje całej macierzy wag w pamięci. PyTorch wybiera go sam w scaled_dot_product_attention.', s: 'atencja' },
  { w: 'broadcasting\\p{L}*', t: 'Broadcasting', o: 'Automatyczne „powielanie” mniejszego tensora, gdy działamy na tensorach różnych kształtów, np. [32, 64, 32] + [64, 32].', s: 'tensor' },
  { w: 'dropout\\p{L}*', t: 'Dropout', o: 'W treningu losowe zerowanie części liczb, żeby model nie polegał na pojedynczych neuronach. MiniGPT go nie ma, bo model jest mały.', s: 'mlp' },
  { w: 'GPU|CUDA', t: 'GPU i CUDA', o: 'Karta graficzna liczy tysiące mnożeń naraz, więc sieci neuronowe liczą się na niej dziesiątki razy szybciej. CUDA to sposób, w jaki PyTorch korzysta z kart NVIDIA.', s: 'uruchom' },
  { w: 'PyTorch\\p{L}*', t: 'PyTorch', o: 'Biblioteka Pythona do sieci neuronowych: tensory na CPU i GPU, gotowe warstwy i automatyczne liczenie gradientów.', s: 'pytorch' },
];

const POJ_RE = POJECIA.map(p => new RegExp(`(?<![\\p{L}\\d_-])(?:${p.w})(?![\\p{L}\\d_])`, 'u'));
const POJ_POMIN = 'code,pre,a,button,label,.skrzynka-rys,.przyklady,.pary,h1,h2,h3,h4,svg,canvas,input,textarea,select,output,sub,small,th,dfn,.chip,.ksz,.wzor,.kod,.okruszki,.e,.w,.liczby,.krokownik,.kaw,.tsr,.mac,.legenda,.nizej,#dymek';

// Owija pierwsze wystąpienie każdego pojęcia w <dfn>. root: element jeszcze poza dokumentem.
function oznaczPojecia(root) {
  POJECIA.forEach((p, n) => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: t => (t.parentElement.closest(POJ_POMIN) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      const m = t.data.match(POJ_RE[n]);
      if (!m) continue;
      const r = t.splitText(m.index);
      r.splitText(m[0].length);
      const d = document.createElement('dfn');
      d.className = 'pojecie'; d.tabIndex = 0; d.dataset.p = n; d.setAttribute('role', 'button');
      d.textContent = r.data;
      r.replaceWith(d);
      return;
    }
  });
}

// okienko z wyjaśnieniem
const okno = document.createElement('div');
okno.id = 'pojecie-okno';
okno.setAttribute('role', 'dialog');
document.body.appendChild(okno);
let oknoDla = null;
// el: pojęcie ze słowniczka (data-p) albo dowolny <dfn class="pojecie"> z własnym tytułem i opisem (data-tt, data-to)
function pokazPojecie(el) {
  const zeSlownika = el.dataset.p != null, p = zeSlownika ? POJECIA[+el.dataset.p] : { t: el.dataset.tt, o: el.dataset.to };
  oknoDla = el;
  const linki = zeSlownika ? `${p.s && STRONA[p.s] ? `<a href="#${p.s}">Więcej: ${esc(STRONA[p.s].t)}</a> · ` : ''}<a href="#slowniczek">Słowniczek</a>` : '';
  okno.innerHTML = `<b>${esc(p.t)}</b><p>${esc(p.o)}</p>${linki}`;
  okno.style.display = 'block';
  const b = el.getBoundingClientRect();
  const x = Math.max(8, Math.min(b.left, innerWidth - okno.offsetWidth - 8));
  const y = b.bottom + 6 + okno.offsetHeight > innerHeight ? b.top - okno.offsetHeight - 6 : b.bottom + 6;
  okno.style.left = x + 'px'; okno.style.top = y + 'px';
}
function ukryjPojecie() { okno.style.display = 'none'; oknoDla = null; }
let zwloka = null;
document.addEventListener('mouseover', e => {
  const d = e.target.closest('dfn.pojecie');
  if (d && matchMedia('(hover: hover)').matches) { clearTimeout(zwloka); zwloka = setTimeout(() => pokazPojecie(d), 250); }
  else if (!d && !e.target.closest('#pojecie-okno') && oknoDla) { clearTimeout(zwloka); zwloka = setTimeout(ukryjPojecie, 300); }
  else if (e.target.closest('#pojecie-okno')) clearTimeout(zwloka);
});
document.addEventListener('click', e => {
  const d = e.target.closest('dfn.pojecie');
  if (d) { e.preventDefault(); oknoDla === d ? ukryjPojecie() : pokazPojecie(d); return; }
  if (!e.target.closest('#pojecie-okno')) ukryjPojecie();
  else if (e.target.closest('a')) ukryjPojecie();
});
document.addEventListener('keydown', e => {
  const d = e.target.closest && e.target.closest('dfn.pojecie');
  if (d && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pokazPojecie(d); }
  if (e.key === 'Escape') ukryjPojecie();
});
addEventListener('scroll', () => { if (oknoDla) ukryjPojecie(); }, { passive: true });

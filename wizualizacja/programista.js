// programista.js - strony dla programisty, który słabo zna Pythona i PyTorcha: składnia, PyTorch, uruchomienie, słowniczek.
'use strict';

// link do opisanej linii kodu
const doKodu = (plik, szuk, tekst) => `<a href="#kod" class="dokodu" data-plik-k="${plik}" data-szuk="${esc(szuk)}">${esc(tekst || plik)}</a>`;
function skoczDoKodu(a) {
  const nr = (SLAD.zrodla[a.dataset.plikK] || '').split('\n').findIndex(l => l.includes(a.dataset.szuk));
  S.plik = a.dataset.plikK;
  S.linia = nr >= 0 ? nr : null;
  KOD_SKOK = true;
}
document.addEventListener('click', e => { const a = e.target.closest('a.dokodu'); if (a) skoczDoKodu(a); });

// wycinki listy i tablicy 2D: które indeksy wybiera wyrażenie
function wycinek(spec, n) {
  spec = spec.trim();
  if (!spec.includes(':')) { const i = +spec; return [i < 0 ? n + i : i]; }
  let [a, b] = spec.split(':').map(x => (x.trim() === '' ? null : +x));
  a = a == null ? 0 : a < 0 ? n + a : a;
  b = b == null ? n : b < 0 ? n + b : b;
  const out = [];
  for (let i = Math.max(0, a); i < Math.min(n, b); i++) out.push(i);
  return out;
}
const P_PY = { l: '1:3', t: ':, -1' };
const LISTA = [10, 20, 30, 40, 50, 60];

const PY = [
  { t: 'Bloki to wcięcia, nie klamry', py: 'if pos == block:\n    ctx = (ids + out)[-block // 2:]\nelse:\n    pos += 1',
    cs: 'if (pos == block) { ... } else { pos += 1; }', o: 'Dwukropek otwiera blok, a wcięcie (4 spacje) mówi, co do niego należy. Koniec wcięcia to koniec bloku. Średnika nie ma.', k: ['generate.py', 'if pos == block:'] },
  { t: 'Zmienne bez deklaracji, typy jako podpowiedź', py: 'n_embd: int = 32\nx = self.tok_emb(idx)', cs: 'int nEmbd = 32;  var x = ...', o: 'Zmienną tworzy pierwsze przypisanie. Zapis „: int” to tylko adnotacja dla czytelnika i edytora; Python jej nie sprawdza.', k: ['model.py', 'n_embd: int = 32'] },
  { t: 'Klasa, konstruktor i self', py: 'class Block(nn.Module):\n    def __init__(self, cfg):\n        super().__init__()\n        self.norm1 = RMSNorm(cfg.n_embd)',
    cs: 'class Block : Module { Block(Cfg cfg) : base() { this.norm1 = ...; } }', o: '__init__ to konstruktor. self to this, ale podawany jawnie jako pierwszy parametr każdej metody. super().__init__() woła konstruktor klasy bazowej. Pola tworzy się przypisaniem self.coś = ...', k: ['model.py', 'self.Wq = nn.Linear(cfg.n_embd, cfg.n_embd, bias=False)'] },
  { t: 'Obiekt wywoływany jak funkcja', py: 'logits, loss = model(x, y)     # uruchamia model.forward(x, y)', cs: 'jak delegat albo operator() w C++', o: 'Moduł PyTorcha ma metodę __call__, więc model(x) działa jak funkcja: woła forward i dodatkowo hooki. Dlatego w kodzie nigdzie nie ma model.forward(...).', k: ['train.py', 'logits, loss = model(x, y)'] },
  { t: 'Rozpakowanie krotek', py: 'B, T, C = x.shape\nk, v = cache.update(k, v)\nlogits, _ = model(x)', cs: 'var (b, t, c) = x.Shape;    // JS: const [b, t, c] = x.shape', o: 'Funkcja może zwrócić kilka wartości naraz (krotkę), a przypisanie rozkłada je na zmienne. _ to zwyczajowa nazwa dla wartości, której nie potrzebujemy.', k: ['model.py', 'k, v = cache.update(k, v)'] },
  { t: 'Argumenty nazwane i domyślne', py: 'def forward(self, idx, targets=None, caches=None, start_pos=0):\n...\nmodel(x, caches=caches, start_pos=pos)', cs: 'Forward(idx, targets: null, startPos: 0)', o: 'Parametry mogą mieć wartości domyślne, a przy wywołaniu można podać je po nazwie w dowolnej kolejności. Ta sama funkcja forward obsługuje trening (z targets) i generację (z caches).', k: ['generate.py', 'logits, _ = model(x, caches=caches, start_pos=pos)'] },
  { t: 'None i wyrażenie warunkowe', py: 'caches[i] if caches is not None else None', cs: 'caches != null ? caches[i] : null', o: 'None to null. „a if warunek else b” to operator ?: zapisany słowami. Porównanie z None pisze się przez is / is not.', k: ['model.py', 'x = block(x, start_pos, caches[i] if caches is not None else None)'] },
  { t: 'Listy składane (jak LINQ)', py: '[KVCache(...) for _ in self.blocks]\nsum(p.numel() for p in self.parameters())', cs: 'blocks.Select(_ => new KVCache(...)).ToList();  parameters().Sum(p => p.Numel())', o: '[wyrażenie for x in kolekcja] buduje listę, (wyrażenie for ...) to leniwy generator. Zastępują większość pętli, które w C# pisze się LINQ-iem, a w JS przez map.', k: ['model.py', 'return [KVCache(batch_size'] },
  { t: 'Dekoratory', py: '@dataclass\nclass Config: ...\n\n@torch.no_grad()\ndef generate(...): ...', cs: 'podobne do atrybutów [Attr] w C#, ale wykonywane: owijają funkcję lub klasę', o: '@dataclass dopisuje do klasy konstruktor z polami (jak record w C#). @torch.no_grad() owija funkcję tak, że w środku PyTorch nie zapisuje operacji do liczenia gradientów: szybciej i mniej pamięci.', k: ['generate.py', 'def generate(model, tok, prompt'] },
  { t: 'Operatory na tensorach', py: 'scores = q @ k.mT / math.sqrt(self.head_dim)\n~maska\nblock // 2', cs: '@ to mnożenie macierzy, ~ to negacja na tensorze True/False, // to dzielenie całkowite', o: 'PyTorch przeciąża operatory: + i * działają element po elemencie na całych tensorach, a @ mnoży macierze. Ujemne numery wymiarów liczą od końca: -1 to ostatni.', k: ['model.py', 'scores = q @ k.mT / math.sqrt(self.head_dim)'] },
  { t: 'f-stringi', py: 'f"blocks.{self.layer}.attn.{nazwa}"', cs: '$"blocks.{layer}.attn.{nazwa}"   // JS: `blocks.${layer}...`', o: 'Napis z literą f przed cudzysłowem wstawia wartości z klamer.', k: ['train.py', 'def estimate_loss'] },
  { t: 'Rozpakowanie słownika w argumenty', py: 'Config(**ck["config"])', cs: 'jak new Config { VocabSize = d["vocab_size"], ... }; JS: new Config({...cfg})', o: '** zamienia słownik {"n_embd": 32, ...} na argumenty nazwane n_embd=32, ...', k: ['generate.py', 'def wczytaj('] },
  { t: 'Importy i aliasy', py: 'import torch.nn as nn\nimport torch.nn.functional as F\nfrom model import Config, MiniGPT', cs: 'using nn = Torch.NN;    // JS: import * as nn from "torch/nn"', o: 'Każdy plik .py to moduł. „as” daje krótką nazwę; nn i F to standardowe skróty w kodzie PyTorcha.', k: ['model.py', 'class KVCache:'] },
  { t: 'Punkt wejścia', py: 'if __name__ == "__main__":\n    main()', cs: 'static void Main()', o: 'Kod w tym ifie uruchamia się tylko, gdy plik odpalasz (python train.py), a nie gdy inny plik go importuje.', k: ['train.py', 'torch.save('] },
];

strona({
  id: 'python', t: 'Python dla programisty', g: 'python',
  r() {
    const lw = wycinek(P_PY.l, LISTA.length);
    const [rs, cs_] = P_PY.t.split(',');
    const R_ = 3, K_ = 4, wr = wycinek(rs, R_), wk = wycinek(cs_, K_);
    const przykLista = ['0', '-1', '1:3', ':-1', '1:', '-3:', ':'];
    const przykTab = [':, -1', '0, :', '-1, 1:3', ':, :2'];
    return `<h1>Python dla programisty</h1>
    <p class="lead">Kod MiniGPT używa kilkunastu konstrukcji Pythona, które mogą zaskoczyć kogoś z C#, Javy albo JavaScriptu. Każda ma tu odpowiednik i link do miejsca w kodzie, gdzie występuje.</p>
    <h2>Wycinki: najczęstsza rzecz w kodzie modeli</h2>
    <p><code>a[start:koniec]</code> bierze elementy od start do koniec − 1. Brak liczby znaczy „od początku” albo „do końca”, liczba ujemna liczy od końca. Kliknij przykład.</p>
    <div class="przelaczniki">${przykLista.map(x => `<button class="mini${x === P_PY.l ? ' akt' : ''}" data-wl="${x}"><code>a[${x}]</code></button>`).join('')}</div>
    <div class="mac"><div class="rz">${LISTA.map((v, i) => `<span class="${lw.includes(i) ? 'hl' : ''}">${v}</span>`).join('')}</div></div>
    <p class="wzor">a = [${LISTA.join(', ')}]    a[${esc(P_PY.l)}] = ${lw.length === 1 && !P_PY.l.includes(':') ? LISTA[lw[0]] : '[' + lw.map(i => LISTA[i]).join(', ') + ']'}</p>
    <p>Tensory mają tak samo, tylko dla każdego wymiaru osobno, rozdzielone przecinkiem. Na przykład <code>logits[0, -1]</code> to „pierwszy tekst w batchu, ostatnia pozycja”, a <code>x[:, :, a:b]</code> to „wszystko w wymiarach 0 i 1, w wymiarze 2 od a do b − 1”.</p>
    <div class="przelaczniki">${przykTab.map(x => `<button class="mini${x === P_PY.t ? ' akt' : ''}" data-wt="${x}"><code>x[${x}]</code></button>`).join('')}</div>
    <div class="mac">${Array.from({ length: R_ }, (_, r) => `<div class="rz">${Array.from({ length: K_ }, (_, c) => `<span class="${wr.includes(r) && wk.includes(c) ? 'hl' : ''}">${r},${c}</span>`).join('')}</div>`).join('')}</div>
    <p class="mala">Tablica 3 × 4, w komórkach numer wiersza i kolumny. W MiniGPT tak wycina się np. ostatni wiersz logitów i miejsce w pamięci KV: ${doKodu('model.py', 'self.k[:, :, self.len:self.len + t] = k', 'zapis do pamięci')}.</p>
    <h2>Konstrukcje z kodu MiniGPT</h2>
    <div class="karty-py">${PY.map(x => `<article><h3>${esc(x.t)}</h3><pre class="kod-wycinek">${esc(x.py)}</pre>
      <p class="odp"><span>C# / JS:</span> <code>${esc(x.cs)}</code></p><p>${esc(x.o)}</p>
      <p class="mala">W kodzie: ${doKodu(x.k[0], x.k[1], x.k[0] + ', ' + x.k[1].slice(0, 40))}</p></article>`).join('')}</div>
    ${nizej(['pytorch', 'kod', 'uruchom'], 'Dalej')}`;
  },
  po(el) {
    el.querySelectorAll('[data-wl]').forEach(b => b.onclick = () => { P_PY.l = b.dataset.wl; odswiez(); });
    el.querySelectorAll('[data-wt]').forEach(b => b.onclick = () => { P_PY.t = b.dataset.wt; odswiez(); });
  },
});

strona({
  id: 'pytorch', t: 'PyTorch w pigułce', g: 'python',
  r() {
    const wagi = Object.entries(SLAD.wagi).map(([n, t]) => [n, t.s, t.s.reduce((a, b) => a * b, 1)]);
    return `<h1>PyTorch w pigułce</h1>
    <p class="lead">PyTorch daje trzy rzeczy: <b>tensory</b> (tablice liczb liczone na CPU albo GPU), <b>gotowe klocki</b> sieci (warstwy, funkcje) i <b>autograd</b>, który sam liczy gradienty.
    Dlatego cały model MiniGPT mieści się w jednym pliku, a każdą jego część widać w kilku liniach.</p>
    <h2>1. Tensor</h2>
    <pre class="kod-wycinek">x = torch.tensor([[1.0, 2.0], [3.0, 4.0]])   # tensor 2 × 2
x.shape          # torch.Size([2, 2])
x + 1            # dodaje 1 do każdego elementu, bez pętli
x @ x            # mnożenie macierzy
x.to("cuda")     # kopia na kartę graficzną</pre>
    <p>Operacje działają na całych tensorach naraz. W kodzie modeli prawie nie ma pętli po liczbach: pętla po elementach w Pythonie byłaby tysiące razy wolniejsza niż jedna operacja na tensorze. ${nizej(['tensor'], 'Więcej')}</p>
    <h2>2. Moduł: klasa z wagami i metodą forward</h2>
    <pre class="kod-wycinek">class MLP(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        self.W1 = nn.Linear(32, 64, bias=False)    # bramka, wagi [64, 32]
        self.W3 = nn.Linear(32, 64, bias=False)    # cecha
        self.W2 = nn.Linear(64, 32, bias=False)    # powrót do 32 liczb

    def forward(self, x):                          # co robi moduł z wejściem
        return self.W2(F.silu(self.W1(x)) * self.W3(x))</pre>
    <p>Wystarczy przypisać warstwę do pola w <code>__init__</code>, a PyTorch sam ją zarejestruje: <code>model.parameters()</code> zwróci wszystkie wagi, także z modułów w środku, a <code>model.to("cuda")</code> przeniesie je na GPU.
    Wszystkie wagi MiniGPT:</p>
    <div class="scroll"><table><thead><tr><th>nazwa w state_dict</th><th>kształt</th><th>liczb</th></tr></thead>
    <tbody>${wagi.map(([n, s, c]) => `<tr><td><code>${esc(n)}</code></td><td><code>[${s.join(', ')}]</code></td><td>${tysiace(c)}</td></tr>`).join('')}
    <tr><td><b>razem</b></td><td></td><td><b>${tysiace(SLAD.parametry)}</b></td></tr></tbody></table></div>
    <p class="mala">tok_emb.weight i lm_head.weight mają ten sam kształt, ale to dwie osobne macierze. RMSNorm ma tylko wagę <code>g</code>, bo klasę napisaliśmy sami.</p>
    <h2>3. Gotowe klocki użyte w MiniGPT</h2>
    <div class="scroll"><table><thead><tr><th>klocek</th><th>co robi</th></tr></thead><tbody>
      <tr><td><code>nn.Embedding(V, C)</code></td><td>tabela V wierszy po C liczb; zwraca wiersze o podanych numerach</td></tr>
      <tr><td><code>nn.Linear(we, wy)</code></td><td>y = x Wᵀ + b, macierz W [wy, we]; z <code>bias=False</code> samo y = x Wᵀ</td></tr>
      <tr><td><code>nn.Parameter(tensor)</code></td><td>zwykły tensor zgłoszony jako waga; tak powstaje <code>g</code> w RMSNorm</td></tr>
      <tr><td><code>F.silu</code></td><td>funkcja aktywacji, bez wag</td></tr>
      <tr><td><code>F.cross_entropy</code></td><td>strata: softmax i −ln p poprawnego tokenu, średnio</td></tr>
      <tr><td><code>torch.optim.AdamW</code></td><td>optymalizator, zmienia wagi według gradientów</td></tr>
    </tbody></table></div>
    <p>PyTorch ma też gotowe <code>nn.RMSNorm</code> i <code>F.scaled_dot_product_attention</code> (cała atencja w jednej linii). Tu, tak jak w kursie, są napisane ręcznie, żeby było widać, co liczą.</p>
    <h2>4. Autograd: gradienty za darmo</h2>
    <pre class="kod-wycinek">logits, loss = model(x, y)   # forward: PyTorch zapisuje każdą operację
opt.zero_grad()              # wyczyść stare gradienty
loss.backward()              # przejdź zapis od końca, policz .grad dla każdej wagi
opt.step()                   # zmień wagi według .grad</pre>
    <p>Nie piszesz pochodnych. Każda operacja PyTorcha zna swoją pochodną, a <code>backward()</code> łączy je regułą łańcuchową. ${nizej(['backprop', 'trening'], 'Więcej')}</p>
    <h2>5. Tryby i oszczędzanie pracy</h2>
    <ul>
      <li><code>model.train()</code> / <code>model.eval()</code>: włącza albo wyłącza zachowania tylko na trening, na przykład dropout. MiniGPT takich nie ma, ale to dobry nawyk.</li>
      <li><code>torch.no_grad()</code>: w środku nie ma zapisu do autogradu. Generacja i ocena go używają, bo nie liczą gradientów.</li>
      <li><code>device</code>: <code>"cpu"</code>, <code>"cuda"</code> (NVIDIA) albo <code>"mps"</code> (Mac). Model i dane muszą być na tym samym urządzeniu.</li>
      <li><code>torch.save(model.state_dict(), plik)</code>: zapis wszystkich wag do pliku; <code>load_state_dict</code> je wczytuje.</li>
    </ul>
    ${nizej(['python', 'kod', 'uruchom'], 'Dalej')}`;
  },
});

// Na GitHub Pages (konto.github.io/repozytorium/) adres repozytorium wynika z adresu strony.
// Przy własnej domenie wpisz go w ADRES_REPO.
const ADRES_REPO = '';
function adresRepo(host, sciezka) {
  const konto = /^([a-z0-9-]+)\.github\.io$/i.exec(host);
  if (ADRES_REPO || !konto) return ADRES_REPO;
  return `https://github.com/${konto[1]}/${sciezka.split('/')[1] || host}`;
}
const REPO = adresRepo(location.hostname, location.pathname);
strona({
  id: 'uruchom', t: 'Uruchom u siebie', g: 'kod',
  r() {
    const h = SLAD.historia;
    return `<h1>Uruchom MiniGPT u siebie</h1>
    <p class="lead">Wszystko, co widać w tej aplikacji, pochodzi z kodu, który możesz uruchomić na swoim komputerze. Trening na zwykłym procesorze trwa około 2 minut, karta graficzna nie jest potrzebna.</p>
    ${REPO ? `<p><a class="przycisk" href="${REPO}">Kod i wytrenowany model na GitHubie</a></p>` : '<p class="mala">Kod i wytrenowany model są w repozytorium tej strony, w folderze <code>mini_llm</code>.</p>'}
    <ol class="kroki-uruch">
      <li><h3>Python 3.10 lub nowszy</h3><p>Sprawdź w terminalu: <code>python --version</code>. Jeśli go nie ma, zainstaluj z python.org (zaznacz „Add to PATH”).</p></li>
      <li><h3>Środowisko wirtualne</h3><p>Folder z osobnym zestawem bibliotek dla tego projektu, żeby nie mieszać ich z innymi. Coś jak <code>node_modules</code>, tylko dla Pythona.</p>
        <pre class="kod-wycinek">cd minigpt\\mini_llm
python -m venv .venv
.venv\\Scripts\\Activate.ps1          # Linux / Mac: source .venv/bin/activate</pre></li>
      <li><h3>PyTorch</h3><p><code>pip</code> to menedżer pakietów Pythona, jak npm albo NuGet. Wersja z obsługą karty NVIDIA (CUDA 12.4; numer dopasuj do sterownika według pytorch.org):</p>
        <pre class="kod-wycinek">pip install torch --index-url https://download.pytorch.org/whl/cu124</pre>
        <p>Bez karty NVIDIA: <code>pip install torch --index-url https://download.pytorch.org/whl/cpu</code>. Czy PyTorch widzi kartę:</p>
        <pre class="kod-wycinek">python -c "import torch; print(torch.cuda.is_available())"</pre></li>
      <li><h3>Trening</h3><pre class="kod-wycinek">python train.py</pre>
        <p>Co 100 kroków wypisuje stratę i to, jak model kończy prompt. Pierwsze linie wyglądają mniej więcej tak:</p>
        <pre class="kod-wycinek">urządzenie: cpu, wag: 30,880, tokenów w tekście: 177,748
krok     0  strata na tekście spoza nauki 5.072  ...s? Pies jest|' jest jestardBchłanekŚ st Ola ...'
krok   300  strata na tekście spoza nauki 0.537  ...s? Pies jest|' na dachu.\\nJanek ma konia. ...'
krok   500  strata na tekście spoza nauki 0.463  ...s? Pies jest|' na łące.\\nJest zimno. ...'</pre>
        <p>W kroku 0 model pisze bzdury. W kroku 300 zna już gramatykę, ale miejsce zgaduje. Od kroku około 500 kopiuje właściwe miejsce z tekstu. U nas na CPU: ${h.kroki} kroków w ${Math.round(h.czas_s)} s.</p>
        <p>To ten sam trening co w <a href="kurs/model.html">części 19 kursu</a>. Wyjdą Ci prawie te same wagi: różnice pojawiają się dopiero na końcowych cyfrach, bo procesory zaokrąglają trochę inaczej.</p></li>
      <li><h3>Generacja</h3><pre class="kod-wycinek">python generate.py --pokaz
python generate.py --prompt "Kuba ma lisa. Lis czeka pod stołem. Gdzie jest lis? Lis jest" --temperatura 0
python generate.py --porownaj</pre>
        <p><code>--pokaz</code> wypisuje w każdym kroku 5 najlepszych kandydatów z prawdopodobieństwami. <code>--porownaj</code> generuje z pamięcią KV i bez i sprawdza, że wynik jest ten sam.</p></li>
      <li><h3>Twoje liczby w tej aplikacji</h3><pre class="kod-wycinek">python trace.py
python -m http.server 8250 --directory ..\\wizualizacja</pre>
        <p><code>trace.py</code> zapisuje wagi i ślad tensorów do <code>wizualizacja/slad.js</code>. Potem otwórz http://localhost:8250: aplikacja pokaże Twój model.</p></li>
    </ol>
    <h2>Eksperymenty na start</h2>
    <ul>
      <li><code>python train.py --kroki 300</code>: model przerwany wcześnie. Pisze poprawne zdania, ale na 144 pytania „Gdzie jest…?” odpowiedział u nas dobrze tylko na 21, czyli zgadywał. Po całym treningu odpowiada dobrze na wszystkie 144.</li>
      <li>W <code>model.py</code> zmień <code>n_layer</code> na 1 i trenuj od nowa. U nas model z jednym blokiem trafił 108 razy na 144. Z jedną głową zamiast dwóch (<code>n_head</code> = 1) nadal trafiał zawsze: tak prostemu tekstowi jedna głowa wystarcza.</li>
      <li><code>python train.py --tekst moj_tekst.txt</code>: własny tekst, np. książka z Wolnych Lektur.</li>
      <li><code>python generate.py --temperatura 1.5 --seed 3</code>: jak wysoka temperatura psuje tekst.</li>
    </ul>
    ${nizej(['python', 'pytorch', 'kod'], 'Zobacz też')}`;
  },
});

strona({
  id: 'slowniczek', t: 'Słowniczek', g: 'pomoc',
  r() {
    const lista = POJECIA.slice().sort((a, b) => a.t.localeCompare(b.t, 'pl'));
    return `<h1>Słowniczek</h1>
    <p class="lead">Pojęcia używane w aplikacji. W tekście na każdej stronie są podkreślone kropkami: najedź albo kliknij, żeby zobaczyć wyjaśnienie.</p>
    <dl class="slowniczek">${lista.map(p => `<div><dt>${esc(p.t)}</dt><dd>${esc(p.o)} ${p.s && STRONA[p.s] ? `<a href="#${p.s}">${esc(STRONA[p.s].t)}</a>` : ''}</dd></div>`).join('')}</dl>`;
  },
});

// kod.js - kod Pythona linia po linii, każda opisana z perspektywy treningu, prefill i decode.
'use strict';

// f: plik, s: fragment linii (pierwsze wystąpienie), t: tytuł, o: opis ogólny,
// tr/pf/dc: co linia robi w danym trybie (null = nie wykonuje się), x: tensor do pokazania, h: głowa, n: strony niżej
const ADN = [
  // ---------------- model.py ----------------
  { f: 'model.py', s: 'import torch.nn.functional as F', t: 'Importy', o: 'Biblioteki: torch (tensory), torch.nn (warstwy z wagami), torch.nn.functional (funkcje bez wag, jak softmax i atencja).', tr: 'Raz, przy starcie.', pf: 'Raz, przy starcie.', dc: 'Raz, przy starcie.', py: 'import a.b as x daje krótką nazwę x. nn i F to standardowe skróty w kodzie PyTorcha.', n: ['pytorch'] },
  { f: 'model.py', s: 'class Config:', t: 'Konfiguracja', o: 'Wszystkie rozmiary modelu w jednym miejscu. Zmiana tu (np. n_layer = 1) daje inny model po ponownym treningu.', tr: 'Ustala kształty wszystkich wag.', pf: 'Wczytywana z pliku model.pt.', dc: 'Wczytywana z pliku model.pt.', py: '@dataclass linię wyżej dopisuje do klasy konstruktor z polami, jak record w C#.', n: ['python'] },
  { f: 'model.py', s: 'B, T, C = x.shape', t: 'Wymiary wejścia', o: 'Atencja odczytuje, ile tekstów (B), ile tokenów (T) i jaki wymiar wektora (C) dostała.', tr: 'B = 32, T = 64, C = 32.', pf: 'B = 1, T = długość promptu, C = 32.', dc: 'B = 1, T = 1, C = 32.', py: 'x.shape to krotka wymiarów; przypisanie rozpakowuje ją na trzy zmienne.', n: ['tensor', 'python'] },
  { f: 'model.py', s: 'pokaz(f"blocks.{self.layer}.attn.{nazwa}", t)', t: 'Podgląd dla wizualizacji', o: 'Działa tylko, gdy trace.py włączy podgląd: zapisuje Q, K, V i wagi atencji, których scaled_dot_product_attention nie zwraca. Liczy je jeszcze raz funkcją attention_by_hand.', tr: 'Wyłączone (PODGLAD = None).', pf: 'Przy trace.py zapisuje tensory prefill.', dc: 'Przy trace.py zapisuje tensory każdego kroku.', py: 'f"...{wyrażenie}..." to f-string: wstawia wartości z klamer, jak $"..." w C# albo `${...}` w JS.', n: ['atencja'] },
  { f: 'model.py', s: 'self.blocks = nn.ModuleList(', t: 'Lista bloków', o: 'Bloki transformera jeden po drugim. ModuleList, a nie zwykła lista, żeby PyTorch widział wagi bloków (parameters, to(device), zapis).', tr: '2 bloki, każdy z własnymi wagami.', pf: 'Te same 2 bloki.', dc: 'Te same 2 bloki.', py: 'Block(cfg, i) for i in range(cfg.n_layer) to wyrażenie generatora, jak Enumerable.Range(0, 2).Select(i => new Block(cfg, i)).', n: ['blok', 'pytorch'] },
  { f: 'model.py', s: 'def forward(self, idx, targets=None, caches=None, start_pos=0):', t: 'Jedna funkcja na trzy tryby', o: 'To samo przejście przez model w treningu i w generacji. Różnią się tylko podane argumenty.', tr: 'model(x, y): są targets, nie ma caches.', pf: 'model(x, caches=pamięć, start_pos=0).', dc: 'model(x, caches=pamięć, start_pos=pos), x ma 1 token.', py: 'Parametry z wartościami domyślnymi (=None, =0) można pominąć albo podać po nazwie. model(...) woła forward(...).', n: ['python', 'pytorch'] },
  { f: 'model.py', s: 'block_size: int = 64', py: 'Klasa z @dataclass: każde „nazwa: typ = wartość” to pole z wartością domyślną, a Python sam dopisuje konstruktor Config(block_size=..., ...). Typ int to tylko podpowiedź.', t: 'Kontekst', o: 'Najdłuższy tekst, jaki model widzi naraz. Decyduje o rozmiarze tabeli pozycji i pamięci KV.',
    tr: 'Okna treningowe mają dokładnie 64 tokeny.', pf: 'Prompt dłuższy niż 64 tokeny zostanie obcięty do końcówki.', dc: 'Gdy pamięć dojdzie do 64 pozycji, generacja przesuwa okno.', n: ['embedding', 'kv-cache'] },
  { f: 'model.py', s: 'n_head: int = 2', t: 'Dwie głowy atencji', o: 'Wektor 32 liczb dzieli się na 2 głowy po 16. Każda głowa liczy własną atencję i może patrzeć na co innego.',
    tr: 'Wagi obu głów uczą się razem, w jednej macierzy qkv.', pf: 'Obie głowy liczą macierze T×T równolegle.', dc: 'Obie głowy mają własną część pamięci KV.', n: ['atencja'] },
  { f: 'model.py', s: 'n_embd: int = 32', t: 'Wymiar wektora (C)', o: 'Każdy token jest w środku modelu wektorem 32 liczb. W GPT-3 to 12 288. Od tej liczby zależy rozmiar prawie wszystkich macierzy.',
    tr: 'Aktywacje mają kształt [32, 64, 32].', pf: 'Aktywacje [1, T, 32].', dc: 'Aktywacje [1, 1, 32].', n: ['tensor', 'embedding'] },
  { f: 'model.py', s: 'class KVCache:', py: 'class Nazwa: zaczyna klasę. Metody to def wewnątrz, z jawnym parametrem self (odpowiednik this).', t: 'Pamięć KV', o: 'Trzyma klucze i wartości poprzednich tokenów dla jednej warstwy atencji, żeby nie liczyć ich od nowa.',
    tr: null, pf: 'Tworzona pusta przed prefill, po jednej na blok.', dc: 'Ta sama pamięć rośnie o jeden wiersz na krok.', n: ['kv-cache'] },
  { f: 'model.py', s: 'self.k = torch.zeros(shape', py: 'Pole obiektu powstaje przy pierwszym przypisaniu self.k = ...; nie deklaruje się go wcześniej. torch.zeros(kształt) to tensor wypełniony zerami.', t: 'Alokacja na zapas', o: 'Pamięć ma od razu miejsce na cały kontekst: [B, H, 64, 16]. Prawdziwe silniki też alokują z góry, żeby nie kopiować danych przy każdym tokenie.',
    tr: null, pf: '2 bloki × (K i V) × [1, 2, 64, 16] zer.', dc: 'Już zaalokowana, nic się nie dzieje.', n: ['tensor'] },
  { f: 'model.py', s: 'self.k[:, :, self.len:self.len + t] = k', py: 'Wycinek: „:” to cały wymiar, a:b to indeksy od a do b-1. Przypisanie do wycinka zmienia oryginalny tensor w miejscu, bez kopiowania.', t: 'Dopisanie K', o: 'Wpisuje nowe klucze w wolne wiersze pamięci, od pozycji self.len.',
    tr: null, pf: 'Wpisuje T wierszy naraz (cały prompt), wiersze 0..T-1.', dc: 'Wpisuje 1 wiersz na pozycji start_pos.', x: 'blocks.0.attn.k', n: ['kv-cache'] },
  { f: 'model.py', s: 'return self.k[:, :, :self.len], self.v[:, :, :self.len]', py: 'Zwraca krotkę dwóch wartości. Wywołujący rozpakowuje ją: k, v = cache.update(k, v).', t: 'Cała historia', o: 'Zwraca widok zapisanej części pamięci. To nie jest kopia: tensor wskazuje te same liczby.',
    tr: null, pf: 'Zwraca T wierszy: dokładnie to, co właśnie wpisano.', dc: 'Zwraca wszystkie wiersze: prompt i wszystkie wygenerowane tokeny.', x: 'blocks.0.attn.v', n: ['kv-cache', 'tensor'] },
  { f: 'model.py', s: 'scores = q @ k.transpose(-2, -1) / math.sqrt(d)', py: '@ to mnożenie macierzy (operator przeciążony przez PyTorch). -1 i -2 to wymiary liczone od końca: transpose(-2, -1) zamienia dwa ostatnie.', t: 'Dopasowanie Q do K', o: 'Mnożenie macierzy: każde zapytanie razy każdy klucz (iloczyn skalarny 16 liczb). Dzielenie przez √16 = 4 trzyma wyniki w rozsądnej skali, żeby softmax nie był zbyt ostry.',
    tr: '[B, 2, 64, 16] @ [B, 2, 16, 64] = [B, 2, 64, 64].', pf: '[1, 2, T, 16] @ [1, 2, 16, T] = [1, 2, T, T].', dc: '[1, 2, 1, 16] @ [1, 2, 16, Tk] = [1, 2, 1, Tk]: jeden wiersz.', x: 'blocks.1.attn.scores', h: 1, n: ['matmul', 'atencja'] },
  { f: 'model.py', s: 'scores = scores.masked_fill(~maska, float("-inf"))', py: '~ na tensorze True/False to negacja (jak !). float("-inf") to minus nieskończoność. masked_fill wstawia ją tam, gdzie maska ma True.', t: 'Maska przyczynowa', o: 'Pola nad przekątną (przyszłość) dostają −∞. Po softmaksie exp(−∞) = 0, więc token nie może podejrzeć następnych.',
    tr: 'Kluczowe w treningu: dzięki masce wszystkie 64 pozycje uczą się naraz, uczciwie.', pf: 'Ta sama maska T×T.', dc: null, x: 'blocks.1.attn.scores', h: 1, n: ['softmax', 'atencja'] },
  { f: 'model.py', s: 'weights = scores.softmax(dim=-1)', py: 'dim=-1: softmax wzdłuż ostatniego wymiaru, czyli osobno w każdym wierszu.', t: 'Wagi atencji', o: 'Softmax po kluczach: każdy wiersz zamienia się w rozkład, który sumuje się do 1. To są „procenty uwagi”.',
    tr: 'Macierz 64×64 na głowę, dolny trójkąt.', pf: 'Macierz T×T.', dc: 'Jeden wiersz długości Tk.', x: 'blocks.1.attn.weights', h: 1, typ: 'seq', n: ['softmax'] },
  { f: 'model.py', s: 'self.qkv = nn.Linear(cfg.n_embd, 3 * cfg.n_embd)', py: 'nn.Linear(we, wy) tworzy wagi [wy, we] i bias [wy]. Przypisanie do self rejestruje je w modelu.', t: 'Jedna macierz na Q, K i V', o: 'Warstwa liniowa 32 → 96: wagi [96, 32] i bias [96]. Trzy osobne macierze 32×32 sklejone w jedną, bo jedno duże mnożenie jest szybsze niż trzy małe.',
    tr: 'Wagi dostają gradienty i się uczą.', pf: 'Wagi stałe.', dc: 'Wagi stałe; czytane z pamięci przy każdym tokenie.', n: ['matmul', 'neuron'] },
  { f: 'model.py', s: 'q, k, v = self.qkv(x).split(C, dim=2)', py: 'self.qkv(x): moduł wywołany jak funkcja uruchamia swój forward. split(C, dim=2) z argumentem nazwanym. q, k, v = ... rozpakowuje trzy wyniki naraz, jak dekonstrukcja w C# albo [a, b, c] = ... w JS.', t: 'Q, K, V', o: 'x [B, T, 32] razy macierz daje [B, T, 96]; split tnie ostatni wymiar na trzy kawałki po 32.',
    tr: '[32, 64, 32] → [32, 64, 96] → 3 × [32, 64, 32].', pf: '[1, T, 96] → 3 × [1, T, 32].', dc: '[1, 1, 96]: Q, K, V tylko nowego tokenu.', x: 'blocks.0.attn.qkv', n: ['matmul', 'atencja'] },
  { f: 'model.py', s: 'q = q.view(B, T, self.n_head, self.head_dim).transpose(1, 2)', py: 'Wywołania łańcuchowe: view zwraca nowy widok tensora, transpose kolejny. Oryginalne liczby nie są kopiowane.', t: 'Podział na głowy', o: 'view zmienia tylko sposób patrzenia na liczby: 32 = 2 × 16. transpose przestawia wymiary, żeby głowa była przed T: [B, T, H, D] → [B, H, T, D]. Dalej każda głowa liczy się jak osobna macierz.',
    tr: '[32, 64, 32] → [32, 2, 64, 16].', pf: '[1, T, 32] → [1, 2, T, 16].', dc: '[1, 1, 32] → [1, 2, 1, 16].', x: 'blocks.0.attn.q', n: ['tensor'] },
  { f: 'model.py', s: 'k, v = cache.update(k, v)', t: 'Tu działa KV cache', o: 'Nowe K i V idą do pamięci, a dalej liczymy z całą historią. Ta jedna linia to cała różnica między generacją z pamięcią i bez.',
    tr: null, pf: 'Pamięć była pusta; po tej linii ma T wierszy. k i v się nie zmieniają.', dc: 'k i v z 1 wiersza stają się Tk wierszami: prompt + wszystko wygenerowane.', x: 'blocks.0.attn.k', n: ['kv-cache', 'decode'] },
  { f: 'model.py', s: 'causal = q.size(2) > 1', py: 'q.size(2) to długość wymiaru nr 2 (liczone od 0). Wynik porównania to zwykłe True albo False.', t: 'Maska tak czy nie', o: 'Jeśli zapytań jest więcej niż jedno, trzeba zakryć przyszłość. Przy jednym zapytaniu wszystko w pamięci to przeszłość.',
    tr: 'True: 64 zapytania.', pf: 'True: T zapytań.', dc: 'False: 1 zapytanie. Z is_causal=True PyTorch zakryłby wszystko poza pierwszym kluczem (maska wyrównana do lewego górnego rogu).', n: ['atencja'] },
  { f: 'model.py', s: 'y = F.scaled_dot_product_attention(', py: 'F to skrót z importu torch.nn.functional: funkcje bez własnych wag. Zapis „a if warunek else b” w dropout_p to operator warunkowy (?:).', t: 'Atencja jedną funkcją', o: 'Gotowa funkcja PyTorcha: softmax(Q Kᵀ / √D + maska) V. Na GPU wybiera szybkie jądro (FlashAttention), które nie zapisuje macierzy T×T w pamięci. Nie zwraca wag, dlatego do wizualizacji liczymy je funkcją attention_by_hand.',
    tr: 'Wynik [32, 2, 64, 16]. Z dropout_p, jeśli dropout > 0.', pf: 'Wynik [1, 2, T, 16].', dc: 'Wynik [1, 2, 1, 16]: średnia ważona wierszy V z pamięci.', x: 'blocks.0.attn.heads', n: ['atencja', 'matmul', 'softmax'] },
  { f: 'model.py', s: 'y = y.transpose(1, 2).contiguous().view(B, T, C)', py: 'contiguous() kopiuje liczby w nowej kolejności, bo view działa tylko na tensorze ułożonym w pamięci po kolei.', t: 'Sklejenie głów', o: 'Odwrotność podziału: [B, H, T, D] → [B, T, H, D] → [B, T, 32]. contiguous kopiuje liczby w nowym porządku, bo view wymaga ciągłej pamięci.',
    tr: '[32, 2, 64, 16] → [32, 64, 32].', pf: '[1, T, 32].', dc: '[1, 1, 32].', x: 'blocks.0.attn.y', n: ['tensor'] },
  { f: 'model.py', s: 'return self.proj(y)', t: 'Projekcja wyjściowa', o: 'Macierz 32×32 miesza wyniki obu głów. Wynik atencji zostanie dodany do wektora tokenu w bloku.',
    tr: '[32, 64, 32].', pf: '[1, T, 32].', dc: '[1, 1, 32].', x: 'blocks.0.attn.proj', n: ['matmul'] },
  { f: 'model.py', s: 'self.fc = nn.Linear(cfg.n_embd, 4 * cfg.n_embd)', t: 'Warstwa 32 → 128', o: '128 neuronów, każdy z 32 wagami i biasem. Rozszerzenie 4× to standard od pierwszego transformera.',
    tr: 'Uczy się.', pf: 'Stałe wagi.', dc: 'Stałe wagi.', n: ['neuron', 'matmul'] },
  { f: 'model.py', s: 'return self.drop(self.proj(self.act(self.fc(x))))', py: 'Zagnieżdżone wywołania czyta się od środka: najpierw fc, potem act, proj, drop.', t: 'MLP w jednej linii', o: 'Czytaj od środka: fc (32 → 128), GELU, proj (128 → 32), dropout. Każdy token przechodzi osobno.',
    tr: '[32, 64, 32] → [32, 64, 128] → [32, 64, 32].', pf: '[1, T, 128] w środku.', dc: '[1, 1, 128] w środku: macierz razy wektor.', x: 'blocks.0.mlp.act', n: ['mlp', 'aktywacja'] },
  { f: 'model.py', s: 'x = x + self.attn(self.ln1(x), cache)', py: 'Zwykłe + na tensorach dodaje je element po elemencie, całe [B, T, C] naraz.', t: 'Pierwsza połowa bloku', o: 'LayerNorm, atencja, dodanie wyniku do x (połączenie rezydualne). cache przechodzi dalej do atencji.',
    tr: 'cache = None.', pf: 'cache = pamięć tego bloku, jeszcze pusta.', dc: 'cache = pamięć tego bloku z historią.', x: 'blocks.0.po_attn', n: ['blok', 'layernorm', 'atencja'] },
  { f: 'model.py', s: 'x = x + self.mlp(self.ln2(x))', t: 'Druga połowa bloku', o: 'LayerNorm, MLP, dodanie. Bez pamięci: MLP nie patrzy na inne tokeny.',
    tr: '[32, 64, 32].', pf: '[1, T, 32].', dc: '[1, 1, 32].', x: 'blocks.0', n: ['blok', 'mlp'] },
  { f: 'model.py', s: 'self.tok_emb = nn.Embedding(', t: 'Tabela tokenów', o: 'Macierz [128, 32]: wiersz na każdy token ze słownika.', tr: 'Uczy się (także przez lm_head).', pf: 'Stała.', dc: 'Stała.', n: ['embedding'] },
  { f: 'model.py', s: 'self.pos_emb = nn.Embedding(', t: 'Tabela pozycji', o: 'Macierz [64, 32]: wiersz na każdą pozycję w kontekście. Bez niej atencja nie odróżniłaby „Ala ma kota” od „kota ma Ala”. Nowsze modele zamiast tabeli obracają Q i K (RoPE).',
    tr: 'Uczy się.', pf: 'Stała.', dc: 'Stała.', n: ['embedding'] },
  { f: 'model.py', s: 'self.lm_head.weight = self.tok_emb.weight', t: 'Wspólne wagi', o: 'lm_head używa tej samej macierzy co embedding. Logit tokenu = podobieństwo wektora wyjściowego do embeddingu tego tokenu. Mniej wag, lepsze uczenie na małych danych.',
    tr: 'Gradient do tej macierzy płynie z dwóch stron: z wejścia i z wyjścia.', pf: 'Ta sama macierz czytana dwa razy.', dc: 'Ta sama macierz czytana dwa razy.', n: ['wyjscie', 'embedding'] },
  { f: 'model.py', s: 'nn.init.normal_(m.weight, mean=0.0, std=0.02)', py: 'Podkreślenie na końcu nazwy (normal_) to w PyTorchu umowa: funkcja zmienia tensor w miejscu.', t: 'Losowy start', o: 'Wszystkie wagi zaczynają jako małe losowe liczby. Dlatego na początku logity są prawie równe, a strata ≈ ln(128) = 4,85.',
    tr: 'Wykonuje się raz, przy tworzeniu modelu.', pf: null, dc: null, n: ['trening', 'strata'] },
  { f: 'model.py', s: 'pos = torch.arange(start_pos, start_pos + T', py: 'torch.arange(a, b) to tensor z liczbami a, a+1, ..., b-1, jak range w Pythonie.', t: 'Numery pozycji', o: 'Lista pozycji tokenów z wejścia. W decode nie zaczyna się od zera.',
    tr: '0, 1, ..., 63.', pf: '0, 1, ..., T-1.', dc: 'Jedna liczba: start_pos, np. 23, 24, 25 w kolejnych krokach.', n: ['embedding'] },
  { f: 'model.py', s: 'x = self.tok_emb(idx) + self.pos_emb(pos)', py: 'Dodawanie tensorów różnych kształtów: [B, T, C] + [T, C]. PyTorch dopasowuje od prawej i powiela brakujący wymiar B (broadcasting).', t: 'Embedding', o: 'Dwa pobrania wierszy z tabel i suma. pos_emb ma kształt [T, 32], a tok_emb [B, T, 32]: PyTorch sam powiela pozycje dla każdego tekstu w batchu (broadcasting).',
    tr: '[32, 64] → [32, 64, 32].', pf: '[1, T] → [1, T, 32].', dc: '[1, 1] → [1, 1, 32].', x: 'x0', n: ['embedding', 'tensor'] },
  { f: 'model.py', s: 'x = block(x, caches[i] if caches is not None else None)', py: 'Linię wyżej: for i, block in enumerate(self.blocks) to pętla z licznikiem (enumerate daje pary numer, element). „a if warunek else b” to ?: z C# i JS, None to null.', t: 'Bloki jeden po drugim', o: 'Wynik bloku 0 to wejście bloku 1. Każdy blok dostaje swoją pamięć KV.',
    tr: 'Bez pamięci.', pf: 'caches[i] to pusta pamięć bloku i.', dc: 'caches[i] z historią.', x: 'blocks.1', n: ['blok'] },
  { f: 'model.py', s: 'x = self.ln_f(x)', t: 'Ostatni LayerNorm', o: 'Normalizacja przed wyjściem.', tr: '[32, 64, 32].', pf: '[1, T, 32].', dc: '[1, 1, 32].', x: 'ln_f', n: ['layernorm'] },
  { f: 'model.py', s: 'logits = self.lm_head(x)', py: 'Wszystkie warstwy przyjmują tensory o dowolnej liczbie wymiarów na przodzie; liczą na ostatnim.', t: 'Logity', o: 'Mnożenie przez macierz [128, 32]ᵀ: dla każdej pozycji 128 liczb, po jednej na token ze słownika. To jest wyjście modelu.',
    tr: '[32, 64, 128]: 2048 rozkładów do porównania z celem.', pf: '[1, T, 128]; potrzebny tylko ostatni wiersz.', dc: '[1, 1, 128]: jeden rozkład.', x: 'lm_head', n: ['wyjscie', 'matmul'] },
  { f: 'model.py', s: 'loss = F.cross_entropy(', py: 'view(-1, V): -1 znaczy „policz sam”, więc [B, T, V] staje się [B·T, V]. Funkcja zwraca tensor z jedną liczbą.', t: 'Strata', o: 'Spłaszcza [B, T, V] do [B·T, V] i cele do [B·T]. Dla każdej pozycji: −ln(softmax(logity)[poprawny token]), potem średnia. Jedna liczba, od której zaczyna się backward.',
    tr: 'Jedna liczba, np. 0,33 pod koniec treningu.', pf: null, dc: null, n: ['strata', 'softmax'] },
  { f: 'model.py', s: 'return [KVCache(batch_size', py: '[wyrażenie for _ in kolekcja] to lista składana, jak Select w LINQ albo map w JS. _ to nazwa nieużywanej zmiennej.', t: 'Pamięć dla każdego bloku', o: 'Lista pustych pamięci, po jednej na blok.', tr: null, pf: 'Wołane przed prefill.', dc: 'Niewołane; decode używa pamięci z prefill. Wyjątek: przesunięcie okna.', n: ['kv-cache'] },

  // ---------------- train.py ----------------
  { f: 'train.py', s: 'if __name__ == "__main__":', t: 'Start programu', o: 'python train.py uruchamia main(). Gdy inny plik zaimportuje train.py, ten blok się nie wykona.', tr: 'Uruchamia trening.', pf: null, dc: null, py: 'Odpowiednik static void Main w C#.', n: ['uruchom'] },
  { f: 'train.py', s: 'tok = Tokenizer.train(text, args.slownik)', t: 'Nauka tokenizera', o: 'Liczenie najczęstszych par znaków w korpusie, do 128 tokenów. Bez sieci neuronowej, kilka sekund.', tr: 'Raz, przed treningiem.', pf: null, dc: null, n: ['tokenizer'] },
  { f: 'train.py', s: 'data = torch.tensor(tok.encode(text)', t: 'Korpus jako tensor', o: 'Cały tekst jako jeden długi tensor id: 212 555 liczb.', tr: 'Raz.', pf: null, dc: null, n: ['tokenizer', 'tensor'] },
  { f: 'train.py', s: 'ix = torch.randint(', t: 'Losowe okna', o: '32 losowe miejsca startu w tekście. Każdy krok widzi inne fragmenty.', tr: 'W każdym kroku.', pf: null, dc: null, n: ['trening'] },
  { f: 'train.py', s: 'x = torch.stack([d[i:i + cfg.block_size]', py: 'Lista składana wycinków d[i:i+64], po jednym dla każdego i z ix. torch.stack skleja 32 tensory [64] w jeden [32, 64].', t: 'Wejście', o: '32 okna po 64 tokeny ułożone w macierz [32, 64].', tr: 'Batch wejściowy.', pf: null, dc: null, n: ['tensor', 'trening'] },
  { f: 'train.py', s: 'y = torch.stack([d[i + 1:i + 1 + cfg.block_size]', py: 'Ten sam wycinek przesunięty o 1: od i+1 do i+64.', t: 'Cel: przesunięcie o 1', o: 'Te same okna, ale o jeden token dalej. Na pozycji t celem jest token t+1. Całe „nadzorowanie” w treningu LLM to właśnie to przesunięcie: tekst sam jest swoim nauczycielem.',
    tr: 'Cele [32, 64].', pf: null, dc: null, n: ['trening', 'strata'] },
  { f: 'train.py', s: 'opt = torch.optim.AdamW(', t: 'Optymalizator', o: 'AdamW: krok dla każdej wagi zależy od średniej jej gradientów i ich wielkości. weight_decay lekko ściąga wagi do zera.', tr: 'Tworzony raz.', pf: null, dc: null, n: ['adam'] },
  { f: 'train.py', s: 'def lr_at(step):', py: 'Funkcja w funkcji: widzi zmienną args z main. ** to potęgowanie, // dzielenie całkowite.', t: 'Harmonogram kroku uczenia', o: 'Przez 100 kroków lr rośnie od zera (rozgrzewka), potem maleje po kosinusie do 10%. Na początku duże kroki byłyby niestabilne, na końcu małe dopracowują wagi.', tr: 'W każdym kroku.', pf: null, dc: null, n: ['adam', 'gradient'] },
  { f: 'train.py', s: 'logits, loss = model(x, y)', py: 'model(x, y) woła model.forward(x, targets=y). Wynik to krotka, rozpakowana do dwóch zmiennych.', t: '1. forward', o: 'Ten sam forward co w inferencji, ale z celami: model zwraca też stratę. PyTorch zapamiętuje po drodze graf obliczeń do backward.', tr: 'logits [32, 64, 128], loss: jedna liczba.', pf: null, dc: null, x: 'lm_head', n: ['wyjscie', 'strata'] },
  { f: 'train.py', s: 'opt.zero_grad(set_to_none=True)', t: '2. czyszczenie gradientów', o: 'Gradienty w PyTorchu się sumują. Przed nowym backward trzeba wyzerować stare.', tr: 'W każdym kroku.', pf: null, dc: null, n: ['backprop'] },
  { f: 'train.py', s: 'loss.backward()', py: 'Metoda na tensorze straty. Nic nie zwraca: wypełnia pole .grad w każdej wadze modelu.', t: '3. backward', o: 'Autograd idzie od straty wstecz przez cały graf i dla każdej z 31 616 wag liczy pochodną straty. Wynik w p.grad.', tr: 'Gradienty dla wszystkich wag.', pf: null, dc: null, n: ['backprop', 'gradient'] },
  { f: 'train.py', s: 'torch.nn.utils.clip_grad_norm_(', t: 'Przycinanie gradientu', o: 'Jeśli długość całego gradientu przekracza 1, skalujemy go do 1. Chroni przed pojedynczym złym krokiem.', tr: 'W każdym kroku.', pf: null, dc: null, n: ['gradient'] },
  { f: 'train.py', s: 'opt.step()', t: '4. aktualizacja wag', o: 'Każda waga przesuwa się o mały krok przeciwnie do gradientu (z poprawkami AdamW). To jedyne miejsce, gdzie wagi się zmieniają.', tr: 'W każdym kroku.', pf: null, dc: null, n: ['adam', 'gradient'] },
  { f: 'train.py', s: 'def estimate_loss', py: 'Linię wyżej: @torch.no_grad() to dekorator: w funkcji PyTorch nie zapisuje operacji do liczenia gradientów. Funkcja jest zagnieżdżona w main, więc widzi jej zmienne (domknięcie, jak w JS).', t: 'Sprawdzian', o: 'Strata na 20 porcjach bez liczenia gradientów (no_grad). Porównanie train i val pokazuje, czy model się uczy reguł, czy wkuwa.', tr: 'Co 250 kroków.', pf: null, dc: null, n: ['trening'] },
  { f: 'train.py', s: 'torch.save(', t: 'Zapis modelu', o: 'Konfiguracja i wszystkie wagi do pliku model.pt. Generacja i trace.py wczytują go stąd.', tr: 'Na końcu.', pf: null, dc: null, n: ['trening'] },

  // ---------------- generate.py ----------------
  { f: 'generate.py', s: 'def generate(model, tok, prompt', t: 'Generacja', o: 'Cała generacja: prefill promptu, potem pętla decode. Zwraca tokeny promptu i nowe tokeny.', tr: null, pf: 'Pierwsza część funkcji.', dc: 'Pętla for w drugiej części.', py: '@torch.no_grad() linię wyżej to dekorator: owija funkcję tak, że PyTorch nie zapisuje operacji do gradientów. Szybciej i mniej pamięci.', n: ['prefill', 'decode'] },
  { f: 'generate.py', s: 'Config(**ck["config"])', t: 'Wczytanie modelu', o: 'Odtwarza model z pliku: najpierw pusty model z tą samą konfiguracją, potem wagi z load_state_dict.', tr: null, pf: 'Przed generacją.', dc: 'Przed generacją.', py: '** rozpakowuje słownik {"n_embd": 32, ...} w argumenty nazwane n_embd=32, ... .to(device) przenosi wagi na CPU albo GPU.', n: ['pytorch'] },
  { f: 'generate.py', s: 'return int(torch.argmax(logits))', py: 'int(...) zamienia tensor z jedną liczbą na zwykłą liczbę Pythona.', t: 'Temperatura 0', o: 'Bez losowania: zawsze token z największym logitem (generacja zachłanna).', tr: null, pf: 'Wybór pierwszego nowego tokenu z logitów prefill.', dc: 'Wybór w każdym kroku.', n: ['wyjscie'] },
  { f: 'generate.py', s: 'logits = logits.float().cpu() / temperature', t: 'Temperatura', o: 'Dzielenie logitów przed softmaksem. T < 1 powiększa różnice (pewniej), T > 1 zmniejsza (różnorodniej).', tr: null, pf: 'Dla pierwszego tokenu.', dc: 'Dla każdego tokenu.', n: ['softmax'] },
  { f: 'generate.py', s: 'logits[logits < v[-1]] = float("-inf")', py: 'Indeksowanie maską: logits < v[-1] daje tensor True/False tej samej długości, a przypisanie zmienia tylko pola z True.', t: 'top-k', o: 'Zostawia k najlepszych tokenów, reszcie daje −∞, więc po softmaksie mają 0. Chroni przed wylosowaniem bzdury z długiego ogona.', tr: null, pf: 'Opcjonalnie.', dc: 'Opcjonalnie.', n: ['softmax'] },
  { f: 'generate.py', s: 'probs = F.softmax(logits, dim=-1)', t: 'Prawdopodobieństwa', o: '128 liczb dodatnich, suma 1.', tr: null, pf: 'Rozkład pierwszego tokenu.', dc: 'Rozkład w kroku.', n: ['softmax'] },
  { f: 'generate.py', s: 'return int(torch.multinomial(', t: 'Losowanie', o: 'Losuje id zgodnie z prawdopodobieństwami: token z 30% wypada średnio co trzeci raz.', tr: null, pf: 'Pierwszy nowy token.', dc: 'Kolejny token.', n: ['wyjscie'] },
  { f: 'generate.py', s: 'ids = tok.encode(prompt)[-block:]', py: '[-block:] to ostatnie block elementów listy (ujemny indeks liczy od końca).', t: 'Kodowanie promptu', o: 'Jedyne kodowanie tekstu w generacji. Dalej krążą już same id.', tr: null, pf: 'Prompt → id.', dc: null, n: ['tokenizer'] },
  { f: 'generate.py', s: 'caches = model.new_caches(batch_size=1, device=device)', t: 'Pusta pamięć', o: 'Po jednej pamięci KV na blok, miejsce na 64 pozycje.', tr: null, pf: 'Przed prefill.', dc: null, n: ['kv-cache'] },
  { f: 'generate.py', s: 'logits, _ = model(x, caches=caches, start_pos=0)', t: 'PREFILL', o: 'Jedno przejście z całym promptem. Pamięć się wypełnia, logity są dla każdej pozycji.', tr: null, pf: 'x: [1, T], wynik [1, T, 128].', dc: null, x: 'lm_head', n: ['prefill'] },
  { f: 'generate.py', s: 'next_logits = logits[0, -1]', py: '[0, -1]: pierwszy tekst w batchu (jedyny), ostatnia pozycja. Wynik ma kształt [V].', t: 'Tylko ostatnia pozycja', o: 'Następny token zależy od logitów ostatniej pozycji. Pozostałe wiersze nie są potrzebne.', tr: null, pf: 'Z [1, T, 128] bierzemy [128].', dc: 'Z [1, 1, 128] bierzemy [128].', n: ['wyjscie', 'prefill'] },
  { f: 'generate.py', s: 'next_id = sample(next_logits', t: 'Wybór tokenu', o: 'Logity → id następnego tokenu.', tr: null, pf: 'Pierwszy nowy token powstaje z logitów prefill.', dc: 'Każdy kolejny.', n: ['wyjscie'] },
  { f: 'generate.py', s: 'if pos == block:', t: 'Pamięć pełna', o: 'Model zna pozycje tylko do 63. Zostawiamy ostatnie 32 tokeny i robimy dla nich prefill od nowa. Modele z RoPE mogą zamiast tego przesuwać okno w pamięci.', tr: null, pf: null, dc: 'Rzadko: gdy tekst dojdzie do 64 tokenów.', n: ['kv-cache'] },
  { f: 'generate.py', s: 'x = torch.tensor([[next_id]], device=device)', py: '[[next_id]] to lista w liście, więc tensor ma kształt [1, 1]: batch 1, jeden token.', t: 'Jeden token na wejściu', o: 'Tensor [1, 1]: batch 1, jeden token. Cała reszta tekstu jest w pamięci KV.', tr: null, pf: null, dc: 'Wejście kroku decode.', n: ['decode', 'tensor'] },
  { f: 'generate.py', s: 'logits, _ = model(x, caches=caches, start_pos=pos)', t: 'DECODE', o: 'Przejście z jednym tokenem na pozycji pos. Atencja dopisuje jego K i V do pamięci i patrzy na całą historię.', tr: null, pf: null, dc: '[1, 1] → [1, 1, 128].', x: 'lm_head', n: ['decode', 'kv-cache'] },
  { f: 'generate.py', s: '# [1, T, V] - T rośnie', t: 'Bez pamięci', o: 'Wersja do porównania: w każdym kroku cały tekst od nowa. Te same logity, dużo więcej liczenia.', tr: null, pf: null, dc: 'Gdyby nie było KV cache, tak wyglądałby każdy krok.', n: ['kv-cache'] },

  // ---------------- tokenizer.py ----------------
  { f: 'tokenizer.py', s: 'PODZIAL = re.compile(', py: 'r"..." to surowy napis: backslash nie jest znakiem ucieczki, wygodne w wyrażeniach regularnych.', t: 'Podział na kawałki', o: 'Wyrażenie regularne jak w GPT-2: słowo ze spacją z przodu, liczba, interpunkcja, białe znaki. Sklejenia nie przekraczają granic kawałków.', tr: 'Przy kodowaniu korpusu.', pf: 'Przy kodowaniu promptu.', dc: null, n: ['tokenizer'] },
  { f: 'tokenizer.py', s: 'vocab = sorted(set(text))', t: 'Słownik startowy', o: 'Wszystkie różne znaki z korpusu: 47.', tr: 'Raz.', pf: null, dc: null, n: ['tokenizer'] },
  { f: 'tokenizer.py', s: 'pary[para] += ile', py: 'Counter to słownik, który dla brakującego klucza zwraca 0, więc += działa od razu. Kluczem może być krotka (a, b).', t: 'Liczenie par', o: 'Dla każdego kawałka i każdej pary sąsiednich tokenów dodajemy, ile razy kawałek wystąpił.', tr: 'Raz na każde sklejenie.', pf: null, dc: null, n: ['tokenizer'] },
  { f: 'tokenizer.py', s: 'para = max(pary, key=pary.get)', py: 'max z parametrem key: element, dla którego key(element) jest największe, jak MaxBy w LINQ.', t: 'Najczęstsza para', o: 'Pierwszą w MiniGPT była para „j”+„e”, potem „i”+„e”, potem „·”+„je”.', tr: 'Raz na każde sklejenie.', pf: null, dc: null, n: ['tokenizer'] },
  { f: 'tokenizer.py', s: 'vocab.append(vocab[para[0]] + vocab[para[1]])', py: 'append dodaje na koniec listy (Add w C#, push w JS). + na napisach skleja je.', t: 'Nowy token', o: 'Tekst nowego tokenu to sklejone teksty pary; id to kolejny wolny numer.', tr: 'Raz na każde sklejenie.', pf: null, dc: null, n: ['tokenizer'] },
  { f: 'tokenizer.py', s: 'para = min(zip(ids, ids[1:]), key=lambda p: self.rank.get(p, 10**9))', py: 'zip(ids, ids[1:]) daje pary sąsiadów. lambda p: ... to funkcja anonimowa (p => ...). get(p, 10**9) zwraca 10⁹, gdy pary nie ma w słowniku.', t: 'Kolejność sklejeń przy kodowaniu', o: 'Przy kodowaniu sklejamy w tej samej kolejności, w jakiej tokenizer się uczył. Dzięki temu ten sam tekst zawsze daje te same tokeny.', tr: 'Przy kodowaniu korpusu.', pf: 'Przy kodowaniu promptu.', dc: null, n: ['tokenizer'] },
  { f: 'tokenizer.py', s: 'def decode(self, ids', t: 'Dekodowanie', o: 'id → tekst: sklejenie tekstów tokenów.', tr: 'Tylko do podglądu próbek.', pf: null, dc: 'Każdy nowy token zamienia się w tekst na ekranie.', n: ['tokenizer'] },
];

// ---------- kolorowanie składni (proste) ----------
const SLOWA = new Set('def class return if else elif for in import from while not and or None True False with as lambda assert break is self'.split(' '));
function koloruj(linie) {
  let doc = false;
  return linie.map(l => {
    const potr = (l.match(/"""/g) || []).length;
    if (doc || (potr && l.trim().startsWith('"""'))) {
      const html = `<span class="k-kom">${esc(l)}</span>`;
      if (potr % 2 === 1) doc = !doc;
      return html;
    }
    const m = l.match(/^((?:[^#"']|"[^"]*"|'[^']*')*)(#.*)?$/) || [l, l, ''];
    const kod = m[1].split(/("[^"]*"|'[^']*'|\b[A-Za-z_]\w*\b|\b\d+\.?\d*\b)/).map((x, i) => {
      if (i % 2 === 0) return esc(x);
      if (x[0] === '"' || x[0] === "'") return `<span class="k-str">${esc(x)}</span>`;
      if (/^\d/.test(x)) return `<span class="k-lic">${x}</span>`;
      return SLOWA.has(x) ? `<span class="k-sl">${x}</span>` : x;
    }).join('');
    return kod + (m[2] ? `<span class="k-kom">${esc(m[2])}</span>` : '');
  });
}

let KOD_SKOK = false;   // po skoku z innej strony przewiń kod do wybranej linii
// mapa: plik -> {numer linii: adnotacja}
const ADN_LINIE = {};
for (const a of ADN) {
  const linie = (SLAD.zrodla[a.f] || '').split('\n');
  const nr = linie.findIndex(l => l.includes(a.s));
  if (nr >= 0) { (ADN_LINIE[a.f] ||= {})[nr] = a; a.nr = nr; }
}

function vizAdn(a, tryb) {
  if (!a.x || (tryb === 'trening' ? a.tr : tryb === 'prefill' ? a.pf : a.dc) == null) return '';
  const d = dane(tryb), T0 = d.R[a.x];
  if (!T0) return '';
  const M = T0.s.length === 3 ? plaster(T0, a.h ?? 0) : T0;
  const w = M.s[0] === d.T ? etW(d) : M.s[0] === d.Tk ? etK(d) : null;
  return `<div class="adn-viz">${mapa(M, { w, kom: 5, typ: a.typ || 'div', max: a.typ === 'seq' ? 1 : undefined, zw: w && M.s[0] === d.T ? d.wybr : null })}
    <p class="mala"><code>${esc(a.x)}</code>${T0.s.length === 3 ? ', głowa ' + (a.h ?? 0) : ''}: kształt [${T0.s.join(', ')}]${tryb === 'trening' ? ' (1 okno zamiast 32)' : ''}</p></div>`;
}

strona({
  id: 'kod', t: 'Kod linia po linii', g: 'kod',
  r() {
    const pliki = ['model.py', 'train.py', 'generate.py', 'tokenizer.py'];
    const f = pliki.includes(S.plik) ? S.plik : 'model.py';
    const linie = SLAD.zrodla[f].replace(/\n$/, '').split('\n'), kol = koloruj(linie), adn = ADN_LINIE[f] || {};
    let nr = S.linia;
    if (nr == null || nr >= linie.length) nr = +Object.keys(adn)[0];
    const a = adn[nr];
    const kropki = x => ['tr', 'pf', 'dc'].map(k => `<i class="${k}${x[k] == null ? ' nie' : ''}"></i>`).join('');
    return `
    <h1>Kod linia po linii</h1>
    <p class="lead">Prawdziwy kod z <code>mini_llm/</code>. Linie z kropkami są opisane; kliknij, żeby zobaczyć, co robią w treningu, w prefill i w decode, z kształtami i prawdziwymi liczbami.
    Kropki: <span class="leg"><i class="tr"></i>trening <i class="pf"></i>prefill <i class="dc"></i>decode</span>, pusta: linia się nie wykonuje.</p>
    <div class="zakladki">${pliki.map(p => `<button class="${p === f ? 'akt' : ''}" data-plik="${p}">${p}</button>`).join('')}</div>
    <div class="kod-uklad">
      <div class="kod" role="list">${kol.map((h, i) => {
        const x = adn[i];
        return `<div class="ln${x ? ' adn' : ''}${i === nr ? ' zazn' : ''}"${x ? ` data-linia="${i}" role="button" tabindex="0"` : ''}><span class="nr">${i + 1}</span><span class="kr">${x ? kropki(x) : ''}</span><code>${h || ' '}</code></div>`;
      }).join('')}</div>
      <aside class="adn-panel" id="adn-panel">${a ? `
        <p class="mala">${esc(f)}, linia ${nr + 1}</p>
        <h2>${esc(a.t)}</h2>
        <pre class="kod-wycinek">${esc(linie[nr].trim())}</pre>
        <p>${esc(a.o)}</p>
        ${a.py ? `<div class="py"><h3>Składnia Pythona</h3><p>${esc(a.py)}</p><p class="mala"><a href="#python">Python dla programisty</a></p></div>` : ''}
        ${trzyTryby({
          tr: a.tr == null ? null : `<p>${esc(a.tr)}</p>${vizAdn(a, 'trening')}`,
          pf: a.pf == null ? null : `<p>${esc(a.pf)}</p>${vizAdn(a, 'prefill')}`,
          dc: a.dc == null ? null : `<p>${esc(a.dc)}</p>${vizAdn(a, 'decode')}`,
        }, S.tryb)}
        ${a.n ? nizej(a.n) : ''}
        ${legenda()}
        <p class="mala"><button class="mini" data-adn="-1">← poprzednia opisana</button> <button class="mini" data-adn="1">następna opisana →</button></p>` : `
        <p class="mala">${esc(f)}, linia ${nr + 1}</p><h2>Linia bez osobnego opisu</h2>
        <pre class="kod-wycinek">${esc(linie[nr].trim() || '(pusta)')}</pre>
        <p>Opisane są linie z kropkami. Przejdź do najbliższej:</p>
        <p><button class="mini" data-adn="-1">← poprzednia opisana</button> <button class="mini" data-adn="1">następna opisana →</button></p>`}
      </aside>
    </div>`;
  },
  po(el) {
    el.querySelectorAll('[data-plik]').forEach(b => b.onclick = () => { S.plik = b.dataset.plik; S.linia = null; KOD_SKOK = true; odswiez(); });
    el.querySelectorAll('[data-linia]').forEach(b => {
      const idz = () => { S.linia = +b.dataset.linia; odswiez(); if (innerWidth < 1100) document.getElementById('adn-panel').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); };
      b.onclick = idz;
      b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); idz(); } };
    });
    el.querySelectorAll('[data-adn]').forEach(b => b.onclick = () => {
      const nry = Object.keys(ADN_LINIE[S.plik] || {}).map(Number).sort((x, y) => x - y);
      const teraz = S.linia ?? nry[0], dk = +b.dataset.adn;
      const nast = dk > 0 ? nry.find(n => n > teraz) : nry.filter(n => n < teraz).pop();
      if (nast != null) { S.linia = nast; KOD_SKOK = true; odswiez(); }
    });
    const z = el.querySelector('.ln.zazn'), kb = el.querySelector('.kod');
    if (z && kb && KOD_SKOK) { kb.scrollTop = z.offsetTop - kb.clientHeight / 3; KOD_SKOK = false; }
  },
});

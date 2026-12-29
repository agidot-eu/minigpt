"""
Tokenizer BPE (Byte Pair Encoding) w wersji szkolnej.

Model nie widzi liter ani słów, tylko liczby całkowite: identyfikatory tokenów.
GPT-3.5 używa BPE na bajtach z ~100 tys. tokenów. Tu robimy to samo na znakach,
ze 160 tokenami (tak samo jak w kursie, części 15 i 19):

  1. Na start każdy znak to osobny token.
  2. Liczymy, która para sąsiednich tokenów występuje najczęściej (np. "k" + "o").
  3. Sklejamy ją w nowy token ("ko") i powtarzamy, aż słownik ma vocab_size pozycji.

Częste słowa stają się jednym tokenem (" kot"), rzadkie zostają w kawałkach.
"""
import json
import re
from collections import Counter
from pathlib import Path

# Jak w GPT-2: tekst najpierw tniemy na kawałki (słowo ze spacją z przodu,
# liczba, interpunkcja, białe znaki), a sklejenia BPE robimy tylko wewnątrz
# kawałka. Dzięki temu token nie łączy końca jednego słowa z początkiem następnego.
PODZIAL = re.compile(r" ?[^\W\d_]+| ?\d+| ?[^\s\w]+|\s+")


def _sklej(ids: list[int], para: tuple[int, int], nowy: int) -> list[int]:
    """Zamienia każde wystąpienie pary (a, b) w liście na jeden nowy token."""
    out, i = [], 0
    while i < len(ids):
        if i + 1 < len(ids) and (ids[i], ids[i + 1]) == para:
            out.append(nowy)
            i += 2
        else:
            out.append(ids[i])
            i += 1
    return out


class Tokenizer:
    def __init__(self, vocab: list[str], merges: list[tuple[int, int]]):
        self.vocab = vocab                                # id -> tekst tokenu
        self.merges = [tuple(m) for m in merges]          # sklejenia w kolejności nauki
        self.n_chars = len(vocab) - len(merges)           # pierwsze id to pojedyncze znaki
        self.rank = {m: i for i, m in enumerate(self.merges)}
        self.char_id = {vocab[i]: i for i in range(self.n_chars)}
        self._pamiec = {}                                 # kawałek -> ids (przyspiesza)

    @classmethod
    def train(cls, text: str, vocab_size: int = 160) -> "Tokenizer":
        vocab = sorted(set(text))                         # krok 1: same znaki
        char_id = {c: i for i, c in enumerate(vocab)}
        slowa = Counter(PODZIAL.findall(text))            # kawałek -> ile razy w tekście
        podzial = {w: [char_id[c] for c in w] for w in slowa}
        merges = []
        while len(vocab) < vocab_size:
            pary = Counter()                              # krok 2: policz pary
            for w, ile in slowa.items():
                ids = podzial[w]
                for para in zip(ids, ids[1:]):
                    pary[para] += ile
            if not pary:
                break
            para = max(pary, key=pary.get)                # najczęstsza para
            nowy = len(vocab)
            vocab.append(vocab[para[0]] + vocab[para[1]])  # krok 3: nowy token
            merges.append(para)
            for w in slowa:
                podzial[w] = _sklej(podzial[w], para, nowy)
        return cls(vocab, merges)

    def _encode_kawalek(self, kawalek: str) -> list[int]:
        if kawalek in self._pamiec:
            return self._pamiec[kawalek]
        ids = [self.char_id[c] for c in kawalek if c in self.char_id]   # nieznane znaki pomijamy
        while len(ids) >= 2:
            # sklejamy tę parę, której model nauczył się najwcześniej
            para = min(zip(ids, ids[1:]), key=lambda p: self.rank.get(p, 10**9))
            if para not in self.rank:
                break
            ids = _sklej(ids, para, self.n_chars + self.rank[para])
        self._pamiec[kawalek] = ids
        return ids

    def encode(self, text: str) -> list[int]:
        """Tekst -> lista id tokenów."""
        out = []
        for kawalek in PODZIAL.findall(text):
            out.extend(self._encode_kawalek(kawalek))
        return out

    def decode(self, ids: list[int]) -> str:
        """Lista id -> tekst. W generacji to jedyna praca tokenizera."""
        return "".join(self.vocab[i] for i in ids)

    def save(self, path: Path) -> None:
        Path(path).write_text(json.dumps(
            {"vocab": self.vocab, "merges": self.merges}, ensure_ascii=False), encoding="utf-8")

    @classmethod
    def load(cls, path: Path) -> "Tokenizer":
        d = json.loads(Path(path).read_text(encoding="utf-8"))
        return cls(d["vocab"], d["merges"])

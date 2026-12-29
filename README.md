# MiniGPT od środka

Mały model językowy (PyTorch), ten sam, który powstaje w ostatniej części [kursu](https://agidot-eu.github.io/minigpt/kurs/), i interaktywna strona, która liczy ten sam model
w przeglądarce i pokazuje każdy krok: tokeny, wymiary, atencję, MLP, trening, prefill, decode i KV cache,
a pod spodem fundamenty: wektory, tensory, mnożenie macierzy, sieć wielowarstwową i gradient.
Dla programisty, który słabo zna Pythona i modele językowe.

Strona: https://agidot-eu.github.io/minigpt/. Kurs od jednego neuronu do małego LLM, linia po linii: https://agidot-eu.github.io/minigpt/kurs/. Wpis na blogu: [Jak działa LLM od środka](https://agidot.eu/blog/minigpt-jak-dziala-llm/).

Model: 2 bloki, 2 głowy atencji, wektor 32 liczb, 64 neurony w MLP, kontekst 64 tokeny, słownik 160 tokenów, 30 880 wag.
Budowa jak w nowych modelach: RoPE, RMSNorm, SwiGLU, bez biasów.

| folder | co jest |
|---|---|
| `wizualizacja/` | strona statyczna bez bibliotek i bez budowania; `silnik.js` liczy model w JavaScripcie, `slad.js` to wagi i zapisane tensory |
| `wizualizacja/kurs/` | kurs w 19 częściach: neuron, sieć, nauka, tokeny, embedding, uwaga i na końcu cały mały model; statyczny, bez bibliotek, programy w PyTorchu w `kod/` |
| `mini_llm/` | model w PyTorchu: tokenizer, trening, generacja, zrzut tensorów dla strony; w `wyniki/` wytrenowany model |

## Uruchomienie strony

```
python -m http.server 8250 --directory wizualizacja
```

i wejdź na http://localhost:8250. Model liczy się w przeglądarce, serwer tylko podaje pliki.

## Własny trening

Instalacja i opcje są w [mini_llm/README.md](mini_llm/README.md). W skrócie:

```
cd mini_llm
python train.py      # około 2 minuty na CPU
python trace.py      # zapisuje nowe liczby do wizualizacja/slad.js
```

## Publikacja na GitHub Pages

Po ustawieniu **Settings > Pages > Source: GitHub Actions** każdy push na `main` publikuje folder `wizualizacja/`
(`.github/workflows/pages.yml`).

## Licencja

[MIT](LICENSE)

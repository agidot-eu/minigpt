# MiniGPT

Najmniejszy sensowny model językowy w stylu GPT, do nauki. Architektura jak w GPT-2/GPT-3,
tylko mała: 2 bloki, 2 głowy atencji, wektor 32 liczb, kontekst 64 tokeny, słownik 128 tokenów,
31 616 wag. Atencja przez gotowe `F.scaled_dot_product_attention`.

| plik | co robi |
|---|---|
| `tekst.py` | tekst testowy: mały świat osób, zwierząt i miejsc z pytaniami „Gdzie jest…?” |
| `tokenizer.py` | tokenizer BPE (jak w GPT-2, tylko na znakach zamiast bajtów) |
| `model.py` | model: embedding, bloki (LayerNorm, atencja z KV cache, MLP), lm_head |
| `train.py` | pętla treningu: forward, zero_grad, backward, step (AdamW) |
| `generate.py` | generacja: PREFILL i DECODE z KV cache, losowanie z temperaturą i top-k |
| `trace.py` | zrzut prawdziwych tensorów do `../wizualizacja/slad.js` |

## Instalacja

Python 3.10 lub nowszy. PyTorch z obsługą karty NVIDIA (sprawdź wersję CUDA na
https://pytorch.org/get-started/locally/, poniżej CUDA 12.4):

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install torch --index-url https://download.pytorch.org/whl/cu124
```

Bez karty NVIDIA (sam procesor): `pip install torch --index-url https://download.pytorch.org/whl/cpu`.

## Uruchomienie

```powershell
python train.py                 # trening; sam wybiera CUDA, MPS (Mac) albo CPU
python generate.py              # dokończenie promptu o psie na łące
python generate.py --pokaz      # 5 najlepszych kandydatów w każdym kroku
python generate.py --porownaj   # z KV cache i bez: te same logity, inny koszt
python trace.py                 # nowe liczby do wizualizacji
```

Trening domyślnie: 4000 kroków po 32 okna × 64 tokeny. Na zwykłym CPU trwa około 3 minut
(strata 4,87 → 0,32); na GPU będzie szybciej, ale model jest tak mały, że karta się nie rozgrzeje.
Wyniki trafiają do `wyniki/` (model, tokenizer, historia treningu).

Inne opcje: `--kroki 6000`, `--tekst moj_tekst.txt` (własny tekst), `--urzadzenie cpu`,
`generate.py --prompt "..." --temperatura 0 --tokeny 30 --top_k 5 --seed 1`.

## Co sprawdzić po treningu

```powershell
python generate.py --prompt "Kuba ma lisa. Lis czeka pod stołem. Gdzie jest lis? Lis jest" --temperatura 0
```

Model musi skopiować miejsce z drugiego zdania („pod stołem”). Zmień miejsce i sprawdź znowu.
Tę umiejętność daje atencja; w wizualizacji widać, na które tokeny patrzy każda głowa.

## Wizualizacja

`../wizualizacja/index.html` liczy ten sam model w JavaScripcie na wagach z `slad.js`
(zgodność z PyTorchem do 0,0001 w logitach). Otwórz przez lokalny serwer:

```powershell
python -m http.server 8250 --directory ..\wizualizacja
```

i wejdź na http://localhost:8250. Po ponownym treningu uruchom `trace.py`, żeby wizualizacja
pokazywała nowe wagi.

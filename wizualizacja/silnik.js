// silnik.js - MiniGPT w JavaScript.
// Ten sam algorytm co mini_llm/model.py, na wagach wytrenowanych w PyTorchu (slad.js).
// Przeglądarka liczy dowolny prompt sama; liczby z PyTorcha służą do sprawdzenia zgodności.
'use strict';

const SLAD = window.SLAD;
const CFG = SLAD.config;
const C = CFG.n_embd, NH = CFG.n_head, HD = C / NH, V = CFG.vocab_size, NL = CFG.n_layer, BLOK = CFG.block_size;

// ---------- tensory: {s: kształt, d: Float32Array}, układ wierszowy ----------
const ten = (s, d) => ({ s, d: d || new Float32Array(s.reduce((a, b) => a * b, 1)) });
const zJson = t => ({ s: t.s, d: Float32Array.from(t.d, x => (x === null ? -Infinity : x)) });

const W = {};
for (const [n, t] of Object.entries(SLAD.wagi)) W[n] = zJson(t);
W['lm_head.weight'] = W['tok_emb.weight'];     // ta sama macierz (weight tying)

// fragment tensora: macierz [R, K] z tensora [A, R, K] dla indeksu a
const plaster = (t, a) => {
  const [, r, k] = t.s;
  return ten([r, k], t.d.subarray(a * r * k, (a + 1) * r * k));
};
const wiersz = (t, i) => {
  const k = t.s[t.s.length - 1];
  return t.d.subarray(i * k, (i + 1) * k);
};

// y = x W^T + b   x: [T, wej], W: [wyj, wej] (tak jak nn.Linear)
function linear(x, w, b) {
  const [T, n] = x.s, m = w.s[0], y = ten([T, m]);
  for (let t = 0; t < T; t++) {
    for (let o = 0; o < m; o++) {
      let s = b ? b.d[o] : 0;
      for (let i = 0; i < n; i++) s += x.d[t * n + i] * w.d[o * n + i];
      y.d[t * m + o] = s;
    }
  }
  return y;
}

function layernorm(x, g, b, eps = 1e-5) {
  const [T, n] = x.s, y = ten([T, n]);
  for (let t = 0; t < T; t++) {
    let mu = 0, va = 0;
    for (let i = 0; i < n; i++) mu += x.d[t * n + i];
    mu /= n;
    for (let i = 0; i < n; i++) va += (x.d[t * n + i] - mu) ** 2;
    va /= n;
    const r = 1 / Math.sqrt(va + eps);
    for (let i = 0; i < n; i++) y.d[t * n + i] = (x.d[t * n + i] - mu) * r * g.d[i] + b.d[i];
  }
  return y;
}

function erf(x) {   // przybliżenie Abramowitza i Stegun 7.1.26, błąd < 2e-7
  const z = Math.abs(x), t = 1 / (1 + 0.3275911 * z);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
  return x < 0 ? -y : y;
}
const gelu = x => 0.5 * x * (1 + erf(x / Math.SQRT2));    // nn.GELU() w PyTorchu (dokładna wersja)
const dodaj = (a, b) => ten(a.s, a.d.map((x, i) => x + b.d[i]));

function softmax(arr, temp = 1) {
  const a = Array.from(arr, x => x / temp);
  const m = Math.max(...a);
  const e = a.map(x => (x === -Infinity ? 0 : Math.exp(x - m)));
  const s = e.reduce((p, q) => p + q, 0);
  return e.map(x => x / s);
}

// ---------- pamięć KV ----------
function nowaPamiec() {
  return Array.from({ length: NL }, () => ({ k: ten([NH, BLOK, HD]), v: ten([NH, BLOK, HD]), len: 0 }));
}

// ---------- jedno przejście przez model ----------
// ids: tokeny wejściowe, pam: pamięć KV (albo null), start: pozycja pierwszego tokenu.
// Zwraca słownik tensorów o tych samych nazwach co hooki w trace.py (bez wymiaru batch).
function forward(ids, pam, start = 0) {
  const T = ids.length, R = {};
  const te = ten([T, C]), pe = ten([T, C]);
  ids.forEach((id, t) => {
    te.d.set(wiersz(W['tok_emb.weight'], id), t * C);
    pe.d.set(wiersz(W['pos_emb.weight'], start + t), t * C);
  });
  R.tok_emb = te; R.pos_emb = pe;
  let x = dodaj(te, pe);
  R.x0 = x;

  for (let l = 0; l < NL; l++) {
    const p = `blocks.${l}.`;
    const a = layernorm(x, W[p + 'ln1.weight'], W[p + 'ln1.bias']); R[p + 'ln1'] = a;
    const qkv = linear(a, W[p + 'attn.qkv.weight'], W[p + 'attn.qkv.bias']); R[p + 'attn.qkv'] = qkv;

    // podział na Q, K, V i na głowy: [T, 3C] -> 3 x [H, T, D]
    const q = ten([NH, T, HD]), kn = ten([NH, T, HD]), vn = ten([NH, T, HD]);
    for (let h = 0; h < NH; h++) for (let t = 0; t < T; t++) for (let d = 0; d < HD; d++) {
      const j = (h * T + t) * HD + d, src = t * 3 * C + h * HD + d;
      q.d[j] = qkv.d[src]; kn.d[j] = qkv.d[src + C]; vn.d[j] = qkv.d[src + 2 * C];
    }

    // KV cache: dopisz nowe wiersze i weź całą historię
    let k = kn, v = vn, Tk = T;
    if (pam) {
      const m = pam[l];
      for (let h = 0; h < NH; h++) for (let t = 0; t < T; t++) {
        m.k.d.set(kn.d.subarray((h * T + t) * HD, (h * T + t + 1) * HD), (h * BLOK + m.len + t) * HD);
        m.v.d.set(vn.d.subarray((h * T + t) * HD, (h * T + t + 1) * HD), (h * BLOK + m.len + t) * HD);
      }
      m.len += T; Tk = m.len;
      k = ten([NH, Tk, HD]); v = ten([NH, Tk, HD]);
      for (let h = 0; h < NH; h++) {
        k.d.set(m.k.d.subarray(h * BLOK * HD, (h * BLOK + Tk) * HD), h * Tk * HD);
        v.d.set(m.v.d.subarray(h * BLOK * HD, (h * BLOK + Tk) * HD), h * Tk * HD);
      }
    }

    // atencja: scores = Q K^T / sqrt(D), maska, softmax, średnia ważona V
    const causal = T > 1, skala = 1 / Math.sqrt(HD);
    const sc = ten([NH, T, Tk]), wg = ten([NH, T, Tk]), hd = ten([NH, T, HD]);
    for (let h = 0; h < NH; h++) for (let i = 0; i < T; i++) {
      const rz = (h * T + i) * Tk;
      for (let j = 0; j < Tk; j++) {
        let s = 0;
        for (let d = 0; d < HD; d++) s += q.d[(h * T + i) * HD + d] * k.d[(h * Tk + j) * HD + d];
        sc.d[rz + j] = causal && j > i + (Tk - T) ? -Infinity : s * skala;
      }
      const pr = softmax(sc.d.subarray(rz, rz + Tk));
      for (let j = 0; j < Tk; j++) wg.d[rz + j] = pr[j];
      for (let d = 0; d < HD; d++) {
        let s = 0;
        for (let j = 0; j < Tk; j++) s += pr[j] * v.d[(h * Tk + j) * HD + d];
        hd.d[(h * T + i) * HD + d] = s;
      }
    }
    const y = ten([T, C]);   // sklejenie głów: [H, T, D] -> [T, C]
    for (let h = 0; h < NH; h++) for (let t = 0; t < T; t++) for (let d = 0; d < HD; d++)
      y.d[t * C + h * HD + d] = hd.d[(h * T + t) * HD + d];
    const ao = linear(y, W[p + 'attn.proj.weight'], W[p + 'attn.proj.bias']);
    Object.assign(R, {
      [p + 'attn.q']: q, [p + 'attn.k']: k, [p + 'attn.v']: v, [p + 'attn.scores']: sc,
      [p + 'attn.weights']: wg, [p + 'attn.heads']: hd, [p + 'attn.y']: y, [p + 'attn.proj']: ao, [p + 'attn']: ao,
    });
    x = dodaj(x, ao); R[p + 'po_attn'] = x;

    const b = layernorm(x, W[p + 'ln2.weight'], W[p + 'ln2.bias']); R[p + 'ln2'] = b;
    const fc = linear(b, W[p + 'mlp.fc.weight'], W[p + 'mlp.fc.bias']); R[p + 'mlp.fc'] = fc;
    const act = ten(fc.s, fc.d.map(gelu)); R[p + 'mlp.act'] = act;
    const pr = linear(act, W[p + 'mlp.proj.weight'], W[p + 'mlp.proj.bias']);
    R[p + 'mlp.proj'] = pr; R[p + 'mlp'] = pr;
    x = dodaj(x, pr); R[`blocks.${l}`] = x;
  }
  R.ln_f = layernorm(x, W['ln_f.weight'], W['ln_f.bias']);
  R.lm_head = linear(R.ln_f, W['lm_head.weight'], null);
  return R;
}

// ---------- losowanie ----------
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function wybierz(logity, temp, rnd) {
  if (temp === 0) return logity.indexOf(Math.max(...logity));
  const p = softmax(logity, temp);
  let r = rnd(), i = 0;
  while (i < p.length - 1 && (r -= p[i]) > 0) i++;
  return i;
}

// ---------- tokenizer BPE (jak tokenizer.py) ----------
const TOK = SLAD.tokenizer, VOC = TOK.vocab, NCH = TOK.n_chars;
const RANK = new Map(TOK.merges.map((m, i) => [m[0] + ',' + m[1], i]));
const ZNAK = new Map(VOC.slice(0, NCH).map((c, i) => [c, i]));
const PODZIAL = / ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}_]+|\s+/gu;

function kodujKawalek(kaw, kroki) {
  let ids = [...kaw].map(c => ZNAK.get(c)).filter(x => x !== undefined);
  if (kroki) kroki.push({ ids: ids.slice() });
  while (ids.length >= 2) {
    let naj = -1, r = Infinity;
    for (let i = 0; i < ids.length - 1; i++) {
      const q = RANK.get(ids[i] + ',' + ids[i + 1]);
      if (q !== undefined && q < r) { r = q; naj = i; }
    }
    if (naj < 0) break;
    const a = ids[naj], b = ids[naj + 1], nowy = NCH + r, out = [];
    for (let i = 0; i < ids.length; i++) {
      if (i < ids.length - 1 && ids[i] === a && ids[i + 1] === b) { out.push(nowy); i++; } else out.push(ids[i]);
    }
    ids = out;
    if (kroki) kroki.push({ ids: ids.slice(), para: [a, b], nowy, rank: r });
  }
  return ids;
}
const kawalki = tekst => tekst.match(PODZIAL) || [];
const koduj = tekst => kawalki(tekst).flatMap(k => kodujKawalek(k));
const dekoduj = ids => ids.map(i => VOC[i]).join('');

// ---------- generacja: prefill + decode ----------
// Zwraca listę kroków; krok 0 to prefill, kolejne to decode (1 token na wejściu).
function generuj(prompt, n = 12, temp = 0, seed = 1) {
  const ids = koduj(prompt).slice(-(BLOK - n));
  const pam = nowaPamiec(), rnd = mulberry32(seed), kroki = [];
  let R = forward(ids, pam, 0), pos = ids.length;
  kroki.push({ faza: 'prefill', wej: ids, start: 0, R, kontekst: ids.slice() });
  for (let k = 0; k < n; k++) {
    const ost = kroki[kroki.length - 1];
    ost.logity = Array.from(wiersz(ost.R.lm_head, ost.R.lm_head.s[0] - 1));
    ost.wybrany = wybierz(ost.logity, temp, rnd);
    if (k === n - 1 || pos >= BLOK) break;
    const kont = ost.kontekst.concat([ost.wybrany]);
    R = forward([ost.wybrany], pam, pos);
    kroki.push({ faza: 'decode', wej: [ost.wybrany], start: pos, R, kontekst: kont });
    pos++;
  }
  return kroki;
}

// ---------- zgodność z PyTorchem ----------
function zgodnosc() {
  const g = SLAD.generacja, kroki = generuj(g.prompt, g.nowe.length, 0);
  let maks = 0;
  kroki.forEach((k, i) => {
    const py = g.kroki[i] && g.kroki[i].akt.lm_head;
    if (!py) return;
    const js = k.R.lm_head;
    for (let j = 0; j < js.d.length; j++) maks = Math.max(maks, Math.abs(js.d[j] - py.d[j]));
  });
  const tr = forward(SLAD.trening.x, null, 0).lm_head, py = SLAD.trening.akt.lm_head;
  for (let j = 0; j < tr.d.length; j++) maks = Math.max(maks, Math.abs(tr.d[j] - py.d[j]));
  const tokeny = kroki.map(k => k.wybrany).join() === g.nowe.join();
  return { maks, tokeny };
}

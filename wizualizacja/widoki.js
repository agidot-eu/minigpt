// widoki.js - klocki wizualizacji: mapy cieplne, słupki, tokeny, wykresy.
'use strict';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tt = i => VOC[i].replace(/ /g, '·').replace(/\n/g, '↵');            // token na ekranie, spacja jako ·
const fx = (x, n = 2) => (x === -Infinity ? '−∞' : x === Infinity ? '∞' : x.toFixed(n).replace('-', '−').replace('.', ','));
const proc = (p, n = 1) => fx(p * 100, n) + '%';
const tysiace = n => n.toLocaleString('pl-PL');
// liczba z rzeczownikiem w dobrej formie: odm(5, 'token', 'tokeny', 'tokenów')
const odm = (n, f1, f2, f5) => `${tysiace(n)} ${n === 1 ? f1 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? f2 : f5}`;
const norma = a => Math.sqrt(Array.from(a).reduce((s, x) => s + x * x, 0));

// ---------- kolory z CSS (canvas potrzebuje rozwiązanych wartości) ----------
let KOL = null;
function kolory() {
  if (KOL) return KOL;
  const p = document.createElement('i');
  document.body.appendChild(p);
  const r = v => { p.style.color = `var(${v})`; return getComputedStyle(p).color.match(/[\d.]+/g).slice(0, 3).map(Number); };
  KOL = { bg: r('--bg'), ink: r('--ink'), neg: r('--neg'), pos: r('--pos'), plane: r('--plane'), soft: r('--soft'), zolty: r('--zolty') };
  p.remove();
  return KOL;
}
const mieszaj = (a, b, t) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`;
function kolorKomorki(v, typ, max) {
  const k = kolory();
  if (v === -Infinity) return null;
  if (typ === 'seq') return mieszaj(k.bg, k.ink, Math.min(1, Math.max(0, v / max)) * 0.92);
  const t = Math.min(1, Math.abs(v) / max);
  return mieszaj(k.bg, v < 0 ? k.neg : k.pos, Math.sqrt(t));
}

// ---------- dymek ----------
const dymek = document.createElement('div');
dymek.id = 'dymek';
document.body.appendChild(dymek);
function pokazDymek(e, html) {
  dymek.innerHTML = html;
  dymek.style.display = 'block';
  const x = Math.min(e.clientX + 14, innerWidth - dymek.offsetWidth - 8);
  const y = e.clientY + 18 + dymek.offsetHeight > innerHeight ? e.clientY - dymek.offsetHeight - 10 : e.clientY + 18;
  dymek.style.left = x + 'px';
  dymek.style.top = y + 'px';
}
const ukryjDymek = () => { dymek.style.display = 'none'; };

// ---------- rejestr rzeczy rysowanych po wstawieniu HTML ----------
let nrRys = 0;
const RYS = new Map();
const rejestruj = (typ, dane) => { const id = ++nrRys; RYS.set(id, { typ, ...dane }); return id; };

// Mapa cieplna macierzy M ({s:[R,K], d}).
// o: {w: etykiety wierszy, k: etykiety kolumn, typ: 'div'|'seq', max, kom: rozmiar komórki,
//     zw: zaznaczone wiersze, zk: zaznaczone kolumny, klik(r,c), opis(r,c,v)}
function mapa(M, o = {}) {
  const id = rejestruj('mapa', { M, o });
  return `<div class="mapa${o.klik ? ' klikalna' : ''}" data-r="${id}"></div>`;
}

function rysujMape(el, { M, o }) {
  const [R, K] = M.s.length === 1 ? [1, M.s[0]] : M.s;
  const typ = o.typ || 'div';
  let max = o.max;
  if (!max) { max = 1e-9; for (const v of M.d) if (v !== -Infinity) max = Math.max(max, Math.abs(v)); }
  const ctx0 = document.createElement('canvas').getContext('2d');
  ctx0.font = '12px "JetBrains Mono", monospace';
  const szer = l => (l ? Math.max(...l.map(s => ctx0.measureText(s).width)) + 8 : 0);
  const lw = szer(o.w), dost = Math.max(120, el.clientWidth - lw - 2);
  const kom = o.staly ? o.kom : Math.max(2, Math.min(o.kom || 16, Math.floor(dost / K)));
  const kw = kom, kh = o.wys || (R === 1 || o.w ? Math.max(kom, 15) : kom);
  const top = o.k && kw >= 11 ? szer(o.k) : 0;
  const W_ = lw + K * kw, H_ = top + R * kh;
  const dpr = window.devicePixelRatio || 1;
  let cv = el.querySelector('canvas');
  if (!cv) { cv = document.createElement('canvas'); el.appendChild(cv); }
  cv.width = W_ * dpr; cv.height = H_ * dpr;
  cv.style.width = W_ + 'px'; cv.style.height = H_ + 'px';
  const c = cv.getContext('2d');
  c.scale(dpr, dpr);
  const k = kolory();
  c.font = '12px "JetBrains Mono", monospace';
  c.textBaseline = 'middle';
  for (let r = 0; r < R; r++) {
    for (let j = 0; j < K; j++) {
      const v = M.d[r * K + j], col = kolorKomorki(v, typ, max);
      if (col) { c.fillStyle = col; c.fillRect(lw + j * kw, top + r * kh, kw, kh); }
      else {   // zamaskowane (−∞): kreskowanie
        c.fillStyle = `rgb(${k.plane})`; c.fillRect(lw + j * kw, top + r * kh, kw, kh);
        c.strokeStyle = `rgb(${k.soft})`; c.lineWidth = 0.5; c.beginPath();
        c.moveTo(lw + j * kw, top + (r + 1) * kh); c.lineTo(lw + (j + 1) * kw, top + r * kh); c.stroke();
      }
    }
  }
  if (kw >= 8 && R > 1) {   // cienka siatka
    c.strokeStyle = `rgba(${k.bg},0.6)`; c.lineWidth = 1;
    for (let j = 1; j < K; j++) { c.beginPath(); c.moveTo(lw + j * kw + 0.5, top); c.lineTo(lw + j * kw + 0.5, H_); c.stroke(); }
  }
  c.fillStyle = `rgb(${k.ink})`;
  if (o.w) o.w.forEach((s, r) => { c.textAlign = 'right'; c.fillText(s, lw - 5, top + r * kh + kh / 2); });
  if (top) {
    c.save();
    o.k.forEach((s, j) => {
      c.save(); c.translate(lw + j * kw + kw / 2, top - 4); c.rotate(-Math.PI / 2);
      c.textAlign = 'left'; c.fillText(s, 0, 0); c.restore();
    });
    c.restore();
  }
  const ramka = (x, y, w, h) => {
    c.strokeStyle = `rgb(${k.ink})`; c.lineWidth = 2.5; c.strokeRect(x, y, w, h);
    c.strokeStyle = `rgb(${k.zolty})`; c.lineWidth = 1.5; c.strokeRect(x, y, w, h);
  };
  [].concat(o.zw ?? []).forEach(r => ramka(lw + 1, top + r * kh + 1, K * kw - 2, kh - 2));
  [].concat(o.zk ?? []).forEach(j => ramka(lw + j * kw + 1, top + 1, kw - 2, R * kh - 2));

  const gdzie = e => {
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left - lw, y = e.clientY - b.top - top;
    const j = Math.floor(x / kw), r = Math.floor(y / kh);
    return j >= 0 && j < K && r >= 0 && r < R ? [r, j] : null;
  };
  cv.onmousemove = e => {
    const g = gdzie(e);
    if (!g) return ukryjDymek();
    const [r, j] = g, v = M.d[r * K + j];
    pokazDymek(e, o.opis ? o.opis(r, j, v) :
      `${o.w ? esc(o.w[r]) + ' · ' : R > 1 ? 'wiersz ' + r + ' · ' : ''}${o.k ? esc(o.k[j]) : 'kolumna ' + j}<b>${fx(v, 3)}</b>`);
  };
  cv.onmouseleave = ukryjDymek;
  cv.onclick = e => { const g = gdzie(e); if (g && o.klik) o.klik(g[0], g[1]); };
}

// Wykres liniowy: serie [{p: [[x,y],...], kl: klasa, krop: bool}], o: {ymin, ymax, xlab, ylab, linie: [{y, opis}], logY, przytnij}
function wykres(serie, o = {}) {
  const id = rejestruj('wykres', { serie, o });
  return `<div class="wykres" data-r="${id}" style="height:${o.h || 240}px"></div>`;
}
function rysujWykres(el, { serie, o }) {
  const W_ = el.clientWidth, H_ = el.clientHeight, m = { l: 44, r: 12, t: 10, b: 28 };
  const xs = serie.flatMap(s => s.p.map(p => p[0])), ys = serie.flatMap(s => s.p.map(p => p[1]));
  const x0 = o.xmin ?? Math.min(...xs), x1 = o.xmax ?? Math.max(...xs);
  const y0 = o.ymin ?? Math.min(...ys), y1 = o.ymax ?? Math.max(...ys);
  const X = x => m.l + ((x - x0) / (x1 - x0 || 1)) * (W_ - m.l - m.r);
  const Y = y => m.t + (1 - (y - y0) / (y1 - y0 || 1)) * (H_ - m.t - m.b);
  const os = [];
  const ticks = (a, b, n) => { const st = (b - a) / n; return Array.from({ length: n + 1 }, (_, i) => a + i * st); };
  ticks(y0, y1, 4).forEach(y => os.push(`<line x1="${m.l}" x2="${W_ - m.r}" y1="${Y(y)}" y2="${Y(y)}" class="siatka"/><text x="${m.l - 6}" y="${Y(y) + 4}" text-anchor="end">${fx(y, y1 - y0 < 2 ? 2 : 1)}</text>`));
  ticks(x0, x1, Math.min(5, Math.max(1, Math.round(W_ / 140)))).forEach(x => os.push(`<text x="${X(x)}" y="${H_ - 8}" text-anchor="${X(x) > W_ - m.r - 12 ? 'end' : 'middle'}">${o.fx ? o.fx(x) : Math.round(x)}</text>`));
  (o.linie || []).forEach(l => os.push(`<line x1="${m.l}" x2="${W_ - m.r}" y1="${Y(l.y)}" y2="${Y(l.y)}" class="ref"/><text x="${W_ - m.r}" y="${Y(l.y) - 5}" text-anchor="end" class="ref-t">${esc(l.opis)}</text>`));
  const sv = serie.map(s => {
    const d = s.bez ? '' : s.p.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
    const kr = s.krop ? s.p.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${s.r || 3.5}" class="${s.kl}"/>`).join('') : '';
    return `<path d="${d}" class="${s.kl}" fill="none"/>${kr}`;
  }).join('');
  const et = serie.filter(s => s.opis).map(s => {
    const p = s.p[s.p.length - 1];
    return `<text x="${X(p[0]) - 4}" y="${Y(p[1]) - 8}" text-anchor="end" class="${s.kl} et">${esc(s.opis)}</text>`;
  }).join('');
  // o.przytnij: linie wychodzące poza osie są ucinane na krawędzi wykresu
  const kp = o.przytnij ? `kp${++nrRys}` : '';
  const klip = kp ? `<clipPath id="${kp}"><rect x="${m.l}" y="${m.t}" width="${W_ - m.l - m.r}" height="${H_ - m.t - m.b}"/></clipPath>` : '';
  el.innerHTML = `<svg width="${W_}" height="${H_}" class="osie">${klip}${os.join('')}${kp ? `<g clip-path="url(#${kp})">${sv}</g>` : sv}${et}${o.extra ? o.extra(X, Y) : ''}</svg>`;
}

const obserwator = new ResizeObserver(wpisy => {
  for (const w of wpisy) {
    const el = w.target, r = RYS.get(+el.dataset.r);
    if (!r || !el.isConnected) continue;
    if (el._szer === el.clientWidth) continue;
    el._szer = el.clientWidth;
    if (r.typ === 'mapa') rysujMape(el, r);
    else rysujWykres(el, r);
  }
});
function zamontuj(root) {
  root.querySelectorAll('[data-r]').forEach(el => {
    const r = RYS.get(+el.dataset.r);
    if (!r || el._gotowe) return;
    el._gotowe = true;
    el._szer = el.clientWidth;
    if (r.typ === 'mapa') rysujMape(el, r); else rysujWykres(el, r);
    obserwator.observe(el);
  });
}
// usuwa z rejestru rysunki, których już nie ma na stronie
function sprzatnij() {
  const sa = new Set([...document.querySelectorAll('[data-r]')].map(e => +e.dataset.r));
  for (const id of RYS.keys()) if (!sa.has(id)) RYS.delete(id);
}
// Aktualizacja DOM bez niszczenia elementu z fokusem (suwak w trakcie przeciągania, pole tekstowe)
function morph(stary, nowy) {
  const a = [...stary.childNodes], b = [...nowy.childNodes], akt = document.activeElement;
  if (a.length !== b.length) { stary.replaceChildren(...b); return; }
  a.forEach((x, i) => {
    const y = b[i];
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) { x.replaceWith(y); return; }
    if (x.nodeType === 3) { if (x.textContent !== y.textContent) x.textContent = y.textContent; return; }
    if (x.nodeType !== 1 || x.outerHTML === y.outerHTML) return;
    if (x === akt || x.contains(akt)) {
      for (const at of [...y.attributes]) if (at.name !== 'value' && x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
      if (x !== akt) morph(x, y);
    } else x.replaceWith(y);
  });
}
function przerysujWszystko() {
  KOL = null;
  document.querySelectorAll('[data-r]').forEach(el => {
    const r = RYS.get(+el.dataset.r);
    if (r) r.typ === 'mapa' ? rysujMape(el, r) : rysujWykres(el, r);
  });
}

// ---------- klocki HTML ----------
// Słupki: rows [{e: etykieta, v: wartość, t: tekst, kl: klasa}], o: {max}
function slupki(rows, o = {}) {
  const max = o.max ?? Math.max(1e-9, ...rows.map(r => Math.abs(r.v)));
  return `<div class="slupki">${rows.map(r => `<div class="sl ${r.kl || ''}"${r.attr || ''}>
    <span class="e">${r.eh ?? esc(r.e)}</span><span class="pas"><i class="${r.v < 0 ? 'ujemny' : ''}" style="width:${Math.min(100, (Math.abs(r.v) / max) * 100).toFixed(1)}%"></i></span><span class="w">${r.t ?? fx(r.v)}</span></div>`).join('')}</div>`;
}

// Tokeny jako chipy. o: {zazn: indeks|Set, od: pierwsza pozycja, klik: true, kl: (i)=>klasa, akcja}
function chipy(ids, o = {}) {
  const z = o.zazn instanceof Set ? o.zazn : new Set([].concat(o.zazn ?? []));
  return `<span class="chipy">${ids.map((id, i) => {
    const kl = (z.has(i) ? ' zazn' : '') + (o.kl ? ' ' + o.kl(i) : '');
    const a = o.klik ? ` data-${o.akcja || 'poz'}="${i}" role="button" tabindex="0"` : '';
    return `<span class="chip${kl}"${a} title="id ${id}, pozycja ${(o.od || 0) + i}">${esc(tt(id))}<sub>${id}</sub></span>`;
  }).join('')}</span>`;
}

// Kształt tensora z nazwami wymiarów: ksz([['B',32],['T',64]])
const ksz = wym => `<span class="ksz">[${wym.map(([n, v]) => `<b>${n}</b>=${v}`).join(', ')}]</span>`;

// Trzy perspektywy jednej rzeczy: {tr, pf, dc} (HTML albo null = nie działa w tym trybie)
function trzyTryby(t, aktywny) {
  const n = { tr: ['Trening', 'trening'], pf: ['Prefill', 'prefill'], dc: ['Decode', 'decode'] };
  return `<div class="tryby3">${Object.entries(n).map(([k, [tyt, id]]) => `
    <div class="tryb3 ${k}${aktywny === id ? ' akt' : ''}"><h4><span class="kropka"></span>${tyt}</h4>
    ${t[k] == null ? '<p class="nie">W tym trybie ta linia się nie wykonuje.</p>' : t[k]}</div>`).join('')}</div>`;
}

// Intuicja: porównanie z codziennego życia na początku strony
const intuicja = t => `<div class="intuicja"><b>Intuicja.</b> ${t}</div>`;

// Jak czytać kolory map
function legenda(wagi = true) {
  return `<p class="legenda"><span><i class="sw neg"></i>ujemne</span><span><i class="sw zero"></i>zero</span><span><i class="sw pos"></i>dodatnie</span>${wagi ? '<span><i class="sw seq"></i>wagi i prawdopodobieństwa: mocniej znaczy więcej</span>' : ''}<span>najedź albo dotknij komórki, żeby zobaczyć liczbę</span></p>`;
}

// Linki w dół hierarchii
function nizej(ids, tytul = 'Zejdź niżej') {
  return `<nav class="nizej"><span>${tytul}:</span>${ids.map(id => `<a href="#${id}">${esc(STRONA[id]?.t || id)}</a>`).join('')}</nav>`;
}

// app.js - nawigacja, odświeżanie, zdarzenia wspólne i start.
'use strict';
{
  let OSTATNIA = null;

  function glebokosc(s) {
    let n = 0;
    for (let p = STRONA[s.rodzic]; p && p.g === s.g; p = STRONA[p.rodzic]) n++;
    return n;
  }
  function zbudujNav() {
    document.getElementById('nav').innerHTML = GRUPY.map(([g, t]) => `<div class="grupa"><h2>${t}</h2>
      ${STRONY.filter(s => s.g === g).map(s => `<a href="#${s.id}" class="g${glebokosc(s)}">${esc(s.t)}</a>`).join('')}</div>`).join('');
  }

  window.odswiez = function () {
    const st = STRONA[location.hash.slice(1)] || STRONA.skrzynka;
    if (st.tryb) S.tryb = st.tryb;
    document.documentElement.dataset.tryb = S.tryb;
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('akt', a.getAttribute('href') === '#' + st.id));
    document.querySelectorAll('[data-tryb-p]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.trybP === S.tryb)));
    const el = document.getElementById('strona');
    const nowa = OSTATNIA !== st.id;
    if (nowa) RYS.clear();
    const tmp = document.createElement('div');
    tmp.innerHTML = okruszki(st) + st.r();
    oznaczPojecia(tmp);
    if (nowa) {
      el.replaceChildren(...tmp.childNodes);
      const kot = location.hash.slice(1), cel = kot && !STRONA[kot] && document.getElementById(kot);
      if (cel) cel.scrollIntoView(); else window.scrollTo(0, 0);
    } else { morph(el, tmp); sprzatnij(); }
    OSTATNIA = st.id;
    zamontuj(el);
    if (st.po) st.po(el);
    const pr = el.querySelector('#prompt');
    if (pr) pr.onkeydown = e => { if (e.key === 'Enter') { S.prompt = pr.value; S.pozPf = null; przelicz(); odswiez(); } };
    zapisz();
  };

  function zmienKrok(dk) {
    S.krok = zakres(S.krok + dk, 1, KROKI.length - 1);
    odswiez();
  }
  function graj() {
    if (GRA) { clearInterval(GRA); GRA = null; odswiez(); return; }
    if (S.krok >= KROKI.length - 1) S.krok = 0;
    GRA = setInterval(() => {
      if (S.krok >= KROKI.length - 1 || S.tryb !== 'decode') { clearInterval(GRA); GRA = null; odswiez(); return; }
      zmienKrok(1);
    }, 900);
    zmienKrok(1);
  }

  const glowna = document.getElementById('strona');
  glowna.addEventListener('click', e => {
    const t = e.target.closest('[data-poz],[data-skok],[data-krok],[data-warstwa],[data-glowa],[data-norm],#graj');
    if (!t) return;
    if (t.id === 'graj') return graj();
    if (t.dataset.poz != null) return wybierzPoz(+t.dataset.poz);
    if (t.dataset.skok != null) {
      const nP = KROKI[0].wej.length, i = +t.dataset.skok;
      S.krok = zakres(i - nP + 1, 1, KROKI.length - 1);
      return odswiez();
    }
    if (t.dataset.krok != null) return zmienKrok(+t.dataset.krok);
    if (t.dataset.warstwa != null) S.warstwa = +t.dataset.warstwa;
    if (t.dataset.glowa != null) S.glowa = +t.dataset.glowa;
    if (t.dataset.norm != null) S.normTyp = t.dataset.norm;
    odswiez();
  });
  glowna.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); }
  });

  document.querySelectorAll('[data-tryb-p]').forEach(b => b.onclick = () => {
    const st = STRONA[location.hash.slice(1)];
    if (st && st.tryb) { location.hash = '#' + b.dataset.trybP; return; }
    S.tryb = b.dataset.trybP;
    odswiez();
  });

  document.addEventListener('keydown', e => {
    if (!e.target.closest || e.target.closest('input,textarea,select') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const st = STRONA[location.hash.slice(1)] || STRONA.skrzynka;
    if (st.g !== 'model' && st.g !== 'proces') return;
    const dk = e.key === 'ArrowLeft' ? -1 : 1, d = dane();
    if (S.tryb === 'decode') zmienKrok(dk);
    else wybierzPoz(zakres(d.wybr + dk, 0, d.T - 1));
  });

  // motyw jasny / ciemny: canvas trzeba narysować od nowa
  const przerysuj = () => przerysujWszystko();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', przerysuj);
  new MutationObserver(przerysuj).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  function start(d) {
    if (d && typeof d === 'object') Object.assign(S, d);
    przelicz();
    window.ZGODNOSC = zgodnosc();
    zbudujNav();
    window.addEventListener('hashchange', odswiez);
    odswiez();
    window.claude?.hot?.snapshot?.(() => S);
  }
  const hot = window.claude?.hot;
  if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
}

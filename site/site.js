/* Projeler şeridi: geniş ekranda sayfa kaydıkça yana akar, dar ekranda parmakla kaydırılır. */
(() => {
  const bolum = document.getElementById('projeler'), serit = bolum.querySelector('.serit');
  const uygun = matchMedia('(min-width: 900px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)');
  let yol = 0;
  function olc() {
    bolum.classList.toggle('sabit', uygun.matches); serit.style.transform = '';
    yol = uygun.matches ? Math.max(0, serit.scrollWidth - document.documentElement.clientWidth) : 0;
    bolum.style.height = yol ? `calc(100vh + ${yol}px)` : ''; akit();
  }
  function akit() {
    if (!yol) return;
    const t = Math.min(1, Math.max(0, -bolum.getBoundingClientRect().top / yol));
    serit.style.transform = `translate3d(${-t * yol}px,0,0)`;
  }
  addEventListener('scroll', akit, { passive: true }); addEventListener('resize', olc); uygun.addEventListener('change', olc);
  // Klavyeyle gezerken odaktaki kart görünür olsun
  serit.addEventListener('focusin', e => {
    if (!yol) return; serit.parentElement.scrollLeft = 0;
    const k = e.target.closest('.proje'); if (k) scrollTo({ top: bolum.offsetTop + Math.min(yol, k.offsetLeft - 40) });
  });
  // Menü aşağı inerken çekilir, yukarı çıkınca geri gelir
  const ust = document.querySelector('.ust'); let son = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY; if (Math.abs(y - son) < 6 && y > 80) return;
    ust.classList.toggle('gizle', y > son && y > 80); ust.classList.toggle('dolu', y > 80); son = y;
  }, { passive: true });
  olc(); document.fonts?.ready.then(olc);
})();

/* Canlı örnekler */
(() => {
  const onizle = document.querySelector('.onizleme'), ad = document.getElementById('isletme'), turler = [...document.querySelectorAll('[name=tur]')];
  let elle = false;
  function site() {
    const s = turler.find(t => t.checked), d = s.dataset;
    if (!elle) ad.value = d.ad;
    onizle.dataset.tur = s.value;
    onizle.querySelector('.o-ad').textContent = ad.value.trim() || d.ad;
    onizle.querySelector('.o-ad').style.setProperty('--n', Math.max(9, (ad.value.trim() || d.ad).length));
    onizle.querySelector('.o-slogan').textContent = d.slogan;
    onizle.querySelector('.o-saat').textContent = d.saat;
    onizle.querySelector('use').setAttribute('href', '#s-' + s.value);
  }
  ad.addEventListener('input', () => { elle = ad.value.trim() !== ''; const v = ad.value; site(); ad.value = v; });
  ad.addEventListener('focus', () => ad.select());
  turler.forEach(t => t.addEventListener('change', site));

  const saatler = [...document.querySelectorAll('.saat')], durum = document.querySelector('.randevu-durum');
  function randevu() {
    const al = saatler.filter(b => b.getAttribute('aria-pressed') === 'true').length, bos = saatler.filter(b => !b.disabled).length - al;
    durum.textContent = (al ? durum.dataset.kalip : durum.dataset.bos).replace('{n}', al).replace('{b}', bos);
  }
  saatler.forEach(b => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); randevu(); }));
  const yenile = () => { site(); randevu(); };
  document.addEventListener('dx-dil', yenile); yenile();
})();

/* Dil: bağlantı normal bir sayfaya gider; tarayıcı uygunsa sayfa yenilenmeden yalnız yazılar değişir */
(() => {
  const sakla = {}, tam = () => document.querySelectorAll('img[src],a[href]:not([href^="#"]),link[href]').forEach(e => { if (e.src) e.src = e.src; if (e.href && !e.href.baseVal) e.href = e.href; });
  const temiz = u => u.split('#')[0];
  let isteniyor;
  async function getir(adres) {
    if (!sakla[adres]) { const y = await fetch(adres); if (!y.ok) throw new Error(y.status); sakla[adres] = await y.text(); }
    return new DOMParser().parseFromString(sakla[adres], 'text/html');
  }
  async function degis(adres, gecmis) {
    isteniyor = adres;
    const yeni = await getir(adres); if (isteniyor !== adres) return;
    window.DX?.sars?.(); document.documentElement.classList.add('dil-degisiyor');
    await new Promise(r => setTimeout(r, 260));
    tam(); if (gecmis) history.pushState({}, '', adres);
    const eski = Object.fromEntries([...document.querySelectorAll('[data-m]')].map(e => [e.dataset.m, e]));
    for (const y of yeni.querySelectorAll('[data-m]')) {
      const e = eski[y.dataset.m]; if (!e) continue;
      for (const { name, value } of y.attributes) if (!['class', 'style', 'data-m', 'checked', 'aria-pressed'].includes(name) && !(name === 'href' && !value.startsWith('#') && !y.matches('.dil'))) e.setAttribute(name, value);
      if (e.innerHTML !== y.innerHTML) e.innerHTML = y.innerHTML;
    }
    const dil = document.querySelector('.dil'); dil.href = new URL(yeni.querySelector('.dil').getAttribute('href'), adres).href;
    document.title = yeni.title; document.documentElement.lang = yeni.documentElement.lang;
    document.querySelector('meta[name=description]').content = yeni.querySelector('meta[name=description]').content;
    document.dispatchEvent(new Event('dx-dil')); dispatchEvent(new Event('resize'));
    document.documentElement.classList.remove('dil-degisiyor');
  }
  document.querySelector('.dil').addEventListener('click', e => {
    try { localStorage.setItem('dx-dil', document.documentElement.lang === 'tr' ? 'en' : 'tr'); } catch {} // index.html başındaki dil seçimi bunu okur
    if (e.ctrlKey || e.metaKey || e.shiftKey || location.protocol === 'file:') return;
    e.preventDefault(); const adres = e.currentTarget.href;
    degis(adres, true).catch(() => { location.href = adres; });
  });
  let simdiki = temiz(location.href);
  addEventListener('popstate', () => { const a = temiz(location.href); if (a !== simdiki || document.documentElement.lang !== (a.includes('/en/') ? 'en' : 'tr')) degis(a, false).catch(() => location.reload()); simdiki = a; });
})();

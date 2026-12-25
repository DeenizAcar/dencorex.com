/* Kablo oyunu: oyun kolunun kablosu çözülür, noktaları topladıkça uzar. Aynı 3D sahnede çizilir. */
(() => {
  const DX = window.DX, pencere = document.getElementById('oyun');
  if (!DX?.sars || !pencere) { document.querySelector('.oyna')?.remove(); return; }
  const S = DX.ORNEK, $ = s => pencere.querySelector(s), skorEl = $('.skor'), bitti = $('.bitti'), sonuc = $('.sonuc'), ipucu = $('.ipucu');
  const tus = new Set(); let H = 800, oran = 1.6, alan, kat = 1, iz, bas, uzunluk, hizi, skor, olu, sayac, hedef, rekorMu;
  let enIyi = 0; try { enIyi = +localStorage.getItem('dx-kablo') || 0; } catch { /* depolama kapalı olabilir */ }

  const yem = [0, 1, 2].map(() => ({ x: 0, y: 0 }));
  const oyun = DX.oyun = { p: 0, acik: false, dagil: 0, sekil: null, guncelle };

  function kur() {
    kat = .6 + .4 * Math.min(1, oran / 1.4);
    alan = { x: oran - 36 / H, ust: 1 - 2 * 76 / H, alt: -1 + 36 / H };
    // Çerçeve üç kabloya bölünür, köşeler pürüzsüz kalır
    const kose = .14 * kat, cizgi = [], son = [[alan.x, alan.ust, 0], [-alan.x, alan.ust, 1], [-alan.x, alan.alt, 2], [alan.x, alan.alt, 3]];
    for (const [x, y, q] of [...son, son[0]]) for (let k = 0; k <= 16; k++) { const a = (q + k / 16) * Math.PI / 2; cizgi.push([x - Math.sign(x) * kose + kose * Math.cos(a), y - Math.sign(y - (alan.ust + alan.alt) / 2) * kose + kose * Math.sin(a), 0]); }
    const boy = [0]; for (let k = 1; k < cizgi.length; k++) boy.push(boy[k - 1] + Math.hypot(cizgi[k][0] - cizgi[k - 1][0], cizgi[k][1] - cizgi[k - 1][1]));
    const tur = boy[68], dilim = n => {
      const p = []; for (let k = 0; k <= 400; k++) { const d = (n + k / 400) * tur / 3; let j = 1; while (boy[j] < d && j < cizgi.length - 1) j++; const f = (d - boy[j - 1]) / (boy[j] - boy[j - 1] || 1); p.push(cizgi[j - 1].map((v, i) => v + (cizgi[j][i] - v) * f)); }
      return { ...DX.ornekle(p, true), r: .018, g: n / 2, duz: .5 };
    };
    const cer = dilim(0), gizli = () => ({ ...cer, r: .003 });
    const govde = { nokta: new Float32Array(S * 3), kapali: 0, r: .05 * kat, g: 0 };
    oyun.sekil = DX.sekil([govde, cer, dilim(1), dilim(2), ...Array.from({ length: 4 }, gizli),
      ...[0, 1, 2, 3].map(i => ({ ...DX.nokta(i < 3 ? 0 : 9, 0, .042 * kat), g: 1, r: i < 3 ? .042 * kat : .001 }))], .05, .02);
  }
  function yerlestir(y) {
    for (let d = 0; d < 60; d++) {
      y.x = (Math.random() * 2 - 1) * (alan.x - .16 * kat); y.y = alan.alt + .16 * kat + Math.random() * (alan.ust - alan.alt - .32 * kat);
      if (Math.hypot(y.x - bas.x, y.y - bas.y) > .3 * kat && iz.every((n, i) => i % 6 || Math.hypot(n.x - y.x, n.y - y.y) > .13 * kat)) return;
    }
  }
  function basla() {
    kur(); skor = 0; olu = false; sayac = 0; hedef = null; rekorMu = false; oyun.dagil = 0;
    uzunluk = .7 * kat; hizi = .62 * kat; const y = (alan.ust + alan.alt) / 2;
    bas = { x: -alan.x * .3, y, a: 0 }; iz = [];
    for (let d = 0; d < uzunluk + .4; d += .012) iz.push({ x: bas.x - d, y });
    yem.forEach(yerlestir); bitti.hidden = true; ipucu.hidden = false; yaz(); ciz();
  }
  function yaz() {
    skorEl.textContent = skorEl.dataset.kalip.replace('{n}', skor);
    sonuc.textContent = (rekorMu ? sonuc.dataset.rekor : sonuc.dataset.kalip).replace('{n}', skor).replace('{b}', enIyi);
  }
  function ciz() {
    const e = oyun.sekil.egriler, n = e[0].nokta; let k = 0, gidilen = 0;
    for (let i = 0; i < S; i++) { // baştan kuyruğa, eşit aralıkla
      const d = i / (S - 1) * uzunluk;
      while (k < iz.length - 2 && gidilen + Math.hypot(iz[k + 1].x - iz[k].x, iz[k + 1].y - iz[k].y) < d) { gidilen += Math.hypot(iz[k + 1].x - iz[k].x, iz[k + 1].y - iz[k].y); k++; }
      const a = iz[k], b = iz[k + 1], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, f = Math.min(1, (d - gidilen) / l);
      n[i * 3] = a.x + (b.x - a.x) * f; n[i * 3 + 1] = a.y + (b.y - a.y) * f; n[i * 3 + 2] = .05 * Math.sin(d * 5) * kat;
    }
    yem.forEach((y, i) => {
      const r = e[8 + i].r * (1 + .12 * Math.sin(sayac * 4 + i * 2)), m = e[8 + i].nokta;
      for (let q = 0; q < S; q++) { const t = (1 - Math.cos(Math.PI * q / (S - 1))) / 2; m[q * 3] = y.x - r + 2 * r * t; m[q * 3 + 1] = y.y; m[q * 3 + 2] = 0; }
    });
  }
  function bitir() {
    olu = true; if (skor > enIyi) { enIyi = skor; rekorMu = true; try { localStorage.setItem('dx-kablo', skor); } catch { /* önemli değil */ } }
    yaz(); setTimeout(() => { if (olu && oyun.acik) { bitti.hidden = false; $('.tekrar').focus(); } }, 650);
  }
  function guncelle(dt, o, h) {
    if (o !== oran || h !== H) { oran = o; H = h; if (oyun.p > 0 && !olu) basla(); }
    oyun.p = Math.max(0, Math.min(1, oyun.p + (oyun.acik ? dt / .9 : -dt / .7)));
    if (!oyun.p) return;
    sayac += dt;
    if (olu) { oyun.dagil += (1.5 - oyun.dagil) * Math.min(1, dt * 3); return; }
    if (oyun.p < 1 || !oyun.acik) { ciz(); return; }
    const donus = 5.2 * dt, imlec = DX.imlec;
    if (tus.size) {
      const x = tus.has('ArrowRight') - tus.has('ArrowLeft'), y = tus.has('ArrowUp') - tus.has('ArrowDown');
      if (x || y) hedef = Math.atan2(y, x);
    }
    let istenen = hedef;
    if (istenen === null && imlec.x < 8 && Math.hypot(imlec.x - bas.x, imlec.y - bas.y) > .07 * kat) istenen = Math.atan2(imlec.y - bas.y, imlec.x - bas.x);
    if (istenen !== null) { const f = Math.atan2(Math.sin(istenen - bas.a), Math.cos(istenen - bas.a)); bas.a += Math.max(-donus, Math.min(donus, f)); }
    bas.x += Math.cos(bas.a) * hizi * dt; bas.y += Math.sin(bas.a) * hizi * dt;
    iz.unshift({ x: bas.x, y: bas.y });
    let boy = 0; for (let i = 1; i < iz.length; i++) { boy += Math.hypot(iz[i].x - iz[i - 1].x, iz[i].y - iz[i - 1].y); if (boy > uzunluk + .3) { iz.length = i; break; } }
    const R = .05 * kat;
    for (const y of yem) if (Math.hypot(y.x - bas.x, y.y - bas.y) < R + .06 * kat) { skor++; uzunluk += .16 * kat; hizi = Math.min(1.15, hizi + .012) ; yerlestir(y); ipucu.hidden = true; yaz(); }
    ciz();
    if (Math.abs(bas.x) > alan.x - R || bas.y > alan.ust - R || bas.y < alan.alt + R) return bitir();
    const n = oyun.sekil.egriler[0].nokta, ilk = Math.ceil(R * 7 / uzunluk * S);
    for (let i = ilk; i < S; i++) if (Math.hypot(n[i * 3] - bas.x, n[i * 3 + 1] - bas.y) < R * 1.65) return bitir();
  }

  document.querySelector('.oyna').addEventListener('click', e => {
    scrollTo({ top: e.target.closest('article').getBoundingClientRect().top + scrollY, behavior: 'instant' });
    document.documentElement.classList.add('oyunda'); pencere.showModal(); DX.imlec.x = 9; basla(); oyun.acik = true;
  });
  $('.tekrar').addEventListener('click', () => { DX.imlec.x = 9; basla(); });
  $('.kapat').addEventListener('click', () => pencere.close());
  pencere.addEventListener('close', () => { oyun.acik = false; olu = false; oyun.dagil = 0; tus.clear(); document.documentElement.classList.remove('oyunda'); document.querySelector('.oyna').focus({ preventScroll: true }); });
  pencere.addEventListener('keydown', e => { const k = { w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight' }[e.key.toLowerCase()] || e.key; if (k.startsWith('Arrow')) { tus.add(k); e.preventDefault(); } });
  addEventListener('keyup', e => tus.delete({ w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight' }[e.key.toLowerCase()] || e.key));
  addEventListener('pointermove', () => { hedef = null; }, { passive: true });
  addEventListener('blur', () => tus.clear());
  document.addEventListener('dx-dil', () => { if (skor !== undefined) yaz(); });
})();

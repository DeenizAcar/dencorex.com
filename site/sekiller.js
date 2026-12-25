/* Kabloların aldığı şekiller. Her şekil 12 eğridir:
   0-3 kalın kablo, 4-7 ince kablo, 8-11 nokta. Birim: şeklin yarı genişliği ~1. */
(() => {
  const ORNEK = 160;

  // Köşeleri yuvarlatılmış yol; eşit aralıklı değil, uçlara doğru sık örneklenir.
  function yol(noktalar, yuvarlak = 0.2, kapali = false) {
    const p = noktalar.map(([x, y, z = 0]) => [x, y, z]);
    const ara = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const uz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    let dizi = p;
    if (kapali) { const bas = ara(p[0], p[1], 0.5); dizi = [bas, ...p.slice(1), p[0], bas]; }
    const sik = [dizi[0]];
    for (let i = 1; i < dizi.length - 1; i++) {
      const [a, b, c] = [dizi[i - 1], dizi[i], dizi[i + 1]];
      const r1 = Math.min(yuvarlak / uz(a, b), 0.5), r2 = Math.min(yuvarlak / uz(b, c), 0.5);
      const g = ara(b, a, r1), h = ara(b, c, r2);
      for (let k = 0; k <= 14; k++) { const t = k / 14; sik.push(ara(ara(g, b, t), ara(b, h, t), t)); }
    }
    sik.push(dizi[dizi.length - 1]);
    return ornekle(sik, kapali);
  }

  function ornekle(sik, kapali = false) {
    const boy = [0];
    for (let i = 1; i < sik.length; i++) boy.push(boy[i - 1] + Math.hypot(...sik[i].map((v, k) => v - sik[i - 1][k])));
    const L = boy[boy.length - 1], cikti = new Float32Array(ORNEK * 3);
    let j = 1;
    for (let i = 0; i < ORNEK; i++) {
      const t = i / (ORNEK - 1);
      const u = kapali ? t : t * 0.45 + 0.55 * (1 - Math.cos(Math.PI * t)) / 2;
      const s = u * L;
      while (j < sik.length - 1 && boy[j] < s) j++;
      const f = (s - boy[j - 1]) / Math.max(boy[j] - boy[j - 1], 1e-6);
      for (let k = 0; k < 3; k++) cikti[i * 3 + k] = sik[j - 1][k] + (sik[j][k] - sik[j - 1][k]) * f;
    }
    return { nokta: cikti, kapali: kapali ? 1 : 0 };
  }

  const nokta = (x, y, r, z = 0) => ({ ...yol([[x - r, y, z], [x + r, y, z]]), r });
  const kutu = (x1, y1, x2, y2, yv, z = 0) => yol([[x1, y1, z], [x2, y1, z], [x2, y2, z], [x1, y2, z]], yv, true);
  function sekil(egriler, kalin, ince, ek = {}) {
    egriler.forEach((e, i) => { e.r = e.r ?? (i < 4 ? kalin : ince); });
    return { egriler, tarama: 0, dalga: 0, ...ek };
  }

  // Logo: marka/logo/simge-acik.png üzerinden ölçüldü (1024 px tuval).
  const L = (x, y, z = 0) => [(x - 512) / 300, (512 - y) / 300, z];
  const logo = sekil([
    yol([L(745, 298), L(598, 298, .06), L(416, 480, .05), L(416, 544, -.05), L(598, 726, -.07), L(738, 726)], .24),
    yol([L(279, 298), L(426, 298, -.07), L(608, 480, -.05), L(608, 544, .05), L(426, 726, .06), L(279, 726)], .24),
    yol([L(326, 414), L(224, 512), L(326, 611)], .05),
    yol([L(698, 414), L(800, 512), L(698, 611)], .05),
    yol([L(692, 355), L(623, 355, .05), L(496, 482, .1)], .12),
    yol([L(332, 670), L(401, 670, .05), L(528, 541, .1)], .12),
    yol([L(332, 355), L(401, 355), L(441, 395, -.04)], .12),
    yol([L(692, 670), L(623, 670), L(583, 630, -.04)], .12),
    nokta(...L(788, 298).slice(0, 2), .058), nokta(...L(235, 726).slice(0, 2), .058),
    nokta(...L(724, 355).slice(0, 2), .036), nokta(...L(300, 670).slice(0, 2), .036),
  ], .067, .034, { gradyan: 1 });

  // Uzun yatay teller
  function teller(yukseklikler, egim, kalin, ince, ek) {
    return sekil(yukseklikler.map((y, i) => {
      const n = [];
      for (let k = 0; k <= 60; k++) {
        const x = -4 + k * 8 / 60;
        n.push([x, y + egim * x + .1 * Math.sin(x * 1.3 + i * .9), .16 * Math.sin(x * .9 + i * 1.7)]);
      }
      return ornekle(n);
    }), kalin, ince, ek);
  }
  const cozuk = teller([.2, -.06, .07, -.2, .3, -.3, .13, -.13, .38, -.38, .02, -.44], .1, .04, .024, { tarama: 1.7, dalga: .09 });
  const ray = teller([.16, -.12, .02, -.26, .26, -.36, .09, -.05, .33, -.43, -.2, .2], 0, .04, .02, { tarama: .22, dalga: .05 });

  const A = -.17; // arkadaki ikinci kat
  const harfE = sekil([
    yol([[.62, .95], [-.6, .95], [-.6, -.95], [.62, -.95]], .32),
    yol([[-.6, 0], [.42, 0]]),
    yol([[.62, .95, A], [-.6, .95, A], [-.6, -.95, A], [.62, -.95, A]], .32),
    yol([[-.6, 0, A], [.42, 0, A]]),
    yol([[.5, .75], [-.4, .75], [-.4, .2], [.24, .2]], .16),
    yol([[.5, -.75], [-.4, -.75], [-.4, -.2], [.24, -.2]], .16),
    yol([[.5, .75, 0], [-.4, .75, 0], [-.4, .2, 0], [.24, .2, 0]], .16),
    yol([[.5, -.75, 0], [-.4, -.75, 0], [-.4, -.2, 0], [.24, -.2, 0]], .16),
    nokta(.82, .95, .078), nokta(.82, -.95, .078), nokta(.62, 0, .078), nokta(.37, .2, .045),
  ], .085, .042);

  const govdeD = z => yol([[-.62, .95, z], [.2, .95, z], [.68, .5, z], [.68, -.5, z], [.2, -.95, z], [-.62, -.95, z]], .34, true);
  const harfD = sekil([
    govdeD(0), govdeD(0), govdeD(A), govdeD(A),
    yol([[-.42, .2], [-.42, .75], [.12, .75], [.48, .42], [.48, .12]], .2),
    yol([[.48, -.12], [.48, -.42], [.12, -.75], [-.42, -.75], [-.42, -.2]], .2),
    yol([[-.42, .2, 0], [-.42, .75, 0], [.12, .75, 0], [.48, .42, 0], [.48, .12, 0]], .2),
    yol([[.48, -.12, 0], [.48, -.42, 0], [.12, -.75, 0], [-.42, -.75, 0], [-.42, -.2, 0]], .2),
    nokta(-.42, 0, .045), nokta(.48, 0, .045), nokta(-.42, 0, .045), nokta(.48, 0, .045),
  ], .085, .042);

  const harfH = sekil([
    yol([[-.62, .95], [-.62, .02, .05], [.62, -.02, .09], [.62, -.95]], .3),
    yol([[-.62, -.95], [-.62, -.02, -.05], [.62, .02, -.09], [.62, .95]], .3),
    yol([[-.62, .95, A], [-.62, -.95, A]]), yol([[.62, .95, A], [.62, -.95, A]]),
    yol([[-.42, .95], [-.42, .22], [.42, .22], [.42, .95]], .2),
    yol([[-.42, -.95], [-.42, -.22], [.42, -.22], [.42, -.95]], .2),
    yol([[-.42, .95, 0], [-.42, .22, 0], [.42, .22, 0], [.42, .95, 0]], .2),
    yol([[-.42, -.95, 0], [-.42, -.22, 0], [.42, -.22, 0], [.42, -.95, 0]], .2),
    nokta(-.42, 1.1, .045), nokta(.42, 1.1, .045), nokta(-.42, -1.1, .045), nokta(.42, -1.1, .045),
  ], .085, .042);

  // Çerçevenin içi boş: oraya index.html'deki canlı örnek oturur (data-kutu)
  const adres = yol([[-.3, .55], [.82, .55]]);
  const site = sekil([
    kutu(-1, .7, 1, -.7, .16), yol([[-.98, .4], [.98, .4]]),
    yol([[.86, -.52, .2], [.95, -.98, .2], [1.05, -.84, .2], [1.24, -.86, .2]], .03, true), kutu(-1, .7, 1, -.7, .16, -.16),
    { ...adres }, { ...adres }, { ...adres }, { ...adres },
    nokta(-.82, .55, .04), nokta(-.68, .55, .04), nokta(-.54, .55, .04), nokta(-.54, .55, .04),
  ], .05, .026);

  const cihaz = sekil([
    kutu(-1.05, .72, .5, -.28, .14, -.1), kutu(.38, .4, 1, -.72, .16, .14),
    yol([[-.3, -.28, -.1], [-.3, -.62, -.1]]), yol([[-.66, -.66, -.1], [.08, -.66, -.1]]),
    yol([[-.82, .46, -.1], [-.2, .46, -.1]]), yol([[-.82, .24, -.1], [.12, .24, -.1]]),
    yol([[-.82, .02, -.1], [-.36, .02, -.1]]), yol([[.58, -.57, .14], [.8, -.57, .14]]),
    nokta(.58, .16, .06, .14), nokta(.8, .16, .06, .14), nokta(.58, -.08, .06, .14), nokta(.8, -.08, .06, .14),
  ], .05, .026, { gradyan: 1 });

  const halka = yol([[.42, .86], [.42, .5]]);
  const takip = sekil([
    kutu(-.92, .66, .92, -.8, .16), yol([[-.9, .32], [.9, .32]]),
    yol([[.62, -.78, .2], [.82, -.98, .2], [1.2, -.52, .2]], .04), { ...yol([[-.42, .86], [-.42, .5]]), r: .03 },
    halka, { ...halka }, { ...halka }, { ...halka },
    nokta(-.12, .49, .032), nokta(0, .49, .032), nokta(.12, .49, .032), nokta(.12, .49, .032),
  ], .05, .03);

  const yay = (r, a, b, z = 0) => { const n = []; for (let k = 0; k <= 50; k++) { const t = a + (b - a) * k / 50; n.push([r * Math.cos(t), r * Math.sin(t), z]); } return ornekle(n); };
  const ok = (r, a, yon) => { const x = r * Math.cos(a), y = r * Math.sin(a), d = a + yon * Math.PI / 2, u = .24; return yol([[x - u * Math.cos(d - .75), y - u * Math.sin(d - .75), 0], [x, y, 0], [x - u * Math.cos(d + .75), y - u * Math.sin(d + .75), 0]], .02); };
  const dongu = sekil([
    ...[yay(.82, .2, 2.75), yay(.82, .2 + Math.PI, 2.75 + Math.PI), ok(.82, 2.75, 1), ok(.82, 2.75 + Math.PI, 1)].map(e => ({ ...e, don: .55 })),
    yol([[0, .1], [0, .4]]), yol([[.1, 0], [.4, 0]]), yol([[0, -.1], [0, -.4]]), yol([[-.1, 0], [-.4, 0]]),
    nokta(.25, .25, .04), nokta(.25, -.25, .04), nokta(-.25, -.25, .04), nokta(-.25, .25, .04),
  ], .055, .034, { gradyan: 1 });

  const kol = sekil([
    yol([[-.55, .48], [.55, .48], [.92, .3], [1.05, -.45], [.82, -.66], [.46, -.26], [-.46, -.26], [-.82, -.66], [-1.05, -.45], [-.92, .3]], .22, true),
    yol([[0, .5, -.05], [0, .74, -.05], [.3, .82, -.05], [.62, .98, -.05]], .2),
    yol([[-.74, .1], [-.36, .1]]), yol([[-.55, .29], [-.55, -.09]]),
    yol([[-.16, .24], [-.06, .24]]), yol([[.06, .24], [.16, .24]]), yol([[-.2, .02], [-.06, .02]]), yol([[.06, .02], [.2, .02]]),
    nokta(.55, .26, .06), nokta(.55, -.06, .06), nokta(.39, .1, .06), nokta(.71, .1, .06),
  ], .052, .034, { gradyan: 1 });

  // Üç kişi, üç renk, üç tel: her adımda daha sıkı örülür
  function orguYap(sira, olcek) {
    const acik = [.52, .4, .24, .12][sira] * olcek, tur = [0, 5, 13, 25][sira], R = [.062, .066, .07, .075][sira] * (.35 + .65 * olcek);
    const hat = (k, t) => { const a = k * Math.PI * 2 / 3 + tur * t; return [acik * Math.sin(a), .84 - 2.6 * t, acik * .55 * Math.sin(2 * a)]; };
    const egri = Array.from({ length: 8 }, (_, i) => {
      const k = i % 3, n = [];
      for (let m = 0; m <= 240; m++) {
        const t = m / 240, q = hat(k, t);
        if (i > 3) { const w = 46 * t + i * 1.6; q[0] += R * 1.25 * Math.cos(w); q[2] += R * 1.25 * Math.sin(w); }
        n.push(q);
      }
      return { ...ornekle(n), g: k / 2, r: i < 4 ? R : R * .3 };
    });
    const uc = [0, 1, 2, 2].map(k => { const [x, , z] = hat(k, 0); return { ...nokta(x, .99, R * .8, z), g: k / 2 }; });
    return sekil([...egri, ...uc], R, R * .3, { tarama: sira ? .04 : .1 });
  }
  const orguler = {};
  for (let i = 0; i < 4; i++) { orguler['orgu' + (i + 1)] = orguYap(i, 1); orguler['orgu' + (i + 1) + 'Dar'] = orguYap(i, .2); }

  window.DX = { ORNEK, kutu, sekil, ornekle, nokta, sekiller: { logo, cozuk, harfE, harfD, harfH, site, cihaz, takip, dongu, kol, ray, ...orguler } };
})();

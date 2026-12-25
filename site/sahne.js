/* Kablo sahnesi: tek WebGL2 tuvali, kütüphane yok. Kaydırma konumu hangi şeklin görüneceğini belirler. */
(() => {
  const tuval = document.getElementById('sahne');
  const gl = tuval.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!gl) { document.documentElement.classList.add('gl-yok'); return; }
  const { ORNEK: S, sekiller } = window.DX, K = 12;
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)');

  const VS = `#version 300 es
  precision highp float; precision highp sampler2D;
  layout(location=0) in vec4 aTel;
  uniform sampler2D uEgri; uniform vec2 uEkran; uniform vec3 uGoz; uniform vec2 uGolge; uniform float uZaman;
  uniform float uIsima;
  out vec3 vT, vYan, vBak, vDis; out float vK, vG, vS, vRas;
  vec3 konum(int i, out vec3 dis, out vec4 ek, out float r){
    int c=int(aTel.x)*4; i=clamp(i,0,${S - 1});
    vec4 p=texelFetch(uEgri,ivec2(i,c),0); vec4 nn=texelFetch(uEgri,ivec2(i,c+1),0); vec3 n=nn.xyz, b=texelFetch(uEgri,ivec2(i,c+2),0).xyz;
    ek=texelFetch(uEgri,ivec2(i,c+3),0); r=p.w;
    float a=aTel.y+ek.x*5.5/max(ek.w*12.,.35)/(1.+nn.w*9.);
    dis=cos(a)*n+sin(a)*b;
    float sac=ek.y*(.35+2.6*aTel.z*aTel.z);
    float d=ek.x*3.+aTel.z*40.;
    return p.xyz+dis*r*(1.+sac)+(n*sin(d+uZaman*.7)+b*cos(d*.8-uZaman*.5))*ek.y*ek.w*(.2+aTel.z);
  }
  void main(){
    int i=gl_VertexID>>1; float yan=float(gl_VertexID&1)*2.-1.;
    vec3 d,d2; vec4 e,e2; float r,r2;
    vec3 p=konum(i,d,e,r), a=konum(i-1,d2,e2,r2), b=konum(i+1,d2,e2,r2);
    vec3 t=b-a; t=length(t)>1e-6?normalize(t):vec3(1,0,0);
    vec3 bak=normalize(uGoz-p), s=cross(t,bak); s=length(s)>1e-4?normalize(s):d;
    float en=e.w*aTel.w*(.35+.65*clamp(r/max(e.w,1e-4),0.,1.))*(1.-.35*clamp(e.y,0.,1.));
    p+=s*yan*en*(1.+uIsima*7.);
    vS=e.x-aTel.x*.63; vRas=aTel.z;
    vT=t; vYan=s; vBak=bak; vDis=d; vK=yan; vG=e.z;
    p.xy+=uGolge;
    float z=uGoz.z-p.z;
    gl_Position=vec4(p.xy*uGoz.z/vec2(uEkran.x/uEkran.y,1.),(z-uGoz.z)*.25*z+(uGolge.x!=0.?.9*z:0.),z);
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 vT, vYan, vBak, vDis; in float vK, vG, vS, vRas; out vec4 renk;
  uniform vec3 uP[10]; uniform float uKenar; uniform vec2 uGolgeA; uniform bool uGolgeMi; uniform float uIsima, uZaman; uniform vec2 uSinyal;
  void main(){
    int o=gl_FragCoord.y>uKenar?0:5;
    float ga=o==0?uGolgeA.x:uGolgeA.y;
    if(uGolgeMi){ renk=vec4(vec3(.05,.03,.2)*ga,ga); return; }
    // Kablodan geçen ışık sinyali
    float f=fract(vS*.55-uZaman*.3)-.5, sinyal=exp(-f*f*260.)*(o==0?uSinyal.x:uSinyal.y);
    if(uIsima>0.){ float y=exp(-vK*vK*5.)-.0067; renk=vec4(mix(uP[o+1],uP[o+2],.5+.5*sin(vS*3.))*sinyal*y*.085,0.); return; }
    vec3 T=normalize(vT), V=normalize(vBak), D=normalize(vDis);
    vec3 n=normalize(vYan*vK+V*sqrt(max(1.-vK*vK,0.)));
    vec3 N=normalize(n*.55+D*.75);
    vec3 L=normalize(vec3(-.45,.8,.75)), H=normalize(L+V), H2=normalize(vec3(.8,-.3,.6)+V);
    float g=clamp(vG,0.,1.);
    vec3 c=g<.5?mix(uP[o],uP[o+1],g*2.):mix(uP[o+1],uP[o+2],g*2.-1.);
    float yuz=smoothstep(-.35,.75,dot(D,V)), oluk=mix(.5,.72,step(.01,ga))+.5*(1.-vK*vK)*mix(1.,.56,step(.01,ga)), taban=mix(.28,.62,step(.01,ga));
    float isik=.34+.86*max(dot(N,L),0.)+.16*max(dot(N,vec3(.8,-.3,.5)),0.);
    float th=dot(T,H), th2=dot(T,H2);
    float par=pow(max(1.-th*th,0.),42.)*smoothstep(.0,.8,dot(N,L))+.3*pow(max(1.-th2*th2,0.),26.)*max(dot(N,H2),0.);
    float beyaz=smoothstep(.75,.95,min(c.r,min(c.g,c.b))), w=isik*mix(taban,1.,yuz)*oluk;
    vec3 k=mix(c*w,mix(uP[o+3],c,clamp(w*1.35,0.,1.)),beyaz)+uP[o+4]*par*.6*yuz*oluk;
    k+=(uP[o+4]*.75+c*.5)*sinyal*(.35+.9*vRas)*yuz*oluk;
    renk=vec4(k,1.);
  }`;
  const derle = (tur, kod) => { const s = gl.createShader(tur); gl.shaderSource(s, kod); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prg = gl.createProgram();
  gl.attachShader(prg, derle(gl.VERTEX_SHADER, VS)); gl.attachShader(prg, derle(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prg);
  if (!gl.getProgramParameter(prg, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prg));
  gl.useProgram(prg);
  const U = Object.fromEntries(['uEgri', 'uEkran', 'uGoz', 'uGolge', 'uZaman', 'uP', 'uKenar', 'uGolgeMi', 'uIsima', 'uSinyal', 'uGolgeA'].map(a => [a, gl.getUniformLocation(prg, a)]));

  // Her kablo onlarca telden oluşur
  let tohum = 7; const rast = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  const tel = [];
  for (let c = 0; c < K; c++) { const n = c < 4 ? 26 : c < 8 ? 16 : 18; for (let i = 0; i < n; i++) tel.push(c, i / n * Math.PI * 2, rast(), Math.PI / n * 1.25); }
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tel), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1);
  const veri = new Float32Array(S * K * 4 * 4);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, S, K * 4, 0, gl.RGBA, gl.FLOAT, null);
  for (const [a, b] of [['MIN_FILTER', 'NEAREST'], ['MAG_FILTER', 'NEAREST'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + a], gl[b]);
  gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);

  // Renk takımları: üç duraklı geçiş, gölge, parıltı
  const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
  const TAKIM = Object.fromEntries(Object.entries({
    koyu: ['#4f48f0', '#a53fd6', '#ff3f9e', '#0c0c18', '#ffe3f4'],
    indigo: ['#ffffff', '#e9e6ff', '#ffffff', '#2a2594', '#ffffff'],
    mor: ['#ffffff', '#f8e6ff', '#ffffff', '#6f2690', '#ffffff'],
    pembe: ['#2a1440', '#1c1030', '#2a1440', '#d81f7a', '#ffb3d8'],
    acik: ['#4a43e6', '#a03cd0', '#ff3d9a', '#d9d5ee', '#ffffff'],
  }).map(([a, l]) => [a, l.flatMap(h)]));

  const GOLGE = { koyu: 0, indigo: .22, mor: .22, pembe: .16, acik: .11 };
  const SINYAL = { koyu: 1, indigo: 0, mor: 0, pembe: .8, acik: .3 };

  // Durak: sayfadaki bir öğe + şekil + ekrandaki yeri [x, y, ölçek, dönüş]
  const YER = {
    genis: { logo: [.5, .0, .66, -.32], cozuk: [0, -.72, 1, 0], harfE: [.52, .06, .66, -.42], harfD: [.52, .06, .66, .36], harfH: [.52, .06, .66, -.36], hizmet: [.47, -.02, .62, -.24], ray: [0, -.1, 1, 0], orgu: [.56, 0, .95, 0], son: [0, .36, .52, 0] },
    dar: { logo: [0, .44, .39, -.2], cozuk: [0, -.52, .62, 0], harfE: [0, .34, .4, -.36], harfD: [0, .34, .4, .32], harfH: [0, .34, .4, -.32], hizmet: [0, .3, .37, -.22], ray: [0, .02, .5, 0], orgu: [.74, 0, .95, 0], son: [0, .4, .37, 0] },
  };
  const duraklar = [...document.querySelectorAll('[data-sekil]:not([hidden])')].map(el => ({ el, ad: el.dataset.sekil, yer: el.dataset.yer || el.dataset.sekil }));
  const bolumler = [...document.querySelectorAll('[data-tema]')];
  const ust = document.querySelector('.ust');

  let W = 1, H = 1, oran = 1, dpr = 1, dprTavan = 2;
  function boyutla() {
    W = document.documentElement.clientWidth; H = tuval.clientHeight || innerHeight; oran = W / H;
    dpr = Math.min(devicePixelRatio || 1, dprTavan);
    tuval.width = Math.round(W * dpr); tuval.height = Math.round(H * dpr);
    gl.viewport(0, 0, tuval.width, tuval.height); kirli = true;
  }

  const konum = new Float32Array(S * K * 3), sapma = new Float32Array(S * K * 2), hiz = new Float32Array(S * K * 2);
  const imlec = { x: 9, y: 9, vx: 0, vy: 0, yx: 0, yy: 0 };
  // Açılıştaki logo tutulup döndürülebilir; bırakınca yavaşça yerine döner
  const tut = { acik: false, x: 0, y: 0, dx: 0, dy: 0, hx: 0, hy: 0 }, bas = document.getElementById('bas');
  bas.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,h1,p')) return; tut.acik = true; tut.x = e.clientX; tut.y = e.clientY; bas.classList.add('tutuluyor'); });
  for (const ad of ['pointerup', 'pointercancel']) addEventListener(ad, () => { tut.acik = false; bas.classList.remove('tutuluyor'); });
  addEventListener('pointermove', e => {
    if (tut.acik) { tut.hx = (e.clientX - tut.x) / 170; tut.hy = (e.clientY - tut.y) / 260; tut.dx += tut.hx; tut.dy += tut.hy; tut.x = e.clientX; tut.y = e.clientY; }
    const x = (e.clientX / W * 2 - 1) * oran, y = 1 - e.clientY / H * 2;
    if (imlec.x < 8) { imlec.vx += x - imlec.x; imlec.vy += y - imlec.y; }
    imlec.x = x; imlec.y = y; kirli = true;
  }, { passive: true });

  let sars = 0, kirli = true, zaman = 0, onceki = 0, birikim = 0, giris = scrollY < 80 && !azHareket.matches ? 0 : 1, yavas = 0;
  const yumusat = t => t < 0 ? 0 : t > 1 ? 1 : t * t * t * (t * (6 * t - 15) + 10);
  const kar = (a, b, t) => a + (b - a) * t;

  function durum() {
    const orta = H * .5; let i = 0, p = 0;
    const r = duraklar.map(d => d.el.getBoundingClientRect());
    for (let k = 1; k < r.length; k++) {
      const bant = Math.min(.42 * H, .47 * (r[k].top - r[k - 1].top)), t = (orta + bant - r[k].top) / (2 * bant);
      if (t >= 1) { i = k; p = 0; } else if (t > 0) { i = k - 1; p = t; break; } else break;
    }
    return { i, j: Math.min(i + 1, r.length - 1), p, r };
  }
  function yerlesim(d, r) {
    const dar = oran < 1.05, y = YER[dar ? 'dar' : 'genis'][d.yer];
    // Şekil sayfayla birlikte hafifçe kayar; dar ekranda metinle birlikte gider
    const ustPay = Math.max(r.top, 0), altPay = Math.max(H - r.bottom, 0);
    const sayfada = dar && !['orgu', 'cozuk', 'ray'].includes(d.yer); // dar ekranda şekil sayfaya sabit, yazı onun altında başlar
    const kay = sayfada ? -r.top / H * 2 : (altPay - ustPay) / H * 2 * (dar ? .9 : .25);
    return [y[0] * oran, y[1] + kay, y[2] * (dar ? Math.min(1, oran / .46) : Math.min(1, oran / 1.45)), y[3]];
  }

  function hesapla(dt) {
    const oyun = window.DX.oyun, op = oyun ? oyun.p : 0;
    const { i, j, p, r } = durum(), da = duraklar[i], db = duraklar[j];
    const sec = ad => oran < 1.05 && sekiller[ad + 'Dar'] || sekiller[ad];
    let a = sec(da.ad), b = sec(db.ad), q = p, ya = yerlesim(da, r[i]), yb = yerlesim(db, r[j]);
    if (giris < 1) { giris = Math.min(1, giris + dt / 2.1); if (i === 0 && p === 0) { b = a; yb = ya; a = sekiller.cozuk; ya = [0, 0, 1.1, 0]; q = giris; } else giris = 1; }
    if (op > 0) { if (p > .5) { a = b; ya = yb; } b = oyun.sekil; yb = [0, 0, 1, 0]; q = op; }
    const sabit = azHareket.matches, e0 = yumusat(q);
    const yer = ya.map((v, k) => kar(v, yb[k], e0));
    imlec.yx += (Math.min(imlec.x, 3) / oran * .35 * (imlec.x < 8) - imlec.yx) * .06; imlec.yy += (imlec.y * .18 * (imlec.x < 8) - imlec.yy) * .06;
    if (!tut.acik) { tut.dx += tut.hx; tut.dy += tut.hy; tut.hx *= .94; tut.hy *= .94; tut.dx -= Math.sin(tut.dx) * .02; if (Math.abs(tut.hx) < .002) tut.dx = Math.atan2(Math.sin(tut.dx), Math.cos(tut.dx)); tut.dy *= .96; }
    const canli = 1 - yumusat(op), ry = (yer[3] + tut.dx * (i === 0 ? 1 - e0 : 0) + (sabit ? 0 : Math.sin(zaman * .45) * .08 + imlec.yx * .8)) * canli, rx = ((sabit ? .06 : .06 + Math.sin(zaman * .37) * .04 - imlec.yy) + tut.dy * (i === 0 ? 1 - e0 : 0)) * canli;
    sars = Math.max(0, sars - dt / .9); const ekTarama = Math.sin(Math.PI * sars) * 1.1;
    cerceveleriYerlestir(i, j, op > 0 ? 1 : p, yer, rx, ry, op);
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), dalga = kar(a.dalga, b.dalga, e0);

    // Fizik ekran hızından bağımsız, saniyede 120 adım
    birikim += dt * 120; const adim = Math.min(6, Math.floor(birikim)); birikim = Math.min(birikim - adim, 1);
    for (let c = 0; c < K; c++) {
      const ea = a.egriler[c], eb = b.egriler[c], e = yumusat(q * 1.28 - c * .025), kabar = Math.sin(Math.PI * e);
      const R = kar(ea.r, eb.r, e) * yer[2], kapali = kar(ea.kapali, eb.kapali, e), acil = (c % 2 ? -1 : 1) * (.16 + .03 * c) * kabar;
      const tarT = ekTarama + (c === 0 && oyun ? oyun.dagil : 0), duz = kar(ea.duz || 0, eb.duz || 0, e);
      const bas = c * S, da_ = ea.don && !sabit, db_ = eb.don && !sabit, ta = -zaman * (ea.don || 0), tb = -zaman * (eb.don || 0);
      const ca = Math.cos(ta), sa = Math.sin(ta), cb = Math.cos(tb), sb = Math.sin(tb);
      for (let n = 0; n < S; n++) {
        const m = n * 3, u = (bas + n) * 3, v = (bas + n) * 2;
        let ax = ea.nokta[m], ay = ea.nokta[m + 1], bx = eb.nokta[m], by = eb.nokta[m + 1];
        if (da_) { const g = ax * ca - ay * sa; ay = ax * sa + ay * ca; ax = g; }
        if (db_) { const g = bx * cb - by * sb; by = bx * sb + by * cb; bx = g; }
        let x = kar(ax, bx, e), y = kar(ay, by, e), z = kar(ea.nokta[m + 2], eb.nokta[m + 2], e);
        veri[((c * 4 + 3) * S + n) * 4 + 2] = kar(ea.g ?? ax * .5 + .5, eb.g ?? bx * .5 + .5, e);
        z += acil; y += acil * .35 * Math.sin(n / S * 6.28 + c);
        if (dalga > .001) y += dalga * Math.sin(x * 1.6 - zaman * .9 + c * .8);
        x *= yer[2]; y *= yer[2]; z *= yer[2];
        const X = x * cy + z * sy, Z = z * cy - x * sy, Y = y * cx - Z * sx;
        konum[u] = X + yer[0] + sapma[v]; konum[u + 1] = Y + yer[1] + sapma[v + 1]; konum[u + 2] = y * sx + Z * cx;
      }
      // Tel fiziği: imleç geçince kablo titrer, dalga kablo boyunca yayılır
      // (önce bütün hızlar, sonra bütün yerler; yoksa dalga sönmek yerine büyür)
      if (!sabit) for (let tur = 0; tur < adim; tur++) {
        for (let n = 0; n < S; n++) {
          const v = (bas + n) * 2, u = (bas + n) * 3, o = n ? v - 2 : v, s = n < S - 1 ? v + 2 : v;
          const dx = konum[u] - imlec.x, dy = konum[u + 1] - imlec.y, g = Math.exp(-(dx * dx + dy * dy) * 70) * .5 ** tur * .07;
          for (let k = 0; k < 2; k++) hiz[v + k] = (hiz[v + k] + g * (k ? imlec.vy : imlec.vx) - sapma[v + k] * .03 + (sapma[o + k] + sapma[s + k] - 2 * sapma[v + k]) * .34) * .955;
        }
        for (let v = bas * 2; v < (bas + S) * 2; v++) sapma[v] = Math.max(-.11, Math.min(.11, sapma[v] + hiz[v]));
      }
      let boy = 0; const t0 = (c * 4) * S * 4, t1 = t0 + S * 4, t2 = t1 + S * 4, t3 = t2 + S * 4;
      for (let n = 0; n < S; n++) {
        const u = (bas + n) * 3, o = n ? u - 3 : u, s = n < S - 1 ? u + 3 : u, w = n * 4;
        if (n) boy += Math.hypot(konum[u] - konum[o], konum[u + 1] - konum[o + 1], konum[u + 2] - konum[o + 2]);
        let tx = konum[s] - konum[o], ty = konum[s + 1] - konum[o + 1], tz = konum[s + 2] - konum[o + 2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
        let nx = -ty, ny = tx; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        veri[t0 + w] = konum[u]; veri[t0 + w + 1] = konum[u + 1]; veri[t0 + w + 2] = konum[u + 2];
        veri[t1 + w] = nx; veri[t1 + w + 1] = ny; veri[t1 + w + 2] = 0; veri[t1 + w + 3] = kar(a.tarama, b.tarama, e) + kabar * .5 + tarT + duz;
        veri[t2 + w] = -tz * ny; veri[t2 + w + 1] = tz * nx; veri[t2 + w + 2] = tx * ny - ty * nx;
        const v = (bas + n) * 2;
        veri[t3 + w] = boy; veri[t3 + w + 3] = R;
        veri[t3 + w + 1] = kar(a.tarama, b.tarama, e) + kabar * .9 + tarT + Math.min(.3, Math.hypot(sapma[v], sapma[v + 1]) * 3);
      }
      for (let n = 0; n < S; n++) { // yuvarlak uç
        const s = veri[t3 + n * 4], d = Math.min(s, boy - s), f = d < R ? 1 - d / R : 0;
        veri[t0 + n * 4 + 3] = R * kar(Math.sqrt(Math.max(0, 1 - f * f)), 1, kapali);
      }
    }
    imlec.vx *= .5 ** adim; imlec.vy *= .5 ** adim;
  }

  // Canlı örnekler: HTML, 3D çerçevenin içine aynı kamera ve açıyla oturtulur
  const cerceveler = [...document.querySelectorAll('.cerceve')].map(el => ({ el, k: duraklar.findIndex(d => d.el === el.closest('[data-sekil]')), kutu: el.dataset.kutu.split(' ').map(Number), acik: null, en: 0 }));
  function cerceveleriYerlestir(i, j, p, yer, rx, ry, op) {
    const birim = H / 2;
    for (const c of cerceveler) {
      const g = op > 0 ? 0 : i === c.k ? 1 - p : j === c.k ? p : 0, acik = g > .93;
      if (acik !== c.acik) { c.acik = acik; c.el.classList.toggle('acik', acik); }
      if (!acik) continue;
      const [cx, cy, w, h] = c.kutu, s = yer[2] * birim, en = Math.round(w * s);
      if (en !== c.en) { c.en = en; c.el.style.width = en + 'px'; c.el.style.setProperty('--u', en / 100 + 'px'); c.el.style.height = Math.round(h * s) + 'px'; }
      c.el.style.top = birim + 'px';
      c.el.style.transform = `translate(-50%,-50%) perspective(${4.2 * birim}px) translate3d(${yer[0] * birim}px,${-yer[1] * birim}px,0) rotateX(${-rx}rad) rotateY(${ry}rad) translate3d(${cx * s}px,${-cy * s}px,0)`;
    }
  }

  function ciz() {
    // Bölüm sınırı: kablo, altındaki zeminin rengine tam sınırda geçer
    let ilk = bolumler[0], ikinci = null, sinir = H;
    for (const b of bolumler) { const t = b.getBoundingClientRect().top; if (t <= 0) ilk = b; else if (t < H) { ikinci = b; sinir = t; break; } else break; }
    const ta = TAKIM[ilk.dataset.tema], tb = TAKIM[(ikinci || ilk).dataset.tema];
    gl.uniform3fv(U.uP, [...ta, ...tb]); gl.uniform1f(U.uKenar, (H - sinir) * dpr);
    gl.uniform2f(U.uEkran, W, H); gl.uniform3f(U.uGoz, 0, 0, 4.2); gl.uniform1f(U.uZaman, azHareket.matches ? 0 : zaman);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S, K * 4, gl.RGBA, gl.FLOAT, veri);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const adet = tel.length / 4;
    gl.uniform1f(U.uIsima, 0); gl.uniform2f(U.uSinyal, SINYAL[ilk.dataset.tema], SINYAL[(ikinci || ilk).dataset.tema]);
    gl.uniform2f(U.uGolgeA, GOLGE[ilk.dataset.tema], GOLGE[(ikinci || ilk).dataset.tema]);
    gl.depthMask(false); gl.uniform1i(U.uGolgeMi, 1); gl.uniform2f(U.uGolge, .035, -.045); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, S * 2, adet);
    gl.depthMask(true); gl.uniform1i(U.uGolgeMi, 0); gl.uniform2f(U.uGolge, 0, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, S * 2, adet);
    if (ilk.dataset.tema === 'koyu' || ikinci?.dataset.tema === 'koyu') { // sinyalin çevresine ışıma, yalnız koyu zeminde
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.uniform1f(U.uIsima, 1);
      gl.uniform2f(U.uSinyal, +(ilk.dataset.tema === 'koyu'), +((ikinci || ilk).dataset.tema === 'koyu'));
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, S * 2, adet); gl.disable(gl.BLEND); gl.depthMask(true);
    }
    const alt = bolumler.filter(b => b.getBoundingClientRect().top <= 36).pop() || bolumler[0];
    if (ust.dataset.zemin !== alt.dataset.tema) ust.dataset.zemin = alt.dataset.tema;
  }

  let sonKaydirma = -1;
  function kare(an) {
    requestAnimationFrame(kare);
    if (document.hidden) { onceki = an; return; }
    const ham = (an - onceki) / 1000, dt = Math.min(ham, .05); onceki = an; zaman += dt;
    window.DX.oyun?.guncelle(dt, oran, H);
    if (azHareket.matches && !window.DX.oyun?.p && !sars && !kirli && scrollY === sonKaydirma) return;
    sonKaydirma = scrollY; kirli = false;
    if (ham > .026 && ham < .2) { if (++yavas > 50 && dprTavan > 1) { dprTavan = Math.max(1, dprTavan - .5); yavas = 0; boyutla(); } } else yavas = Math.max(0, yavas - 1);
    hesapla(dt); ciz();
  }
  new ResizeObserver(boyutla).observe(tuval);
  tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.add('gl-yok'); });
  window.DX.sars = () => { if (!azHareket.matches) sars = 1; };
  window.DX.imlec = imlec;
  boyutla(); requestAnimationFrame(t => { onceki = t; kare(t); });
})();

/* gudjonkristjansson.com v6 "Midnight sun".
   One fixed WebGL ground changes light through a summer night: day glass, then the glass
   warms and opens rib by rib onto a midnight fjord, then closes again at dawn. Everything
   else is ordinary HTML that the scroll position steers. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ramp = (v, a, b) => clamp((v - a) / (b - a));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 900px)').matches;

  /* ---------------------------------------------------------------- the 24 systems
     Word for word from gk-site src/data/systems.ts, the same list the assistant reads. */
  const GROUPS = [
    { label: 'Customer assistants', blurb: 'AI assistants that talk to travellers on the company’s websites.', items: [
      ['Icelandia assistant', 'Tour questions in around ten languages, live tour status, Flybus schedules and secure booking lookup, with hand-off to a person.', 'icelandia.com'],
      ['Flybus assistant', 'Airport-transfer help. Works out the direction from the flight time and looks up bookings.', 'flybus.is'],
      ['Dive.is assistant', 'Safety, equipment and eligibility questions for diving and snorkelling tours.', 'dive.is']] },
    { label: 'Claude connectors', blurb: 'Staff ask the company’s own data in plain language from Claude, behind company sign-in.', items: [
      ['Sales cube', 'Sales and bookings, down to a single order number.'],
      ['Finance cube', 'Finance figures, with access split by role.'],
      ['Profitability', 'Margins per tour and product.'],
      ['Marketing warehouse', 'Campaigns and marketing data.'],
      ['Web performance', 'Traffic and conversion on the websites.'],
      ['Chatbot analytics', 'How the customer assistants are used and rated.'],
      ['Finance system, read-only', 'Questions to the accounting system, without write access.'],
      ['AI policy register', 'The company’s AI policy and approved tools, searchable.']] },
    { label: 'Automations', blurb: 'Work that used to be done by hand, now done by software, with checks that hand anything odd to a person.', items: [
      ['Email to booking', 'Partner booking emails become checked bookings in the reservation system.'],
      ['Partner reports to bookings', 'Sales reports from partners turned into bookings, with rules per channel.'],
      ['Offer engine', 'Private-tour and transfer quotes drafted from customer emails, by the company’s pricing rules.']] },
    { label: 'Dashboards and screens', blurb: 'Live numbers on desks and on the office walls.', items: [
      ['Chatbot dashboards', 'Conversations, topics and ratings for each assistant, with a TV mode.'],
      ['Check-in dashboard', 'Check-ins per departure, as they happen.'],
      ['Tour availability screens', 'Seats left on today’s tours, on screens in the offices.'],
      ['Office screens', 'Operations information on wall screens.'],
      ['Reseller sales dashboard', 'Sales through a reseller partner.'],
      ['Connector usage', 'How the Claude connectors are used across the company.']] },
    { label: 'Data and machine learning', blurb: 'The parts nobody sees, that keep the rest honest.', items: [
      ['Nightly knowledge sync', 'Rebuilds what the assistants know from the websites, every night.'],
      ['Demand forecasting', 'Per-tour forecasts with nightly retraining and a written daily briefing. Paused for now.', '', true]] },
    { label: 'Reports', blurb: 'Sent on a schedule, so nobody has to remember.', items: [
      ['Answer-quality report', 'Every week, the assistant answers customers marked as unhelpful, for review.'],
      ['Partner report', 'A monthly report for a sales partner.']] },
  ];
  const total = GROUPS.reduce((n, g) => n + g.items.length, 0);
  const paused = GROUPS.reduce((n, g) => n + g.items.filter((i) => i[3]).length, 0);
  $('.win__state').lastChild.textContent = `${total - paused} running · ${paused} paused`;

  const side = $('.side'), hi = $('.side__hi'), main = $('.main');
  const btns = GROUPS.map((g, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `${g.label} <span>${g.items.length}</span>`;
    b.addEventListener('click', () => goGroup(i));
    side.appendChild(b);
    return b;
  });
  let cur = -1;
  function showGroup(i) {
    if (i === cur) return;
    cur = i;
    const g = GROUPS[i];
    btns.forEach((b, k) => b.classList.toggle('on', k === i));
    hi.style.transform = `translateY(${btns[i].offsetTop}px)`;
    main.classList.remove('swap');
    $('.main__t', main).textContent = g.label;
    $('.main__b', main).textContent = g.blurb;
    const cards = $('.cards', main);
    cards.className = 'cards' + (g.items.length > 6 ? ' c4' : g.items.length === 2 ? ' c2 big' : g.items.length <= 3 ? ' big' : '');
    cards.innerHTML = g.items.map(([n, t, site, p], k) =>
      `<article class="card${p ? ' paused' : ''}" style="animation-delay:${80 + k * 45}ms"><h4><i></i>${n}</h4><p>${t}</p>${site ? `<small>${site}</small>` : ''}</article>`).join('');
    void main.offsetWidth;
    main.classList.add('swap');
  }
  showGroup(0);

  /* ---------------------------------------------------------------- smooth scroll */
  let lenis = null;
  if (!still && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
  }
  const getY = () => (lenis ? lenis.scroll : window.scrollY);
  const scrollTo = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) }) : window.scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' }));

  /* ---------------------------------------------------------------- layout marks */
  const hero = $('.hero'), night = $('.night'), help = $('.help'), about = $('.about'), contact = $('.contact');
  let VH = innerHeight, M = {};
  const top = (el) => el.getBoundingClientRect().top + getY();
  function measure() {
    VH = innerHeight;
    const n0 = top(night) / VH;
    M = {
      n0,
      span: (night.offsetHeight - VH) / VH,
      help: top(help) / VH,
      about: top(about) / VH,
      contact: top(contact) / VH,
      end: (document.documentElement.scrollHeight - VH) / VH,
    };
    // the story inside the pinned act, in screens from the top of the page
    M.duskA = 0.1; M.duskB = n0;              // the glass warms while the first screen leaves
    M.openA = n0 + 0.05; M.openB = n0 + 0.95; // then opens, once the frame has stopped moving
    M.turnA = [n0 - 0.25, n0 + 0.0, n0 + 0.45, n0 + 0.65];
    M.cycle0 = n0 + 1.0; M.cycleSpan = 1.6; M.cycleStep = M.cycleSpan / 6;   // under the headline: one whole day
    const ce = M.cycle0 + M.cycleSpan;
    M.turnB = [n0 + 0.8, n0 + 1.0, ce + 0.55, ce + 0.75];
    M.scan = [ce + 0.05, ce + 0.5, ce + 0.8];
    M.win = [ce + 0.65, ce + 0.95];
    M.groups0 = ce + 1.0;
    M.groupStep = (n0 + M.span - 0.1 - M.groups0) / GROUPS.length;
    M.stops = [0, M.groups0 + 0.02, M.help - 0.05, M.about - 0.12, Math.min(M.contact, M.end)];
  }
  function goGroup(i) { scrollTo((M.groups0 + (i + 0.35) * M.groupStep) * VH); }

  // rail and nav anchors jump through the smooth scroller
  const railItems = $$('#rail li');
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href').slice(1);
    const map = { top: 0, work: 1, help: 2, about: 3, contact: 4 };
    if (!(id in map)) return;
    e.preventDefault();
    scrollTo(M.stops[map[id]] * VH);
  }));

  /* ---------------------------------------------------------------- the ground */
  const cv = $('#ground');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
  const G = { ok: !!gl };
  if (gl) {
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision highp float;
uniform vec2 uRes, uImg, uM; uniform float uT, uDpr, uS, uD, uVeil, uZoom, uFocusX;
uniform sampler2D uTex, uScan, uL0, uL1, uL2, uL3, uCyA, uCyB; uniform float uScanX, uScanA, uCyc, uCyK; uniform vec4 uW;
float g(vec2 p, vec2 c, float r){ vec2 d=p-c; return exp(-dot(d,d)/(r*r)); }
vec3 dayField(vec2 p, float A){
  float t=uT*0.06; vec2 m=uM*0.05;
  vec3 c=vec3(0.953,0.941,0.918);
  c=mix(c,vec3(1.0,0.76,0.56),0.85*g(p,vec2(A*0.70+0.07*sin(t*1.3),0.56+0.08*cos(t))+m,0.44));
  c=mix(c,vec3(1.0,0.50,0.16),0.70*g(p,vec2(A*0.79+0.06*cos(t*0.9),0.30+0.07*sin(t*1.1))+m*1.4,0.28));
  c=mix(c,vec3(0.40,0.58,1.0),0.55*g(p,vec2(A*0.95+0.05*sin(t*0.7),0.86+0.05*cos(t*1.2))-m,0.34));
  c=mix(c,vec3(0.80,0.76,1.0),0.40*g(p,vec2(A*0.10+0.06*cos(t*0.8),0.02+0.05*sin(t)),0.42));
  c=mix(c,vec3(0.40,0.58,1.0),0.22*g(p,vec2(A*0.36+0.08*sin(t*0.6),-0.06),0.32));
  return c;
}
vec3 dawnField(vec2 p, float A){
  float t=uT*0.05; vec2 m=uM*0.04;
  vec3 c=vec3(0.962,0.952,0.938);
  c=mix(c,vec3(1.0,0.84,0.70),0.75*g(p,vec2(A*0.22+0.06*sin(t),0.20+0.05*cos(t*1.2))+m,0.46));
  c=mix(c,vec3(1.0,0.70,0.40),0.45*g(p,vec2(A*0.12+0.05*cos(t*0.8),-0.02),0.30));
  c=mix(c,vec3(0.66,0.77,1.0),0.55*g(p,vec2(A*0.86+0.05*sin(t*0.9),0.82+0.05*cos(t))-m,0.40));
  c=mix(c,vec3(0.85,0.80,1.0),0.30*g(p,vec2(A*0.60+0.06*sin(t*0.7),0.98),0.30));
  return c;
}
vec2 cover(vec2 uv){
  float sa=uRes.x/uRes.y, ia=uImg.x/uImg.y;
  vec2 k = sa>ia ? vec2(1.0, ia/sa) : vec2(sa/ia, 1.0);
  vec2 c = vec2(uFocusX, 0.45);
  vec2 lo = 0.5*k, hi = 1.0-0.5*k; c = clamp(c, lo, hi);
  return (uv-0.5)*k/uZoom + c;
}
float sunX(){
  float sa=uRes.x/uRes.y, ia=uImg.x/uImg.y;
  vec2 k = sa>ia ? vec2(1.0, ia/sa) : vec2(sa/ia, 1.0);
  float c = clamp(uFocusX, 0.5*k.x, 1.0-0.5*k.x);
  return (0.66 - c)*uZoom/k.x + 0.5;
}
vec3 fjord(vec2 uv){
  vec2 st = clamp(cover(uv + uM*vec2(0.006,0.004)), 0.001, 0.999);
  vec3 c = texture2D(uTex, st).rgb;
  float sw = uW.x+uW.y+uW.z+uW.w;
  if (sw > 0.001) {
    // the relit stills: the open water below the horizon moves a little, rock and sky stay still
    float water = (1.0-smoothstep(0.285, 0.296, st.y))*(1.0-texture2D(uScan, st).g);
    vec2 sr = st + water*vec2(0.0011*sin(st.y*820.0+uT*1.5)+0.0006*sin(st.x*260.0-uT*0.9), 0.0004*sin(st.x*400.0+uT*1.2));
    vec3 l = vec3(0.0);
    if (uW.x > 0.001) l += uW.x*texture2D(uL0, sr).rgb;
    if (uW.y > 0.001) l += uW.y*texture2D(uL1, sr).rgb;
    if (uW.z > 0.001) l += uW.z*texture2D(uL2, sr).rgb;
    if (uW.w > 0.001) l += uW.w*texture2D(uL3, sr).rgb;
    c = c*(1.0-sw) + l;
  }
  if (uCyc > 0.001) {
    // the day as one time-lapse, scrubbed by scroll; the open water keeps a real-time ripple of its own
    float water = (1.0-smoothstep(0.285, 0.296, st.y))*(1.0-texture2D(uScan, st).g);
    vec2 sr = st + water*vec2(0.0009*sin(st.y*820.0+uT*1.5)+0.0005*sin(st.x*260.0-uT*0.9), 0.0003*sin(st.x*400.0+uT*1.2));
    vec3 cy = texture2D(uCyA, sr).rgb;
    if (uCyK > 0.001) cy = mix(cy, texture2D(uCyB, sr).rgb, uCyK);
    c = mix(c, cy, uCyc);
  }
  return c;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; float A=uRes.x/uRes.y;
  float ribPx=15.0*uDpr;
  float idx=floor(gl_FragCoord.x/ribPx), f=fract(gl_FragCoord.x/ribPx);
  float o=f-0.5; o=o*abs(o)*2.0;
  vec2 p=vec2(uv.x*A+o*0.085, uv.y);

  // which ribs are open: from the sun outward at sunset, closing again at dawn
  float rc=(idx+0.5)*ribPx/uRes.x;
  float dl=abs(rc-sunX())*0.5;
  float sOpen=clamp((uS-0.34)/0.66,0.0,1.0)*0.98;
  float open=smoothstep(dl, dl+0.5, sOpen);
  // dawn rises as a front from below (uD = its height on screen), ribs closing a little unevenly
  float front=uD+0.012*sin(rc*7.0+uT*0.4)+0.006*(fract(sin(idx*12.9898)*43758.5453)-0.5);
  float close=smoothstep(uv.y-0.03, uv.y+0.03, front);
  float op=open;

  float px=1.0/ribPx;
  float edge=0.5*op*1.04;
  float m=smoothstep(edge+px, edge-px, abs(f-0.5));
  float lit=smoothstep(0.0,0.05,f)*(1.0-smoothstep(0.05,0.2,f));

  // the glass: day light, warming into a refracted, sunlit fjord, then dawn (skipped once fully open)
  vec3 glass=vec3(0.0);
  if (m < 0.999) {
    float w=smoothstep(0.02,0.34,uS);
    vec3 duskC=vec3(0.0);
    if (w > 0.001) { duskC=fjord(vec2(uv.x+o*0.11, uv.y)); duskC=duskC*vec3(1.22,0.92,0.78)+vec3(0.10,0.035,0.0); }
    glass=mix(dayField(p,A),duskC,w);
    glass+=0.045*lit*(1.0-0.5*w);
    glass*=1.0-0.045*smoothstep(0.6,1.0,f);
  }

  // the night behind it (only where the glass has opened)
  vec3 nightC=vec3(0.0);
  if (m > 0.001) {
    nightC=fjord(uv);
    nightC*=1.0-0.55*uVeil;
    nightC*=1.0-0.22*smoothstep(0.55,1.25,length((uv-vec2(0.5,0.45))*vec2(A*0.7,1.0)));
  }
  vec3 col=mix(glass,nightC,m);

  // the rib edges catch the sun as they part
  float rim=exp(-pow((abs(f-0.5)-edge)/(px*1.6),2.0))*smoothstep(0.0,0.15,op)*(1.0-smoothstep(0.7,1.0,op));
  float nearSun=1.0-smoothstep(0.0,0.6,abs(rc-sunX()));
  col+=vec3(1.0,0.66,0.34)*rim*(0.35+0.55*nearSun);

  // the land gets read: one line of light crosses the fjord and leaves a trace of the rock
  if (uScanA > 0.001) {
    vec2 off = uM*vec2(0.006,0.004);
    float cell = 4.0*uDpr;
    vec2 cc = (floor(gl_FragCoord.xy/cell)+0.5)*cell;
    vec4 sd = texture2D(uScan, clamp(cover(cc/uRes + off), 0.001, 0.999));
    vec4 sl = texture2D(uScan, clamp(cover(uv + off), 0.001, 0.999));
    float behind = uScanX - uv.x;
    float passed = smoothstep(-0.002, 0.004, behind);
    float fresh = exp(-max(behind, 0.0)*6.0);
    float dotm = 1.0 - smoothstep(0.55*uDpr, 1.25*uDpr, length(gl_FragCoord.xy - cc));
    float sparse = step(0.62, fract(sin(dot(floor(gl_FragCoord.xy/cell), vec2(41.3, 17.9)))*9731.7));
    float pts = dotm*max(sd.r, sd.g*0.34*sparse);
    vec3 warm = mix(vec3(1.0,0.74,0.46), vec3(0.86,0.90,1.0), smoothstep(0.25, 0.65, uv.y));
    float vis = m*uScanA;
    col += warm*pts*passed*(0.34 + 1.0*fresh)*vis;
    col += warm*sl.r*passed*fresh*0.5*vis;
    col += vec3(1.0,0.8,0.6)*sl.g*passed*fresh*0.06*vis;
    float lx = (uv.x - uScanX)*uRes.x/uDpr;
    float line = exp(-lx*lx/3.0) + 0.22*exp(-abs(lx)/26.0);
    col += vec3(1.0,0.88,0.72)*line*(0.18 + 0.82*sl.g)*vis*step(-0.02, uScanX)*step(uScanX, 1.02);
  }

  // morning glass rises from below as one soft front, then first light along its edge
  if (close > 0.001) {
    vec3 dawnG=dawnField(p,A)+0.045*lit;
    dawnG*=1.0-0.045*smoothstep(0.6,1.0,f);
    col=mix(col,dawnG,close);
  }
  float fy=(uv.y-front)*uRes.y/uDpr;
  col+=vec3(1.0,0.74,0.46)*(0.22*exp(-fy*fy/6.0)+0.10*exp(-abs(fy)/22.0))*step(-0.05,uD)*step(uD,1.08);
  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  col+=(n-0.5)*0.008;
  gl_FragColor=vec4(col,1.0);
}`;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uRes', 'uImg', 'uM', 'uT', 'uDpr', 'uS', 'uD', 'uVeil', 'uZoom', 'uFocusX', 'uTex', 'uScan', 'uScanX', 'uScanA', 'uL0', 'uL1', 'uL2', 'uL3', 'uW', 'uCyA', 'uCyB', 'uCyc', 'uCyK'].forEach((n) => { G[n] = gl.getUniformLocation(pr, n); });
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 24, 34, 255]));
    G.img = [16, 9];
    // the scan map: R = edges of the rock, G = the land mass, traced from a frame of the clip
    const stex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, stex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    const si = new Image();
    si.onload = () => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, stex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, si); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); };
    si.src = 'assets/scan.png';
    // the other times of day, the same frame relit; loaded once the page is up
    G.lights = ['sunrise', 'day', 'sunset', 'night'].map((n, i) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 24, 34, 255]));
      return { n, t, i };
    });
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    // the day as one time-lapse: held in memory (no range requests while scrubbing), seeked by scroll
    const ctex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, ctex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 24, 34, 255]));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    const cyc = document.createElement('video');
    cyc.muted = true; cyc.playsInline = true; cyc.preload = 'auto';
    G.cyc = { v: cyc, ready: false, want: 0, busy: false, dirty: false, n: 0 };
    G.seek = (tt) => { const C = G.cyc; C.want = tt; if (!C.ready || C.busy || Math.abs(cyc.currentTime - tt) < 0.02) return; C.busy = true; cyc.currentTime = tt; };
    // draw the frame the seek landed on before starting the next seek: once a seek starts, the old frame is gone
    cyc.addEventListener('seeked', () => { G.cyc.busy = false; G.cyc.dirty = true; G.cyc.n++; G.uploadCycle(); G.seek(G.cyc.want); });
    cyc.addEventListener('loadeddata', () => { G.cyc.ready = true; G.cyc.dirty = true; });
    G.loadCycle = () => fetch(phone ? 'assets/day-m.mp4' : 'assets/day.mp4')
      .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
      .then((b) => { cyc.src = URL.createObjectURL(b); cyc.load(); })
      .catch(() => {});
    G.uploadCycle = () => {
      if (!G.cyc.dirty || cyc.readyState < 2) return;
      G.cyc.dirty = false; G.cyc.shownT = cyc.currentTime;
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, ctex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cyc);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    };
    // the day, preferred way: decoded frame by frame near the scroll position (frames.js), the video above as fallback
    G.ctex = ctex;
    G.restore = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); };
    G.loadDay = () => {
      fetch('assets/day.json').then((r) => r.json()).then((j) => { G.warp = j.warp; }).catch(() => {});
      const forceSeek = /[?&]cyc=seek/.test(location.search);
      if (!forceSeek && window.DayFrames) {
        G.day = window.DayFrames(gl, phone ? 'assets/day-m.mp4' : 'assets/day.mp4', { unit: 7, slots: phone ? 12 : 16, restore: G.restore });
        if (!G.day.failed) {
          G.day.load().then(() => { if (G.day.failed) G.loadCycle(); });
          return;
        }
      }
      G.loadCycle();
    };
    G.loadLights = () => G.lights.forEach(({ n, t, i }) => {
      const im = new Image();
      im.onload = () => { gl.activeTexture(gl.TEXTURE2 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); };
      im.src = `assets/light-${n}${phone ? '-m' : ''}.webp`;
    });
    const im = new Image();
    im.onload = () => { if (G.video) return; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); G.img = [im.naturalWidth, im.naturalHeight]; };
    im.src = 'assets/midnight.webp';
    // the living fjord: a short clip, played forward and back so it loops without a seam
    const vid = $('#fjord');
    if (!still) {
      const src = phone ? 'assets/fjord-m.mp4' : 'assets/fjord.mp4';
      fetch(src, { method: 'HEAD' }).then((r) => { if (r.ok) { vid.src = src; vid.play().catch(() => {}); } }).catch(() => {});
      vid.addEventListener('playing', () => { G.video = vid; G.img = [vid.videoWidth, vid.videoHeight]; }, { once: true });
      if (vid.requestVideoFrameCallback) { const nf = () => { G.vNew = true; G.vCb = performance.now(); vid.requestVideoFrameCallback(nf); }; vid.requestVideoFrameCallback(nf); }
    }
    const rvfc = !!vid.requestVideoFrameCallback;
    G.upload = () => {
      // skip when the clip has shown no new frame since the last upload (if its frame callbacks are arriving at all)
      if (!G.video || G.video.readyState < 2 || (rvfc && performance.now() - (G.vCb || 0) < 300 && !G.vNew && G.vDone)) return;
      G.vNew = false; G.vDone = true;
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, G.video);
    };
    G.dpr = 1;
    G.size = () => { G.dpr = Math.min(devicePixelRatio || 1, phone ? 1.25 : 1.5) * (G.q || 1); cv.width = Math.round(innerWidth * G.dpr); cv.height = Math.round(innerHeight * G.dpr); gl.viewport(0, 0, cv.width, cv.height); };
    G.size();
  } else {
    cv.style.background = 'radial-gradient(60% 70% at 78% 45%, #FFC9A0, #F3F0EA)';
  }

  /* ---------------------------------------------------------------- pointer */
  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; tx = e.clientX / innerWidth - 0.5; ty = 0.5 - e.clientY / innerHeight; }, { passive: true });
  const depth = $$('[data-d]');

  /* ---------------------------------------------------------------- reveal on enter */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('[data-rise]').forEach((el) => io.observe(el));

  /* ---------------------------------------------------------------- count-up */
  $$('[data-count]').forEach((el, i) => {
    if (still) return;
    const end = +el.dataset.count, t0 = performance.now() + 300 + i * 120, dur = 1400;
    el.textContent = '0';
    const tick = (t) => { const k = clamp((t - t0) / dur); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 4))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });

  /* ---------------------------------------------------------------- per frame */
  const nav = $('#nav'), rail = $('#rail'), sun = $('.rail__sun');
  const heroCopy = $('.hero__copy');
  const turnA = $('.turn--a'), turnB = $('.turn--b'), win = $('#win');
  const offers = $$('.offer'), pic = $('.about__pic'), helpHead = $('.help__head'), mapEl = $('.contact__map');
  // the day under the headline: sunrise, day, sunset, night, sunrise, back to midnight sun (-1)
  const PHASES = [0, 1, 2, 3, 0, -1];
  const PHASE_NAMES = ['Midnight sun', 'Sunrise', 'Day', 'Sunset', 'Night'];
  const timeEl = $('.clock b');
  // what the footage shows at each point (0..1 of the video; aurora measured from 0.49 to 0.69 by lab/motion checks)
  const DAY = [[0.03, 'Midnight sun'], [0.15, 'Morning'], [0.25, 'Noon'], [0.36, 'Afternoon'], [0.44, 'Sunset'], [0.49, 'Dusk'], [0.69, 'Night'], [0.8, 'Sunrise'], [1.01, 'Midnight sun']];
  const railTop = [0, 0.25, 0.5, 0.75, 1];
  // scroll progress (0..1) -> position in the day footage (0..1), from assets/day.json; gentle start and stop
  const warpAt = (u) => {
    u = u - 0.3 * Math.sin(u * Math.PI * 2) / (Math.PI * 2);   // a little slower at both ends (0.7x), faster mid-way
    u = clamp(u);
    const w = G.warp;
    if (!w) return u;
    const x = u * (w.length - 1), i = Math.min(Math.floor(x), w.length - 2);
    return w[i] + (w[i + 1] - w[i]) * (x - i);
  };
  let last = performance.now(), slow = 0;

  function layoutRail() { const h = rail.clientHeight; railItems.forEach((li, i) => { li.style.top = railTop[i] * h + 'px'; }); }

  function frame(t) {
    if (lenis) lenis.raf(t);
    const dt = t - last; last = t;
    // quality guard: if frames run long for a while, render the ground at a lower density
    if (G.ok && !still) { slow = dt > 24 ? slow + 1 : Math.max(0, slow - 1); if (slow > 50 && (G.q || 1) > 0.67) { G.q = (G.q || 1) - 0.17; G.size(); slow = 0; } }
    const y = getY(), Y = y / VH;
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;

    // 1 · hero depth: pointer and scroll move the planes at different rates
    if (!still) {
      depth.forEach((el) => { const d = +el.dataset.d; el.style.transform = `translate3d(${mx * d * -22}px, ${my * d * 14 - Y * d * 60}px, 0)`; });
      heroCopy.style.transform = `translate3d(0, ${-y * 0.22}px, 0)`;
      heroCopy.style.opacity = 1 - ramp(Y, 0.2, 0.75);
    }

    // 2 · midnight
    const s = ease(ramp(Y, M.duskA, M.duskB)) * 0.34 + ramp(Y, M.openA, M.openB) * 0.66;
    const scanX = -0.06 + 1.12 * ramp(Y, M.scan[0], M.scan[1]);
    const scanA = still ? 0 : ramp(Y, M.scan[0] - 0.03, M.scan[0]) * (1 - 0.8 * ramp(Y, M.scan[1], M.scan[2])) * (1 - ramp(Y, M.win[0], M.win[1]));
    const tA = ramp(Y, M.turnA[0], M.turnA[1]) * (1 - ramp(Y, M.turnA[2], M.turnA[3]));
    turnA.style.opacity = Math.max(tA, 0.002);
    turnA.style.transform = `translate3d(0, ${(1 - ramp(Y, M.turnA[0], M.turnA[1])) * 30 - ramp(Y, M.turnA[2], M.turnA[3]) * 40}px, 0)`;
    const bIn = ease(ramp(Y, M.turnB[0], M.turnB[1])), bOut = ramp(Y, M.turnB[2], M.turnB[3]);
    turnB.style.opacity = Math.max(bIn * (1 - bOut), 0.002);
    turnB.style.transform = `translate3d(0, ${(1 - bIn) * 40 - bOut * 90}px, 0) scale(${1 - bOut * 0.06})`;
    const wIn = ease(ramp(Y, M.win[0], M.win[1]));
    win.style.opacity = wIn;
    win.style.transform = `translate3d(0, calc(-50% + ${(1 - wIn) * 55}vh), 0) scale(${0.94 + 0.06 * wIn})`;
    const gi = clamp(Math.floor((Y - M.groups0) / M.groupStep), 0, GROUPS.length - 1);
    if (wIn > 0.2) showGroup(gi);

    // 3 · offers wipe up as they arrive
    offers.forEach((el) => { const r = el.getBoundingClientRect().top / VH; el.style.setProperty('--w', still ? 0 : (1 - ease(ramp(r, 1.02, 0.5))).toFixed(4)); });
    // 4 · the portrait drifts inside its frame
    if (!still) { const r = pic.getBoundingClientRect(); pic.style.setProperty('--pp', ((r.top + r.height / 2 - VH / 2) * -0.06).toFixed(1)); }

    // the ground's state
    const veil = ramp(Y, M.n0 + M.span - 0.3, M.help + 0.2);
    // around the clock: under the headline the fjord runs through a whole day, each light held, crossfaded between
    const lw = [0, 0, 0, 0];
    const cp = ramp(Y, M.cycle0, M.cycle0 + M.cycleSpan);
    // scroll progress -> position in the footage, evened out so the day moves at one steady pace
    const vu = warpAt(cp);
    let cw = 0, cyPair = null;
    const cwin = ramp(Y, M.cycle0 - 0.04, M.cycle0 + 0.02) * (1 - ramp(Y, M.cycle0 + M.cycleSpan + 0.02, M.cycle0 + M.cycleSpan + 0.12));
    const dayOk = G.day && !G.day.failed;
    if (dayOk && Y > M.cycle0 - 0.6 && Y < M.cycle0 + M.cycleSpan + 0.2) G.day.want(vu * (G.day.n - 1));
    if (dayOk && G.day.ready && cwin > 0) cyPair = G.day.pair();
    else if (dayOk) G.day.shown = -1;
    if (cyPair || (!dayOk && G.cyc && G.cyc.ready)) {
      cw = cwin;
      if (!cyPair && cw > 0) G.seek(vu * Math.max(0, (G.cyc.v.duration || 0) - 0.06));
      const label = Y < M.cycle0 ? 'Midnight sun' : DAY.find(([u]) => vu < u)[1];
      if (label !== timeEl.textContent) timeEl.textContent = label;
    } else {
      const keys = [[M.cycle0, -1]].concat(PHASES.map((ph, i) => [M.cycle0 + M.cycleStep * (i + 1), ph]));
      let a = keys[0], b = keys[0];
      for (let i = 0; i < keys.length - 1; i++) if (Y >= keys[i][0]) { a = keys[i]; b = keys[i + 1]; }
      if (Y >= keys[keys.length - 1][0]) a = b = keys[keys.length - 1];
      const k = a === b ? 0 : ease(clamp((ramp(Y, a[0], b[0]) - 0.2) / 0.6));
      if (a[1] >= 0) lw[a[1]] += 1 - k;
      if (b[1] >= 0) lw[b[1]] += k;
      const shown = k < 0.5 ? a[1] : b[1];
      const label = Y < M.cycle0 ? 'Midnight sun' : PHASE_NAMES[shown + 1];
      if (label !== timeEl.textContent) timeEl.textContent = label;
    }
    const d = 1.06 - (about.getBoundingClientRect().top / VH) * 1.16;   // the dawn front: 0 = bottom edge, 1 = top; rides the About section's edge
    mapEl.style.setProperty('--r', (ramp(Y, M.contact - 0.85, M.contact - 0.02) * 118).toFixed(2));
    const zoom = 1 + 0.05 * ramp(Y, M.n0, M.help);
    nav.classList.toggle('is-dark', Y > M.n0 - 0.35 && d < 0.94);
    rail.classList.toggle('is-dark', Y > M.n0 - 0.2 && d < 0.5);

    // the rail: a sun that travels the night
    let k = 0;
    for (let i = 0; i < 4; i++) if (Y >= M.stops[i]) k = i + ramp(Y, M.stops[i], M.stops[i + 1]);
    sun.style.transform = `translate3d(0, ${k / 4 * rail.clientHeight}px, 0)`;
    const on = Math.round(k);
    railItems.forEach((li, i) => li.classList.toggle('is-on', i === on));

    if (G.ok) {
      if (s > 0.02 && d < 1.1 && cw < 0.999) G.upload();
      gl.uniform2f(G.uRes, cv.width, cv.height); gl.uniform2f(G.uImg, G.img[0], G.img[1]); gl.uniform2f(G.uM, mx, my);
      gl.uniform1f(G.uT, still ? 0 : t / 1000); gl.uniform1f(G.uDpr, G.dpr); gl.uniform1f(G.uS, s); gl.uniform1f(G.uD, d);
      gl.uniform1f(G.uVeil, veil); gl.uniform1f(G.uZoom, zoom); gl.uniform1f(G.uFocusX, phone ? 0.62 : 0.5); gl.uniform1i(G.uTex, 0);
      gl.uniform1f(G.uScanX, scanX); gl.uniform1f(G.uScanA, scanA); gl.uniform1i(G.uScan, 1);
      gl.uniform1i(G.uL0, 2); gl.uniform1i(G.uL1, 3); gl.uniform1i(G.uL2, 4); gl.uniform1i(G.uL3, 5);
      gl.uniform4f(G.uW, lw[0], lw[1], lw[2], lw[3]);
      if (cyPair) {
        gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, cyPair[0]);
        gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, cyPair[1]);
        G.restore();
        gl.uniform1f(G.uCyK, cyPair[2]);
      } else {
        if (cw > 0) G.uploadCycle();
        gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, G.ctex);
        G.restore();
        gl.uniform1f(G.uCyK, 0);
      }
      gl.uniform1i(G.uCyA, 6); gl.uniform1i(G.uCyB, 7); gl.uniform1f(G.uCyc, cw);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frame);
  }

  addEventListener('resize', () => { if (G.ok) G.size(); measure(); layoutRail(); cur = -1; showGroup(Math.max(0, cur)); });
  const start = () => {
    measure(); layoutRail();
    const p = new URLSearchParams(location.search).get('y');   // ?y=2.4 jumps to that many screens, for checks
    if (p) { const yy = parseFloat(p) * VH; if (lenis) lenis.scrollTo(yy, { immediate: true }); else window.scrollTo(0, yy); }
    document.documentElement.classList.add('is-ready');
    if (G.loadLights) setTimeout(G.loadLights, still ? 0 : 900);
    if (G.loadDay && !still) setTimeout(G.loadDay, 1400);
    // decode the big pictures and contour masks while the first screen is read, so none of them decodes mid-scroll
    setTimeout(() => { G.keep = ['contour-esja', 'contour-thingvellir', 'contour-hnukur', 'him-gallery'].map((n) => { const im = new Image(); im.src = `assets/${n}.webp`; if (im.decode) im.decode().catch(() => {}); return im; }); }, 1000);
    requestAnimationFrame(frame);
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  window.__site = { M: () => M, y: getY, video: () => !!G.video, q: () => G.q || 1, cyc: () => !!(G.cyc && G.cyc.ready), cycN: () => (G.cyc ? G.cyc.n : 0),
    cycMode: () => (G.day && !G.day.failed ? (G.day.ready ? 'frames' : 'frames-loading') : G.cyc && G.cyc.ready ? 'seek' : 'stills'),
    cycWhy: () => (G.day && G.day.why) || '',
    // [wanted position, shown position] in frames, for the smoothness check
    cycProbe: () => (G.day && !G.day.failed ? [G.day.f, G.day.shown] : G.cyc ? [G.cyc.want * 24, G.cyc.shownT * 24] : [0, 0]),
    go: (ys) => { const yy = ys * VH; if (lenis) lenis.scrollTo(yy, { immediate: true, force: true }); else window.scrollTo(0, yy); } };
})();

/* The post office: a small simulation and its drawing. It illustrates the idea; the measured numbers are in page.js. */
function createScene(canvas) {
  const g = canvas.getContext('2d');
  const LANES = 3, RUSH = 60, EMAILS = 10;
  const DURATION = [11, 11, 14, 13, 14, 15];
  const STILL = [4.4, 5, 8, 8, 8, 6.5];
  const RED = '#c81d32', DARK_RED = '#8f1526', NAVY = '#1b1320';
  let W = 0, H = 0, colour = {}, words = TEXT.en, rtl = false, chapter = 0, s;

  /* ---- where things are: "a" runs along the flow, "b" across it ---- */
  function layout() {
    const wide = W >= 720, hud = 46;
    if (wide) {
      const lane = (H - hud - 30) / LANES;
      return { wide, hud, lane, start: 176, end: W - 400, worker: W - 320, van: W - 118, mid: hud + 12 + lane * 1.5, b: i => hud + 12 + lane * (i + .5), size: 1.4, gap: 25 };
    }
    const lane = W / LANES;
    return { wide, hud, lane, start: hud + 74, end: H - 262, worker: H - 188, van: H - 62, mid: W / 2, b: i => lane * (i + .5), size: 1.05, gap: 12 };
  }
  const point = (l, a, b) => l.wide ? [rtl ? W - a : a, b] : [b, a];

  /* ---- simulation ---- */
  const newWorker = (id, born, b) => ({ id, born, b, busy: 0, load: false, bag: 0, lane: null, turn: 0, dead: 0 });
  const waiting = () => s.queues.reduce((n, q) => n + q.length, 0);

  function reset(n) {
    chapter = n;
    const l = layout();
    s = { t: 0, queues: [[], [], []], workers: [], flying: [], delivered: 0, sent: 0, seed: 0, bagged: false };
    if (n > 0) for (let i = 0; i < RUSH; i++) s.queues[i % LANES].push(letter(l.start - 30 - i * 7));
    const crew = n === 5 ? [0, 1, 2] : [0];
    s.workers = crew.map(i => newWorker(i, 0, l.b(n === 5 ? i : 1)));
  }
  const letter = a => ({ a, tilt: ((s.seed++ * 7) % 11 - 5) * .022 });

  function owner(lane, up) {
    if (chapter === 3) return s.workers[0];
    if (chapter === 5) {
      const dead = s.workers[1].dead;
      return lane === 1 && dead ? (s.t - dead > 5 ? s.workers[0] : null) : s.workers[lane];
    }
    return up.length >= LANES ? s.workers[lane] : up[0];
  }

  function arrivals(l) {
    if (chapter === 0 && s.t > s.sent * 2.4 + .4) s.queues[s.sent++ % LANES].push(letter(l.start - 30));
    if (chapter >= 2 && chapter <= 4) [[1, 4], [2, 4.5]].forEach(([id, at]) => {
      if (s.t > at && !s.workers[id]) s.workers[id] = newWorker(id, at, l.b(chapter === 3 ? (id === 1 ? 0 : 2) : id));
    });
    if (chapter === 3 && s.t > 1.4 && !s.bagged) {
      s.bagged = true;
      for (let k = 0; k < 50; k++) {
        const lane = k % LANES, e = s.queues[lane].shift();
        fly(l, e.a, l.b(lane), l.worker, l.b(1), 'bag', k * .012);
      }
    }
    if (chapter === 5 && s.t > 3.5 && !s.workers[1].dead) {
      const w = s.workers[1];
      w.dead = s.t;
      if (w.load) { s.queues[1].unshift(letter(l.end)); w.load = false; }
    }
  }
  function fly(l, a, b, toA, toB, into, wait = 0) {
    const [x, y] = point(l, a, b), [tx, ty] = point(l, toA, toB);
    s.flying.push({ x, y, tx, ty, into, k: -wait * 2 });
  }

  function work(w, up, l, dt) {
    if (w.load) {
      w.busy -= dt;
      if (w.busy <= 0) { w.load = false; fly(l, l.worker, w.b, l.van, l.mid, 'van'); }
    } else if (s.t - w.born > .6 && s.t > (chapter ? 1.8 : 0)) {
      if (chapter === 3) {
        if (w.bag > 0) { w.bag--; w.load = true; w.busy = .5; }
      } else for (let k = 0; k < LANES; k++) {
        const lane = w.turn = (w.turn + 1) % LANES, q = s.queues[lane];
        if (owner(lane, up) === w && q.length && q[0].a > l.end - 70) {
          q.shift(); w.load = true; w.lane = lane; w.busy = chapter ? .5 : .9;
          break;
        }
      }
    }
    if (w.lane !== null) w.b += (l.b(w.lane) - w.b) * Math.min(1, dt * 9);
  }

  function step(dt) {
    const l = layout();
    s.t += dt;
    arrivals(l);
    const up = s.workers.filter(w => !w.dead && s.t - w.born > .5);
    s.workers.filter(w => !w.dead).forEach(w => work(w, up, l, dt));
    const gap = Math.min(l.gap, (l.end - l.start - 40) / (RUSH / LANES));
    s.queues.forEach(q => q.forEach((e, i) => { e.a += (l.end - 26 - i * gap - e.a) * Math.min(1, dt * 4); }));
    s.flying = s.flying.filter(f => {
      f.k += dt * 2;
      if (f.k < 1) return true;
      if (f.into === 'bag') s.workers[0].bag++; else s.delivered++;
      return false;
    });
  }

  /* ---- drawing ---- */
  function box(x, y, w, h, r, fill) { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
  function disc(x, y, r, fill) { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function shade(x, y, rx, ry) { g.fillStyle = '#0a182638'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
  function label(text, x, y, size, fill, align = 'center', weight = 800) {
    g.font = `${weight} ${size}px Alexandria,Tahoma,sans-serif`;
    g.fillStyle = fill; g.textAlign = align; g.direction = rtl ? 'rtl' : 'ltr';
    g.fillText(text, x, y);
  }
  function tag(text, x, y, fill) {
    g.font = '800 14px Alexandria,Tahoma,sans-serif';
    const w = g.measureText(text).width + 18;
    box(x - w / 2, y - 17, w, 24, 12, fill);
    label(text, x, y, 14, '#fff');
  }
  function at(x, y, scale, draw, turn = 0) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(scale, scale); draw(); g.restore(); }

  function envelope() {
    box(-20, -11.5, 42, 28, 3, '#0a182640');
    box(-21, -14, 42, 28, 3, '#fff');
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#1546a0' : RED; g.fillRect(-19 + i * 6.6, 10, 4.6, 3); }
    g.fillStyle = '#e6ebf4'; g.beginPath(); g.moveTo(-20, -13); g.lineTo(0, 3); g.lineTo(20, -13); g.fill();
    g.strokeStyle = '#94a0b8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-20, -13); g.lineTo(0, 3); g.lineTo(20, -13); g.stroke();
  }

  function belt(l, lane) {
    const [x0, y0] = point(l, l.start - 20, l.b(lane)), [x1, y1] = point(l, l.end + 8, l.b(lane));
    const half = l.wide ? 34 : Math.min(40, l.lane / 2 - 8);
    const x = Math.min(x0, x1), y = Math.min(y0, y1), len = Math.abs(l.wide ? x1 - x0 : y1 - y0);
    const w = l.wide ? len : half * 2, h = l.wide ? half * 2 : len, ox = l.wide ? x : x0 - half, oy = l.wide ? y0 - half : y;
    box(ox, oy + 7, w, h, 14, '#0a182638');
    box(ox, oy, w, h, 14, colour.belt);
    g.fillStyle = colour.roller;
    const drift = (s.t * 26) % 24;
    for (let d = 6 + drift; d < len - 6; d += 24) {
      if (l.wide) g.fillRect(rtl ? ox + w - d - 4 : ox + d, oy + 7, 4, h - 14); else g.fillRect(ox + 7, oy + d, w - 14, 4);
    }
    const stuck = chapter === 5 && lane === 1 && s.workers[1].dead && s.t - s.workers[1].dead < 5;
    const q = s.queues[lane];
    for (let i = q.length - 1; i >= 0; i--) if (q[i].a > l.start - 26) {
      const [ex, ey] = point(l, q[i].a, l.b(lane));
      at(ex, ey, l.wide ? 1.35 : 1.15, envelope, q[i].tilt);
    }
    if (stuck) { if (l.wide) tag(words.stuck, ox + w / 2, oy - 2, RED); else tag(`45 ${words.s}`, x0, oy + 46, RED); }
  }

  function counter(l) {
    const w = l.wide ? 148 : W - 28, h = l.wide ? 232 : 52, x = l.wide ? (rtl ? W - 162 : 14) : 14, y = l.wide ? l.mid - h / 2 : l.hud + 10;
    box(x + 4, y + 8, w, h, 8, '#0a182638');
    box(x, y, w, h, 8, '#fff');
    const roof = l.wide ? 40 : 14, stripes = l.wide ? 6 : 14, sw = (w + 8) / stripes;
    for (let i = 0; i < stripes; i++) box(x - 4 + i * sw, y - 6, sw, roof, [0, 0, sw / 2.4, sw / 2.4], i % 2 ? '#fff' : RED);
    if (l.wide) {
      box(x + 18, y + 104, w - 36, 74, 6, NAVY);
      box(x + 10, y + 172, w - 20, 10, 3, DARK_RED);
      at(x + w / 2, y + 144, 1.2, envelope, -.06);
      label('notification-api', x + w / 2, y + 66, 14, NAVY);
      label(words.api[0], x + w / 2, y + 86, 13, '#5d5262', 'center', 600);
      label(words.api[1], x + w / 2, y + 206, 13, '#5d5262', 'center', 600);
    } else label(`API: ${words.api.join(' ')}`, x + w / 2, y + 36, 15, NAVY);
  }

  function van(l) {
    const [x, y] = point(l, l.van, l.mid), bump = s.flying.some(f => f.into === 'van' && f.k > .85) ? 2 : 0;
    at(x, y + bump, l.wide ? 1.1 : .92, () => {
      shade(0, 56, 104, 9);
      g.save(); if (rtl) g.scale(-1, 1);
      box(-96, -58, 136, 104, 10, RED);
      box(-96, 6, 136, 10, 0, '#fff');
      box(34, -28, 60, 74, [6, 26, 8, 4], DARK_RED);
      g.fillStyle = '#cfe9fb'; g.beginPath(); g.moveTo(46, -18); g.lineTo(70, -18); g.lineTo(84, 8); g.lineTo(46, 8); g.fill();
      box(84, 22, 10, 10, 3, '#ffe08a');
      for (const wx of [-58, 60]) { disc(wx, 46, 17, NAVY); disc(wx, 46, 7, '#cfd6e4'); }
      g.restore();
      const cx = rtl ? 28 : -28;
      label(words.delivered, cx, -34, 15, '#fff', 'center', 600);
      label(String(s.delivered * EMAILS), cx, -5, 28, '#fff');
    });
  }

  function person(w, l) {
    const [x, y] = point(l, l.worker, w.b), age = s.t - w.born;
    const idle = chapter === 3 && w.id > 0 && age > .9, pop = w.born ? Math.min(1, age * 3) : 1;
    const fall = w.dead ? Math.min(1, (s.t - w.dead) * 3) : 0, walk = w.load ? Math.sin(s.t * 13) : 0;
    shade(x, y + 41 * l.size, 26 * l.size, 5 * l.size);
    at(x, y + fall * 22, l.size * pop, () => {
      if (rtl) g.scale(-1, 1);
      if (w.dead) g.globalAlpha = .6;
      box(-12, 22, 10, 18 + walk * 2, 3, NAVY); box(3, 22, 10, 18 - walk * 2, 3, NAVY);
      box(-19, -8, 38, 34, [13, 13, 5, 5], colour.uniform);
      g.strokeStyle = '#ffffffb0'; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, -5); g.lineTo(14, 22); g.stroke();
      disc(0, -22, 14, '#e9b48c');
      box(-15, -38, 30, 12, [9, 9, 0, 0], RED); box(-15, -28, 38, 4.5, 2, DARK_RED); disc(4, -33, 2.6, '#ffe08a');
      g.strokeStyle = NAVY; g.lineWidth = 2;
      for (const e of [-3, 8]) {
        if (w.dead) { g.beginPath(); g.moveTo(e - 3, -22); g.lineTo(e + 3, -16); g.moveTo(e + 3, -22); g.lineTo(e - 3, -16); g.stroke(); }
        else if (idle) { g.beginPath(); g.moveTo(e - 3, -19); g.lineTo(e + 3, -19); g.stroke(); }
        else disc(e, -19, 2, NAVY);
      }
      const reach = w.load ? 0 : 9;
      if (w.load) { g.save(); g.translate(3, 8); g.scale(.85, .85); envelope(); g.restore(); }
      disc(-17, 10 + reach, 5, '#e9b48c'); disc(w.load ? 22 : 18, 10 + reach, 5, '#e9b48c');
    }, fall * -1.45);
    if (w.bag > 0) {
      const bx = x + (l.wide ? 60 * (rtl ? -1 : 1) : 40), by = y + 14;
      box(bx - 27, by - 20, 54, 42, 10, '#8a5a2b'); box(bx - 27, by - 20, 54, 14, 7, '#6d431c');
      label(String(w.bag * EMAILS), bx, by + 14, 15, '#fff');
    }
    const side = l.wide ? x + 66 * (rtl ? -1 : 1) : x, top = l.wide ? y - 24 : y - 46 * l.size - 4;
    if (w.dead) tag(words.down, x, y - 24, RED);
    else if (w.born && age < 1.5) tag(words.fresh, side, top, '#1546a0');
    else if (idle) tag(words.idle, side, top, '#6b6070');
    else if (chapter === 4 && w.load) tag(words.ten, side, top, '#1546a0');
  }

  function status(l) {
    const left = waiting() / RUSH, alarm = s.t > 2.4 && s.t < 4;
    box(0, 0, W, l.hud, 0, NAVY);
    const size = l.wide ? 16 : 13, near = rtl ? 'right' : 'left', far = rtl ? 'left' : 'right', x0 = rtl ? W - 16 : 16;
    label(`${words.waiting}: ${waiting() * EMAILS}`, x0, 28, size, '#fff', near);
    const keda = chapter >= 2 && chapter <= 4;
    const up = s.workers.filter(w => !w.dead).length;
    label(keda ? words.keda[s.t < 2.4 ? 0 : s.t < 4 ? 1 : 2] : `${words.workers}: ${up}`, W - x0, 28, size, keda && alarm ? '#ff9aa8' : '#fff', far);
    box(0, l.hud - 6, W, 6, 0, '#ffffff30');
    box(rtl ? W * (1 - left) : 0, l.hud - 6, W * left, 6, 0, left > .6 ? '#ff5a6e' : '#6fb1ff');
  }

  function letters(into) {
    s.flying.filter(f => f.into === into).forEach(f => {
      const k = Math.max(0, f.k), e = k * k * (3 - 2 * k);
      at(f.x + (f.tx - f.x) * e, f.y + (f.ty - f.y) * e - Math.sin(e * Math.PI) * 26, 1.25 - e * .4, envelope, e * .5);
    });
  }

  function draw() {
    if (!W) return;
    const l = layout();
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    box(0, 0, W, H, 0, colour.sky);
    if (l.wide) box(rtl ? 0 : l.end + 20, l.hud, W - l.end - 20, H, 0, colour.floor); else box(0, l.end + 16, W, H, 0, colour.floor);
    for (let i = 0; i < LANES; i++) belt(l, i);
    counter(l);
    letters('van');
    van(l);
    s.workers.filter(w => !w.dead || s.t - w.dead < 5).sort((a, b) => a.b - b.b).forEach(w => person(w, l));
    letters('bag');
    status(l);
  }

  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * devicePixelRatio; canvas.height = H * devicePixelRatio;
  }
  function readColours() {
    const probe = document.body.appendChild(document.createElement('i'));
    colour = Object.fromEntries(['sky', 'floor', 'belt', 'roller', 'uniform'].map(k => {
      probe.style.color = `var(--${k})`;
      return [k, getComputedStyle(probe).color];
    }));
    probe.remove();
  }
  readColours(); resize(); reset(0);

  return {
    count: DURATION.length, step, draw, reset,
    chapter: () => chapter,
    progress: () => Math.min(1, s.t / DURATION[chapter]),
    pose(n) { reset(n); for (let t = 0; t < STILL[n]; t += 1 / 60) step(1 / 60); draw(); },
    speak(text, right) { words = text; rtl = right; },
    refresh() { readColours(); resize(); draw(); },
  };
}

{
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fixed = [...document.querySelectorAll('[data-i]')];
const english = Object.fromEntries(fixed.map(e => [e.dataset.i, e.innerHTML]));
let t = TEXT.en;

/* ---- the measured runs: [second, emails delivered, workers ready] ---- */
const RUNS = {
  fixed: [[1,0,1],[26,43,1],[52,86,1],[77,130,1],[103,173,1],[129,216,1],[155,259,1],[181,301,1],[207,344,1],[233,388,1],[259,431,1],[284,474,1],[310,517,1],[336,561,1],[361,600,1]],
  three: [[1,0,1],[16,25,1],[21,33,3],[26,42,3],[31,64,3],[41,115,3],[51,168,3],[62,220,3],[72,271,3],[82,323,3],[92,374,3],[102,425,3],[112,478,3],[123,530,3],[133,573,3],[138,590,3],[143,598,3],[148,600,3]],
  six: [[1,0,1],[11,17,1],[21,34,1],[26,42,5],[31,83,5],[36,100,6],[41,137,6],[51,240,6],[61,343,6],[71,445,6],[82,547,6],[87,571,6],[92,587,6],[97,598,6],[102,600,6]],
  big: [[0,0,0],[15,0,0],[20,2,1],[46,45,1],[51,54,3],[76,97,3],[101,140,3],[126,183,3],[152,227,3],[177,270,3],[202,313,3],[228,356,3],[253,399,3],[278,443,3],[304,486,3],[329,529,3],[354,572,3],[369,598,3],[374,600,3]],
  small: [[1,0,0],[16,0,0],[21,2,1],[46,45,1],[51,60,3],[61,111,3],[71,162,3],[82,213,3],[92,264,3],[102,315,3],[112,366,3],[122,418,3],[132,462,3],[142,497,3],[152,531,3],[162,566,3],[173,587,3],[183,600,3]],
};
const EMAILS = 600, SPEED = 26;
const last = run => run[run.length - 1];

function sample(run, second) {
  const i = run.findIndex(p => p[0] >= second);
  if (i < 0) return last(run).slice(1);
  if (i === 0) return run[0].slice(1);
  const a = run[i - 1], b = run[i];
  return [Math.round(a[1] + (b[1] - a[1]) * (second - a[0]) / (b[0] - a[0])), second === b[0] ? b[2] : a[2]];
}

const HEAD = '<svg viewBox="0 0 24 30" class="CLASS" aria-hidden="true"><path fill="currentColor" d="M3 30v-7a9 7 0 0 1 18 0v7z"/><circle cx="12" cy="11" r="6.5" fill="#e9b48c"/><path fill="#c81d32" d="M5 8a7 7 0 0 1 14 0h4v2.500H5z"/></svg>';

function createRace(id, keys, start) {
  const best = keys[keys.length - 1], end = Math.max(...keys.map(k => last(RUNS[k])[0]));
  let second = start, running = false, before = 0;

  function show() {
    keys.forEach(k => {
      const [sent, ready] = sample(RUNS[k], Math.round(second)), busy = k === 'big' ? 1 : ready;
      $(k + 'Bar').style.width = sent / EMAILS * 100 + '%';
      $(k + 'Sent').textContent = `${sent} ${t.of}`;
      const crew = $(k + 'Crew');
      if (crew.dataset.n !== String(ready)) {
        crew.dataset.n = ready;
        crew.innerHTML = Array.from({ length: ready }, (_, i) => HEAD.replace('CLASS', i < busy ? '' : 'idle')).join('');
        crew.setAttribute('aria-label', `${t.workers}: ${ready}`);
      }
    });
    $(id + 'Time').value = second;
    $(id + 'Now').textContent = `${Math.round(second)} ${t.s}`;
    $(id + 'Go').textContent = running ? t.pause : t.race;
  }
  function tick(now) {
    if (!running) return;
    second = Math.min(end, second + (now - before) / 1000 * SPEED);
    before = now;
    running = second < end;
    show();
    if (running) requestAnimationFrame(tick);
  }
  function toggle() {
    if (still) { second = second >= end ? 0 : Math.min(end, second + 40); return show(); }
    running = !running;
    if (running) {
      if (second >= end || second === start) second = 0;
      before = performance.now();
      requestAnimationFrame(tick);
    }
    show();
  }
  return function render() {
    $(id).innerHTML = keys.map(k => `<div class="row${k === best ? ' best' : ''}"><div><strong>${t.rows[k]}</strong><div class="crew" role="img" id="${k}Crew"></div></div><div class="bar"><i id="${k}Bar"></i><b id="${k}Sent"></b></div><div class="time">${last(RUNS[k])[0]} <small>${t.sec}</small></div></div>`).join('')
      + `<div class="ctl"><button id="${id}Go"></button><label><span>${t.time}</span><input type="range" id="${id}Time" min="0" max="${end}"></label><output id="${id}Now"></output></div>`;
    $(id + 'Go').onclick = toggle;
    $(id + 'Time').oninput = e => { running = false; second = +e.target.value; show(); };
    show();
  };
}
const races = [createRace('scale', ['fixed', 'three', 'six'], 102), createRace('late', ['big', 'small'], 183)];

/* ---- the story player ---- */
const scene = createScene($('scene'));
let playing = !still, before = 0;

function caption() {
  const n = scene.chapter(), [, title, text] = t.chapters[n];
  $('sayTitle').textContent = title;
  $('sayText').innerHTML = text;
  [...$('steps').children].forEach((b, i) => { b.setAttribute('aria-pressed', i === n); b.style.setProperty('--p', i < n ? '100%' : '0%'); });
  playLabel();
}
function playLabel() {
  $('play').textContent = still ? t.next : playing ? t.pause : scene.progress() >= 1 ? t.again : t.play;
}
function open(n) {
  if (still) scene.pose(n); else scene.reset(n);
  caption();
}
function frame(now) {
  if (!playing) return;
  scene.step(Math.min(.05, (now - before) / 1000));
  before = now;
  if (scene.progress() >= 1) {
    if (scene.chapter() < scene.count - 1) open(scene.chapter() + 1);
    else { playing = false; playLabel(); }
  }
  scene.draw();
  $('steps').children[scene.chapter()].style.setProperty('--p', scene.progress() * 100 + '%');
  requestAnimationFrame(frame);
}
function play() {
  if (still || playing) return;
  playing = true;
  before = performance.now();
  requestAnimationFrame(frame);
}
$('play').onclick = () => {
  if (still) return open((scene.chapter() + 1) % scene.count);
  if (playing) playing = false;
  else { if (scene.progress() >= 1) open(0); play(); }
  playLabel();
};

/* ---- language ---- */
function setLanguage(ar) {
  t = ar ? TEXT.ar : TEXT.en;
  document.documentElement.lang = ar ? 'ar' : 'en';
  document.documentElement.dir = ar ? 'rtl' : 'ltr';
  fixed.forEach(e => { e.innerHTML = (ar ? TEXT.ar : english)[e.dataset.i]; });
  $('lang').textContent = ar ? 'English' : 'العربية';
  $('lang').lang = ar ? 'en' : 'ar';
  $('steps').innerHTML = t.chapters.map((c, i) => `<button id="step${i}">${c[0]}</button>`).join('');
  [...$('steps').children].forEach((b, i) => { b.onclick = () => { open(i); play(); playLabel(); }; });
  $('tools').innerHTML = t.tools.map(([group, list]) => `<section><h3>${group}</h3>${list.map(([name, job]) => `<div><b class="en">${name}</b><p>${job}</p></div>`).join('')}</section>`).join('');
  races.forEach(render => render());
  scene.speak(t, ar);
  open(scene.chapter());
  scene.draw();
}
$('lang').onclick = () => {
  const ar = t === TEXT.en;
  history.replaceState(null, '', ar ? '#ar' : '#en');
  setLanguage(ar);
};
addEventListener('hashchange', () => setLanguage(location.hash === '#ar'));
setLanguage(location.hash === '#ar');

const resizeWatch = new ResizeObserver(() => scene.refresh());
resizeWatch.observe($('scene'));
const themeWatch = new MutationObserver(() => scene.refresh());
themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => scene.refresh());
document.fonts?.ready.then(() => scene.draw());
if (playing) { playing = false; play(); playLabel(); }
}

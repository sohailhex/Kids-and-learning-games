'use strict';
var cv = document.getElementById('c'), g = cv.getContext('2d');
function fit() {
  var k = Math.min(innerWidth / 1280, innerHeight / 720);
  cv.style.width = 1280 * k + 'px'; cv.style.height = 720 * k + 'px';
  cv.style.left = (innerWidth - 1280 * k) / 2 + 'px'; cv.style.top = (innerHeight - 720 * k) / 2 + 'px';
}
addEventListener('resize', fit); fit();

/* ---------- voice, sounds and original music ---------- */
function say(t) {
  if (window.Android) Android.speak(t);
  else if (window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(t)); }
}
var AC = window.AudioContext || window.webkitAudioContext, ac = AC ? new AC() : null, paused = false;
function note(f, at, len, type, vol, to) {
  var o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, at);
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
  v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(0.001, at + len);
  o.connect(v); v.connect(ac.destination); o.start(at); o.stop(at + len + 0.02);
}
function play(list, len, type, vol) {
  if (!ac) return; if (ac.state === 'suspended' && !paused) ac.resume();
  list.forEach(function (f, i) { note(f, ac.currentTime + i * len, len * 1.5, type, vol); });
}
var sfx = {
  jump: function () { if (ac) { play([], 0); note(260, ac.currentTime, 0.22, 'square', 0.07, 620); } },
  star: function () { play([1175, 1568], 0.06, 'square', 0.06); },
  good: function () { play([523, 784, 659, 1047, 1319], 0.08, 'square', 0.08); },
  again: function () { play([247, 196], 0.14, 'triangle', 0.18); },
  move: function () { play([440], 0.05, 'triangle', 0.1); },
  win: function () { play([392, 523, 659, 587, 659, 784, 1047], 0.13, 'square', 0.08); }
};
/* our own short tune */
var TUNE = [523,0,587,659,0,523,784,0, 698,0,659,587,0,392,587,0, 523,0,587,659,0,784,880,0, 784,659,587,0,523,0,0,0];
var BASS = [131,196,131,196, 147,196,147,196, 131,196,175,220, 196,147,131,196];
var musicOn = true, beat = 0;
setInterval(function () {
  if (!ac || !musicOn || paused || ac.state !== 'running') return;
  var t = ac.currentTime, i = beat % TUNE.length;
  if (TUNE[i]) note(TUNE[i], t, 0.16, 'square', 0.025);
  if (i % 2 === 0) note(BASS[i / 2], t, 0.2, 'triangle', 0.07);
  beat++;
}, 170);
window.pause = function (p) { paused = p; if (ac) { if (p) ac.suspend(); else ac.resume(); } };
document.addEventListener('visibilitychange', function () { pause(document.hidden); });

/* ---------- pictures ---------- */
var IMG = {};
function pic(code) { if (!IMG[code]) { IMG[code] = new Image(); IMG[code].src = 'img/' + code + '.svg'; } return IMG[code]; }
function draw(code, x, y, s) { var i = pic(code); if (i.complete && i.naturalWidth) g.drawImage(i, x - s / 2, y - s / 2, s, s); }

/* ---------- lessons ---------- */
var LETTERS = [['Apple','1f34e'],['Ball','26bd'],['Cat','1f431'],['Dog','1f436'],['Elephant','1f418'],['Fish','1f41f'],['Grapes','1f347'],['House','1f3e0'],
  ['Ice cream','1f368'],['Juice','1f9c3'],['Kite','1fa81'],['Lion','1f981'],['Monkey','1f435'],['Nest','1faba'],['Orange','1f34a'],['Penguin','1f427'],
  ['Queen','1f478'],['Rabbit','1f430'],['Sun','2600'],['Tiger','1f42f'],['Umbrella','2602'],['Violin','1f3bb'],['Watermelon','1f349'],['X-ray','1fa7b'],['Yo-yo','1fa80'],['Zebra','1f993']];
var NAMES = ['one','two','three','four','five','six','seven','eight','nine','ten'];
var COLORS = [['red','#f23b3b'],['blue','#2476f2'],['green','#27b34a'],['yellow','#ffd21f'],['orange','#ff8a1f'],['purple','#8e44d6'],['pink','#ff6fb1'],['brown','#8d5a32']];
var SHAPES = ['circle','square','triangle','star','heart','diamond'];
var ANIMALS = [['cow','1f42e','moo'],['dog','1f436','woof'],['cat','1f431','meow'],['lion','1f981','roar'],['duck','1f986','quack'],['sheep','1f411','baa'],['pig','1f437','oink'],['frog','1f438','ribbit'],['horse','1f434','neigh']];

function rnd(n) { return Math.floor(Math.random() * n); }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function pick(n, total) { var a = []; for (var i = 0; i < total; i++) a.push(i); return shuffle(a).slice(0, n); }
function three(answer, total) { var a = [answer]; while (a.length < 3) { var r = rnd(total); if (a.indexOf(r) < 0) a.push(r); } return shuffle(a); }

var nextLetter = 0;
try { nextLetter = +localStorage.getItem('letter') || 0; } catch (e) {}
var LEVELS = [
  { name: 'Counting', color: '#ff8a1f', icon: '1f34e', list: function () { return [1, 2, 3, 4, 5].map(function (n) { return n - 1 + rnd(2) * 5; }); }, total: 10,
    ask: function (a) { return 'How many apples?'; }, sign: function (a) { for (var i = 0; i <= a; i++) draw('1f34e', 640 - Math.min(a, 4) * 29 + (i % 5) * 58, a > 4 ? 122 + Math.floor(i / 5) * 56 : 150, 54); },
    crate: function (v, x, y) { text(String(v + 1), x, y, 74, '#2b2a55'); }, yes: function (a) { return NAMES[a] + (a ? ' apples!' : ' apple!'); } },
  { name: 'ABC', color: '#f23b6b', icon: '1f431', list: function () { var a = []; for (var i = 0; i < 5; i++) a.push((nextLetter + i) % 26); return a; }, total: 26,
    ask: function (a) { return 'Find the letter ' + String.fromCharCode(65 + a); }, sign: function (a) { draw(LETTERS[a][1], 640, 148, 96); },
    crate: function (v, x, y) { text(String.fromCharCode(65 + v), x, y, 74, '#2b2a55'); }, yes: function (a) { return String.fromCharCode(65 + a) + ' is for ' + LETTERS[a][0]; } },
  { name: 'Colours', color: '#8e44d6', icon: '1fa81', list: function () { return pick(5, COLORS.length); }, total: COLORS.length,
    ask: function (a) { return 'Find the colour ' + COLORS[a][0]; }, sign: null,
    crate: function (v, x, y) { shapeAt('circle', x, y, 34, COLORS[v][1]); }, yes: function (a) { return 'Yes, ' + COLORS[a][0] + '!'; } },
  { name: 'Shapes', color: '#12a879', icon: '2b50', list: function () { return pick(5, SHAPES.length); }, total: SHAPES.length,
    ask: function (a) { return 'Find the ' + SHAPES[a]; }, sign: null,
    crate: function (v, x, y) { shapeAt(SHAPES[v], x, y, 36, '#2f9bff'); }, yes: function (a) { return 'Yes, a ' + SHAPES[a] + '!'; } },
  { name: 'Animals', color: '#2476f2', icon: '1f42e', list: function () { return pick(5, ANIMALS.length); }, total: ANIMALS.length,
    ask: function (a) { return 'Who says ' + ANIMALS[a][2] + '?'; }, sign: null,
    crate: function (v, x, y) { draw(ANIMALS[v][1], x, y, 82); }, yes: function (a) { return 'The ' + ANIMALS[a][0] + ' says ' + ANIMALS[a][2] + '!'; } }
];

/* ---------- state ---------- */
var GROUND = 600, GAP = 1300;
var view = 'title', choice = 0, level, hero, cam = 0, stations, things, stars = [], got = 0, bits = [], frame = 0;

function start(i) {
  choice = i; level = LEVELS[i]; view = 'play'; got = 0; bits = [];
  stations = level.list().map(function (a, k) { return { x: 1200 + k * GAP, answer: a, opts: three(a, level.total), done: false, shake: -1, shakeT: 0 }; });
  things = []; stars = [];
  stations.forEach(function (s, k) {
    things.push({ x: s.x - 620, type: k % 2 ? 'puddle' : 'rock', done: false });
    [-520, -450, 430, 500].forEach(function (d, j) { stars.push({ x: s.x + d, y: j < 2 ? 390 : 500, on: true }); });
  });
  hero = { x: 120, y: GROUND, vy: 0, dir: 0, air: false, face: 1, station: null, sel: 1, wait: null };
  cam = 0; say(level.name + '. Press right to walk!');
}
function goal() { return stations[stations.length - 1].x + 800; }
function jump() {
  if (hero.air) return;
  hero.air = true; hero.vy = hero.station ? -20 : -18; sfx.jump();
  if (hero.wait) { hero.wait.done = true; hero.wait = null; hero.dir = 1; }
}
function hit() {
  var s = hero.station, v = s.opts[hero.sel];
  if (v === s.answer) {
    s.done = true; hero.station = null; got++; sfx.good(); burst(s.x + (hero.sel - 1) * 190, 340, 18); say(level.yes(s.answer));
    hero.dir = 1; hero.resume = frame + 110;
    if (level.name === 'ABC') { nextLetter = (s.answer + 1) % 26; try { localStorage.setItem('letter', nextLetter); } catch (e) {} }
  } else {
    s.shake = hero.sel; s.shakeT = 30; sfx.again(); say('Try again. ' + level.ask(s.answer));
  }
}
function burst(x, y, n) {
  for (var i = 0; i < n; i++) { var a = i / n * 6.283; bits.push({ x: x, y: y, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7 - 3, t: 60 }); }
}

/* ---------- update (60 steps a second) ---------- */
function update() {
  frame++;
  bits = bits.filter(function (b) { b.x += b.vx; b.y += b.vy; b.vy += 0.3; return --b.t > 0; });
  if (view !== 'play') return;
  var h = hero, s = h.station;
  stations.forEach(function (q) { if (q.shakeT) q.shakeT--; });
  if (s) {
    var tx = s.x + (h.sel - 1) * 190, d = tx - h.x;
    if (Math.abs(d) > 2) { h.x += Math.max(-9, Math.min(9, d)); h.face = d > 0 ? 1 : -1; } else h.x = tx;
  } else if (!h.wait && !(h.resume > frame && !h.air)) {
    h.x = Math.max(80, h.x + h.dir * 5); if (h.dir) h.face = h.dir;
  }
  if (h.air) {
    h.y += h.vy; h.vy += 0.8;
    if (s && h.vy < 0 && h.y - 120 <= 388 && Math.abs(h.x - (s.x + (h.sel - 1) * 190)) < 60) { h.vy = 2; hit(); }
    if (h.y >= GROUND) { h.y = GROUND; h.air = false; h.vy = 0; }
  }
  if (!h.air && !s && h.dir > 0) {
    things.forEach(function (o) { if (!o.done && h.x >= o.x - 75 && h.x < o.x) { h.x = o.x - 75; h.wait = o; h.dir = 0; say('Jump!'); } });
    stations.forEach(function (q) {
      if (!q.done && !h.station && h.x >= q.x - 330) { h.station = q; h.sel = 1; h.dir = 0; h.resume = 0; say(level.ask(q.answer)); }
    });
  }
  stars.forEach(function (t) {
    if (t.on && Math.abs(t.x - h.x) < 55 && t.y > h.y - 160 && t.y < h.y + 10) { t.on = false; sfx.star(); burst(t.x, t.y, 6); }
  });
  var want = h.station ? h.station.x - 640 : h.x - 420;
  cam += (Math.max(0, want) - cam) * 0.08;
  if (h.x >= goal() && !h.air) { view = 'win'; h.dir = 0; sfx.win(); burst(640, 300, 30); say('You did it! Great job!'); }
}

/* ---------- drawing ---------- */
function box(x, y, w, h, r, fill, line) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = 6; g.strokeStyle = line; g.stroke(); }
}
function oval(x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fillStyle = fill; g.fill(); }
function text(t, x, y, size, color, edge) {
  g.font = '700 ' + size + 'px F, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (edge) { g.lineJoin = 'round'; g.lineWidth = size / 6; g.strokeStyle = edge; g.strokeText(t, x, y); }
  g.fillStyle = color; g.fillText(t, x, y);
}
function shapeAt(name, x, y, r, fill) {
  g.beginPath();
  if (name === 'circle') g.arc(x, y, r, 0, 6.283);
  else if (name === 'square') g.rect(x - r, y - r, 2 * r, 2 * r);
  else if (name === 'triangle') { g.moveTo(x, y - r); g.lineTo(x + r, y + r); g.lineTo(x - r, y + r); }
  else if (name === 'diamond') { g.moveTo(x, y - r - 6); g.lineTo(x + r, y); g.lineTo(x, y + r + 6); g.lineTo(x - r, y); }
  else if (name === 'star') for (var i = 0; i < 10; i++) { var a = i * 0.6283 - 1.5708, q = i % 2 ? r * 0.48 : r * 1.15; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  else { g.moveTo(x, y + r); g.bezierCurveTo(x - r * 2, y - r * 0.4, x - r * 0.6, y - r * 1.5, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.6, y - r * 1.5, x + r * 2, y - r * 0.4, x, y + r); }
  g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 4; g.strokeStyle = '#2b2a55'; g.stroke();
}
function sky() {
  var s = g.createLinearGradient(0, 0, 0, 720); s.addColorStop(0, '#59c3ff'); s.addColorStop(1, '#d9f6ff');
  g.fillStyle = s; g.fillRect(0, 0, 1280, 720);
  for (var i = 0; i < 6; i++) {
    var cx = ((i * 330 - cam * 0.2) % 1980 + 1980) % 1980 - 200, cy = 90 + (i % 3) * 70;
    oval(cx, cy, 80, 30, '#fff'); oval(cx - 30, cy - 18, 40, 30, '#fff'); oval(cx + 24, cy - 24, 48, 36, '#fff');
  }
  for (var j = 0; j < 6; j++) oval(((j * 430 - cam * 0.45) % 2580 + 2580) % 2580 - 400, 640, 300, 150 + (j % 2) * 60, j % 2 ? '#8fdc6a' : '#a9e67f');
}
function ground() {
  g.fillStyle = '#c9824a'; g.fillRect(0, GROUND, 1280, 120);
  g.fillStyle = '#b06d3a';
  for (var x = -(cam % 90); x < 1280; x += 90) { oval(x + 20, 650, 12, 8, '#b06d3a'); oval(x + 65, 690, 9, 6, '#b06d3a'); }
  g.fillStyle = '#4cc34a'; g.fillRect(0, GROUND, 1280, 26);
  for (var t = -(cam % 40); t < 1320; t += 40) oval(t, GROUND + 26, 20, 9, '#4cc34a');
}
/* our hero: a little robot called Beep */
function robot(x, y, face, walking, air) {
  var step = walking ? Math.sin(frame * 0.3) * 12 : 0;
  g.save(); g.translate(x, y); g.scale(face, 1);
  box(-28 + step, -24 - (air ? 12 : 0), 24, 24, 8, '#35406e'); box(6 - step, -24 - (air ? 6 : 0), 24, 24, 8, '#35406e');
  box(-30, -72, 60, 54, 16, '#21c7b7', '#146c78'); shapeAt('star', 2, -45, 11, '#ffd21f');
  box(-38, -122, 76, 58, 24, '#f4f7ff', '#146c78'); box(-20, -110, 50, 32, 14, '#1d2450');
  var blink = frame % 200 < 8 ? 1 : 7;
  oval(-4, -94, 6, blink, '#6ff6ff'); oval(18, -94, 6, blink, '#6ff6ff');
  g.fillStyle = '#146c78'; g.fillRect(-3, -138, 6, 18); oval(0, -140, 9, 9, '#ff5d73');
  box(-8 + step / 2, -66 - (air ? 14 : 0), 20, 36, 10, '#f4f7ff', '#146c78');
  g.restore();
}
function drawStation(s) {
  var x = s.x - cam; if (x < -500 || x > 1800) return;
  if (!s.done) s.opts.forEach(function (v, i) {
    var bx = x + (i - 1) * 190 + (s.shake === i && s.shakeT ? Math.sin(s.shakeT) * 10 : 0);
    var on = hero.station === s && hero.sel === i;
    box(bx - 62, 264, 124, 124, 24, on ? '#fff3a8' : '#fff', on ? '#ff8a00' : '#2b2a55');
    level.crate(v, bx, 328);
  });
  var gx = x + 320;
  if (!s.done) for (var k = 0; k < 5; k++) box(gx + k * 14 - 30, 440, 12, 160, 5, k % 2 ? '#a86a3a' : '#c4854d');
  else { box(gx - 4, 440, 10, 160, 4, '#8a5a32'); g.fillStyle = level.color; g.beginPath(); g.moveTo(gx + 6, 444); g.lineTo(gx + 76, 468); g.lineTo(gx + 6, 494); g.fill(); }
}
function hud() {
  box(20, 20, 130, 60, 30, '#fff'); draw('2b50', 56, 50, 40);
  text(String(stars.filter(function (t) { return !t.on; }).length), 108, 52, 36, '#2b2a55');
  for (var i = 0; i < stations.length; i++) shapeAt('heart', 1230 - i * 52, 50, 18, i < got ? '#ff4d6d' : '#ffffff');
}
function render() {
  if (view === 'title') {
    cam = frame * 1.5; sky(); ground();
    text('Robo Run', 640, 110, 110, '#fff', '#1d5f9e');
    text('Jump and learn with Beep!', 640, 200, 38, '#1d3a6e');
    LEVELS.forEach(function (l, i) {
      var x = 40 + i * 244, on = i === choice, y = on ? 228 : 244;
      box(x, y, 224, 220, 34, l.color, on ? '#ffd60a' : '#fff');
      draw(l.icon, x + 112, y + 88, 116); text(l.name, x + 112, y + 180, 40, '#fff');
    });
    robot(640 + Math.sin(frame / 90) * 420, GROUND, Math.cos(frame / 90) > 0 ? 1 : -1, true, false);
    text('◀ ▶ choose     OK start     ▲ music ' + (musicOn ? 'on' : 'off'), 640, 680, 30, '#fff', '#5a3517');
    return;
  }
  sky(); ground();
  things.forEach(function (o) {
    var x = o.x - cam;
    if (o.type === 'rock') { oval(x, 580, 48, 38, '#8d93a6'); oval(x - 14, 568, 18, 11, '#b7bccd'); }
    else { oval(x, 606, 62, 16, '#2b8fe0'); oval(x - 16, 601, 20, 5, '#9fd8ff'); }
  });
  stations.forEach(drawStation);
  stars.forEach(function (t) { if (t.on) draw('2b50', t.x - cam, t.y + Math.sin(frame / 15 + t.x) * 6, 54); });
  var cx = goal() - cam;
  box(cx - 30, 490, 160, 110, 18, '#a8622f', '#5a3517'); box(cx - 30, 470, 160, 46, 22, '#c4773b', '#5a3517'); box(cx + 34, 500, 32, 38, 8, '#ffd21f', '#5a3517');
  robot(hero.x - cam, hero.y, hero.face, !hero.air && (hero.station ? Math.abs(hero.station.x + (hero.sel - 1) * 190 - hero.x) > 2 : hero.dir && !hero.wait && !(hero.resume > frame)), hero.air);
  bits.forEach(function (b) { draw('2b50', b.x - (b.x > 1280 ? cam : 0), b.y, 30); });
  hud();
  var s = hero.station, tip;
  if (s) {
    box(290, 20, 700, level.sign ? 190 : 84, 34, '#fff8d6', '#2b2a55');
    text(level.ask(s.answer), 640, 62, 46, '#2b2a55'); if (level.sign) level.sign(s.answer);
    tip = '◀ ▶ go under a block     OK jump and hit it';
  } else if (hero.wait) {
    tip = 'OK jump!'; text('JUMP!', hero.x - cam, 330 + Math.sin(frame / 8) * 12, 70, '#fff', '#e0487a');
  } else tip = hero.dir ? '▼ stop     OK jump' : '▶ walk     OK jump';
  if (view === 'play') text(tip, 640, 680, 32, '#fff', '#5a3517');
  if (view === 'win') {
    box(290, 150, 700, 330, 50, '#fff', '#ffd60a');
    text('You did it!', 640, 240, 96, level.color);
    for (var i = 0; i < 3; i++) draw('2b50', 520 + i * 120, 340, 100);
    text('OK next game     Back menu', 640, 436, 34, '#2b2a55');
  }
}
var last = 0, acc = 0;
function loop(t) {
  acc += Math.min(100, t - (last || t)); last = t;
  while (acc >= 16.66) { update(); acc -= 16.66; }
  render(); requestAnimationFrame(loop);
}

/* ---------- controls: one press is enough, no holding needed ---------- */
window.key = function (k) {
  if (ac && ac.state === 'suspended' && !paused) ac.resume();
  if (view === 'title') {
    if (k === 'left' || k === 'right') { choice = (choice + (k === 'left' ? 4 : 1)) % 5; sfx.move(); say(LEVELS[choice].name); }
    if (k === 'up') musicOn = !musicOn;
    if (k === 'ok') start(choice);
  } else if (view === 'win') {
    if (k === 'ok') start((choice + 1) % LEVELS.length);
  } else if (hero.station) {
    if (hero.air) return;
    if (k === 'left' && hero.sel > 0) { hero.sel--; sfx.move(); }
    if (k === 'right' && hero.sel < 2) { hero.sel++; sfx.move(); }
    if (k === 'ok' || k === 'up') jump();
  } else {
    if (k === 'right') { if (!hero.wait) hero.dir = 1; }
    if (k === 'left') { hero.wait = null; hero.dir = -1; }
    if (k === 'down') hero.dir = 0;
    if (k === 'ok' || k === 'up') jump();
  }
};
window.back = function () { if (view === 'title') return false; view = 'title'; return true; };
var MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok', ' ': 'ok' };
addEventListener('keydown', function (e) {
  if (MAP[e.key]) { e.preventDefault(); if (!e.repeat) key(MAP[e.key]); }
  if (e.key === 'Escape' || e.key === 'Backspace') back();
});
cv.addEventListener('pointerdown', function (e) {
  var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * 1280 / r.width, y = (e.clientY - r.top) * 720 / r.height;
  if (view === 'title') { var i = Math.floor((x - 40) / 244); if (y > 228 && y < 468 && i >= 0 && i < 5) start(i); else if (y > 650) musicOn = !musicOn; }
  else if (view === 'win') key('ok');
  else if (hero.station) {
    var n = Math.round((x - (hero.station.x - cam)) / 190) + 1;
    if (n >= 0 && n < 3 && !hero.air) { hero.sel = n; jump(); }
  } else if (hero.wait || hero.dir) jump(); else key('right');
});
requestAnimationFrame(loop);

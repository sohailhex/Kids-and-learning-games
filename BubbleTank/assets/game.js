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
  shoot: function () { if (ac) { play([], 0); note(700, ac.currentTime, 0.18, 'sine', 0.16, 180); } },
  crash: function () { play([160, 110, 80], 0.05, 'square', 0.07); },
  star: function () { play([1175, 1568], 0.06, 'square', 0.06); },
  good: function () { play([523, 784, 659, 1047, 1319], 0.08, 'square', 0.08); },
  again: function () { play([247, 196], 0.14, 'triangle', 0.18); },
  move: function () { play([440], 0.05, 'triangle', 0.1); },
  win: function () { play([392, 523, 659, 587, 659, 784, 1047], 0.13, 'square', 0.08); }
};
/* our own short marching tune */
var TUNE = [392,0,392,523,0,392,659,0, 587,523,440,0,523,0,0,0, 392,0,392,523,0,659,784,0, 698,659,587,0,523,0,0,0];
var BASS = [131,131,196,196, 175,175,131,131, 131,131,196,196, 147,196,131,131];
var musicOn = true, beat = 0;
setInterval(function () {
  if (!ac || !musicOn || paused || ac.state !== 'running') return;
  var t = ac.currentTime, i = beat % TUNE.length;
  if (TUNE[i]) note(TUNE[i], t, 0.14, 'square', 0.022);
  if (i % 2 === 0) note(BASS[i / 2], t, 0.18, 'triangle', 0.07);
  beat++;
}, 160);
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
function rnd(n) { return Math.floor(Math.random() * n); }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function pick(n, total) { var a = []; for (var i = 0; i < total; i++) a.push(i); return shuffle(a).slice(0, n); }
function three(answer, total) { var a = [answer]; while (a.length < 3) { var r = rnd(total); if (a.indexOf(r) < 0) a.push(r); } return shuffle(a); }


/* ---------- lessons ---------- */
var LEVELS = [
  { name: 'Numbers', color: '#ff8a1f', total: 10, label: function (v, x, y) { text(String(v + 1), x, y, 38, '#2b2a55'); },
    ask: function (a) { return 'Find the number ' + (a + 1); }, yes: function (a) { return 'Yes! ' + NAMES[a] + '!'; },
    hint: function (a, x, y) { for (var i = 0; i <= a; i++) draw('2b50', x - 88 + (i % 5) * 44, y - (a > 4 ? 22 : 0) + Math.floor(i / 5) * 44, 40); } },
  { name: 'ABC', color: '#f23b6b', total: 26, label: function (v, x, y) { text(String.fromCharCode(65 + v), x, y, 38, '#2b2a55'); },
    ask: function (a) { return 'Find the letter ' + String.fromCharCode(65 + a); }, yes: function (a) { return String.fromCharCode(65 + a) + ' is for ' + LETTERS[a][0]; },
    hint: function (a, x, y) { draw(LETTERS[a][1], x, y, 90); } },
  { name: 'Colours', color: '#8e44d6', total: COLORS.length, label: function (v, x, y) { shapeAt('circle', x, y, 17, COLORS[v][1]); },
    ask: function (a) { return 'Find the colour ' + COLORS[a][0]; }, yes: function (a) { return 'Yes, ' + COLORS[a][0] + '!'; },
    hint: function (a, x, y) { shapeAt('circle', x, y, 40, COLORS[a][1]); } },
  { name: 'Shapes', color: '#12a879', total: SHAPES.length, label: function (v, x, y) { shapeAt(SHAPES[v], x, y, 16, '#2f9bff'); },
    ask: function (a) { return 'Find the ' + SHAPES[a]; }, yes: function (a) { return 'Yes, a ' + SHAPES[a] + '!'; },
    hint: function (a, x, y) { shapeAt(SHAPES[a], x, y, 36, '#2f9bff'); } }
];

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
/* ---------- maze: . grass, B toy blocks (breakable), S stone, W water, L leaves ---------- */
var T = 72, OX = 16, OY = 36, COLS = 13, ROWS = 9;
var MAPS = [
  ['.............', '.BB.BB.BB.BB.', '.B.........B.', '...SS.B.SS...', 'LL....B....LL', '...BB...BB...', '.B...WWW...B.', '.BB.B...B.BB.', '.............'],
  ['.............', '.S.BBB.BBB.S.', '...B.....B...', 'BB...LLL...BB', '...W.LSL.W...', '.B.W.....W.B.', '.B...BBB...B.', '.BBB.....BBB.', '.............'],
  ['.............', '.BBB.S.S.BBB.', '.....B.B.....', '.WW..B.B..WW.', '...L.....L...', 'BBLL.SSS.LLBB', '.....B.B.....', '.SB.......BS.', '.............'],
  ['.............', '.B.B.B.B.B.B.', '.B.B.B.B.B.B.', '......L......', 'SS.WW.L.WW.SS', '......L......', '.B.B.B.B.B.B.', '.B.B.....B.B.', '.............']];
var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
var ANGLE = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };

/* ---------- state ---------- */
var view = 'title', choice = 0, level, map, me, targets, answer, order, round, shot, bits = [], frame = 0, lock = 0, won = 0;

function start(i) {
  choice = i; level = LEVELS[i]; view = 'play'; round = 0; bits = []; shot = null;
  map = MAPS[i].map(function (r) { return r.split(''); });
  order = pick(5, level.total);
  me = { c: 6, r: 8, x: 6, y: 8, dir: 'up' };
  newRound();
}
function open(c, r) { return c >= 0 && r >= 0 && c < COLS && r < ROWS && (map[r][c] === '.' || map[r][c] === 'L'); }
function targetAt(c, r, skip) { for (var i = 0; i < targets.length; i++) { var t = targets[i]; if (t !== skip && !t.gone && t.c === c && t.r === r) return t; } return null; }
function newRound() {
  answer = order[round]; lock = 0;
  var opts = three(answer, level.total), colors = ['#ff6f61', '#ffb52e', '#a879ff'];
  targets = [];
  opts.forEach(function (v, i) {
    var c, r;
    do { c = rnd(COLS); r = rnd(ROWS - 3); } while (!open(c, r) || targetAt(c, r) || (Math.abs(c - me.c) + Math.abs(r - me.r) < 4) || map[r][c] === 'L');
    targets.push({ v: v, c: c, r: r, x: c, y: r, dir: 'down', wait: 120 + i * 50, color: colors[i] });
  });
  say(level.ask(answer));
}
function move(d) {
  if (me.x !== me.c || me.y !== me.r) return;
  if (me.dir !== d) { me.dir = d; sfx.move(); return; }   // first press turns, next press drives
  var c = me.c + DIRS[d][0], r = me.r + DIRS[d][1];
  if (open(c, r) && !targetAt(c, r)) { me.c = c; me.r = r; }
}
function fire() {
  if (shot || lock) return;
  shot = { x: me.x, y: me.y, d: me.dir }; sfx.shoot();
}
function burst(x, y, n, code) {
  for (var i = 0; i < n; i++) { var a = i / n * 6.283; bits.push({ x: OX + (x + 0.5) * T, y: OY + (y + 0.5) * T, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, t: 40, code: code }); }
}
function glide(o, speed) {
  o.x += Math.max(-speed, Math.min(speed, o.c - o.x)); o.y += Math.max(-speed, Math.min(speed, o.r - o.y));
  if (Math.abs(o.c - o.x) < 0.001) o.x = o.c; if (Math.abs(o.r - o.y) < 0.001) o.y = o.r;
}
function update() {
  frame++;
  bits = bits.filter(function (b) { b.x += b.vx; b.y += b.vy; return --b.t > 0; });
  if (view !== 'play') return;
  glide(me, 0.1);
  targets.forEach(function (t) {
    glide(t, 0.04);
    if (--t.wait > 0 || lock) return;
    t.wait = 150 + rnd(120);       // targets stroll slowly so a child can aim
    var d = ['up', 'down', 'left', 'right'][rnd(4)], c = t.c + DIRS[d][0], r = t.r + DIRS[d][1];
    t.dir = d;
    if (open(c, r) && !targetAt(c, r, t) && !(c === me.c && r === me.r)) { t.c = c; t.r = r; }
  });
  if (shot) {
    for (var step = 0; step < 2 && shot; step++) {
      shot.x += DIRS[shot.d][0] * 0.11; shot.y += DIRS[shot.d][1] * 0.11;
      var c = Math.round(shot.x), r = Math.round(shot.y);
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) { shot = null; break; }
      var hit = null;
      targets.forEach(function (t) { if (!t.gone && Math.abs(t.x - shot.x) < 0.45 && Math.abs(t.y - shot.y) < 0.45) hit = t; });
      if (hit) {
        shot = null;
        if (hit.v === answer) { hit.gone = true; lock = 130; won++; sfx.good(); burst(hit.x, hit.y, 14, '2b50'); say(level.yes(answer)); }
        else { sfx.again(); hit.shake = 30; say('Try again. ' + level.ask(answer)); }
      } else if (map[r][c] === 'B') { map[r][c] = '.'; sfx.crash(); burst(c, r, 6); shot = null; }
      else if (map[r][c] === 'S') { sfx.move(); shot = null; }
    }
  }
  targets.forEach(function (t) { if (t.shake) t.shake--; });
  if (lock && --lock === 0) {
    round++;
    if (round >= order.length) { view = 'win'; sfx.win(); say('Mission complete! Great job!'); } else newRound();
  }
}

/* ---------- drawing: our own toy tanks and scenery ---------- */
function tank(x, y, dir, body, moving, face) {
  g.save(); g.translate(x, y); g.save(); g.rotate(ANGLE[dir]);
  box(-32, -28, 16, 58, 8, '#2f3a5f'); box(16, -28, 16, 58, 8, '#2f3a5f');
  g.fillStyle = '#aab4dd'; var s = moving ? (frame % 12) : 0;
  for (var i = -22; i < 24; i += 12) { g.fillRect(-29, i + s - 4, 10, 3); g.fillRect(19, i + s - 4, 10, 3); }
  box(-9, -40, 18, 30, 7, '#dfe6ff', '#2f3a5f');
  g.restore();
  oval(0, 2, 24, 24, body); g.lineWidth = 4; g.strokeStyle = '#2f3a5f'; g.stroke();
  if (face) { oval(-8, -3, 6, 7, '#fff'); oval(8, -3, 6, 7, '#fff'); oval(-8, -2, 3, 3, '#1d2450'); oval(8, -2, 3, 3, '#1d2450');
    g.beginPath(); g.arc(0, 6, 9, 0.3, 2.84); g.lineWidth = 3; g.stroke(); }
  g.restore();
}
function cell(ch, x, y) {
  if (ch === 'B') {
    var cols = ['#ff8f5a', '#ffc94a'];
    for (var i = 0; i < 4; i++) box(x + 4 + (i % 2) * 33, y + 4 + Math.floor(i / 2) * 33, 31, 31, 8, cols[(i + Math.floor(i / 2)) % 2], '#a4522a');
  } else if (ch === 'S') { box(x + 3, y + 3, 66, 66, 22, '#98a2b8', '#5b6478'); oval(x + 26, y + 22, 14, 8, '#c9d0df'); }
  else if (ch === 'W') { box(x, y, 72, 72, 12, '#3aa9ee'); g.strokeStyle = '#bfe8ff'; g.lineWidth = 4;
    for (var k = 0; k < 2; k++) { g.beginPath(); g.arc(x + 24 + k * 24 + Math.sin(frame / 20 + k) * 6, y + 22 + k * 24, 12, 0.4, 2.7); g.stroke(); } }
}
function leaves(x, y) { [[18, 20], [52, 18], [36, 40], [16, 54], [55, 52]].forEach(function (p, i) { oval(x + p[0], y + p[1], 21, 17, i % 2 ? '#2f9e44cc' : '#46c35acc'); }); }
var PAD = [['up', 1134, 440], ['left', 1044, 530], ['right', 1224, 530], ['down', 1134, 620]];
function render() {
  g.fillStyle = '#1f2a56'; g.fillRect(0, 0, 1280, 720);
  if (view === 'title') {
    g.fillStyle = '#bfe89a'; g.fillRect(0, 0, 1280, 720);
    text('Bubble Tank', 640, 110, 112, '#fff', '#2d6b35');
    text('Drive, shoot bubbles and learn!', 640, 200, 38, '#23572b');
    LEVELS.forEach(function (l, i) {
      var x = 66 + i * 292, on = i === choice, y = on ? 250 : 268;
      box(x, y, 270, 220, 34, l.color, on ? '#ffd60a' : '#fff');
      box(x + 70, y + 26, 130, 110, 24, '#fff');
      if (i === 0) text('123', x + 135, y + 84, 58, l.color); else l.hint([0, 0, 0, 4][i], x + 135, y + 82); text(l.name, x + 135, y + 178, 44, '#fff');
    });
    var tx = 100 + (frame * 2) % 1080;
    tank(tx, 570, 'right', '#35c2ff', true, true);
    text('◀ ▶ choose     OK start     ▲ music ' + (musicOn ? 'on' : 'off'), 640, 672, 32, '#fff', '#2d6b35');
    return;
  }
  box(OX - 8, OY - 8, COLS * T + 16, ROWS * T + 16, 18, '#bfe89a');
  var r, c;
  for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
    if ((r + c) % 2) { g.fillStyle = '#b2e08a'; g.fillRect(OX + c * T, OY + r * T, T, T); }
    cell(map[r][c], OX + c * T, OY + r * T);
  }
  tank(OX + (me.x + 0.5) * T, OY + (me.y + 0.5) * T, me.dir, '#35c2ff', me.x !== me.c || me.y !== me.r, true);
  targets.forEach(function (t) {
    if (t.gone) return;
    var x = OX + (t.x + 0.5) * T + (t.shake ? Math.sin(t.shake) * 7 : 0), y = OY + (t.y + 0.5) * T;
    tank(x, y, t.dir, t.color, t.x !== t.c || t.y !== t.r, false);
    oval(x, y + 2, 25, 25, '#fff'); g.lineWidth = 4; g.strokeStyle = '#2f3a5f'; g.stroke(); level.label(t.v, x, y + 3);
  });
  for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) if (map[r][c] === 'L') leaves(OX + c * T, OY + r * T);
  // keep a hidden tank findable
  if (map[me.r][me.c] === 'L') shapeAt('triangle', OX + (me.x + 0.5) * T, OY + me.y * T + 4, 10, '#35c2ff');
  if (shot) { var bx = OX + (shot.x + 0.5) * T, by = OY + (shot.y + 0.5) * T; oval(bx, by, 14, 14, '#7fe7ff'); oval(bx - 4, by - 5, 4, 4, '#fff'); }
  bits.forEach(function (b) { if (b.code) draw(b.code, b.x, b.y, 34); else oval(b.x, b.y, 7, 7, '#ff8f5a'); });
  box(974, 28, 290, 270, 28, '#fff8d6');
  var words = level.ask(answer).split(' '), last = words.pop();
  text(words.join(' '), 1119, 70, 30, '#2b2a55'); text(last, 1119, 122, 54, level.color);
  level.hint(answer, 1119, 224);
  for (var i = 0; i < order.length; i++) draw('2b50', 1023 + i * 48, 340, i < round + (lock ? 1 : 0) ? 46 : 20);
  PAD.forEach(function (p) {
    box(p[1] - 44, p[2] - 44, 88, 88, 26, '#46548f');
    g.save(); g.translate(p[1], p[2]); g.rotate(ANGLE[p[0]]); shapeAt('triangle', 0, -2, 20, '#fff'); g.restore();
  });
  oval(1134, 530, 42, 42, '#ff4d6d'); text('OK', 1134, 532, 32, '#fff');
  text('Arrows drive     OK shoot bubble', 484, 704, 24, '#fff');
  if (view === 'win') {
    box(250, 180, 780, 340, 50, '#fff', '#ffd60a');
    text('Mission complete!', 640, 262, 80, level.color);
    for (var j = 0; j < 3; j++) draw('2b50', 520 + j * 120, 370, 100);
    text('OK next mission     Back menu', 640, 470, 34, '#2b2a55');
  }
}
var lastT = 0, acc = 0;
function loop(t) {
  acc += Math.min(100, t - (lastT || t)); lastT = t;
  while (acc >= 16.66) { update(); acc -= 16.66; }
  render(); requestAnimationFrame(loop);
}

/* ---------- controls ---------- */
window.key = function (k) {
  if (ac && ac.state === 'suspended' && !paused) ac.resume();
  if (view === 'title') {
    if (k === 'left' || k === 'right') { choice = (choice + (k === 'left' ? 3 : 1)) % 4; sfx.move(); say(LEVELS[choice].name); }
    if (k === 'up') musicOn = !musicOn;
    if (k === 'ok') start(choice);
  } else if (view === 'win') { if (k === 'ok') start((choice + 1) % LEVELS.length); }
  else if (k === 'ok') fire(); else move(k);
};
window.back = function () { if (view === 'title') return false; view = 'title'; return true; };
var MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok', ' ': 'ok' };
addEventListener('keydown', function (e) {
  if (MAP[e.key]) { e.preventDefault(); key(MAP[e.key]); }
  if (e.key === 'Escape' || e.key === 'Backspace') back();
});
cv.addEventListener('pointerdown', function (e) {
  var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * 1280 / r.width, y = (e.clientY - r.top) * 720 / r.height;
  if (view === 'title') { var i = Math.floor((x - 66) / 292); if (y > 250 && y < 490 && i >= 0 && i < 4) start(i); else if (y > 640) musicOn = !musicOn; return; }
  if (view === 'win') return key('ok');
  if (Math.hypot(x - 1134, y - 530) < 46) return key('ok');
  PAD.forEach(function (p) { if (Math.abs(x - p[1]) < 46 && Math.abs(y - p[2]) < 46) key(p[0]); });
});
requestAnimationFrame(loop);

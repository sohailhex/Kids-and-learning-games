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
/* ---------- pictures ---------- */
var IMG = {};
function pic(code) { if (!IMG[code]) { IMG[code] = new Image(); IMG[code].src = 'img/' + code + '.svg'; } return IMG[code]; }
function draw(code, x, y, s) { var i = pic(code); if (i.complete && i.naturalWidth) g.drawImage(i, x - s / 2, y - s / 2, s, s); }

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

/* soft original tune */
var TUNE = [523,0,659,0,784,0,659,0, 587,0,698,0,659,0,0,0, 440,0,523,0,659,0,587,0, 523,0,494,0,523,0,0,0];
var musicOn = true, beat = 0;
setInterval(function () {
  if (!ac || !musicOn || paused || ac.state !== 'running') return;
  var t = ac.currentTime, i = beat % TUNE.length;
  if (TUNE[i]) note(TUNE[i], t, 0.3, 'triangle', 0.06);
  beat++;
}, 210);
window.pause = function (p) { paused = p; if (ac) { if (p) ac.suspend(); else ac.resume(); } };
document.addEventListener('visibilitychange', function () { pause(document.hidden); });

function rnd(n) { return Math.floor(Math.random() * n); }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

/* picture code, spoken name */
var ANIMALS = [['1f438','Frog'],['1f431','Cat'],['1f436','Dog'],['1f430','Rabbit'],['1f435','Monkey'],['1f981','Lion'],['1f418','Elephant'],['1f42f','Tiger'],['1f427','Penguin'],['1f993','Zebra']];
var FRUIT = [['1f34e','Apple'],['1f347','Grapes'],['1f34a','Orange'],['1f349','Watermelon']];
var GAMES = [
  { name: 'Memory', color: '#f23b6b', icon: '1f435', tip: '◀ ▶ ▲ ▼ move     OK turn card' },
  { name: 'Sliding', color: '#ff8a1f', icon: '1f981', tip: '◀ ▶ ▲ ▼ slide a piece into the gap' },
  { name: 'Sudoku', color: '#8e44d6', icon: '1f34e', tip: '◀ ▶ ▲ ▼ move     OK change the fruit' },
  { name: 'Merge', color: '#12a879', icon: '1f438', tip: '◀ ▶ ▲ ▼ join two friends that match' }];

var view = 'menu', choice = 0, levels = [0, 0, 0, 0], st, cur = 0, lock = 0, frame = 0, bits = [], stars = 0, shake = 0;
try { stars = +localStorage.getItem('stars') || 0; } catch (e) {}

/* ---------- set up each puzzle; each level gets a little harder ---------- */
function start(i) {
  choice = i; view = 'play'; cur = 0; lock = 0; bits = []; var L = levels[i];
  if (i === 0) {
    var cols = [3, 4, 4][Math.min(L, 2)], pairs = [3, 4, 6][Math.min(L, 2)];
    var set = shuffle(ANIMALS.slice()).slice(0, pairs);
    st = { cols: cols, rows: pairs * 2 / cols, cards: shuffle(set.concat(set)).map(function (a) { return { a: a, up: false, done: false }; }), open: [] };
    say('Find the matching friends');
  } else if (i === 1) {
    var n = L < 2 ? 2 : 3, tiles = []; for (var k = 0; k < n * n; k++) tiles.push(k);
    st = { n: n, tiles: tiles, gap: n * n - 1, a: ANIMALS[(L + rnd(3) + 1) % ANIMALS.length] };
    var last = -1, moves = [3, 5, 10][Math.min(L, 2)];
    do { for (var m = 0; m < moves; m++) { var nb = neighbours(st.gap).filter(function (p) { return p !== last; }); var p = nb[rnd(nb.length)]; last = st.gap; swap(p); } } while (solved());
    say('Fix the picture of the ' + st.a[1]);
  } else if (i === 2) {
    var base = [0,1,2,3, 2,3,0,1, 1,0,3,2, 3,2,1,0], names = shuffle([0,1,2,3]);
    var sol = base.map(function (v) { return names[v]; }), grid = sol.slice(), holes = [3, 5, 7][Math.min(L, 2)];
    shuffle([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]).slice(0, holes).forEach(function (p) { grid[p] = -1; });
    st = { grid: grid, fixed: grid.map(function (v) { return v >= 0; }) };
    cur = grid.indexOf(-1); say('Each row, column and box needs all four fruits');
  } else {
    st = { g: [], goal: Math.min(3 + L, 6) };
    for (var z = 0; z < 16; z++) st.g.push(0);
    spawn(); spawn(); say('Join friends to find the ' + ANIMALS[st.goal][1]);
  }
}
function neighbours(p) {
  var n = st.n, r = Math.floor(p / n), c = p % n, a = [];
  if (r > 0) a.push(p - n); if (r < n - 1) a.push(p + n); if (c > 0) a.push(p - 1); if (c < n - 1) a.push(p + 1);
  return a;
}
function swap(p) { st.tiles[st.gap] = st.tiles[p]; st.tiles[p] = st.n * st.n - 1; st.gap = p; }
function solved() { return st.tiles.every(function (v, i) { return v === i; }); }
function spawn() { var e = []; st.g.forEach(function (v, i) { if (!v) e.push(i); }); if (e.length) st.g[e[rnd(e.length)]] = rnd(8) ? 1 : 2; }
function win(text_) {
  view = 'win'; lock = 40; levels[choice]++; stars++; sfx.win();
  try { localStorage.setItem('stars', stars); } catch (e) {}
  for (var i = 0; i < 24; i++) { var a = i / 24 * 6.283; bits.push({ x: 640, y: 360, vx: Math.cos(a) * 11, vy: Math.sin(a) * 9 - 3, t: 70 }); }
  say(text_ + ' Well done!');
}

/* ---------- moves ---------- */
function move(k) {
  var d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[k];
  if (choice === 0 || choice === 2) {
    var cols = choice ? 4 : st.cols, rows = choice ? 4 : st.rows, c = cur % cols, r = Math.floor(cur / cols);
    if (d) { c = (c + d[0] + cols) % cols; r = (r + d[1] + rows) % rows; cur = r * cols + c; sfx.move(); }
    else if (k === 'ok') press(cur);
  } else if (choice === 1) {
    if (!d) return;
    var n = st.n, gc = st.gap % n, gr = Math.floor(st.gap / n), sc = gc - d[0], sr = gr - d[1];
    if (sc >= 0 && sr >= 0 && sc < n && sr < n) press(sr * n + sc);
  } else if (d) slideAll(k);
}
function press(p) {
  if (lock) return;
  if (choice === 0) {
    var card = st.cards[p]; if (card.up || card.done) return;
    card.up = true; st.open.push(card); sfx.move(); say(card.a[1]);
    if (st.open.length === 2) lock = 70;
  } else if (choice === 1) {
    if (neighbours(st.gap).indexOf(p) < 0) return;
    swap(p); sfx.star();
    if (solved()) win('It is a ' + st.a[1] + '!');
  } else {
    if (st.fixed[p]) return;
    var v = (st.grid[p] + 1) % 4; st.grid[p] = v;
    if (clash(p)) { shake = 24; say(FRUIT[v][1] + ' is already there'); } else { sfx.star(); say(FRUIT[v][1]); }
    if (st.grid.every(function (x, i) { return x >= 0 && !clash(i); })) win('You filled every box!');
  }
}
function clash(p) {
  var g_ = st.grid, v = g_[p]; if (v < 0) return false;
  for (var i = 0; i < 16; i++) {
    if (i === p || g_[i] !== v) continue;
    var sameRow = (i >> 2) === (p >> 2), sameCol = i % 4 === p % 4;
    var sameBox = (i >> 3) === (p >> 3) && Math.floor(i % 4 / 2) === Math.floor(p % 4 / 2);
    if (sameRow || sameCol || sameBox) return true;
  }
  return false;
}
function slideAll(k) {
  var moved = false, best = 0;
  for (var line = 0; line < 4; line++) {
    var idx = [0, 1, 2, 3].map(function (j) {
      return k === 'left' ? line * 4 + j : k === 'right' ? line * 4 + 3 - j : k === 'up' ? j * 4 + line : (3 - j) * 4 + line;
    });
    var v = idx.map(function (i) { return st.g[i]; }).filter(Boolean), out = [];
    while (v.length) { var a = v.shift(); if (v[0] === a) { v.shift(); a++; best = Math.max(best, a); } out.push(a); }
    idx.forEach(function (i, j) { if (st.g[i] !== (out[j] || 0)) moved = true; st.g[i] = out[j] || 0; });
  }
  if (!moved) return;
  spawn(); sfx.move();
  if (best) { sfx.star(); say(ANIMALS[best - 1][1]); }
  if (st.g.some(function (x) { return x > st.goal; })) return win('You found the ' + ANIMALS[st.goal][1] + '!');
  // no game over: if the board is stuck, make room
  var stuck = st.g.indexOf(0) < 0 && !st.g.some(function (x, i) { return (i % 4 < 3 && st.g[i + 1] === x) || (i < 12 && st.g[i + 4] === x); });
  if (stuck) { st.g = st.g.map(function (x) { return x <= 2 ? 0 : x; }); if (st.g.indexOf(0) < 0) st.g[rnd(16)] = 0; say('Let us make some room'); }
}
function update() {
  frame++; if (shake) shake--;
  bits = bits.filter(function (b) { b.x += b.vx; b.y += b.vy; b.vy += 0.3; return --b.t > 0; });
  if (lock && --lock === 0 && view === 'play' && choice === 0) {
    var a = st.open[0], b = st.open[1];
    if (a.a === b.a) { a.done = b.done = true; sfx.good(); say('A match!'); } else { a.up = b.up = false; }
    st.open = [];
    if (st.cards.every(function (c) { return c.done; })) win('You found them all!');
  }
}

/* ---------- drawing ---------- */
function layout() {
  var cols = choice === 0 ? st.cols : choice === 1 ? st.n : 4, rows = choice === 0 ? st.rows : cols;
  var s = choice === 0 ? Math.min(190, 540 / rows) : 540 / cols;
  return { cols: cols, rows: rows, s: s, x: 640 - cols * s / 2, y: 380 - rows * s / 2 };
}
function background() {
  var s = g.createLinearGradient(0, 0, 0, 720); s.addColorStop(0, '#8fd6ff'); s.addColorStop(1, '#e8fbd8');
  g.fillStyle = s; g.fillRect(0, 0, 1280, 720);
  oval(200, 760, 420, 150, '#9fe070'); oval(1050, 770, 500, 160, '#86d45c');
  ['1f338', '1f337', '1f98b'].forEach(function (c, i) { draw(c, [90, 1190, 1140][i], [620, 610, 110 + Math.sin(frame / 30) * 20][i], 80); });
}
function outline(x, y, w, h) { g.lineWidth = 10; g.strokeStyle = '#ff8a00'; g.beginPath(); g.rect(x, y, w, h); g.stroke(); }
function picture(a, x, y, size) { box(x, y, size, size, 4, '#ffe9a8'); oval(x + size / 2, y + size / 2, size * 0.44, size * 0.44, '#bfe6ff'); draw(a[0], x + size / 2, y + size / 2, size * 0.8); }
function board() {
  var l = layout(), s = l.s;
  box(l.x - 16, l.y - 16, l.cols * s + 32, l.rows * s + 32, 28, '#ffffff', '#2b2a55');
  for (var i = 0; i < l.cols * l.rows; i++) {
    var x = l.x + (i % l.cols) * s, y = l.y + Math.floor(i / l.cols) * s;
    if (choice === 0) {
      var c = st.cards[i];
      if (c.up || c.done) { box(x + 8, y + 8, s - 16, s - 16, 20, c.done ? '#d8f7c8' : '#fff8d6', '#2b2a55'); draw(c.a[0], x + s / 2, y + s / 2, s * 0.66); }
      else { box(x + 8, y + 8, s - 16, s - 16, 20, '#f23b6b', '#8a1638'); shapeAt('star', x + s / 2, y + s / 2, s * 0.18, '#ffd21f'); }
    } else if (choice === 1) {
      var v = st.tiles[i];
      if (v === l.cols * l.cols - 1) { box(x + 4, y + 4, s - 8, s - 8, 12, '#cfd6e6'); continue; }
      g.save(); g.beginPath(); g.rect(x + 3, y + 3, s - 6, s - 6); g.clip();
      picture(st.a, x - (v % l.cols) * s, y - Math.floor(v / l.cols) * s, l.cols * s); g.restore();
      g.lineWidth = 4; g.strokeStyle = '#2b2a55'; g.strokeRect(x + 3, y + 3, s - 6, s - 6);
      text(String(v + 1), x + 26, y + 28, 26, '#fff', '#2b2a55');
    } else if (choice === 2) {
      var dx = i === cur && shake ? Math.sin(shake) * 8 : 0, f = st.grid[i];
      box(x + 6 + dx, y + 6, s - 12, s - 12, 18, st.fixed[i] ? '#e6e9f5' : clash(i) ? '#ffc9c9' : '#fff8d6', '#8e89b8');
      if (f >= 0) draw(FRUIT[f][0], x + s / 2 + dx, y + s / 2, s * 0.64); else text('?', x + s / 2, y + s / 2, 60, '#b7b2d8');
    } else {
      var t = st.g[i];
      box(x + 7, y + 7, s - 14, s - 14, 18, t ? ['#d8f7c8','#fff1b8','#ffd9a8','#ffc3d8','#dcc8ff','#bfe0ff','#ffb3a8'][(t - 1) % 7] : '#eef1f8');
      if (t) draw(ANIMALS[t - 1][0], x + s / 2, y + s / 2, s * 0.68);
    }
  }
  if (choice === 2) { g.lineWidth = 8; g.strokeStyle = '#2b2a55'; g.beginPath(); g.moveTo(l.x + 2 * s, l.y); g.lineTo(l.x + 2 * s, l.y + 4 * s); g.moveTo(l.x, l.y + 2 * s); g.lineTo(l.x + 4 * s, l.y + 2 * s); g.stroke(); }
  if (choice === 0 || choice === 2) outline(l.x + (cur % l.cols) * s + 3, l.y + Math.floor(cur / l.cols) * s + 3, s - 6, s - 6);
}
function render() {
  background();
  box(20, 20, 150, 62, 30, '#fff'); draw('2b50', 62, 51, 42); text(String(stars), 122, 53, 36, '#2b2a55');
  if (view === 'menu') {
    text('Puzzle Garden', 640, 130, 110, '#fff', '#1f6b4a');
    text('Think, match and solve!', 640, 222, 38, '#1f5a3c');
    GAMES.forEach(function (m, i) {
      var x = 66 + i * 292, on = i === choice, y = on ? 290 : 310;
      box(x, y, 270, 280, 40, m.color, on ? '#ffd60a' : '#fff'); draw(m.icon, x + 135, y + 112, 150); text(m.name, x + 135, y + 232, 46, '#fff');
    });
    text('◀ ▶ choose     OK play     ▲ music ' + (musicOn ? 'on' : 'off'), 640, 660, 32, '#fff', '#2d6b35');
    return;
  }
  text(GAMES[choice].name, 640, 46, 56, '#fff', '#2b4a80');
  board();
  if (choice === 1) { text('Make this', 1100, 270, 34, '#2b2a55'); picture(st.a, 1000, 300, 200); }
  if (choice === 3) {
    text('Find the', 1100, 240, 34, '#2b2a55'); text(ANIMALS[st.goal][1], 1100, 288, 48, '#12775a'); draw(ANIMALS[st.goal][0], 1100, 390, 140);
    for (var i = 0; i <= st.goal; i++) draw(ANIMALS[i][0], 80, 150 + i * 70, 56);
  }
  text(GAMES[choice].tip, 640, 696, 28, '#fff', '#2d6b35');
  if (view === 'win') {
    box(340, 190, 600, 300, 50, '#fff', '#ffd60a'); text('Well done!', 640, 272, 92, GAMES[choice].color);
    for (var j = 0; j < 3; j++) draw('2b50', 520 + j * 120, 374, 96);
    text('OK next puzzle     Back menu', 640, 454, 32, '#2b2a55');
  }
  bits.forEach(function (b) { draw('2b50', b.x, b.y, 44); });
}
var last = 0, acc = 0;
function loop(t) {
  acc += Math.min(100, t - (last || t)); last = t;
  while (acc >= 16.66) { update(); acc -= 16.66; }
  render(); requestAnimationFrame(loop);
}

/* ---------- controls ---------- */
window.key = function (k) {
  if (ac && ac.state === 'suspended' && !paused) ac.resume();
  if (view === 'menu') {
    if (k === 'left' || k === 'right') { choice = (choice + (k === 'left' ? 3 : 1)) % 4; sfx.move(); say(GAMES[choice].name); }
    if (k === 'up') musicOn = !musicOn;
    if (k === 'ok') start(choice);
  } else if (view === 'win') { if (k === 'ok' && !lock) start(choice); }
  else move(k);
};
window.back = function () { if (view === 'menu') return false; view = 'menu'; bits = []; lock = 0; return true; };
var MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok', ' ': 'ok' };
addEventListener('keydown', function (e) {
  if (MAP[e.key]) { e.preventDefault(); if (!e.repeat) key(MAP[e.key]); }
  if (e.key === 'Escape' || e.key === 'Backspace') back();
});
var down = null;
function point(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 720 / r.height }; }
cv.addEventListener('pointerdown', function (e) { down = point(e); });
cv.addEventListener('pointerup', function (e) {
  if (!down) return; var p = point(e), dx = p.x - down.x, dy = p.y - down.y;
  if (view === 'menu') { var i = Math.floor((p.x - 66) / 292); if (p.y > 290 && p.y < 590 && i >= 0 && i < 4) start(i); else if (p.y > 630) musicOn = !musicOn; }
  else if (view === 'win') key('ok');
  else if (choice === 3) { if (Math.max(Math.abs(dx), Math.abs(dy)) > 40) move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); }
  else {
    var l = layout(), c = Math.floor((p.x - l.x) / l.s), r = Math.floor((p.y - l.y) / l.s);
    if (c >= 0 && r >= 0 && c < l.cols && r < l.rows) { if (choice !== 1) cur = r * l.cols + c; press(r * l.cols + c); }
  }
  down = null;
});
requestAnimationFrame(loop);

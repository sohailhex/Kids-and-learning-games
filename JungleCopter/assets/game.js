'use strict';
var cv = document.getElementById('c'), g = cv.getContext('2d'), K = 1, OX = 0, OY = 0;
function fit() {
  K = Math.min(innerWidth / 1280, innerHeight / 720); OX = (innerWidth - 1280 * K) / 2; OY = (innerHeight - 720 * K) / 2;
  cv.style.width = 1280 * K + 'px'; cv.style.height = 720 * K + 'px'; cv.style.left = OX + 'px'; cv.style.top = OY + 'px';
}
addEventListener('resize', fit); fit();

/* ---------- sounds: all made here, no recordings ---------- */
var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), paused = false, musicOn = true, noise;
(function () { noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; })();
function tone(f, len, type, vol, to, delay) {
  var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
}
function hiss(len, vol, freq, to) {
  var t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
  s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f); f.connect(v); v.connect(ac.destination); s.start(t); s.stop(t + len);
}
var sfx = {
  gun: function () { tone(520, 0.09, 'square', 0.05, 160); },
  missile: function () { hiss(0.45, 0.18, 500, 4000); tone(200, 0.4, 'sawtooth', 0.05, 800); },
  boom: function () { hiss(0.6, 0.45, 1800, 80); tone(110, 0.4, 'triangle', 0.3, 40); },
  coin: function () { tone(988, 0.08, 'square', 0.06); tone(1319, 0.2, 'square', 0.06, 0, 0.08); },
  power: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.18, 'square', 0.08, 0, i * 0.08); }); },
  bubble: function () { [300, 420, 560, 760].forEach(function (f, i) { tone(f, 0.12, 'sine', 0.2, f * 1.8, i * 0.07); }); },
  chop: function () { hiss(0.07, 0.07, 500, 120); }
};
var TUNE = [392,0,494,0,587,494,0,440, 392,0,330,0,392,0,0,0, 440,0,523,0,659,523,0,494, 440,587,0,494,392,0,0,0], beat = 0;
setInterval(function () {
  if (paused || ac.state !== 'running') return;
  if (view === 'play') sfx.chop();
  if (musicOn) { var i = beat % (TUNE.length * 2); if (i % 2 === 0 && TUNE[i / 2]) tone(TUNE[i / 2], 0.22, 'triangle', 0.05); }
  beat++;
}, 110);
function say(t) {
  if (window.Android) Android.speak(t);
  else if (window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(t)); }
}
function wake() { if (ac.state === 'suspended' && !paused) ac.resume(); }
window.pause = function (p) { paused = p; if (p) { firing = false; ac.suspend(); } else ac.resume(); };
document.addEventListener('visibilitychange', function () { pause(document.hidden); });

/* ---------- drawing helpers ---------- */
function rnd(a, b) { return a + Math.random() * (b - a); }
function box(x, y, w, h, r, fill, line, lw) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = lw || 4; g.strokeStyle = line; g.stroke(); }
}
function oval(x, y, rx, ry, fill, line) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = 4; g.strokeStyle = line; g.stroke(); } }
function poly(p, fill, line) { g.beginPath(); for (var i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = line; g.stroke(); } }
function text(t, x, y, size, color, edge) {
  g.font = '700 ' + size + 'px F, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (edge) { g.lineJoin = 'round'; g.lineWidth = size / 6; g.strokeStyle = edge; g.strokeText(t, x, y); }
  g.fillStyle = color; g.fillText(t, x, y);
}
var IMG = {};
function pic(c, x, y, s) { if (!IMG[c]) { IMG[c] = new Image(); IMG[c].src = 'img/' + c + '.svg'; } if (IMG[c].naturalWidth) g.drawImage(IMG[c], x - s / 2, y - s / 2, s, s); }

/* ---------- scenery changes as the helicopter flies ---------- */
var SCENES = [
  { name: 'Green Jungle', sky: ['#6fd3ff', '#e2fbd6'], far: '#7cc98a', mid: '#3fa35a', ground: '#4b8f2f', dirt: '#7a4d27', sun: '#fff27a' },
  { name: 'River Land', sky: ['#59b8ff', '#d4f4ff'], far: '#6fb6b0', mid: '#2f9170', ground: '#2e9bd6', dirt: '#1d6fa8', sun: '#fff7b0', water: true },
  { name: 'Sunset Hills', sky: ['#ff8a5c', '#ffe29a'], far: '#c56a6a', mid: '#8a4a52', ground: '#9a7a2c', dirt: '#6a3d22', sun: '#ff5d3a' },
  { name: 'Starry Night', sky: ['#111a4a', '#4b4f9a'], far: '#2c3a6e', mid: '#1d2b52', ground: '#2f5c43', dirt: '#3a2a24', sun: '#f4f6ff', night: true }];
var SCENE_LEN = 3600, GROUND = 632;
function scenery(s) {
  var q = g.createLinearGradient(0, 0, 0, 640); q.addColorStop(0, s.sky[0]); q.addColorStop(1, s.sky[1]); g.fillStyle = q; g.fillRect(0, 0, 1280, 720);
  var i, x;
  if (s.night) for (i = 0; i < 60; i++) oval((i * 263 - dist * 0.03 % 1280 + 1280) % 1280, (i * 97) % 380, 2.5, 2.5, '#fff');
  oval(1060, 130, 62, 62, s.sun); if (s.night) oval(1082, 118, 52, 52, s.sky[0]);
  if (!s.night) for (i = 0; i < 5; i++) { x = mod(i * 340 - dist * 0.15, 1700) - 200; var cy = 90 + (i % 3) * 55; oval(x, cy, 70, 26, '#fff'); oval(x - 25, cy - 16, 34, 26, '#fff'); oval(x + 22, cy - 20, 42, 32, '#fff'); }
  for (i = 0; i < 6; i++) { x = mod(i * 400 - dist * 0.3, 2400) - 450; poly([x, 640, x + 230, 300 + (i % 3) * 60, x + 480, 640], s.far); }
  for (i = 0; i < 12; i++) { x = mod(i * 180 - dist * 0.6, 2160) - 200; var h = 150 + (i * 53) % 110; box(x - 10, 640 - h, 20, h, 8, '#6b4426'); oval(x, 640 - h, 70, 48, s.mid); oval(x - 40, 660 - h, 46, 34, s.mid); oval(x + 42, 662 - h, 48, 36, s.mid); }
  g.fillStyle = s.ground; g.fillRect(0, GROUND, 1280, 88); g.fillStyle = s.dirt; g.fillRect(0, 690, 1280, 30);
  for (i = 0; i < 24; i++) {
    x = mod(i * 64 - dist, 1536) - 100;
    if (s.water) { g.strokeStyle = '#c4ecff'; g.lineWidth = 4; g.beginPath(); g.arc(x, 650 + (i % 3) * 14 + Math.sin(frame / 20 + i) * 3, 14, 0.5, 2.6); g.stroke(); }
    else poly([x - 12, GROUND + 6, x - 6, GROUND - 18, x, GROUND, x + 8, GROUND - 24, x + 14, GROUND + 6], s.ground);
  }
}
function mod(a, n) { return ((a % n) + n) % n; }

/* ---------- our own helicopter and toy army ---------- */
function heli(x, y, tilt, superOn) {
  g.save(); g.translate(x, y); g.rotate(tilt);
  poly([-60, -8, -140, -20, -140, -4, -56, 20], superOn ? '#ffb300' : '#ff7a1a', '#6a2b00');
  poly([-140, -46, -122, -18, -140, -8], '#e53935', '#6a2b00');
  g.save(); g.translate(-140, -16); g.rotate(frame * 0.6); box(-30, -4, 60, 8, 4, '#333'); g.restore();
  oval(0, 6, 74, 46, superOn ? '#ffd21f' : '#ff9d2e', '#6a2b00'); oval(30, -2, 36, 28, '#bfefff', '#1d5f8a'); oval(40, -12, 10, 7, '#fff');
  oval(24, 4, 13, 14, '#ffd9b0'); box(10, -13, 28, 10, 5, '#2e7d32'); oval(29, 3, 2.5, 3, '#222');
  oval(-28, 8, 13, 13, '#2476f2', '#0d3a86'); text('★', -28, 9, 18, '#fff');
  box(-4, -56, 10, 20, 3, '#555'); var w = Math.abs(Math.cos(frame * 0.5)) * 120 + 18; box(-w, -62, w * 2, 9, 4, '#3b3f55');
  g.strokeStyle = '#444'; g.lineWidth = 7; g.beginPath(); g.moveTo(-34, 46); g.lineTo(-40, 64); g.moveTo(30, 46); g.lineTo(36, 64); g.moveTo(-62, 64); g.lineTo(62, 64); g.stroke();
  box(20, 36, 46, 12, 5, '#556');
  g.restore();
}
var KINDS = {
  tank: { coins: 3, hp: 3, r: 70, ground: true, speed: 0.5 },
  soldier: { coins: 1, hp: 1, r: 46, ground: true, speed: 0.9 },
  cannon: { coins: 4, hp: 4, r: 66, ground: true, speed: 0 },
  jet: { coins: 5, hp: 2, r: 66, ground: false, speed: 2.6 }
};
function enemy(e) {
  g.save(); g.translate(e.x, e.y);
  if (e.flash) g.translate(Math.sin(e.flash * 2) * 6, 0);
  var i;
  if (e.kind === 'tank') {
    box(-66, -30, 132, 34, 17, '#3c4230', '#20241a'); for (i = -44; i <= 44; i += 29) oval(i, -13, 12, 12, '#8d947a');
    box(-52, -62, 104, 36, 12, '#7d9440', '#384418'); oval(-4, -66, 34, 24, '#8fa84a', '#384418'); box(-88, -74, 66, 12, 5, '#5f7030', '#384418'); text('★', 14, -44, 24, '#fff27a');
  } else if (e.kind === 'soldier') {
    var st = Math.sin(frame / 6 + e.id) * 8;
    box(-16 + st / 2, -30, 12, 30, 4, '#4d6b2c'); box(4 - st / 2, -30, 12, 30, 4, '#4d6b2c');
    box(-20, -68, 40, 42, 12, '#7fa845', '#3c5220'); oval(0, -84, 20, 20, '#ffd9b0', '#8a5a33'); oval(0, -96, 24, 14, '#4d6b2c', '#2b3d17');
    oval(-9, -82, 3, 4, '#222'); oval(5, -82, 3, 4, '#222'); box(-44, -54, 40, 9, 4, '#6b4426');
    g.fillStyle = '#d9b23b'; g.fillRect(20, -64, 10, 5); box(28, -72, 7, 22, 3, '#d9b23b');   // wind-up key: a toy soldier
  } else if (e.kind === 'cannon') {
    g.save(); g.translate(0, -48); g.rotate(0.55); box(-92, -15, 100, 30, 12, '#59607a', '#262b3d'); g.restore();
    oval(8, -46, 34, 30, '#6d7590', '#262b3d'); oval(-20, -18, 24, 24, '#8a5a32', '#43280f'); oval(38, -18, 24, 24, '#8a5a32', '#43280f'); oval(-20, -18, 6, 6, '#43280f'); oval(38, -18, 6, 6, '#43280f');
  } else {
    poly([-78, 0, -30, -18, 48, -16, 70, -40, 82, -38, 74, 2, 40, 16, -40, 14], '#9aa6bd', '#3b465e');
    poly([-4, 4, 40, 46, 56, 44, 30, 2], '#7d89a3', '#3b465e'); oval(-32, -14, 18, 10, '#8fe3ff', '#1d5f8a'); oval(10, -2, 9, 9, '#e53935'); oval(10, -2, 4, 4, '#fff');
    oval(92 + Math.random() * 8, -6, 18, 7, '#ffb300');
  }
  g.restore();
}
var ANIMALS = [['1f436', 'dog', 'Woof woof!', false], ['1f435', 'monkey', 'Ooh ooh, ah ah!', false], ['1f418', 'elephant', 'Toot toot!', false], ['1f431', 'cat', 'Meow!', false], ['1f438', 'frog', 'Ribbit!', false]];

/* ---------- state ---------- */
var view = 'menu', frame = 0, dist = 0, score = 0, coins = 0, best = 0, firing = false, cool = 0, mcool = 0, superT = 0, superType = 0;
var aim = { x: 800, y: 360 }, me = { x: 300, y: 300 }, enemies = [], animals = [], shots = [], bits = [], words = [], butterflies = [], nextId = 0, confirmExit = false, sayT = 0, sceneNo = 0;
var SUPER_COST = 20, SUPERS = ['Rainbow triple shot', 'Rocket rain'];
try { best = +localStorage.getItem('best') || 0; } catch (e) {}

function start() {
  view = 'play'; dist = 0; score = 0; coins = 0; superT = 0; enemies = []; animals = []; shots = []; bits = []; words = []; sceneNo = 0; firing = false;
  butterflies = [0, 1, 2].map(function (i) { return { x: 300 + i * 400, y: 150 + i * 60 }; });
  spawn('soldier', 900); spawn('tank', 1250); animals.push({ a: 0, x: 1080, y: GROUND - 34, run: 0 });
  say('Fly! Left click fires. Right click sends a missile.');
}
function spawn(kind, x) {
  var k = KINDS[kind];
  enemies.push({ id: nextId++, kind: kind, hp: k.hp, x: x || (kind === 'jet' ? 1400 : 1360), y: k.ground ? GROUND + 4 : rnd(130, 330), flash: 0 });
}
function word(t, x, y, color, size) { words.push({ t: t, x: x, y: y, c: color || '#fff', s: size || 40, life: 60 }); }
function burst(x, y, n, colors, speed) {
  for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = rnd(2, speed || 9); bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, r: rnd(5, 13), c: colors[i % colors.length], life: rnd(25, 50) }); }
}
var BOOM = ['#ffeb3b', '#ff9800', '#ff5722', '#fff', '#8bc34a'];

/* ---------- weapons: left click = rapid gun, right click = big missile or bomb ---------- */
function fireGun() {
  if (cool > 0) return; cool = superT ? 7 : 11; sfx.gun();
  var spread = superT && superType === 0 ? [-70, 0, 70] : [0];
  spread.forEach(function (d, i) { shots.push({ x: me.x + 66, y: me.y + 40, tx: aim.x, ty: aim.y + d, big: false, color: superT ? ['#ff4081', '#ffeb3b', '#40c4ff'][i % 3] : '#ffeb3b' }); });
}
function fireMissile() {
  if (mcool > 0) return; mcool = superT ? 14 : 32; sfx.missile();
  var bomb = aim.y > 500;   // low targets get a bomb that drops in an arc
  shots.push({ x: me.x + 30, y: me.y + 48, tx: aim.x, ty: aim.y, big: true, bomb: bomb, t: 0, sx: me.x + 30, sy: me.y + 48 });
}
function explode(s) {
  var R = s.big ? 120 : 22;
  if (s.big) { sfx.boom(); burst(s.tx, s.ty, 40, BOOM, 13); bits.push({ x: s.tx, y: s.ty, ring: 10, life: 22 }); }
  else burst(s.tx, s.ty, 6, ['#fff', s.color], 5);
  enemies.forEach(function (e) {
    var cy = e.y - (KINDS[e.kind].ground ? 45 : 0);
    if (e.hp > 0 && Math.hypot(e.x - s.tx, cy - s.ty) < KINDS[e.kind].r + R) damage(e, s.big ? 4 : 1);
  });
  animals.forEach(function (a) { if (!a.run && Math.hypot(a.x - s.tx, a.y - s.ty) < 44 + R * 0.5) splash(a); });
}
function damage(e, n) {
  e.hp -= n; e.flash = 12;
  if (e.hp > 0) return;
  var k = KINDS[e.kind], cy = e.y - (k.ground ? 45 : 0);
  sfx.boom(); burst(e.x, cy, 26, BOOM); word('BOOM!', e.x, cy - 40, '#ffeb3b', 54);
  coins += k.coins; score += k.coins * 10; sfx.coin(); word('+' + k.coins + ' coin' + (k.coins > 1 ? 's' : ''), e.x, cy - 90, '#ffd54f', 34);
  if (score > best) { best = score; try { localStorage.setItem('best', best); } catch (x) {} }
  if (frame - sayT > 240) { sayT = frame; say(['Great shot!', 'Well done!', 'Super pilot!'][nextId % 3]); }
  if (coins >= SUPER_COST && coins - k.coins < SUPER_COST) say('Super power is ready!');
}
/* animals are never hurt: they get a bubble, make their sound and scamper away */
function splash(a) {
  var d = ANIMALS[a.a]; a.run = 1; sfx.bubble(); burst(a.x, a.y, 14, ['#bfefff', '#fff'], 6);
  word(d[2], a.x, a.y - 80, '#aef0ff', 44); say(d[2] + ' Oops! The ' + d[1] + ' got a bubble bath. Animals are our friends.'); sayT = frame;
}
function useSuper() {
  if (superT || coins < SUPER_COST) { if (!superT) say('Collect ' + SUPER_COST + ' coins'); return; }
  coins -= SUPER_COST; superType = (superType + 1) % 2; superT = 60 * 12; sfx.power(); say(SUPERS[superType] + '!'); word(SUPERS[superType] + '!', 640, 250, '#fff', 70);
}

/* ---------- one step, 60 a second ---------- */
function update() {
  if (confirmExit) return;
  frame++;
  if (view !== 'play') { dist += 2; return; }
  var scroll = 1.6 + me.x / 500;   // flying further forward goes faster
  dist += scroll;
  var n = Math.floor(dist / SCENE_LEN) % SCENES.length;
  if (n !== sceneNo) { sceneNo = n; word(SCENES[n].name, 640, 200, '#fff', 76); say(SCENES[n].name); }
  // the helicopter follows the circle from a little behind and above
  var wx = Math.max(150, Math.min(760, aim.x - 330)), wy = Math.max(110, Math.min(500, aim.y - 90));
  me.x += (wx - me.x) * 0.06; me.y += (wy - me.y) * 0.06;
  if (cool) cool--; if (mcool) mcool--;
  if (firing) fireGun();
  if (superT) { superT--; if (superType === 1 && superT % 24 === 0) { sfx.missile(); shots.push({ x: rnd(200, 1100), y: -40, tx: rnd(300, 1200), ty: rnd(420, 600), big: true, t: 0, sx: rnd(200, 1100), sy: -40 }); } }
  if (frame % 110 === 0 && enemies.length < 5) { var r = Math.random(); spawn(r < 0.35 ? 'soldier' : r < 0.6 ? 'tank' : r < 0.78 ? 'cannon' : 'jet'); }
  if (frame % 420 === 200) animals.push({ a: Math.floor(rnd(0, ANIMALS.length)), x: 1340, y: GROUND - 34, run: 0 });
  enemies.forEach(function (e) { e.x -= (KINDS[e.kind].ground ? scroll : 0) + KINDS[e.kind].speed; if (e.flash) e.flash--; if (e.kind === 'jet') e.y += Math.sin(frame / 25 + e.id); });
  enemies = enemies.filter(function (e) { return e.hp > 0 && e.x > -150; });
  animals.forEach(function (a) { if (a.run) { a.run++; a.x += 7; a.y = GROUND - 34 - Math.abs(Math.sin(a.run / 7)) * 46; } else a.x -= scroll; });
  animals = animals.filter(function (a) { return a.x > -80 && a.x < 1400; });
  shots = shots.filter(function (s) {
    if (s.big) {
      s.t += s.bomb ? 0.032 : 0.042; var t = Math.min(1, s.t);
      s.x = s.sx + (s.tx - s.sx) * t; s.y = s.sy + (s.ty - s.sy) * t - (s.bomb ? Math.sin(t * Math.PI) * 130 : 0);
      if (frame % 2 === 0) bits.push({ x: s.x, y: s.y, vx: -1, vy: 0, r: 10, c: '#ddd', life: 18 });
      if (s.t >= 1) { explode(s); return false; }
      return true;
    }
    var dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy);
    if (d <= 30) { explode(s); return false; }
    s.x += dx / d * 30; s.y += dy / d * 30;
    var block = enemies.filter(function (e) { return e.hp > 0 && Math.hypot(e.x - s.x, e.y - (KINDS[e.kind].ground ? 45 : 0) - s.y) < KINDS[e.kind].r * 0.7; })[0];
    if (block) { s.tx = s.x; s.ty = s.y; explode(s); return false; }
    return true;
  });
  butterflies.forEach(function (b, i) { b.x -= 1 + i * 0.3; b.y += Math.sin(frame / 14 + i * 2) * 2; if (b.x < -60) { b.x = 1340; b.y = rnd(100, 450); } });
  bits.forEach(function (b) { if (b.ring) b.ring += 9; else { b.x += b.vx; b.y += b.vy; b.vy += 0.2; } b.life--; });
  bits = bits.filter(function (b) { return b.life > 0; });
  words.forEach(function (w) { w.y -= 0.8; w.life--; });
  words = words.filter(function (w) { return w.life > 0; });
}

/* ---------- buttons ---------- */
var BTN = {
  back: { x: 16, y: 14, w: 150, h: 70 }, exit: { x: 1114, y: 14, w: 150, h: 70 },
  play: { x: 440, y: 390, w: 400, h: 130 }, music: { x: 500, y: 545, w: 280, h: 70 },
  sup: { x: 24, y: 596, w: 250, h: 110 }, rocket: { x: 1006, y: 596, w: 250, h: 110 },
  no: { x: 310, y: 390, w: 310, h: 130 }, yes: { x: 660, y: 390, w: 310, h: 130 }
};
function over(b) { return aim.x >= b.x && aim.x <= b.x + b.w && aim.y >= b.y && aim.y <= b.y + b.h; }
function button(b, label, color, size) {
  var on = over(b), p = on ? 6 : 0;
  box(b.x - p, b.y - p + 6, b.w + p * 2, b.h + p * 2, 28, 'rgba(0,0,0,.3)');
  box(b.x - p, b.y - p, b.w + p * 2, b.h + p * 2, 28, color, on ? '#ffee58' : '#fff', on ? 9 : 5);
  text(label, b.x + b.w / 2, b.y + b.h / 2 + 2, size || 36, '#fff');
}
function visible() {
  if (confirmExit) return ['no', 'yes'];
  return view === 'menu' ? ['play', 'music', 'exit'] : ['back', 'exit', 'sup', 'rocket'];
}
function press(name) {
  if (name === 'play') start();
  if (name === 'music') musicOn = !musicOn;
  if (name === 'back') { view = 'menu'; firing = false; enemies = []; shots = []; say('Menu'); }
  if (name === 'exit') { confirmExit = true; firing = false; say('Do you want to exit?'); }
  if (name === 'no') confirmExit = false;
  if (name === 'yes') { if (window.Android && Android.exit) Android.exit(); else window.close(); }
  if (name === 'sup') useSuper();
  if (name === 'rocket') { var keep = { x: aim.x, y: aim.y }; aim.x = 900; aim.y = 560; fireMissile(); aim.x = keep.x; aim.y = keep.y; }
}
function buttonAt() { var v = visible(); for (var i = 0; i < v.length; i++) if (over(BTN[v[i]])) return v[i]; return null; }

function render() {
  var part = dist % SCENE_LEN, s = Math.floor(dist / SCENE_LEN) % SCENES.length;
  scenery(SCENES[view === 'menu' ? 0 : s]);
  if (view === 'play' && part > SCENE_LEN - 300) { g.save(); g.globalAlpha = (part - SCENE_LEN + 300) / 300; scenery(SCENES[(s + 1) % SCENES.length]); g.restore(); }
  if (view === 'menu') {
    heli(640 + Math.sin(frame / 50) * 380, 300 + Math.sin(frame / 23) * 20, Math.cos(frame / 50) * 0.08, false);
    text('Jungle Copter', 640, 110, 108, '#fff', '#1f6b2e');
    text('Left click: fire    Right click: missile', 640, 196, 38, '#fff', '#1f6b2e');
    button(BTN.play, '▶  PLAY', '#e53935', 62); button(BTN.music, 'Music ' + (musicOn ? 'on' : 'off'), '#1e88e5', 32);
    if (best) text('Best score ' + best, 640, 660, 36, '#fff', '#3a2510');
    button(BTN.exit, '✕ Exit', '#c62828');
  } else {
    animals.forEach(function (a) { var d = ANIMALS[a.a]; pic(d[0], a.x, a.y, 76); if (a.run) { g.beginPath(); g.arc(a.x, a.y, 52, 0, 6.283); g.fillStyle = 'rgba(190,240,255,.35)'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); } });
    butterflies.forEach(function (b) { pic('1f98b', b.x, b.y, 46); });
    enemies.forEach(enemy);
    shots.forEach(function (q) {
      if (!q.big) { oval(q.x, q.y, 11, 11, q.color, '#e65100'); return; }
      g.save(); g.translate(q.x, q.y); g.rotate(q.bomb ? q.t * 6 : Math.atan2(q.ty - q.sy, q.tx - q.sx));
      if (q.bomb) { oval(0, 0, 20, 20, '#37405a', '#111'); box(-5, -30, 10, 12, 3, '#ffb300'); }
      else { box(-26, -10, 44, 20, 8, '#eceff1', '#546e7a'); poly([16, -10, 34, 0, 16, 10], '#e53935'); poly([-26, -10, -40, -20, -16, -10], '#e53935'); poly([-26, 10, -40, 20, -16, 10], '#e53935'); oval(-34, 0, 12 + Math.random() * 7, 7, '#ff9800'); }
      g.restore();
    });
    heli(me.x, me.y + Math.sin(frame / 12) * 4, Math.max(-0.2, Math.min(0.2, (aim.y - 90 - me.y) / 900 + 0.04)), superT > 0);
    bits.forEach(function (b) { if (b.ring) { g.beginPath(); g.arc(b.x, b.y, b.ring, 0, 6.283); g.lineWidth = b.life / 2; g.strokeStyle = '#fff3b0'; g.stroke(); } else { g.globalAlpha = Math.min(1, b.life / 20); oval(b.x, b.y, b.r, b.r, b.c); g.globalAlpha = 1; } });
    words.forEach(function (w) { g.globalAlpha = Math.min(1, w.life / 20); text(w.t, w.x, w.y, w.s, w.c, '#3a2510'); g.globalAlpha = 1; });
    button(BTN.back, '◀ Back', '#1e88e5'); button(BTN.exit, '✕ Exit', '#c62828');
    box(440, 14, 400, 70, 35, '#fff', '#2b2a55');
    oval(486, 49, 24, 24, '#ffca28', '#b07d00'); text('★', 486, 51, 28, '#fff'); text(String(coins), 558, 51, 44, '#2b2a55'); text('Score ' + score, 726, 51, 36, '#2b2a55');
    var ready = coins >= SUPER_COST && !superT;
    button(BTN.sup, superT ? 'SUPER ' + Math.ceil(superT / 60) : 'SUPER', ready ? (frame % 40 < 20 ? '#ff6f00' : '#d500f9') : superT ? '#d500f9' : '#78909c', 44);
    if (!ready && !superT) { box(48, 680, 200, 14, 7, '#37474f'); box(48, 680, Math.max(14, 200 * Math.min(1, coins / SUPER_COST)), 14, 7, '#ffca28'); }
    button(BTN.rocket, 'MISSILE', '#6a1b9a', 40);
  }
  if (confirmExit) {
    g.fillStyle = 'rgba(10,15,45,.75)'; g.fillRect(0, 0, 1280, 720);
    box(250, 170, 780, 400, 50, '#fff'); text('Do you want to exit?', 640, 290, 56, '#2b2a55');
    button(BTN.no, 'No, play', '#2e9b47', 46); button(BTN.yes, 'Yes, exit', '#e53935', 46);
  }
  // the pointer: a see-through red circle, 50 across
  g.beginPath(); g.arc(aim.x, aim.y, 25, 0, 6.283); g.fillStyle = 'rgba(255,0,0,.4)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(200,0,0,.85)'; g.stroke();
  oval(aim.x, aim.y, 4, 4, '#fff');
}
var last = 0, acc = 0;
function loop(t) { acc += Math.min(100, t - (last || t)); last = t; while (acc >= 16.66) { update(); acc -= 16.66; } render(); requestAnimationFrame(loop); }

/* ---------- mouse, touch, remote ---------- */
function setAim(px, py) { aim.x = Math.max(0, Math.min(1280, (px - OX) / K)); aim.y = Math.max(0, Math.min(720, (py - OY) / K)); }
function clickDown() {
  wake(); var b = buttonAt();
  if (b) return press(b);
  if (view === 'play' && !confirmExit) { firing = true; cool = 0; fireGun(); }
}
function missileClick() {
  wake(); var b = buttonAt();
  if (b && b !== 'rocket') return press(b);
  if (view === 'play' && !confirmExit) { if (b === 'rocket') press(b); else fireMissile(); }
}
/* called by the TV app with the mouse position as a fraction of the screen */
window.mouse = function (type, fx, fy) {
  setAim(fx * innerWidth, fy * innerHeight);
  if (type === 'down') clickDown();
  if (type === 'up') firing = false;
};
window.key = function (k) {
  wake();
  if (k === 'missile') return missileClick();
  var d = { left: [-60, 0], right: [60, 0], up: [0, -60], down: [0, 60] }[k];
  if (d) { aim.x = Math.max(0, Math.min(1280, aim.x + d[0])); aim.y = Math.max(0, Math.min(720, aim.y + d[1])); }
  if (k === 'ok') { clickDown(); firing = false; }
};
window.back = function () {
  if (confirmExit) confirmExit = false; else if (view === 'play') press('back'); else press('exit');
  return true;
};
var MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok', ' ': 'ok', m: 'missile' };
addEventListener('keydown', function (e) { if (MAP[e.key]) { e.preventDefault(); key(MAP[e.key]); } if (e.key === 'Escape') back(); });
addEventListener('pointermove', function (e) { setAim(e.clientX, e.clientY); });
addEventListener('pointerdown', function (e) { e.preventDefault(); setAim(e.clientX, e.clientY); if (e.button === 2) missileClick(); else if (e.button === 0) clickDown(); });
addEventListener('mousedown', function (e) { if (e.button === 2 && e.buttons & 1) missileClick(); });   // right click while left is held
addEventListener('pointerup', function (e) { if (e.button === 0) firing = false; });
addEventListener('pointercancel', function () { firing = false; });
addEventListener('contextmenu', function (e) { e.preventDefault(); });
requestAnimationFrame(loop);

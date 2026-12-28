'use strict';
var cv = document.getElementById('c'), g = cv.getContext('2d');
function fit() {
  var k = Math.min(innerWidth / 1280, innerHeight / 720);
  cv.style.width = 1280 * k + 'px'; cv.style.height = 720 * k + 'px';
  cv.style.left = (innerWidth - 1280 * k) / 2 + 'px'; cv.style.top = (innerHeight - 720 * k) / 2 + 'px';
}
addEventListener('resize', fit); fit();
function say(t) {
  if (window.Android) Android.speak(t);
  else if (window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(t)); }
}

/* ---------- recorded instrument sounds ---------- */
var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), buffers = { piano: {}, guitar: {} }, out, loaded = 0, total = 0, paused = false;
out = ac.createDynamicsCompressor(); out.connect(ac.destination);   // keeps many notes at once from crackling
Object.keys(SAMPLES).forEach(function (inst) {
  Object.keys(SAMPLES[inst]).forEach(function (m) {
    var bin = atob(SAMPLES[inst][m]), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    total++; ac.decodeAudioData(a.buffer, function (b) { buffers[inst][m] = b; loaded++; });
  });
});
/* play a note using the nearest recording; returns a function that releases it */
function sound(inst, midi, delay, vol) {
  if (ac.state === 'suspended' && !paused) ac.resume();
  var best = null;
  Object.keys(buffers[inst]).forEach(function (m) { if (best === null || Math.abs(m - midi) < Math.abs(best - midi)) best = +m; });
  if (best === null) return function () {};
  var s = ac.createBufferSource(), v = ac.createGain(), t = ac.currentTime + (delay || 0);
  s.buffer = buffers[inst][best]; s.playbackRate.value = Math.pow(2, (midi - best) / 12);
  v.gain.value = vol || 0.8; s.connect(v); v.connect(out); s.start(t);
  return function () { var n = Math.max(ac.currentTime, t + 0.35); v.gain.setTargetAtTime(0.001, n, 0.25); s.stop(n + 1.4); };
}
window.pause = function (p) { paused = p; if (p) { stopDemo(); releaseAll(); ac.suspend(); } else ac.resume(); };
document.addEventListener('visibilitychange', function () { pause(document.hidden); });

/* ---------- drawing helpers ---------- */
function path(x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function box(x, y, w, h, r, fill, line, lw) { path(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = lw || 5; g.strokeStyle = line; g.stroke(); } }
function grad(x1, y1, x2, y2, stops) { var q = g.createLinearGradient(x1, y1, x2, y2); stops.forEach(function (c, i) { q.addColorStop(i / (stops.length - 1), c); }); return q; }
function oval(x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fillStyle = fill; g.fill(); }
function text(t, x, y, size, color) { g.font = '700 ' + size + 'px F, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y); }
function wood(x, y, w, h) {
  g.fillStyle = grad(0, y, 0, y + h, ['#6b3418', '#3d1b0b']); g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(255,190,120,.12)'; g.lineWidth = 2;
  for (var i = 8; i < h; i += 17) { g.beginPath(); g.moveTo(x, y + i); g.bezierCurveTo(x + w * 0.3, y + i - 7, x + w * 0.7, y + i + 8, x + w, y + i); g.stroke(); }
}

/* ---------- piano: two octaves from middle C ---------- */
var KEYS = [], NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
var COLORS = { C: '#e53935', D: '#fb8c00', E: '#fdd835', F: '#43a047', G: '#1e88e5', A: '#3949ab', B: '#8e24aa' };
(function () {
  var white = 0;
  for (var m = 60; m <= 84; m++) {
    var n = NAMES[m % 12];
    if (n.length === 1) { KEYS.push({ m: m, n: n, black: false, x: 10 + white * 84, y: 282, w: 84, h: 420 }); white++; }
    else KEYS.push({ m: m, n: n, black: true, x: 10 + white * 84 - 27, y: 282, w: 54, h: 262 });
  }
})();
/* traditional tunes; "-" holds the note longer */
var SONGS = [
  { name: 'Free play', notes: '' },
  { name: 'Twinkle Star', notes: 'C4 C4 G4 G4 A4 A4 G4- F4 F4 E4 E4 D4 D4 C4- G4 G4 F4 F4 E4 E4 D4- G4 G4 F4 F4 E4 E4 D4- C4 C4 G4 G4 A4 A4 G4- F4 F4 E4 E4 D4 D4 C4-' },
  { name: 'Mary Lamb', notes: 'E4 D4 C4 D4 E4 E4 E4- D4 D4 D4- E4 G4 G4- E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4-' },
  { name: 'Old Farm', notes: 'G4 G4 G4 D4 E4 E4 D4- B4 B4 A4 A4 G4- D4 G4 G4 G4 D4 E4 E4 D4- B4 B4 A4 A4 G4-' },
  { name: 'Brother John', notes: 'G4 A4 B4 G4 G4 A4 B4 G4 B4 C5 D5- B4 C5 D5- D5 E5 D5 C5 B4 G4 D5 E5 D5 C5 B4 G4 G4 D4 G4- G4 D4 G4-' },
  { name: 'Ode to Joy', notes: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4- D4 D4- E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4- C4 C4-' },
  { name: 'Birthday', notes: 'G4 G4 A4 G4 C5 B4- G4 G4 A4 G4 D5 C5- G4 G4 G5 E5 C5 B4 A4- F5 F5 E5 C5 D5 C5-' }];
function parse(s) { return s ? s.split(' ').map(function (t) { var long = t.slice(-1) === '-'; if (long) t = t.slice(0, -1); return { m: 12 * (+t.slice(-1) + 1) + NAMES.indexOf(t.slice(0, -1)), long: long }; }) : []; }

var view = 'menu', menuI = 0, song = 0, notes = [], pos = 0, cursor = 0, bar = -1, demo = [], held = {}, flash = {}, frame = 0, floats = [], done = 0;
function keyOf(m) { for (var i = 0; i < KEYS.length; i++) if (KEYS[i].m === m) return i; return 0; }
function stopDemo() { demo.forEach(clearTimeout); demo = []; }
function chooseSong(i) {
  stopDemo(); song = i; notes = parse(SONGS[i].notes); pos = 0; done = 0;
  if (notes.length) { cursor = keyOf(notes[0].m); say(SONGS[i].name + '. Press the shining key'); } else say('Play anything you like');
}
function listen() {
  stopDemo(); if (!notes.length) return;
  var at = 0; pos = 0;
  notes.forEach(function (n) {
    demo.push(setTimeout(function () { var i = keyOf(n.m); flash[i] = 18; note_(i); var r = sound('piano', n.m, 0, 0.8); demo.push(setTimeout(r, n.long ? 700 : 350)); }, at));
    at += n.long ? 850 : 430;
  });
  demo.push(setTimeout(function () { demo = []; }, at));
}
function note_(i) { var k = KEYS[i]; floats.push({ x: k.x + k.w / 2, y: 275, t: 50, c: COLORS[k.n[0]] }); }
function pressKey(i) {
  var k = KEYS[i]; note_(i);
  var release = sound('piano', k.m);
  if (notes.length && !demo.length && k.m === notes[pos].m) {
    pos++; done = 0;
    if (pos >= notes.length) { pos = 0; done = 150; say('Beautiful! You played the song!'); }
    if (!touching) cursor = keyOf(notes[pos].m);
  }
  return release;
}
var touching = false;

/* ---------- guitar: standard tuning and open chords (-1 = string not played) ---------- */
var OPEN = [40, 45, 50, 55, 59, 64];
var CHORDS = [['C', [-1, 3, 2, 0, 1, 0]], ['G', [3, 2, 0, 0, 0, 3]], ['D', [-1, -1, 0, 2, 3, 2]], ['A minor', [-1, 0, 2, 2, 1, 0]], ['E minor', [0, 2, 2, 0, 0, 0]], ['F', [1, 3, 3, 2, 1, 1]]];
var chord = 0, shake = [0, 0, 0, 0, 0, 0], sel = 0, strumDown = 1;
function stringY(i) { return 260 + i * 68; }   // thick string on top, as the player sees it
function pluck(i, delay, quiet) {
  var f = CHORDS[chord][1][i]; if (f < 0) return;
  var r = sound('guitar', OPEN[i] + f, delay, quiet ? 0.5 : 0.75); setTimeout(r, 1800);
  setTimeout(function () { shake[i] = 45; floats.push({ x: 930 + i * 12, y: stringY(i), t: 45, c: '#ffd54f' }); }, (delay || 0) * 1000);
}
function strum() { for (var j = 0; j < 6; j++) pluck(strumDown > 0 ? j : 5 - j, j * 0.045, true); strumDown = -strumDown; }
function releaseAll() { Object.keys(held).forEach(function (id) { if (held[id] && held[id].release) held[id].release(); }); held = {}; }
function enter(v) {
  stopDemo(); releaseAll(); view = v; floats = [];
  if (v === 'piano') { bar = -1; chooseSong(0); cursor = 0; say('Piano'); }
  if (v === 'guitar') say('Guitar');
}

/* ---------- screens ---------- */
function button(x, y, w, h, label, fill, on, size) {
  box(x, y + 5, w, h, 22, 'rgba(0,0,0,.35)');
  box(x, y, w, h, 22, fill, on ? '#ffee58' : 'rgba(255,255,255,.7)', on ? 8 : 3);
  text(label, x + w / 2, y + h / 2 + 2, size || 28, '#fff');
}
function floatNotes() {
  floats.forEach(function (f) { g.globalAlpha = Math.min(1, f.t / 25); oval(f.x, f.y, 13, 10, f.c); g.fillStyle = f.c; g.fillRect(f.x + 9, f.y - 40, 5, 40); g.fillRect(f.x + 9, f.y - 40, 18, 7); g.globalAlpha = 1; });
}
function isDown(i) { if (flash[i]) return true; for (var id in held) if (held[id] && held[id].key === i) return true; return false; }
function drawKey(k, i) {
  var down = isDown(i), target = notes.length && !demo.length && k.m === notes[pos].m, d = down ? (k.black ? 7 : 10) : 0;
  if (!k.black) {
    box(k.x + 2, k.y, k.w - 4, k.h - 8 + d, 9, down ? grad(0, k.y, 0, k.y + k.h, ['#b9bcc4', '#e9eaee']) : grad(0, k.y, 0, k.y + k.h, ['#e4e5ea', '#ffffff', '#f4f1e8']), '#55545c', 2);
    box(k.x + 3, k.y + k.h - 30 + d, k.w - 6, down ? 8 : 20, 7, '#c9c6bb');
    if (target) box(k.x + 9, k.y + 280, k.w - 18, 126, 18, 'rgba(255,214,0,' + (0.55 + 0.35 * Math.sin(frame / 8)) + ')', '#ff8f00', 4);
    oval(k.x + k.w / 2, k.y + 360 + d, 25, 25, COLORS[k.n]); text(k.n, k.x + k.w / 2, k.y + 362 + d, 30, '#fff');
  } else {
    box(k.x + 3, k.y, k.w, k.h + 9 - d, 8, 'rgba(0,0,0,.35)');
    box(k.x, k.y, k.w, k.h + d / 2, 8, grad(k.x, 0, k.x + k.w, 0, ['#050507', '#34343c', '#0b0b0e']), '#000', 2);
    box(k.x + 8, k.y + 4, k.w - 16, k.h - 34 + d * 2, 6, grad(0, k.y, 0, k.y + k.h, down ? ['#101014', '#2a2a31'] : ['#1c1c22', '#50505c']));
    if (target) box(k.x + 7, k.y + 170, k.w - 14, 72, 14, 'rgba(255,214,0,' + (0.65 + 0.3 * Math.sin(frame / 8)) + ')', '#ff8f00', 4);
  }
  if (cursor === i && bar < 0 && !touching) { oval(k.x + k.w / 2, k.y + (k.black ? 205 : 305), 20, 20, '#00e5ff'); oval(k.x + k.w / 2, k.y + (k.black ? 205 : 305), 8, 8, '#fff'); }
}
function drawPiano() {
  wood(0, 0, 1280, 282);
  text('Piano', 640, 38, 48, '#ffe0b2');
  button(16, 12, 130, 52, 'Back', '#8d4a2a', bar === 8);
  SONGS.forEach(function (s, i) {
    button(16 + (i % 4) * 316, 82 + Math.floor(i / 4) * 66, 300, 54, s.name, i === song ? '#2e7d32' : '#a0522d', bar === i);
  });
  button(964, 148, 300, 54, '♫ Listen', '#1565c0', bar === 7);
  if (done) text('Beautiful!', 640, 236, 46, '#ffd54f');
  else if (notes.length) { box(340, 224, 600, 20, 10, '#2a1208'); box(340, 224, Math.max(20, 600 * pos / notes.length), 20, 10, '#ffd54f'); }
  else text('Press any key and make music', 640, 236, 30, '#ffcc80');
  box(0, 266, 1280, 18, 2, '#9b111e'); g.fillStyle = '#0d0d10'; g.fillRect(0, 282, 1280, 438);
  KEYS.forEach(function (k, i) { if (!k.black) drawKey(k, i); });
  KEYS.forEach(function (k, i) { if (k.black) drawKey(k, i); });
}
function guitarShape() {
  g.fillStyle = grad(0, 160, 0, 690, ['#e8a14c', '#b96a22', '#8a4a16']);
  g.beginPath(); g.ellipse(930, 445, 325, 240, 0, 0, 6.283); g.fill();
  g.lineWidth = 14; g.strokeStyle = '#4a2408'; g.stroke();
  g.lineWidth = 5; g.strokeStyle = '#f7d9a8'; g.beginPath(); g.ellipse(930, 445, 305, 221, 0, 0, 6.283); g.stroke();
}
function drawGuitar() {
  g.fillStyle = grad(0, 0, 0, 720, ['#243b6b', '#4a2f6e']); g.fillRect(0, 0, 1280, 720);
  text('Guitar', 640, 38, 48, '#fff');
  button(16, 12, 130, 52, 'Back', '#6a4fa3', false);
  CHORDS.forEach(function (c, i) { button(16 + i * 212, 86, 188, 86, c[0], ['#e53935', '#1e88e5', '#43a047', '#8e24aa', '#fb8c00', '#00897b'][i], i === chord, 34); });
  guitarShape();
  oval(930, 430, 128, 128, '#e7c08a'); oval(930, 430, 112, 112, '#2a1406');
  g.fillStyle = grad(0, 235, 0, 625, ['#4e2a14', '#2e1608']); g.fillRect(40, 232, 660, 396);
  g.fillStyle = '#f5f0e1'; g.fillRect(40, 232, 16, 396);
  [200, 352, 488, 610].forEach(function (x) { g.fillStyle = grad(x, 0, x + 9, 0, ['#777', '#eee', '#888']); g.fillRect(x, 232, 9, 396); });
  box(1130, 240, 34, 380, 10, '#3a1c0a', '#1c0d04');
  var frets = [128, 280, 424];
  for (var i = 0; i < 6; i++) {
    var y = stringY(i), a = shake[i] ? Math.sin(frame * 2.2 + i) * shake[i] / 6 : 0, off = CHORDS[chord][1][i] < 0;
    g.lineWidth = 8 - i; g.strokeStyle = off ? '#6d6a66' : i < 4 ? '#d9b36c' : '#e8eef2';
    g.beginPath(); g.moveTo(40, y); g.quadraticCurveTo(640, y + a * 2, 1140, y); g.stroke();
    oval(1147, y, 9, 9, '#f5f0e1');
    var f = CHORDS[chord][1][i];
    if (f > 0) { oval(frets[f - 1], y, 24, 24, '#ffd54f'); text(String(f), frets[f - 1], y + 2, 26, '#3a1c0a'); }
    if (off) text('×', 76, y, 40, '#ff8a80');
    if (sel === i && !touching) oval(1200, y, 14, 14, '#00e5ff');
  }
  text('Swipe across the strings   •   TV: ◀ ▶ chord   OK strum   ▲ ▼ one string', 640, 690, 28, '#fff');
}
function drawMenu() {
  g.fillStyle = grad(0, 0, 0, 720, ['#6a3fb5', '#e8608a']); g.fillRect(0, 0, 1280, 720);
  text('Little Music Room', 640, 110, 92, '#fff'); text('Tap or press OK to play', 640, 190, 36, '#ffe9f2');
  [['Piano', 130], ['Guitar', 690]].forEach(function (m, i) {
    var x = m[1], on = i === menuI, y = on ? 250 : 266;
    box(x, y + 12, 460, 380, 46, 'rgba(0,0,0,.3)');
    box(x, y, 460, 380, 46, i ? '#1e88a8' : '#2e2a3f', on ? '#ffee58' : '#fff', on ? 12 : 5);
    if (!i) {
      for (var k = 0; k < 7; k++) box(x + 55 + k * 50, y + 60, 48, 200, 7, '#fff', '#333', 2);
      [0, 1, 3, 4, 5].forEach(function (k) { box(x + 87 + k * 50, y + 60, 32, 120, 5, '#111'); });
    } else {
      g.save(); g.translate(x + 230, y + 160); g.rotate(-0.7);
      box(-15, -150, 30, 150, 6, '#4e2a14'); box(-27, -178, 54, 42, 10, '#3a1c0a');
      oval(0, 30, 62, 58, '#e8a14c'); oval(0, 100, 82, 74, '#e8a14c'); oval(0, 58, 28, 28, '#2a1406'); box(-32, 122, 64, 16, 5, '#3a1c0a');
      g.strokeStyle = '#fff'; g.lineWidth = 2; for (var q = -9; q <= 9; q += 6) { g.beginPath(); g.moveTo(q, -150); g.lineTo(q, 126); g.stroke(); }
      g.restore();
    }
    text(m[0], x + 230, y + 325, 58, '#fff');
  });
}
function render() {
  if (view === 'menu') drawMenu(); else if (view === 'piano') drawPiano(); else drawGuitar();
  floatNotes();
  if (loaded < total) text('Getting the instruments ready…', 640, 690, 28, '#fff');
}
function update() {
  frame++; if (done) done--;
  floats = floats.filter(function (f) { f.y -= 2.4; f.x += Math.sin(f.t / 7); return --f.t > 0; });
  Object.keys(flash).forEach(function (i) { if (--flash[i] <= 0) delete flash[i]; });
  for (var i = 0; i < 6; i++) if (shake[i]) shake[i]--;
}
var last = 0, acc = 0;
function loop(t) { acc += Math.min(100, t - (last || t)); last = t; while (acc >= 16.66) { update(); acc -= 16.66; } render(); requestAnimationFrame(loop); }

/* ---------- TV remote and keyboard ---------- */
window.key = function (k) {
  if (ac.state === 'suspended' && !paused) ac.resume();
  touching = false;
  if (view === 'menu') {
    if (k === 'left' || k === 'right') { menuI = k === 'left' ? 0 : 1; say(menuI ? 'Guitar' : 'Piano'); }
    if (k === 'ok') enter(menuI ? 'guitar' : 'piano');
  } else if (view === 'guitar') {
    if (k === 'left' || k === 'right') { chord = (chord + (k === 'left' ? 5 : 1)) % 6; strum(); say(CHORDS[chord][0]); }
    if (k === 'up') { sel = Math.max(0, sel - 1); pluck(sel); }
    if (k === 'down') { sel = Math.min(5, sel + 1); pluck(sel); }
    if (k === 'ok') strum();
  } else if (bar >= 0) {   // top buttons: 0-6 songs, 7 listen, 8 back
    var order = [8, 0, 1, 2, 3, 4, 5, 6, 7], p = order.indexOf(bar);
    if (k === 'left') bar = order[(p + 8) % 9];
    if (k === 'right') bar = order[(p + 1) % 9];
    if (k === 'up') bar = bar >= 4 && bar <= 7 ? bar - 4 : 8;
    if (k === 'down') { if (bar === 8) bar = 0; else if (bar < 4) bar += 4; else bar = -1; }
    if (k === 'ok') { if (bar === 8) enter('menu'); else if (bar === 7) { listen(); bar = -1; } else { chooseSong(bar); bar = -1; } }
  } else {
    var c = KEYS[cursor];
    if (k === 'left' || k === 'right') { var d = k === 'left' ? -1 : 1, i = cursor + d; while (i >= 0 && i < KEYS.length && KEYS[i].black) i += d; if (KEYS[i]) cursor = i; }
    if (k === 'up') { if (!c.black && KEYS[cursor + 1] && KEYS[cursor + 1].black) cursor++; else bar = song < 4 ? song + 4 : song; if (bar > 7) bar = 7; }
    if (k === 'down' && c.black) cursor--;
    if (k === 'ok') { stopDemo(); flash[cursor] = 14; var r = pressKey(cursor); setTimeout(r, 900); }
  }
};
window.back = function () { if (view === 'menu') return false; enter('menu'); return true; };
var MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok', ' ': 'ok' };
addEventListener('keydown', function (e) {
  if (MAP[e.key]) { e.preventDefault(); if (!e.repeat) key(MAP[e.key]); }
  if (e.key === 'Escape' || e.key === 'Backspace') back();
});

/* ---------- fingers: several at once, sliding across keys or strings ---------- */
function point(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 720 / r.height }; }
function keyAt(p) {
  var hit = -1;
  KEYS.forEach(function (k, i) { if (p.x >= k.x && p.x < k.x + k.w && p.y >= k.y && p.y < k.y + k.h && (k.black || hit < 0)) hit = i; });
  return hit;
}
function inside(p, x, y, w, h) { return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h; }
cv.addEventListener('pointerdown', function (e) {
  e.preventDefault(); if (ac.state === 'suspended' && !paused) ac.resume();
  var p = point(e); touching = true; bar = -1;
  if (view === 'menu') { if (inside(p, 130, 250, 460, 400)) enter('piano'); else if (inside(p, 690, 250, 460, 400)) enter('guitar'); return; }
  if (inside(p, 16, 12, 130, 56)) return enter('menu');
  if (view === 'piano') {
    var i = keyAt(p);
    if (i >= 0) { stopDemo(); held[e.pointerId] = { key: i, release: pressKey(i) }; return; }
    SONGS.forEach(function (s, n) { if (inside(p, 16 + (n % 4) * 316, 82 + Math.floor(n / 4) * 66, 300, 58)) chooseSong(n); });
    if (inside(p, 964, 148, 300, 58)) listen();
  } else {
    var c = Math.floor((p.x - 16) / 212);
    if (p.y >= 86 && p.y <= 172 && c >= 0 && c < 6) { chord = c; strum(); say(CHORDS[c][0]); return; }
    held[e.pointerId] = { y: p.y };
    for (var s = 0; s < 6; s++) if (Math.abs(p.y - stringY(s)) < 30) pluck(s);
  }
});
cv.addEventListener('pointermove', function (e) {
  var h = held[e.pointerId]; if (!h) return; var p = point(e);
  if (view === 'piano') {
    var i = keyAt(p);
    if (i !== h.key) { if (h.release) h.release(); if (i >= 0) { h.key = i; h.release = pressKey(i); } else { h.key = -1; h.release = null; } }
  } else if (view === 'guitar') {
    for (var s = 0; s < 6; s++) { var y = stringY(s); if ((h.y < y && p.y >= y) || (h.y > y && p.y <= y)) pluck(s); }
    h.y = p.y;
  }
});
function lift(e) { var h = held[e.pointerId]; if (h && h.release) h.release(); delete held[e.pointerId]; }
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
requestAnimationFrame(loop);

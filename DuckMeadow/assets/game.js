'use strict';
var hud = document.getElementById('h'), g = hud.getContext('2d'), gl = document.getElementById('w'), K = 1, OX = 0, OY = 0;
var renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true });
function fit() {
  K = Math.min(innerWidth / 1280, innerHeight / 720); OX = (innerWidth - 1280 * K) / 2; OY = (innerHeight - 720 * K) / 2;
  renderer.setPixelRatio(Math.min(1.5, (window.devicePixelRatio || 1) * K));
  renderer.setSize(1280, 720, false);
  [gl, hud].forEach(function (c) { c.style.width = 1280 * K + 'px'; c.style.height = 720 * K + 'px'; c.style.left = OX + 'px'; c.style.top = OY + 'px'; });
}
addEventListener('resize', fit); fit();

/* ---------- our own sounds, made in code ---------- */
var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), paused = false, musicOn = true;
function tone(f, len, type, vol, to, delay) {
  var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
}
function tune(list, step, type, vol) { list.forEach(function (f, i) { if (f) tone(f, step * 1.4, type, vol, 0, i * step); }); }
var sfx = {
  shot: function () { tone(900, 0.16, 'sine', 0.22, 180); tone(150, 0.1, 'triangle', 0.2, 60); },
  quack: function () { tone(620, 0.11, 'sawtooth', 0.07, 380); tone(600, 0.14, 'sawtooth', 0.07, 340, 0.13); },
  bubble: function () { [420, 560, 740, 980].forEach(function (f, i) { tone(f, 0.12, 'sine', 0.18, f * 1.6, i * 0.06); }); },
  clay: function () { [1800, 1300, 900].forEach(function (f, i) { tone(f, 0.08, 'square', 0.06, f / 2, i * 0.03); }); },
  caught: function () { tune([587, 740, 880, 1175], 0.11, 'triangle', 0.18); },
  away: function () { tune([523, 440, 392], 0.16, 'triangle', 0.16); },
  start: function () { tune([392, 494, 587, 784, 0, 659, 784], 0.13, 'square', 0.07); },
  win: function () { tune([523, 659, 784, 1047, 0, 880, 1047, 1319], 0.13, 'square', 0.07); },
  over: function () { tune([494, 440, 392, 330], 0.25, 'triangle', 0.18); }
};
var MELODY = [523,0,0,659,0,587,0,0, 440,0,0,523,0,0,0,0, 494,0,0,587,0,523,0,0, 392,0,0,0,0,0,0,0], beat = 0;
setInterval(function () {
  if (paused || !musicOn || ac.state !== 'running') return;
  var f = MELODY[beat % MELODY.length]; if (f) tone(f, 0.5, 'sine', 0.05);
  if (beat % 23 === 0) { tone(2100, 0.09, 'sine', 0.025, 2900); tone(2400, 0.09, 'sine', 0.025, 3100, 0.13); }   // birdsong
  beat++;
}, 190);
function say(t) {
  if (window.Android) Android.speak(t);
  else if (window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(t)); }
}
function wake() { if (ac.state === 'suspended' && !paused) ac.resume(); }
window.pause = function (p) { paused = p; if (p) ac.suspend(); else ac.resume(); };
document.addEventListener('visibilitychange', function () { pause(document.hidden); });

/* ---------- the 3D meadow ---------- */
var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 200);
camera.position.set(0, 4, 18); camera.lookAt(0, 4.6, 0);
(function () {
  var c = document.createElement('canvas'); c.width = 4; c.height = 256;
  var x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 256);
  q.addColorStop(0, '#2f8fe8'); q.addColorStop(0.65, '#9bdcff'); q.addColorStop(1, '#ffeccb');
  x.fillStyle = q; x.fillRect(0, 0, 4, 256); scene.background = new THREE.CanvasTexture(c);
})();
scene.fog = new THREE.Fog(0xbfe6ff, 35, 95);
scene.add(new THREE.HemisphereLight(0xffffff, 0x4f7a32, 0.75));
var sun = new THREE.DirectionalLight(0xfff0cc, 0.7); sun.position.set(6, 12, 9); scene.add(sun);
var BALL = new THREE.SphereGeometry(1, 20, 14), mats = {};
function mat(color) { return mats[color] || (mats[color] = new THREE.MeshLambertMaterial({ color: color })); }
function part(parent, geo, color, x, y, z, sx, sy, sz) {
  var m = new THREE.Mesh(geo, typeof color === 'object' ? color : mat(color));
  m.position.set(x, y, z); if (sx !== undefined) m.scale.set(sx, sy, sz); parent.add(m); return m;
}
function ball(parent, color, x, y, z, sx, sy, sz) { return part(parent, BALL, color, x, y, z, sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); }
function rand(a, b) { return a + Math.random() * (b - a); }
var clouds = [];
(function () {
  var ground = part(scene, new THREE.PlaneGeometry(240, 140), '#5fb53c', 0, -1, -40); ground.rotation.x = -Math.PI / 2;
  // far hills
  [[-26, -48, 20, 9], [4, -60, 28, 12], [30, -45, 18, 8], [-4, -34, 14, 4]].forEach(function (h, i) { ball(scene, i % 2 ? '#6cb457' : '#83c766', h[0], -1, h[1], h[2], h[3], 8); });
  // big tree on the left
  var trunk = new THREE.CylinderGeometry(0.55, 0.85, 7, 10);
  part(scene, trunk, '#7a4a25', -10, 2.4, -1);
  var br = part(scene, new THREE.CylinderGeometry(0.18, 0.3, 3, 8), '#7a4a25', -8.9, 4.6, -1); br.rotation.z = -0.9;
  [[-10, 7.2, -1, 2.6], [-11.8, 6, -0.6, 1.9], [-8.2, 6.3, -0.8, 1.8], [-10.4, 8.8, -1.4, 1.8], [-7.6, 5.6, -0.6, 1.1]].forEach(function (b, i) { ball(scene, i % 2 ? '#2f8f3a' : '#3aa347', b[0], b[1], b[2], b[3], b[3] * 0.85, b[3]); });
  // bush on the right with berries
  [[9.4, 0, 1, 1.7], [11, -0.2, 1.4, 1.3], [8, -0.3, 1.6, 1.1]].forEach(function (b) { ball(scene, '#338c33', b[0], b[1], b[2], b[3]); });
  for (var i = 0; i < 16; i++) ball(scene, '#e8455f', rand(8, 11), rand(0, 1.3), 2.9, 0.11);
  // tall grass in front, where ducks start from
  var blade = new THREE.ConeGeometry(0.13, 1.5, 5), greens = ['#4aa52f', '#6fc23a', '#3b8c2a', '#a9c94a'];
  for (var j = 0; j < 900; j++) { var z = rand(2.5, 6.5), m = part(scene, blade, greens[j % 4], rand(-17, 17), rand(-0.75, -0.35) - (z - 2.5) * 0.1, z); m.rotation.z = rand(-0.25, 0.25); }
  // flowers
  for (var k = 0; k < 90; k++) ball(scene, ['#fff', '#ffd21f', '#ff7ab6', '#b98cff'][k % 4], rand(-22, 22), -0.8, rand(-14, 1.5), 0.16);
  // small far trees and a fence
  for (var t = 0; t < 16; t++) { var x = -30 + t * 4 + rand(-1, 1), zz = rand(-24, -18); part(scene, new THREE.CylinderGeometry(0.2, 0.25, 2, 6), '#7a4a25', x, 0, zz); ball(scene, '#3f9a45', x, 1.8, zz, 1.2, 1.5, 1.2); }
  var post = new THREE.BoxGeometry(0.2, 1.1, 0.2);
  for (var f = -20; f <= 20; f += 1.6) part(scene, post, '#c99a5b', f, -0.45, -9);
  part(scene, new THREE.BoxGeometry(40, 0.14, 0.1), '#c99a5b', 0, -0.15, -9); part(scene, new THREE.BoxGeometry(40, 0.14, 0.1), '#c99a5b', 0, -0.55, -9);
  for (var c = 0; c < 5; c++) {
    var cl = new THREE.Group(), white = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    [[0, 0, 1.3], [1.3, -0.2, 1], [-1.3, -0.25, 0.9], [0.5, 0.5, 1]].forEach(function (p) { ball(cl, white, p[0], p[1], 0, p[2], p[2] * 0.75, p[2] * 0.6); });
    cl.position.set(-28 + c * 13, 11 + (c % 3) * 2.2, -22); scene.add(cl); clouds.push(cl);
  }
})();

/* ---------- our ducks, clay discs and Pip the hedgehog ---------- */
var COLORS = [{ name: 'green', body: '#b98a55', head: '#1f9d55', wing: '#8a5f36', pts: 500 }, { name: 'blue', body: '#8fa7c9', head: '#2c6fe0', wing: '#5d77a3', pts: 1000 }, { name: 'red', body: '#e8a06a', head: '#d83a3a', wing: '#b4643a', pts: 1500 }];
function makeDuck(c) {
  var d = new THREE.Group();
  ball(d, c.body, 0, 0, 0, 0.95, 0.62, 0.62); ball(d, '#f4ead8', 0.15, -0.2, 0, 0.7, 0.45, 0.55);
  var tail = part(d, new THREE.ConeGeometry(0.28, 0.7, 8), c.wing, -1.05, 0.15, 0); tail.rotation.z = 1.25;
  ball(d, '#fff', 0.68, 0.3, 0, 0.3, 0.16, 0.3); ball(d, c.head, 0.9, 0.62, 0, 0.45);
  ball(d, '#ffb21f', 1.38, 0.52, 0, 0.36, 0.13, 0.22);
  [-0.34, 0.34].forEach(function (z) { ball(d, '#fff', 1.08, 0.74, z, 0.15); ball(d, '#15213f', 1.14, 0.74, z * 1.25, 0.075); });
  d.wings = [-1, 1].map(function (s) { var w = new THREE.Group(); w.position.set(-0.05, 0.2, s * 0.5); ball(w, c.wing, -0.15, 0, s * 0.62, 0.55, 0.09, 0.75); d.add(w); return w; });
  return d;
}
function makeClay() {
  var d = new THREE.Group();
  part(d, new THREE.CylinderGeometry(0.62, 0.85, 0.28, 24), '#ff7a1f', 0, 0, 0); part(d, new THREE.CylinderGeometry(0.35, 0.4, 0.16, 20), '#ffd21f', 0, 0.2, 0);
  return d;
}
function makeBubble() { return ball(new THREE.Group(), new THREE.MeshPhongMaterial({ color: 0xbfefff, transparent: true, opacity: 0.32, shininess: 120 }), 0, 0, 0, 1.7); }
var pip = new THREE.Group();
(function () {
  ball(pip, '#8a5a33', 0, 0, -0.2, 1.15, 1.3, 0.8);
  var spike = new THREE.ConeGeometry(0.16, 0.55, 6), up = new THREE.Vector3(0, 1, 0);
  for (var i = 0; i < 90; i++) {
    var v = new THREE.Vector3(rand(-1, 1), rand(-0.3, 1), rand(-1, 0.25)).normalize();
    var s = part(pip, spike, i % 2 ? '#5c3a1e' : '#70481f', v.x * 1.15, v.y * 1.3, v.z * 0.8 - 0.2); s.quaternion.setFromUnitVectors(up, v);
  }
  ball(pip, '#f2d2a2', 0, -0.05, 0.42, 0.82, 0.9, 0.45);
  [-0.3, 0.3].forEach(function (x) { ball(pip, '#fff', x, 0.3, 0.82, 0.19); ball(pip, '#15213f', x, 0.3, 0.98, 0.1); ball(pip, '#ff9fae', x * 1.8, -0.02, 0.76, 0.15, 0.09, 0.08); });
  ball(pip, '#3a2416', 0, 0.02, 0.98, 0.15); ball(pip, '#8a2f3f', 0, -0.3, 0.83, 0.2, 0.1, 0.08);
  pip.hands = [-1, 1].map(function (s) { return ball(pip, '#f2d2a2', s * 1.05, -0.3, 0.5, 0.25); });
  pip.scale.set(1.15, 1.15, 1.15); pip.position.set(0, -4, 6); scene.add(pip);
})();

/* ---------- state and rules ---------- */
var view = 'menu', mode = 0, baby = true, frame = 0, round = 1, score = 0, best = 0, shots = 3, launched = 0, results = [], targets = [], wave = null, timer = 0, words = [], sparks = [], aim = { x: 640, y: 360 }, confirmExit = false, pipT = 0, pipHappy = false, flashT = 0;
var MODES = [{ name: 'One Duck', n: 1 }, { name: 'Two Ducks', n: 2 }, { name: 'Clay Discs', n: 2, clay: true }];
try { best = +localStorage.getItem('best') || 0; } catch (e) {}
function quota() { return Math.min(10, 6 + Math.floor((round - 1) / 2)); }
function speed() { return (baby ? 0.65 : 1) * (1 + (round - 1) * 0.13); }
function clearTargets() { targets.forEach(function (t) { scene.remove(t.obj); if (t.bubble) scene.remove(t.bubble); }); targets = []; }
function startGame(m) { mode = m; round = 1; score = 0; view = 'play'; startRound(); }
function startRound() {
  clearTargets(); launched = 0; results = []; words = []; wave = 'intro'; timer = 110; pipT = 0; sfx.start();
  say('Round ' + round + (baby ? '' : '. Catch ' + quota()));
}
function launch() {
  clearTargets(); shots = 3; wave = 'fly'; timer = Math.round((baby ? 720 : 480) / Math.sqrt(speed()));
  var n = Math.min(MODES[mode].n, 10 - launched);
  for (var i = 0; i < n; i++) {
    var t;
    if (MODES[mode].clay) {
      var side = i % 2 ? 1 : -1;
      t = { clay: true, obj: makeClay(), pts: 1000, x: side * 3, y: 0.2, z: 3, vx: -side * rand(0.015, 0.045), vy: rand(0.14, 0.17), vz: -0.07, state: 'fly', age: 0 };
    } else {
      var c = COLORS[Math.floor(Math.random() * 3)], a = rand(0.5, 1.2), dir = Math.random() < 0.5 ? -1 : 1, v = 0.085 * speed();
      t = { obj: makeDuck(c), pts: c.pts, color: c.name, x: rand(-6, 6), y: 0, z: rand(-1, 1) - i, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v, vz: 0, state: 'fly', age: 0 };
      t.obj.scale.set(1.15, 1.15, 1.15);
    }
    t.obj.position.set(t.x, t.y, t.z); scene.add(t.obj); targets.push(t);
  }
  if (!MODES[mode].clay) sfx.quack();
}
var V = new THREE.Vector3();
function screenOf(x, y, z) { V.set(x, y, z).project(camera); return { x: (V.x + 1) * 640, y: (1 - V.y) * 360 }; }
function radiusOf(t) { var a = screenOf(t.x, t.y, t.z), b = screenOf(t.x + 1.25, t.y, t.z); return Math.abs(b.x - a.x) * (baby ? 1.35 : 1) + 18; }
function word(txt, x, y, color, size) { words.push({ t: txt, x: x, y: y, c: color || '#fff', s: size || 44, life: 70 }); }
function burst(x, y, colors, n) { for (var i = 0; i < n; i++) { var a = i / n * 6.283; sparks.push({ x: x, y: y, vx: Math.cos(a) * rand(3, 10), vy: Math.sin(a) * rand(3, 10), c: colors[i % colors.length], life: rand(20, 40) }); } }
function shoot() {
  if (view !== 'play' || wave !== 'fly' || shots <= 0) return;
  shots--; flashT = 6; sfx.shot(); burst(aim.x, aim.y, ['#bfefff', '#fff'], 8);
  var hit = null, near = 1e9;
  targets.forEach(function (t) {
    if (t.state !== 'fly') return;
    var p = screenOf(t.x, t.y, t.z), d = Math.hypot(p.x - aim.x, p.y - aim.y);
    if (d < radiusOf(t) && d < near) { near = d; hit = t; }
  });
  if (!hit) return;
  var p = screenOf(hit.x, hit.y, hit.z);
  score += hit.pts; word('+' + hit.pts, p.x, p.y - 50, '#ffe14d'); results.push(true); launched++;
  if (score > best) { best = score; try { localStorage.setItem('best', best); } catch (e) {} }
  if (hit.clay) { hit.state = 'gone'; scene.remove(hit.obj); sfx.clay(); burst(p.x, p.y, ['#ff7a1f', '#ffd21f', '#fff'], 24); }
  else { hit.state = 'bubble'; hit.age = 0; hit.bubble = makeBubble(); hit.bubble.position.copy(hit.obj.position); scene.add(hit.bubble); sfx.bubble(); say('Quack! The ' + hit.color + ' duck'); }
}
function escape() {
  var missed = false;
  targets.forEach(function (t) { if (t.state === 'fly') { t.state = 'away'; results.push(false); launched++; missed = true; } });
  if (missed) sfx.away();
  return missed;
}
function endWave(caught) {
  wave = 'pip'; timer = 120; pipT = 0; pipHappy = caught > 0;
  if (caught) sfx.caught(); else say('Nearly! Try again');
}
function update() {
  if (confirmExit) return;
  frame++;
  clouds.forEach(function (c) { c.position.x += 0.008; if (c.position.x > 34) c.position.x = -34; });
  words.forEach(function (w) { w.y -= 0.7; w.life--; }); words = words.filter(function (w) { return w.life > 0; });
  sparks.forEach(function (s) { s.x += s.vx; s.y += s.vy; s.vy += 0.3; s.life--; }); sparks = sparks.filter(function (s) { return s.life > 0; });
  if (flashT) flashT--;
  pipT++;
  var peek = view === 'play' && wave === 'pip' ? Math.min(1, pipT / 18, (timer) / 18) : 0;
  if (view === 'menu') peek = 1;
  pip.position.set(view === 'menu' ? -6.2 : 0, -3.4 + peek * 3.8 + (pipHappy && peek === 1 ? Math.abs(Math.sin(frame / 8)) * 0.35 : 0), 6);
  pip.rotation.z = !pipHappy && view === 'play' ? Math.sin(frame / 6) * 0.14 : 0;
  pip.hands[1].position.y = pipHappy || view === 'menu' ? 0.45 + Math.sin(frame / 7) * 0.2 : -0.3;
  targets.forEach(function (t, i) {
    if (t.state === 'gone') return;
    t.age++;
    if (t.clay) { t.x += t.vx; t.y += t.vy; t.z += t.vz; t.vy -= baby ? 0.0012 : 0.0016; t.obj.rotation.x = 0.35; t.obj.rotation.y += 0.3;
      if (t.state === 'fly' && t.y < -0.5) { t.state = 'gone'; scene.remove(t.obj); results.push(false); launched++; sfx.away(); } }
    else if (t.state === 'fly') {
      t.x += t.vx; t.y += t.vy;
      if (t.x < -11 && t.vx < 0 || t.x > 11 && t.vx > 0) t.vx *= -1;
      if (t.y > 9.6 && t.vy > 0 || t.y < 2 && t.vy < 0 && t.age > 60) t.vy *= -1;
      if (t.age % 70 === 0 && Math.random() < 0.6) { if (Math.random() < 0.5) t.vx *= -1; else t.vy *= -1; }
      if ((t.age + i * 40) % 130 === 60) sfx.quack();
    } else if (t.state === 'away') { t.y += 0.19; t.x += t.vx; }
    else { t.y -= t.age < 30 ? 0 : 0.085; t.x += Math.sin(t.age / 12) * 0.02; t.bubble.position.set(t.x, t.y, t.z); t.bubble.scale.setScalar(1 + Math.sin(t.age / 6) * 0.04); if (t.y < -1) { t.state = 'gone'; scene.remove(t.obj); scene.remove(t.bubble); } }
    t.obj.position.set(t.x, t.y, t.z);
    if (!t.clay) {
      var flap = t.state === 'bubble' ? 0.25 : Math.sin(t.age * 0.45) * 0.85;
      t.obj.wings[0].rotation.x = flap; t.obj.wings[1].rotation.x = -flap;
      t.obj.rotation.y = t.state === 'bubble' ? -Math.PI / 2 : (t.vx < 0 ? Math.PI + 0.45 : -0.45);
      t.obj.rotation.z = t.state === 'fly' ? t.vy * 2 : 0;
    }
  });
  if (view !== 'play') return;
  timer--;
  if (wave === 'intro' && timer <= 0) launch();
  else if (wave === 'fly') {
    var flying = targets.some(function (t) { return t.state === 'fly'; });
    if (flying && (shots === 0 || timer <= 0) && !targets[0].clay) escape();
    if (!targets.some(function (t) { return t.state === 'fly'; })) wave = 'fall';
  } else if (wave === 'fall' && targets.every(function (t) { return t.state === 'gone' || (t.state === 'away' && t.y > 13); })) {
    endWave(results.slice(-targets.length).filter(Boolean).length);
  } else if (wave === 'pip' && timer <= 0) {
    if (launched < 10) launch(); else finishRound();
  }
}
function finishRound() {
  var n = results.filter(Boolean).length; clearTargets(); wave = null;
  if (n === 10) score += 10000;
  if (baby || n >= quota()) { view = 'clear'; sfx.win(); say(n === 10 ? 'Perfect! All ten!' : 'You caught ' + n + '. Well done!'); }
  else { view = 'over'; sfx.over(); say('Good try! Play again'); }
  if (score > best) { best = score; try { localStorage.setItem('best', best); } catch (e) {} }
}

/* ---------- screen text, buttons and the red circle ---------- */
function box(x, y, w, h, r, fill, line, lw) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = lw || 4; g.strokeStyle = line; g.stroke(); }
}
function oval(x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fillStyle = fill; g.fill(); }
function text(t, x, y, size, color, edge) {
  g.font = '700 ' + size + 'px F, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (edge) { g.lineJoin = 'round'; g.lineWidth = size / 6; g.strokeStyle = edge; g.strokeText(t, x, y); }
  g.fillStyle = color; g.fillText(t, x, y);
}
var BTN = {
  back: { x: 16, y: 14, w: 150, h: 70 }, exit: { x: 1114, y: 14, w: 150, h: 70 },
  m0: { x: 230, y: 250, w: 260, h: 170 }, m1: { x: 510, y: 250, w: 260, h: 170 }, m2: { x: 790, y: 250, w: 260, h: 170 },
  level: { x: 340, y: 455, w: 290, h: 76 }, music: { x: 650, y: 455, w: 290, h: 76 },
  next: { x: 440, y: 420, w: 400, h: 120 }, no: { x: 310, y: 390, w: 310, h: 130 }, yes: { x: 660, y: 390, w: 310, h: 130 }
};
function visible() {
  if (confirmExit) return ['no', 'yes'];
  if (view === 'menu') return ['m0', 'm1', 'm2', 'level', 'music', 'exit'];
  return view === 'play' ? ['back', 'exit'] : ['next', 'back', 'exit'];
}
function over(b) { return aim.x >= b.x && aim.x <= b.x + b.w && aim.y >= b.y && aim.y <= b.y + b.h; }
function button(name, label, color, size, dy) {
  var b = BTN[name], on = over(b), p = on ? 6 : 0;
  box(b.x - p, b.y - p + 6, b.w + p * 2, b.h + p * 2, 28, 'rgba(0,0,0,.3)');
  box(b.x - p, b.y - p, b.w + p * 2, b.h + p * 2, 28, color, on ? '#ffee58' : '#fff', on ? 9 : 5);
  text(label, b.x + b.w / 2, b.y + b.h / 2 + 2 + (dy || 0), size || 36, '#fff');
}
function press(name) {
  if (name[0] === 'm' && name.length === 2) startGame(+name[1]);
  if (name === 'level') { baby = !baby; say(baby ? 'Baby mode' : 'Classic mode'); }
  if (name === 'music') musicOn = !musicOn;
  if (name === 'back') { view = 'menu'; wave = null; clearTargets(); words = []; say('Menu'); }
  if (name === 'exit') { confirmExit = true; say('Do you want to exit?'); }
  if (name === 'no') confirmExit = false;
  if (name === 'yes') { if (window.Android && Android.exit) Android.exit(); else window.close(); }
  if (name === 'next') { if (view === 'clear') { round++; view = 'play'; startRound(); } else startGame(mode); }
}
function click() {
  wake();
  var v = visible();
  for (var i = 0; i < v.length; i++) if (over(BTN[v[i]])) return press(v[i]);
  if (!confirmExit) shoot();
}
function drawHud() {
  g.clearRect(0, 0, 1280, 720);
  if (view === 'menu') {
    text('Duck Meadow', 640, 120, 112, '#fff', '#1f5f2a');
    text('Catch the ducks in bubbles!', 640, 205, 40, '#fff', '#1f5f2a');
    button('m0', 'One Duck', '#1f9d55', 40, 45); button('m1', 'Two Ducks', '#2c6fe0', 40, 45); button('m2', 'Clay Discs', '#e8700f', 40, 45);
    [360, 615, 665].forEach(function (x, i) { var c = ['#ffe14d', '#ffe14d', '#ffe14d'][i]; oval(x, 305, 30, 21, c); oval(x + 24, 285, 17, 17, c); oval(x + 42, 288, 11, 6, '#ff8a1f'); oval(x + 28, 281, 4, 4, '#222'); });
    oval(920, 305, 52, 20, '#ffd21f'); oval(920, 296, 26, 11, '#fff3b0');
    button('level', baby ? 'Level: Baby' : 'Level: Classic', '#8e44d6', 34); button('music', 'Music ' + (musicOn ? 'on' : 'off'), '#546e7a', 34);
    if (best) text('Best score ' + best, 640, 575, 38, '#fff', '#3a2510');
    button('exit', '✕ Exit', '#c62828');
  } else {
    if (wave === 'intro') { box(440, 250, 400, 170, 36, 'rgba(20,30,70,.82)', '#fff'); text('Round ' + round, 640, 310, 72, '#fff'); text(MODES[mode].name, 640, 378, 36, '#ffe14d'); }
    if (wave === 'fly' && timer < 130 && !MODES[mode].clay) text('Quick!', 640, 130, 48, '#fff', '#c62828');
    if (wave === 'pip' && !pipHappy) text('Hee hee! Try again', 640, 330, 52, '#fff', '#5a3517');
    // shots left
    box(20, 628, 200, 76, 20, 'rgba(10,20,40,.8)', '#8fe36a');
    for (var i = 0; i < 3; i++) oval(62 + i * 58, 656, 19, 19, i < shots ? '#9fe8ff' : '#3a4560');
    text('SHOTS', 120, 690, 22, '#fff');
    // ducks caught this round
    box(300, 628, 640, 76, 20, 'rgba(10,20,40,.8)', '#8fe36a');
    text(MODES[mode].clay ? 'HITS' : 'DUCKS', 362, 666, 26, '#8fe36a');
    for (var j = 0; j < 10; j++) {
      var x = 438 + j * 50, c = j < results.length ? (results[j] ? '#ff5a5a' : '#56607c') : '#fff';
      oval(x, 660, 17, 13, c); oval(x + 13, 649, 10, 10, c);
      if (!baby && j < quota()) box(x - 18, 684, 36, 7, 3, '#4fc3f7');
    }
    box(1020, 628, 240, 76, 20, 'rgba(10,20,40,.8)', '#8fe36a'); text(String(score), 1140, 654, 40, '#fff'); text('SCORE  •  R ' + round, 1140, 689, 22, '#8fe36a');
    button('back', '◀ Back', '#1e88e5'); button('exit', '✕ Exit', '#c62828');
    if (view === 'clear' || view === 'over') {
      box(330, 170, 620, 420, 46, 'rgba(255,255,255,.95)', '#ffd60a', 8);
      text(view === 'clear' ? 'Round ' + round + ' clear!' : 'Good try!', 640, 250, 68, '#1f5f2a');
      text('Score ' + score, 640, 340, 48, '#2b2a55');
      button('next', view === 'clear' ? 'Next round' : 'Play again', '#1f9d55', 50);
    }
  }
  words.forEach(function (w) { g.globalAlpha = Math.min(1, w.life / 20); text(w.t, w.x, w.y, w.s, w.c, '#3a2510'); g.globalAlpha = 1; });
  sparks.forEach(function (s) { oval(s.x, s.y, 7, 7, s.c); });
  if (confirmExit) {
    g.fillStyle = 'rgba(10,15,45,.75)'; g.fillRect(0, 0, 1280, 720);
    box(250, 170, 780, 400, 50, '#fff'); text('Do you want to exit?', 640, 290, 56, '#2b2a55');
    button('no', 'No, play', '#2e9b47', 46); button('yes', 'Yes, exit', '#e53935', 46);
  }
  g.beginPath(); g.arc(aim.x, aim.y, flashT ? 31 : 25, 0, 6.283); g.fillStyle = 'rgba(255,0,0,.4)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(200,0,0,.9)'; g.stroke();
  oval(aim.x, aim.y, 4, 4, '#fff');
}
function render() { renderer.render(scene, camera); drawHud(); }
var last = 0, acc = 0;
function loop(t) { acc += Math.min(100, t - (last || t)); last = t; while (acc >= 16.66) { update(); acc -= 16.66; } render(); requestAnimationFrame(loop); }

/* ---------- mouse, touch, remote ---------- */
function setAim(px, py) { aim.x = Math.max(0, Math.min(1280, (px - OX) / K)); aim.y = Math.max(0, Math.min(720, (py - OY) / K)); }
window.mouse = function (type, fx, fy) { setAim(fx * innerWidth, fy * innerHeight); if (type === 'down') click(); };
window.key = function (k) {
  var d = { left: [-60, 0], right: [60, 0], up: [0, -60], down: [0, 60] }[k];
  if (d) { aim.x = Math.max(0, Math.min(1280, aim.x + d[0])); aim.y = Math.max(0, Math.min(720, aim.y + d[1])); }
  if (k === 'ok' || k === 'missile') click();
};
window.back = function () { if (confirmExit) confirmExit = false; else if (view !== 'menu') press('back'); else press('exit'); return true; };
var MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok', ' ': 'ok' };
addEventListener('keydown', function (e) { if (MAP[e.key]) { e.preventDefault(); key(MAP[e.key]); } if (e.key === 'Escape') back(); });
addEventListener('pointermove', function (e) { setAim(e.clientX, e.clientY); });
addEventListener('pointerdown', function (e) { e.preventDefault(); setAim(e.clientX, e.clientY); click(); });
addEventListener('contextmenu', function (e) { e.preventDefault(); });
requestAnimationFrame(loop);

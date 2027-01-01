'use strict';
var hud = document.getElementById('h'), g = hud.getContext('2d'), gl = document.getElementById('w'), K = 1, OX = 0, OY = 0;
var renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
function fit() {
  K = Math.min(innerWidth / 1280, innerHeight / 720); OX = (innerWidth - 1280 * K) / 2; OY = (innerHeight - 720 * K) / 2;
  renderer.setPixelRatio(Math.min(1.25, (window.devicePixelRatio || 1) * K));
  renderer.setSize(1280, 720, false);
  [gl, hud].forEach(function (c) { c.style.width = 1280 * K + 'px'; c.style.height = 720 * K + 'px'; c.style.left = OX + 'px'; c.style.top = OY + 'px'; });
}
addEventListener('resize', fit); fit();

/* ---------- sound ---------- */
var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), BUF = {}, paused = false, musicOn = true, played = [];
Object.keys(SND).forEach(function (n) {
  var s = atob(SND[n]), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  ac.decodeAudioData(a.buffer, function (b) { BUF[n] = b; }, function () {});
});
function snd(n, vol, rate, delay) {
  played.push(n); if (played.length > 60) played.shift();
  if (!BUF[n]) return;
  var s = ac.createBufferSource(), v = ac.createGain(); s.buffer = BUF[n]; s.playbackRate.value = rate || 1; v.gain.value = vol === undefined ? 1 : vol;
  s.connect(v); v.connect(ac.destination); s.start(ac.currentTime + (delay || 0));
}
function tone(f, len, type, vol) {
  var t = ac.currentTime, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = f;
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + len);
}
var BASS = [110, 0, 110, 131, 0, 110, 98, 0, 110, 0, 110, 165, 0, 147, 131, 98], beat = 0;
setInterval(function () {
  if (paused || !musicOn || ac.state !== 'running') return;
  var f = BASS[beat % 16]; if (f) tone(f, 0.2, 'triangle', 0.09); if (beat % 4 === 0) tone(60, 0.14, 'sine', 0.18); if (beat % 4 === 2) tone(3200, 0.03, 'square', 0.015); beat++;
}, 210);
function wake() { if (ac.state === 'suspended' && !paused) ac.resume(); }
window.pause = function (p) { paused = p; if (p) ac.suspend(); else ac.resume(); };
document.addEventListener('visibilitychange', function () { pause(document.hidden); });

/* ---------- plush materials and shapes ---------- */
var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 150);
function rand(a, b) { return a + Math.random() * (b - a); }
function canvasTex(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); }
var fuzz = canvasTex(256, 256, function (x) { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); for (var i = 0; i < 9000; i++) { var v = Math.floor(rand(90, 255)); x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect(rand(0, 256), rand(0, 256), 1.6, 1.6); } });
fuzz.wrapS = fuzz.wrapT = THREE.RepeatWrapping; fuzz.repeat.set(3, 2);
var SPH = new THREE.SphereGeometry(1, 28, 20), cache = {};
function flat(color) { return cache[color] || (cache[color] = new THREE.MeshStandardMaterial({ color: color, roughness: 0.75 })); }
function part(parent, geo, m, x, y, z, sx, sy, sz) {
  var o = new THREE.Mesh(geo, typeof m === 'object' ? m : flat(m)); o.position.set(x, y, z); if (sx !== undefined) o.scale.set(sx, sy, sz); parent.add(o); return o;
}
function ball(p, m, x, y, z, sx, sy, sz) { return part(p, SPH, m, x, y, z, sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); }
/* a stuffed-toy ball: soft cloth plus two thin layers of fur */
function plush(p, color, x, y, z, sx, sy, sz) {
  var key = 'p' + color;
  if (!cache[key]) cache[key] = [new THREE.MeshStandardMaterial({ color: color, roughness: 1, bumpMap: fuzz, bumpScale: 0.06 })].concat([0.45, 0.3].map(function (o) {
    return new THREE.MeshStandardMaterial({ color: new THREE.Color(color).offsetHSL(0, 0, 0.07), roughness: 1, alphaMap: fuzz, transparent: true, opacity: o, depthWrite: false }); }));
  var m = ball(p, cache[key][0], x, y, z, sx, sy, sz); m.castShadow = true;
  [1.035, 1.07].forEach(function (s, i) { var f = new THREE.Mesh(SPH, cache[key][i + 1]); f.scale.setScalar(s); m.add(f); });
  return m;
}
function group(p, x, y, z) { var o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; }

/* ---------- our two fighters (face +x) ---------- */
var CHAR = [
  { id: 'amina', name: 'Amina', tag: 'Fluffy Chick', color: '#ffb100', pitch: 1.15 },
  { id: 'hassam', name: 'Hassam', tag: 'Brave Penguin', color: '#2f6fd6', pitch: 0.86 }
];
function makeFighter(who) {
  var chick = who === 0, root = new THREE.Group(), body = group(root, 0, 0, 0), f = { root: root, body: body };
  var skin = chick ? '#ffd21a' : '#1f3566', belly = chick ? '#ffeea0' : '#f6f4ee', glove = chick ? '#ff4f9a' : '#e0362c', beak = '#ff8a1c';
  f.legs = [1, -1].map(function (s) {
    var hip = group(body, 0, 0.95, s * 0.45); plush(hip, skin, 0, -0.3, 0, 0.27, 0.42, 0.27);
    plush(hip, beak, 0.24, -0.78, 0, 0.52, 0.18, 0.35); ball(hip, beak, 0.68, -0.8, 0.13, 0.13, 0.09, 0.1); ball(hip, beak, 0.68, -0.8, -0.13, 0.13, 0.09, 0.1); return hip;
  });
  var torso = f.torso = group(body, 0, 1.0, 0);
  plush(torso, skin, 0, 0.62, 0, 0.78, 0.9, 0.82); plush(torso, belly, 0.36, 0.5, 0, 0.52, 0.66, 0.6);
  for (var i = 0; i < 9; i++) ball(torso, '#8a6a4a', 0.87 - Math.abs(i - 4) * 0.012, 0.16 + i * 0.085, 0, 0.014, 0.03, 0.014);   // stitches
  var head = f.head = group(torso, 0.05, 1.55, 0);
  plush(head, skin, 0, 0.35, 0, 0.82, 0.76, 0.86);
  if (!chick) { plush(head, belly, 0.46, 0.28, 0.24, 0.4, 0.46, 0.34); plush(head, belly, 0.46, 0.28, -0.24, 0.4, 0.46, 0.34); }
  var up = part(head, new THREE.ConeGeometry(0.24, 0.52, 20), beak, 1.0, 0.18, 0); up.rotation.z = -Math.PI / 2; up.scale.z = 1.35;
  ball(head, '#e86d0c', 0.86, 0.03, 0, 0.2, 0.09, 0.24);
  f.eyes = [1, -1].map(function (s) {
    var e = group(head, 0.71, 0.47, s * 0.34); ball(e, '#fff', 0, 0, 0, 0.17, 0.22, 0.18); ball(e, '#101322', 0.12, -0.01, 0, 0.09, 0.13, 0.11); ball(e, '#fff', 0.2, 0.05, 0.03, 0.03);
    if (chick) for (var k = 0; k < 3; k++) { var l = part(e, new THREE.CylinderGeometry(0.012, 0.012, 0.17, 6), '#241a10', 0.08, 0.23, (k - 1) * 0.08); l.rotation.z = -0.5; l.rotation.x = (k - 1) * 0.35; }
    return e;
  });
  f.brows = [1, -1].map(function (s) { var b = part(head, new THREE.BoxGeometry(0.07, 0.065, 0.3), chick ? '#b26a00' : '#0d1730', 0.8, 0.76, s * 0.34); b.rotation.x = s * -0.28; return b; });
  [1, -1].forEach(function (s) { ball(head, '#ff8f8f', 0.7, 0.17, s * 0.58, 0.07, 0.11, 0.14); });
  if (chick) {
    [[0, 1.17, 0, 0.3], [-0.14, 1.1, 0.14, -0.4], [0.12, 1.08, -0.12, 0.7]].forEach(function (a) { var t = plush(head, skin, a[0], a[1], a[2], 0.09, 0.28, 0.09); t.rotation.z = a[3]; });
    var bow = group(head, 0.15, 0.98, 0.55); plush(bow, '#ff3d8b', 0, 0, 0.23, 0.17, 0.2, 0.25); plush(bow, '#ff3d8b', 0, 0, -0.23, 0.17, 0.2, 0.25); ball(bow, '#ffd9ea', 0.04, 0, 0, 0.12);
  } else {
    part(head, new THREE.SphereGeometry(0.62, 24, 12, 0, 6.29, 0, Math.PI / 2), '#2f8cff', -0.04, 0.78, 0, 1.1, 0.85, 1.12).castShadow = true;
    ball(head, '#1763c4', 0.58, 0.8, 0, 0.42, 0.06, 0.38); ball(head, '#fff', -0.04, 1.32, 0, 0.11);
    var scarf = part(torso, new THREE.TorusGeometry(0.62, 0.14, 12, 32), '#27c46b', 0.03, 1.36, 0); scarf.rotation.x = Math.PI / 2;
    ball(torso, '#27c46b', 0.5, 1.02, 0.42, 0.13, 0.38, 0.12);
  }
  ball(body, '#000', 0, 0, 0, 0.001);
  var tail = plush(torso, skin, -0.72, 0.25, 0, 0.35, 0.18, 0.3); tail.rotation.z = -0.5;
  f.arms = [1, -1].map(function (s) {
    var sh = group(torso, 0.08, 1.05, s * 0.78); plush(sh, skin, 0, -0.34, s * 0.08, 0.24, 0.52, 0.22);
    plush(sh, glove, 0.06, -0.86, s * 0.08, 0.32, 0.32, 0.3); part(sh, new THREE.CylinderGeometry(0.22, 0.22, 0.12, 20), '#fff', 0.03, -0.6, s * 0.08); return sh;
  });
  scene.add(root); return f;
}

/* ---------- the evening street ---------- */
(function () {
  scene.background = canvasTex(4, 256, function (x) { var q = x.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#1b1648'); q.addColorStop(0.5, '#6b3a86'); q.addColorStop(0.8, '#ff8a5c'); x.fillStyle = q; x.fillRect(0, 0, 4, 256); });
  scene.fog = new THREE.Fog(0x4a2a66, 26, 60);
  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x5a4a60, 0.8));
  var key = new THREE.DirectionalLight(0xfff0dd, 0.75); key.position.set(4, 11, 8); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  var c = key.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -4; scene.add(key);
  var rim = new THREE.DirectionalLight(0xff5fb0, 0.35); rim.position.set(-7, 5, -5); scene.add(rim);
  var road = canvasTex(1024, 1024, function (x) {
    x.fillStyle = '#4b4a5c'; x.fillRect(0, 0, 1024, 1024); for (var i = 0; i < 14000; i++) { x.fillStyle = Math.random() < 0.5 ? '#57566a' : '#403f50'; x.fillRect(rand(0, 1024), rand(0, 1024), 3, 3); }
    x.strokeStyle = '#ffd23f'; x.lineWidth = 14; x.beginPath(); x.ellipse(512, 512, 200, 200, 0, 0, 6.29); x.stroke();
    x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.ellipse(512, 512, 226, 226, 0, 0, 6.29); x.stroke();
  });
  var ground = part(scene, new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: road, roughness: 0.95 }), 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  part(scene, new THREE.BoxGeometry(44, 0.3, 2.4), '#8c86a0', 0, 0.15, -6.4);
  var walls = ['#a8455a', '#3f6f9c', '#b9763a', '#5a8a63', '#7b55a0', '#9a4f3c'];
  for (var i = 0; i < 9; i++) {
    var w = 4.2, h = rand(6, 10), col = walls[i % walls.length];
    var face = canvasTex(256, 512, function (x) {
      x.fillStyle = col; x.fillRect(0, 0, 256, 512);
      for (var r = 0; r < 6; r++) for (var k = 0; k < 3; k++) { x.fillStyle = '#2a2140'; x.fillRect(22 + k * 78, 26 + r * 70, 56, 48); x.fillStyle = Math.random() < 0.65 ? '#ffd978' : '#4a4570'; x.fillRect(27 + k * 78, 31 + r * 70, 46, 38); }
      x.fillStyle = ['#ff4f9a', '#27c46b', '#2f8cff'][i % 3]; x.fillRect(0, 430, 256, 34); x.fillStyle = '#231a36'; x.fillRect(90, 464, 76, 48);
    });
    part(scene, new THREE.BoxGeometry(w, h, 2), new THREE.MeshStandardMaterial({ map: face, emissiveMap: face, emissive: 0x333333 }), -17.6 + i * 4.4, h / 2, -9);
  }
  var sign = canvasTex(1024, 192, function (x) {
    x.fillStyle = '#1a1038'; x.fillRect(0, 0, 1024, 192); x.strokeStyle = '#ffd23f'; x.lineWidth = 14; x.strokeRect(10, 10, 1004, 172);
    x.fillStyle = '#fff'; x.font = '700 96px F, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PLUSH STREET', 512, 100);
  });
  signMesh = part(scene, new THREE.PlaneGeometry(7.4, 1.4), new THREE.MeshBasicMaterial({ map: sign, fog: false }), 0, 5.15, -7.7);
  document.fonts.load('700 96px F').then(function () { var x = sign.image.getContext('2d'); x.fillStyle = '#1a1038'; x.fillRect(20, 20, 984, 152); x.fillStyle = '#fff'; x.font = '700 104px F'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PLUSH STREET', 512, 102); sign.needsUpdate = true; });
  var glow = new THREE.MeshBasicMaterial({ color: 0xfff1a8, fog: false });
  [-8.6, 8.6].forEach(function (x) {
    part(scene, new THREE.CylinderGeometry(0.1, 0.14, 5, 10), '#222033', x, 2.5, -4.6); ball(scene, glow, x, 5.1, -4.6, 0.38);
  });
  for (var b = 0; b < 26; b++) ball(scene, new THREE.MeshBasicMaterial({ color: ['#ff5f7e', '#ffd23f', '#54e0a0', '#5cc8ff'][b % 4], fog: false }), -9 + b * 0.72, 6.6 - Math.sin(b / 25 * Math.PI) * 0.7, -6, 0.11);
})();
var crowd = [], signMesh;
(function () {
  var cols = ['#ff8a8a', '#8ad0ff', '#b7f08a', '#ffd27a', '#d6a8ff', '#ffb0d8', '#fff0b0'];
  for (var i = 0; i < 34; i++) {
    var p = group(scene, -11.5 + (i % 17) * 1.4 + (i > 16 ? 0.7 : 0), i > 16 ? 0.9 : 0.35, i > 16 ? -6.6 : -5.4), col = cols[i % 7];
    ball(p, col, 0, 0.4, 0, 0.42, 0.5, 0.4); ball(p, col, 0, 1.08, 0, 0.36);
    [-0.13, 0.13].forEach(function (x) { ball(p, '#15132b', x, 1.14, 0.33, 0.055); });
    [-0.24, 0.24].forEach(function (x) { ball(p, col, x, 1.4, 0, 0.13, 0.18, 0.1); });
    crowd.push({ o: p, y: p.position.y, ph: rand(0, 6) });
  }
})();

/* ---------- the match ---------- */
var MOVES = {
  punch: { len: 22, at: 9, range: 2.25, dmg: 8, cool: 4, push: 0.28 },
  kick: { len: 32, at: 15, range: 2.75, dmg: 12, cool: 8, push: 0.5 },
  head: { len: 42, at: 20, range: 2.15, dmg: 16, cool: 12, push: 0.7 }
};
var view = 'menu', easy = true, frame = 0, timer = 0, round = 1, wins = [0, 0], me = 0, fighters = [], P = null, C = null, phase = '', shake = 0, sparks = [], words = [], aim = { x: 640, y: 420 }, confirmExit = false, held = 0, champ = null, roundWinner = null;
var show = [makeFighter(0), makeFighter(1)];
function fighter(who, x, dir) { return { who: who, f: show[who], x: x, dir: dir, hp: 100, shown: 100, act: null, t: 0, hurt: 0, cool: 0, move: 0, walk: 0, state: 'ok', arm: 0, think: 40, plan: 'punch', st: 0 }; }
function toMenu() { view = 'menu'; fighters = []; P = C = null; sparks = []; words = []; held = 0; }
function choose(who) { me = who; wins = [0, 0]; round = 1; champ = null; view = 'fight'; snd('ding', 0.6); startRound(); }
function startRound() {
  P = fighter(me, -2.4, 1); C = fighter(1 - me, 2.4, -1); fighters = [P, C]; phase = 'intro'; timer = 150; roundWinner = null; sparks = []; words = []; held = 0;
  snd('round' + Math.min(3, round)); snd('ding', 0.5, 1, 1.7);
}
function attack(a, kind) {
  if (phase !== 'fight' || confirmExit || a.act || a.hurt || a.cool) return false;
  a.act = kind; a.t = 0; if (kind === 'punch') a.arm = 1 - a.arm; snd('whoosh', 0.7, kind === 'punch' ? 1.4 : 1); return true;
}
function other(a) { return a === P ? C : P; }
function screenOf(x, y, z) { var v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) * 640, y: (1 - v.y) * 360 }; }
function land(a) {
  var m = MOVES[a.act], b = other(a);
  if (Math.abs(b.x - a.x) > m.range) return;
  var dmg = m.dmg * (easy ? (a === P ? 1.2 : 0.65) : 1);
  b.hp = Math.max(0, b.hp - dmg); b.hurt = 16; b.act = null; b.x = clamp(b.x + a.dir * m.push, -5.4, 5.4); shake = a.act === 'punch' ? 8 : 16;
  snd(a.act, 1, rand(0.93, 1.07));
  var p = screenOf((a.x + b.x) / 2 + a.dir * 0.25, a.act === 'head' ? 3.5 : a.act === 'kick' ? 1.9 : 2.7, 0.5);
  words.push({ t: { punch: 'POW!', kick: 'BAM!', head: 'BONK!' }[a.act], x: p.x, y: p.y, life: 34, c: a === P ? '#ffe14d' : '#ff8fc0' });
  for (var i = 0; i < 14; i++) { var an = i / 14 * 6.283; sparks.push({ x: p.x, y: p.y, vx: Math.cos(an) * rand(5, 13), vy: Math.sin(an) * rand(5, 13), life: rand(14, 26), c: i % 2 ? '#ffe14d' : '#fff' }); }
  if (b.hp <= 0) endRound(a, b);
}
function endRound(w, l) {
  phase = 'ko'; timer = 0; roundWinner = w; w.act = null; l.state = 'cry'; l.act = null; w.state = 'cheer'; held = 0;
  wins[w === P ? 0 : 1]++; snd('ko', 1, 1, 0.15);
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function step(a, dx) {
  var b = other(a), nx = clamp(a.x + dx, -5.4, 5.4);
  if ((b.x - nx) * a.dir < 1.7) nx = b.x - a.dir * 1.7;
  a.x = clamp(nx, -5.4, 5.4); a.walk += 0.3;
}
function think(a) {                       // the computer's fighter
  var b = other(a), gap = Math.abs(a.x - b.x);
  if (a.act || a.hurt) return;
  if (--a.think > 0) { if (a.st) step(a, a.st * (easy ? 0.035 : 0.055)); return; }
  a.st = 0;
  var r = Math.random();
  a.plan = r < 0.5 ? 'punch' : r < 0.8 ? 'kick' : 'head';
  if (gap > MOVES[a.plan].range - 0.15) { a.st = a.dir; a.think = 10; return; }
  if (r > 0.93 || (b.act && Math.random() < (easy ? 0.05 : 0.3))) { a.st = -a.dir; a.think = 20; return; }
  attack(a, a.plan); a.think = Math.round(easy ? rand(45, 95) : rand(12, 45));
}
function update() {
  if (confirmExit) return;
  frame++; timer++;
  crowd.forEach(function (c) { c.o.position.y = c.y + Math.max(0, Math.sin(frame * 0.12 + c.ph)) * (phase === 'ko' || view === 'over' ? 0.45 : 0.07); });
  words.forEach(function (w) { w.y -= 1.2; w.life--; }); words = words.filter(function (w) { return w.life > 0; });
  sparks.forEach(function (s) { s.x += s.vx; s.y += s.vy; s.vy += 0.4; s.life--; }); sparks = sparks.filter(function (s) { return s.life > 0; });
  if (shake > 0) shake--;
  if (view === 'menu') return;
  if (view === 'fight' && phase === 'intro' && timer > 150) { phase = 'fight'; timer = 0; }
  fighters.forEach(function (a) {
    a.shown += (a.hp - a.shown) * 0.12;
    if (a.cool) a.cool--; if (a.hurt) a.hurt--;
    if (phase === 'fight' && a.act) { a.t++; var m = MOVES[a.act]; if (a.t === m.at) land(a); if (a.act && a.t >= m.len) { a.cool = m.cool; a.act = null; } }
  });
  if (view !== 'fight') return;
  if (phase === 'fight') { if (held && !P.act && !P.hurt) step(P, held * 0.07); think(C); }
  else if (phase === 'ko') {
    var w = roundWinner, l = other(w);
    if (timer === 75) { snd(CHAR[w.who].id + '_wins'); snd('cheer', 0.7, 1, 0.5); }
    if (timer === 50 || timer === 250) snd('cry_' + CHAR[l.who].id, 0.85);
    if (timer > 260) {
      if (wins[0] === 2 || wins[1] === 2) { champ = w; view = 'over'; timer = 0; snd(CHAR[w.who].id + '_champ'); snd('cheer', 0.8); }
      else { round++; startRound(); }
    }
  }
  if (view === 'over' && timer === 150) snd('cry_' + CHAR[other(champ).who].id, 0.7);
}

/* ---------- posing ---------- */
function pose(a, w) {
  var f = a.f, right = a.dir > 0, t = frame;
  f.root.position.set(a.x, 0, 0); f.root.rotation.y = right ? -0.38 : Math.PI + 0.38;
  var bob = Math.sin(t * 0.11 + w) * 0.05;
  f.body.position.set(0, Math.max(0, bob), 0); f.body.rotation.set(0, 0, 0); f.torso.rotation.set(0, 0, -0.06 + bob * 0.3); f.torso.scale.set(1, 1 + bob * 0.25, 1); f.head.rotation.set(0, 0, 0);
  f.arms.forEach(function (s, i) { s.rotation.set(0, 0, 1.05 + Math.sin(t * 0.11 + i * 2) * 0.08); s.scale.y = 1; });
  f.legs.forEach(function (h, i) { h.rotation.z = Math.sin(a.walk + i * Math.PI) * 0.4; h.scale.y = 1; });
  f.eyes.forEach(function (e) { e.scale.y = t % 160 < 7 ? 0.15 : 1; });
  f.brows.forEach(function (b, i) { b.rotation.x = (i ? 1 : -1) * 0.28; });
  if (a.act) {
    var m = MOVES[a.act], u = a.t < m.at ? a.t / m.at : Math.max(0, 1 - (a.t - m.at) / (m.len - m.at));
    u = u * u * (3 - 2 * u);
    if (a.act === 'punch') { var arm = f.arms[a.arm]; arm.rotation.z = 1.05 + 0.7 * u; arm.rotation.y = (a.arm ? -0.3 : 0.3) * u; arm.scale.y = 1 + 0.45 * u; f.torso.rotation.y = (a.arm ? -0.4 : 0.4) * u; f.torso.rotation.z -= 0.2 * u; f.body.position.x = 0.25 * u; }
    if (a.act === 'kick') { var leg = f.legs[0]; leg.rotation.z = 1.75 * u; leg.scale.y = 1 + 0.65 * u; f.torso.rotation.z = 0.35 * u; f.body.position.y = 0.25 * u; f.body.position.x = 0.2 * u; }
    if (a.act === 'head') { var wind = a.t < m.at * 0.6 ? 1 : 0; f.torso.rotation.z = wind ? 0.35 * u : -0.85 * u; f.head.rotation.z = wind ? 0.2 * u : -0.3 * u; f.body.position.x = wind ? -0.2 * u : 0.65 * u; f.arms[0].rotation.z = f.arms[1].rotation.z = 1.05 - 1.6 * u; }
  }
  if (a.hurt) { var h = a.hurt / 16; f.torso.rotation.z = 0.45 * h; f.head.rotation.z = 0.3 * h; f.body.position.x = -0.15 * h; f.eyes.forEach(function (e) { e.scale.y = 0.2; }); }
  if (a.state === 'cry') {
    var s = Math.min(1, timer > 40 || view === 'over' ? 1 : timer / 40);
    f.body.position.set(0, -0.62 * s, 0); f.legs.forEach(function (l, i) { l.rotation.z = 1.45 * s; });
    var sobb = Math.sin(t * 0.5) * 0.05;
    f.torso.rotation.z = -0.12 * s; f.torso.scale.y = 1 + sobb; f.head.rotation.z = -0.28 * s + sobb; f.head.rotation.x = Math.sin(t * 0.09) * 0.16;
    f.arms[0].rotation.set(-0.5 * s, 0, 1.05 + 1.25 * s + sobb); f.arms[1].rotation.set(0.5 * s, 0, 0.5);
    f.eyes.forEach(function (e) { e.scale.y = 0.14; }); f.brows.forEach(function (b, i) { b.rotation.x = (i ? -1 : 1) * 0.4; });
    if (t % 4 === 0 && a.tear !== t && view !== 'menu') { a.tear = t; var e = screenOf(a.x + a.dir * 0.55, 3.2 - 0.62 * s, 0.6); [-1, 1].forEach(function (d) { sparks.push({ x: e.x + d * 16, y: e.y, vx: d * rand(2, 5), vy: rand(-5, -2), life: 32, c: '#7fd4ff', drop: 1 }); }); }
  }
  if (a.state === 'cheer') { var j = Math.abs(Math.sin(t * 0.13)); f.body.position.y = j * 0.8; f.arms[0].rotation.set(-2.6, 0, 0.2); f.arms[1].rotation.set(2.6, 0, 0.2); f.legs[0].rotation.z = j * 0.4; f.legs[1].rotation.z = -j * 0.4; }
}
function render() {
  signMesh.visible = view === 'fight' && phase !== 'ko';
  if (view === 'menu') {
    camera.position.set(0, 3.2, 11.2); camera.lookAt(0, 2.3, 0);
    show.forEach(function (f, i) {
      var on = over(BTN['c' + i]), d = fighter(i, i ? 3.5 : -3.5, i ? -1 : 1); d.state = on ? 'cheer' : 'ok'; pose(d, i * 2);
      f.root.rotation.y = -Math.PI / 2 + (i ? -0.35 : 0.35);
    });
  } else {
    var mid = (P.x + C.x) / 2, sx = shake ? rand(-1, 1) * shake * 0.008 : 0;
    camera.position.set(mid * 0.35 + sx, 3.4 + sx, 12.6); camera.lookAt(mid * 0.35, 2.35, 0);
    camera.updateMatrixWorld(); pose(P, 0); pose(C, 2);
  }
  renderer.render(scene, camera); drawHud();
}

/* ---------- screen ---------- */
function box(x, y, w, h, r, fill, line, lw) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.lineWidth = lw || 4; g.strokeStyle = line; g.stroke(); }
}
function oval(x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fillStyle = fill; g.fill(); }
function text(t, x, y, size, color, edge, align) {
  g.font = '700 ' + size + 'px F, sans-serif'; g.textAlign = align || 'center'; g.textBaseline = 'middle';
  if (edge) { g.lineJoin = 'round'; g.lineWidth = size / 5; g.strokeStyle = edge; g.strokeText(t, x, y); }
  g.fillStyle = color; g.fillText(t, x, y);
}
var BTN = {
  back: { x: 14, y: 12, w: 130, h: 64 }, exit: { x: 1136, y: 12, w: 130, h: 64 },
  c0: { x: 150, y: 170, w: 330, h: 450 }, c1: { x: 800, y: 170, w: 330, h: 450 },
  level: { x: 515, y: 520, w: 250, h: 70 }, music: { x: 515, y: 610, w: 250, h: 70 },
  left: { x: 24, y: 600, w: 130, h: 104 }, right: { x: 170, y: 600, w: 130, h: 104 },
  punch: { x: 760, y: 600, w: 160, h: 104 }, kick: { x: 936, y: 600, w: 160, h: 104 }, head: { x: 1112, y: 600, w: 150, h: 104 },
  again: { x: 330, y: 590, w: 300, h: 100 }, menu: { x: 650, y: 590, w: 300, h: 100 },
  no: { x: 310, y: 390, w: 310, h: 130 }, yes: { x: 660, y: 390, w: 310, h: 130 }
};
function visible() {
  if (confirmExit) return ['no', 'yes'];
  if (view === 'menu') return ['c0', 'c1', 'level', 'music', 'exit'];
  if (view === 'over') return ['again', 'menu', 'back', 'exit'];
  return ['left', 'right', 'punch', 'kick', 'head', 'back', 'exit'];
}
function over(b) { return aim.x >= b.x && aim.x <= b.x + b.w && aim.y >= b.y && aim.y <= b.y + b.h; }
function button(name, label, color, size) {
  var b = BTN[name], on = over(b), p = on ? 5 : 0;
  box(b.x - p, b.y - p + 7, b.w + p * 2, b.h + p * 2, 26, 'rgba(0,0,0,.4)');
  box(b.x - p, b.y - p, b.w + p * 2, b.h + p * 2, 26, color, on ? '#ffee58' : '#fff', on ? 8 : 4);
  text(label, b.x + b.w / 2, b.y + b.h / 2 + 2, size || 36, '#fff', 'rgba(0,0,0,.35)');
}
function lifeBar(a, x, right) {
  var c = CHAR[a.who], w = 400;
  box(x, 30, w, 40, 14, '#2a1430', '#fff', 4);
  var k = Math.max(0, a.shown / 100), hw = (w - 10) * k, live = (w - 10) * a.hp / 100;
  if (hw > 2) box(right ? x + w - 5 - hw : x + 5, 35, hw, 30, Math.min(10, hw / 2), '#fff3a0');
  if (live > 2) box(right ? x + w - 5 - live : x + 5, 35, live, 30, Math.min(10, live / 2), a.hp > 50 ? '#35d05a' : a.hp > 22 ? '#ffb300' : '#ff3b30');
  text(c.name + (a === P ? ' (You)' : ''), right ? x + w : x, 96, 34, '#fff', '#2a1430', right ? 'right' : 'left');
  text('LIFE ' + Math.ceil(a.hp), right ? x + 10 : x + w - 10, 51, 22, '#fff', '#2a1430', right ? 'left' : 'right');
  for (var i = 0; i < 2; i++) oval(right ? x + 20 + i * 38 : x + w - 20 - i * 38, 98, 14, 14, i < wins[a === P ? 0 : 1] ? '#ffd60a' : 'rgba(255,255,255,.3)');
}
function drawHud() {
  g.clearRect(0, 0, 1280, 720);
  if (view === 'menu') {
    text('Plush Street Fight', 640, 82, 84, '#ffe14d', '#3a1250');
    text('Choose your fighter!', 640, 162, 40, '#fff', '#3a1250');
    CHAR.forEach(function (c, i) {
      var b = BTN['c' + i], on = over(b);
      box(b.x, b.y + 30, b.w, b.h - 30, 40, null, on ? '#ffee58' : 'rgba(255,255,255,.55)', on ? 10 : 5);
      box(b.x + 45, b.y + b.h - 74, b.w - 90, 96, 30, c.color, '#fff', 5);
      text(c.name, b.x + b.w / 2, b.y + b.h - 40, 50, '#fff', 'rgba(0,0,0,.4)'); text(c.tag, b.x + b.w / 2, b.y + b.h, 24, '#fff');
    });
    text('VS', 640, 360, 96, '#fff', '#c2185b');
    button('level', easy ? 'Level: Easy' : 'Level: Normal', '#8e44d6', 32); button('music', 'Music ' + (musicOn ? 'on' : 'off'), '#546e7a', 32);
    button('exit', '✕ Exit', '#c62828', 30);
  } else {
    var L = P, R = C;
    lifeBar(L, 170, false); lifeBar(R, 710, true);
    text(String(round), 640, 62, 52, '#fff', '#2a1430'); text('ROUND', 640, 24, 22, '#ffe14d', '#2a1430');
    if (view === 'fight') {
      button('left', '◀', '#455a8f', 52); button('right', '▶', '#455a8f', 52);
      button('punch', 'Punch', '#e53935', 42); button('kick', 'Kick', '#1e88e5', 42); button('head', 'Head', '#8e24aa', 42);
      if (phase === 'intro') text(timer < 100 ? (round === 3 ? 'Final Round' : 'Round ' + round) : 'FIGHT!', 640, 240, timer < 100 ? 92 : 130, '#ffe14d', '#b1123f');
      if (phase === 'ko') {
        if (timer < 75) text('K.O.!', 640, 250, 150, '#fff', '#d50000');
        else text(CHAR[roundWinner.who].name + ' wins!', 640, 180, 104, '#ffe14d', '#b1123f');
      }
    } else {
      text(CHAR[champ.who].name + ' is the Champion!', 640, 180, 82, '#ffe14d', '#b1123f');
      text(Math.max(wins[0], wins[1]) + ' – ' + Math.min(wins[0], wins[1]), 640, 260, 54, '#fff', '#2a1430');
      button('again', 'Fight again', '#2e9b47', 44); button('menu', 'Choose fighter', '#8e44d6', 40);
      for (var i = 0; i < 60; i++) { var x = (i * 97 + frame * (i % 3 + 1)) % 1280, y = (i * 53 + frame * (2 + i % 4)) % 590; box(x, y, 12, 18, 3, ['#ff5f7e', '#ffd23f', '#54e0a0', '#5cc8ff'][i % 4]); }
    }
    button('back', '◀ Back', '#1e88e5', 30); button('exit', '✕ Exit', '#c62828', 30);
  }
  words.forEach(function (w) { g.globalAlpha = Math.min(1, w.life / 10); text(w.t, w.x, w.y, 72, w.c, '#5a0b2e'); g.globalAlpha = 1; });
  sparks.forEach(function (s) { oval(s.x, s.y, s.drop ? 6 : 7, s.drop ? 10 : 7, s.c); });
  if (confirmExit) {
    g.fillStyle = 'rgba(10,8,35,.78)'; g.fillRect(0, 0, 1280, 720);
    box(250, 170, 780, 400, 50, '#fff'); text('Do you want to exit?', 640, 290, 56, '#2b2a55');
    button('no', 'No, play', '#2e9b47', 46); button('yes', 'Yes, exit', '#e53935', 46);
  }
  g.beginPath(); g.arc(aim.x, aim.y, 25, 0, 6.283); g.fillStyle = 'rgba(255,0,0,.4)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(220,0,0,.95)'; g.stroke(); oval(aim.x, aim.y, 4, 4, '#fff');
}
var last = 0, acc = 0;
function loop(t) { acc += Math.min(100, t - (last || t)); last = t; while (acc >= 16.66) { update(); acc -= 16.66; } render(); requestAnimationFrame(loop); }

/* ---------- mouse, touch, remote ---------- */
function press(n) {
  if (n === 'c0' || n === 'c1') choose(+n[1]);
  if (n === 'level') { easy = !easy; snd('ding', 0.5); }
  if (n === 'music') musicOn = !musicOn;
  if (n === 'back' || n === 'menu') toMenu();
  if (n === 'again') choose(me);
  if (n === 'exit') { confirmExit = true; held = 0; }
  if (n === 'no') confirmExit = false;
  if (n === 'yes') { if (window.Android && Android.exit) Android.exit(); else window.close(); }
  if (n === 'punch' || n === 'kick' || n === 'head') attack(P, n);
}
function click() {
  wake();
  var v = visible();
  for (var i = 0; i < v.length; i++) if (over(BTN[v[i]])) {
    if (v[i] === 'left' || v[i] === 'right') { held = v[i] === 'left' ? -1 : 1; if (phase === 'fight') step(P, held * 0.35); return; }
    return press(v[i]);
  }
  if (view === 'fight' && !confirmExit) attack(P, 'punch');
}
function setAim(px, py) { aim.x = clamp((px - OX) / K, 0, 1280); aim.y = clamp((py - OY) / K, 0, 720); }
window.mouse = function (type, fx, fy) { setAim(fx * innerWidth, fy * innerHeight); if (type === 'down') click(); if (type === 'up') held = 0; };
var remoteHold = null;
window.key = function (k) {
  wake();
  if (view === 'fight' && !confirmExit) {          // remote drives the fighter directly
    if (k === 'left' || k === 'right') { held = 0; if (phase === 'fight' && !P.act) step(P, k === 'left' ? -0.45 : 0.45); }
    if (k === 'ok') attack(P, 'punch');
    if (k === 'down' || k === 'missile') attack(P, 'kick');
    if (k === 'up') attack(P, 'head');
    return;
  }
  var d = { left: [-80, 0], right: [80, 0], up: [0, -80], down: [0, 80] }[k];
  if (d) { aim.x = clamp(aim.x + d[0], 0, 1280); aim.y = clamp(aim.y + d[1], 0, 720); }
  if (k === 'ok') click();
};
window.back = function () { if (confirmExit) confirmExit = false; else if (view !== 'menu') toMenu(); else press('exit'); return true; };
var MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok', ' ': 'ok' };
addEventListener('keydown', function (e) { if (MAP[e.key]) { e.preventDefault(); key(MAP[e.key]); } if (e.key === 'Escape') back(); });
addEventListener('pointermove', function (e) { setAim(e.clientX, e.clientY); });
addEventListener('pointerdown', function (e) { e.preventDefault(); setAim(e.clientX, e.clientY); if (e.button === 2) { wake(); attack(P, 'kick'); } else click(); });
addEventListener('pointerup', function () { held = 0; });
addEventListener('pointercancel', function () { held = 0; });
addEventListener('contextmenu', function (e) { e.preventDefault(); });
requestAnimationFrame(loop);

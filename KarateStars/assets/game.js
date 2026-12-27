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
  whoosh: function () { if (ac) { play([], 0); note(180, ac.currentTime, 0.25, 'sawtooth', 0.06, 900); } },
  pow: function () { if (ac) { play([], 0); note(220, ac.currentTime, 0.3, 'square', 0.12, 50); note(90, ac.currentTime, 0.35, 'triangle', 0.3, 40); } },
  gong: function () { if (ac) { play([], 0); note(196, ac.currentTime, 1.4, 'triangle', 0.25); note(297, ac.currentTime, 1.0, 'sine', 0.12); } },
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

/* ---------- voices: the device's speech engine, pitched per speaker ---------- */
function voice(text, pitch, rate, queue) {
  if (window.Android && Android.speakAs) Android.speakAs(text, pitch, rate, !!queue);
  else if (window.speechSynthesis) {
    if (!queue) speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text); u.pitch = pitch; u.rate = rate; speechSynthesis.speak(u);
  }
}
function announce(t, queue) { voice(t, 0.6, 0.85, queue); }
function teacher(t, queue) { voice(t, 1.1, 0.85, queue); }

/* our own drum-and-bell tune */
var TUNE = [330,0,330,0,392,440,0,392, 330,0,294,0,330,0,0,0, 440,0,440,0,494,587,0,494, 440,0,392,0,330,0,0,0];
var musicOn = true, beat = 0;
setInterval(function () {
  if (!ac || !musicOn || paused || ac.state !== 'running') return;
  var t = ac.currentTime, i = beat % TUNE.length;
  if (TUNE[i]) note(TUNE[i], t, 0.18, 'square', 0.018);
  if (i % 4 === 0) note(120, t, 0.16, 'sine', 0.2, 45);
  if (i % 4 === 2) note(82, t, 0.12, 'triangle', 0.12);
  beat++;
}, 165);
window.pause = function (p) { paused = p; if (ac) { if (p) ac.suspend(); else ac.resume(); } };
document.addEventListener('visibilitychange', function () { pause(document.hidden); });

/* ---------- our own four champions ---------- */
var HEROES = [
  { name: 'Dino Dex', kind: 'dino', skin: '#4fc24a', dark: '#2b7d2c', belt: '#ff5d3a', pitch: 0.8, shout: 'Roaar! Dino kick!' },
  { name: 'Bunny Bo', kind: 'bunny', skin: '#f6f1ff', dark: '#8a7bb8', belt: '#ff4fa3', pitch: 1.7, shout: 'Hop, hop, hi-ya!' },
  { name: 'Leo Lion', kind: 'lion', skin: '#ffb62e', dark: '#a85a10', belt: '#2476f2', pitch: 1.0, shout: 'Lion power, hi-ya!' },
  { name: 'Robo Rio', kind: 'robot', skin: '#8fd3ff', dark: '#2a5f94', belt: '#8e44d6', pitch: 1.4, shout: 'Beep boop, super punch!' }];
var STAGES = ['#ffb36b', '#7fd4ff', '#c6a6ff', '#8fe3b0', '#ff9fc0'];

/* a fighter is about 420 pixels tall; feet at (x, y), looking towards +face */
function limb(x1, y1, x2, y2, w, color, edge) {
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineWidth = w + 10; g.strokeStyle = edge; g.stroke();
  g.lineWidth = w; g.strokeStyle = color; g.stroke();
}
function ball(x, y, rx, ry, fill, edge) { oval(x, y, rx, ry, fill); g.lineWidth = 6; g.strokeStyle = edge; g.stroke(); }
function tri(a, b, c, d, e, f, fill, edge) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = edge; g.stroke(); }
function fighter(h, x, y, face, pose, scale) {
  var bob = Math.sin(frame / 14) * 6, lean = 0;
  g.save(); g.translate(x, y); g.scale(face * (scale || 1), scale || 1);
  oval(0, 4, 130, 20, 'rgba(0,0,0,.2)');
  var kick = pose === 'kick', punch = pose === 'punch', cheer = pose === 'cheer', dizzy = pose === 'dizzy';
  if (dizzy) lean = -0.14; if (kick) lean = -0.12; g.rotate(lean);
  var hip = -130 + bob;
  if (h.kind === 'dino') { tri(-50, hip - 30, -190, hip + 90, -30, hip + 40, h.skin, h.dark); }
  /* legs */
  limb(-32, hip, -58, -24, 46, h.skin, h.dark); ball(-46, -16, 40, 20, h.dark, h.dark);
  if (kick) { limb(30, hip, 185, hip - 45, 52, h.skin, h.dark); ball(206, hip - 52, 30, 40, h.dark, h.dark); }
  else { limb(32, hip, 62, -24, 46, h.skin, h.dark); ball(74, -16, 40, 20, h.dark, h.dark); }
  /* back arm */
  if (cheer) limb(-55, hip - 100, -125, hip - 200, 38, h.skin, h.dark);
  else limb(-55, hip - 90, -100, hip - 30, 38, h.skin, h.dark);
  /* karate jacket and belt */
  box(-72, hip - 130, 144, 150, 50, '#ffffff', h.dark);
  tri(-30, hip - 126, 30, hip - 126, 0, hip - 62, h.skin, h.dark);
  box(-76, hip - 30, 152, 28, 12, h.belt, h.dark);
  limb(-8, hip - 14, -34, hip + 34, 16, h.belt, h.dark); limb(8, hip - 14, 28, hip + 36, 16, h.belt, h.dark);
  /* head */
  var hy = hip - 215;
  if (h.kind === 'bunny') { ball(-44, hy - 125, 26, 82, h.skin, h.dark); ball(40, hy - 128, 26, 82, h.skin, h.dark); oval(-44, hy - 125, 11, 56, '#ffaecb'); oval(40, hy - 128, 11, 56, '#ffaecb'); }
  if (h.kind === 'lion') { for (var m = 0; m < 12; m++) ball(Math.cos(m * 0.5236) * 100, hy + Math.sin(m * 0.5236) * 96, 40, 40, '#d9741c', h.dark); }
  if (h.kind === 'dino') { for (var k = 0; k < 3; k++) tri(-95 + k * 22, hy - 40 - k * 30, -112 + k * 40, hy - 110 - k * 16, -55 + k * 32, hy - 72 - k * 16, '#ffd21f', h.dark); }
  if (h.kind === 'robot') { limb(0, hy - 90, 0, hy - 135, 10, h.skin, h.dark); ball(0, hy - 145, 17, 17, '#ff5d73', h.dark); box(-108, hy - 92, 216, 180, 50, h.skin, h.dark); ball(-112, hy, 18, 32, h.belt, h.dark); }
  else ball(0, hy, 104, 96, h.skin, h.dark);
  if (h.kind === 'lion') { ball(-72, hy - 72, 24, 24, h.skin, h.dark); ball(72, hy - 72, 24, 24, h.skin, h.dark); }
  box(-100, hy - 66, 200, 24, 12, h.belt, h.dark); limb(-98, hy - 54, -150, hy - 30 + bob, 14, h.belt, h.dark);
  /* face */
  var blink = frame % 180 < 8;
  if (dizzy) { text('×', -24, hy - 8, 60, h.dark); text('×', 50, hy - 8, 60, h.dark); }
  else [-24, 48].forEach(function (ex) { ball(ex, hy - 8, 22, blink ? 4 : 27, '#fff', h.dark); if (!blink) { oval(ex + 6, hy - 5, 12, 15, '#1d2450'); oval(ex + 10, hy - 11, 5, 5, '#fff'); } });
  if (h.kind !== 'robot') oval(20, hy + 32, 13, 9, h.kind === 'bunny' ? '#ff6f9f' : h.dark);
  g.beginPath(); if (cheer || kick || punch) { g.arc(16, hy + 46, 28, 0, Math.PI); g.fillStyle = '#7a2038'; g.fill(); }
  else g.arc(16, hy + 40, 30, 0.35, 2.8);
  g.lineWidth = 6; g.strokeStyle = h.dark; g.stroke();
  if (h.kind === 'bunny') box(6, hy + 56, 22, 20, 5, '#fff', h.dark);
  /* front arm with big glove */
  var ax = 108, ay = hip - 60;
  if (punch) { ax = 205; ay = hip - 110; } if (cheer) { ax = 130; ay = hip - 215; } if (kick) { ax = 60; ay = hip - 10; }
  limb(55, hip - 95, ax, ay, 40, h.skin, h.dark); ball(ax + 8, ay - 4, 36, 34, h.belt, h.dark);
  if (dizzy) for (var s = 0; s < 3; s++) draw('2b50', Math.cos(frame / 10 + s * 2.1) * 120, hy - 105 + Math.sin(frame / 10 + s * 2.1) * 25, 44);
  g.restore();
}

/* ---------- state ---------- */
var view = 'hero', frame = 0, heroI = 0, lessonI = 0, level, list, round, answer, opts, sel, act = 0, partner, bits = [], wrong = 0;
function hero() { return HEROES[heroI]; }
function start(i) {
  lessonI = i; level = LEVELS[i]; view = 'fight'; round = 0; act = 0; bits = [];
  list = level.list(); partner = HEROES[(heroI + 1 + rnd(3)) % 4];
  sfx.gong(); announce('Round one! Ready? Go!'); ask(true);
}
function ask(queue) { answer = list[round]; opts = three(answer, level.total); sel = 1; teacher(level.ask(answer), queue); }
function choose() {
  if (act) return;
  if (opts[sel] === answer) { act = 1; sfx.whoosh(); voice(hero().shout, hero().pitch, 1.0); }
  else { wrong = 40; sfx.again(); teacher('Try again. ' + level.ask(answer)); }
}
function update() {
  frame++; if (wrong) wrong--;
  bits = bits.filter(function (b) { b.x += b.vx; b.y += b.vy; b.vy += 0.4; return --b.t > 0; });
  if (!act) return;
  act++;
  if (act === 45) {
    sfx.pow(); for (var i = 0; i < 20; i++) { var a = i / 20 * 6.283; bits.push({ x: 820, y: 430, vx: Math.cos(a) * 12, vy: Math.sin(a) * 10 - 3, t: 50 }); }
    announce(['Awesome!', 'Fantastic!', 'Super kick!', 'Great job!'][rnd(4)]); teacher(level.yes(answer), true);
  }
  if (act === 170) {
    act = 0; round++;
    if (round >= list.length) {
      view = 'win'; sfx.win(); announce(hero().name + ' wins the gold medal!'); voice('We did it! Thank you, friend!', hero().pitch, 0.95, true);
      if (level.name === 'ABC') { nextLetter = (list[list.length - 1] + 1) % 26; try { localStorage.setItem('letter', nextLetter); } catch (e) {} }
    } else { if (round === list.length - 1) { sfx.gong(); announce('Final round!'); ask(true); } else ask(false); }
  }
}

/* ---------- drawing ---------- */
function stage(color) {
  var s = g.createLinearGradient(0, 0, 0, 720); s.addColorStop(0, color); s.addColorStop(1, '#fff3d6');
  g.fillStyle = s; g.fillRect(0, 0, 1280, 720);
  g.save(); g.translate(640, 330); g.rotate(frame / 600); g.fillStyle = 'rgba(255,255,255,.22)';
  for (var i = 0; i < 12; i++) { g.rotate(0.5236); g.beginPath(); g.moveTo(0, 0); g.lineTo(900, -90); g.lineTo(900, 90); g.fill(); }
  g.restore();
  g.fillStyle = '#d99a5b'; g.fillRect(0, 610, 1280, 110);
  for (var x = 0; x < 1280; x += 160) box(x + 4, 620, 152, 96, 14, x % 320 ? '#e0574f' : '#3f7fe0', '#fff');
}
function pad(x, y) { box(x - 40, y - 95, 80, 190, 34, '#e8403f', '#7c1c1c'); ball(x, y, 26, 26, '#fff', '#7c1c1c'); shapeAt('star', x, y, 16, '#ffd21f'); }
function render() {
  if (view === 'hero') {
    stage('#8b6cf0');
    text('Karate Stars', 640, 70, 92, '#fff', '#43278f');
    text('Choose your champion', 640, 145, 40, '#fff', '#43278f');
    HEROES.forEach(function (h, i) {
      var x = 170 + i * 313, on = i === heroI;
      box(x - 148, on ? 180 : 192, 296, 470, 40, on ? '#fff6b0' : '#fff', on ? '#ff8a00' : '#43278f');
      fighter(h, x - (on ? 8 : 8), on ? 590 : 596, 1, on ? 'cheer' : 'stand', on ? 0.78 : 0.68);
      text(h.name, x, on ? 620 : 626, 40, '#2b2a55');
    });
    text('◀ ▶ choose     OK select     ▲ music ' + (musicOn ? 'on' : 'off'), 640, 690, 30, '#fff', '#43278f');
    return;
  }
  if (view === 'lesson') {
    stage('#ff9f5a');
    text('What shall we practise?', 640, 80, 64, '#fff', '#8a3b0c');
    LEVELS.forEach(function (l, i) {
      var x = 40 + i * 244, on = i === lessonI, y = on ? 135 : 150;
      box(x, y, 224, 210, 34, l.color, on ? '#ffd60a' : '#fff'); draw(l.icon, x + 112, y + 85, 112); text(l.name, x + 112, y + 172, 40, '#fff');
    });
    fighter(hero(), 640, 690, 1, 'punch', 0.72);
    text('◀ ▶ choose     OK fight     Back champions', 640, 700, 28, '#fff', '#8a3b0c');
    return;
  }
  stage(STAGES[lessonI]);
  var hx = 230, pose = 'stand', px = 1055, ppose = 'stand', hy = 650;
  if (act) {
    if (act < 45) { hx = 230 + act * 9; hy = 650 - Math.sin(act / 45 * Math.PI) * 110; pose = act > 30 ? 'kick' : 'punch'; }
    else if (act < 75) { hx = 640; pose = 'kick'; px = 1055 + Math.min(90, (act - 45) * 9); ppose = 'dizzy'; }
    else { hx = Math.max(230, 640 - (act - 75) * 10); pose = 'cheer'; px = 1145 - Math.min(90, Math.max(0, act - 100) * 3); ppose = act < 120 ? 'dizzy' : 'cheer'; }
  }
  fighter(partner, px, 650, -1, ppose); if (!act || act < 75) pad(px - 160, 440);
  fighter(hero(), hx, hy, 1, view === 'win' ? 'cheer' : pose);
  bits.forEach(function (b) { draw('2b50', b.x, b.y, 46); });
  if (act >= 45 && act < 90) text('POW!', 800, 320, 150, '#ffd21f', '#c0392b');
  /* name plates and medal meter */
  box(20, 16, 300, 58, 26, '#fff', hero().belt); text(hero().name, 170, 47, 32, '#2b2a55');
  box(960, 16, 300, 58, 26, '#fff', partner.belt); text(partner.name, 1110, 47, 32, '#2b2a55');
  for (var i = 0; i < list.length; i++) draw('2b50', 505 + i * 68, 45, i < round || (act >= 45 && i === round) ? 58 : 26);
  if (view === 'win') {
    box(340, 110, 600, 280, 50, '#fff', '#ffd60a'); text('You win!', 640, 190, 100, level.color);
    ball(640, 290, 46, 46, '#ffd21f', '#b07d00'); shapeAt('star', 640, 290, 26, '#fff');
    text('OK next lesson     Back menu', 640, 364, 30, '#2b2a55'); return;
  }
  box(360, 84, 560, level.sign ? 150 : 76, 30, '#fff8d6', '#2b2a55'); text(level.ask(answer), 640, 122, 46, '#2b2a55');
  if (level.sign) { g.save(); g.translate(640, 185); g.scale(0.9, 0.9); g.translate(-640, -150); level.sign(answer); g.restore(); }
  if (!act) opts.forEach(function (v, i) {
    var on = i === sel, x = 640 + (i - 1) * 165 + (on && wrong ? Math.sin(wrong) * 12 : 0), y = 320 - (on ? 8 : 0);
    box(x - 76, y - 70, 152, 140, 30, on ? '#fff3a8' : '#fff', on ? '#ff8a00' : '#2b2a55');
    g.save(); g.translate(x, y); g.scale(1.2, 1.2); level.crate(v, 0, 0); g.restore();
  });
  text('◀ ▶ choose     OK kick!', 640, 700, 30, '#fff', '#5a3517');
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
  var d = k === 'left' ? -1 : k === 'right' ? 1 : 0;
  if (view === 'hero') {
    if (d) { heroI = (heroI + d + 4) % 4; sfx.move(); voice(hero().name + '!', hero().pitch, 0.95); }
    if (k === 'up') musicOn = !musicOn;
    if (k === 'ok') { view = 'lesson'; sfx.gong(); announce(hero().name + '!'); }
  } else if (view === 'lesson') {
    if (d) { lessonI = (lessonI + d + 5) % 5; sfx.move(); teacher(LEVELS[lessonI].name); }
    if (k === 'ok') start(lessonI);
  } else if (view === 'win') { if (k === 'ok') start((lessonI + 1) % 5); }
  else if (!act) { if (d) { sel = Math.max(0, Math.min(2, sel + d)); sfx.move(); } if (k === 'ok') choose(); }
};
window.back = function () {
  if (view === 'hero') return false;
  act = 0; bits = []; view = view === 'lesson' ? 'hero' : 'lesson'; return true;
};
var MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok', ' ': 'ok' };
addEventListener('keydown', function (e) {
  if (MAP[e.key]) { e.preventDefault(); if (!e.repeat) key(MAP[e.key]); }
  if (e.key === 'Escape' || e.key === 'Backspace') back();
});
cv.addEventListener('pointerdown', function (e) {
  var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * 1280 / r.width, y = (e.clientY - r.top) * 720 / r.height;
  if (view === 'hero') { if (y > 660) musicOn = !musicOn; else if (y > 180) { heroI = Math.max(0, Math.min(3, Math.floor((x - 14) / 313))); key('ok'); } }
  else if (view === 'lesson') { var i = Math.floor((x - 40) / 244); if (y > 135 && y < 360 && i >= 0 && i < 5) start(i); }
  else if (view === 'win') key('ok');
  else { var n = Math.round((x - 640) / 165) + 1; if (y > 240 && y < 400 && n >= 0 && n < 3 && !act) { sel = n; choose(); } }
});
requestAnimationFrame(loop);

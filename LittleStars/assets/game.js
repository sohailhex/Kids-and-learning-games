'use strict';
var S = document.getElementById('screen');
function fit() {
  var k = Math.min(innerWidth / 1280, innerHeight / 720);
  document.getElementById('stage').style.transform =
    'translate(' + (innerWidth - 1280 * k) / 2 + 'px,' + (innerHeight - 720 * k) / 2 + 'px) scale(' + k + ')';
}
addEventListener('resize', fit); fit();

/* ---------- sound ---------- */
function say(text) {
  if (window.Android) Android.speak(text);
  else if (window.speechSynthesis) {
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }
}
var AC = window.AudioContext || window.webkitAudioContext, ac = AC ? new AC() : null;
function tone(freqs, type, len) {
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume();
  freqs.forEach(function (f, i) {
    var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * len;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + len * 1.6);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + len * 1.7);
  });
}
var sfx = {
  move: function () { tone([520], 'sine', 0.05); },
  good: function () { tone([523, 659, 784, 1047], 'triangle', 0.09); },
  again: function () { tone([300, 240], 'sine', 0.14); },
  pop: function () { tone([900, 300], 'square', 0.04); }
};

/* ---------- data ---------- */
var LETTERS = [['A','Apple','1f34e'],['B','Ball','26bd'],['C','Cat','1f431'],['D','Dog','1f436'],['E','Elephant','1f418'],
  ['F','Fish','1f41f'],['G','Grapes','1f347'],['H','House','1f3e0'],['I','Ice cream','1f368'],['J','Juice','1f9c3'],
  ['K','Kite','1fa81'],['L','Lion','1f981'],['M','Monkey','1f435'],['N','Nest','1faba'],['O','Orange','1f34a'],
  ['P','Penguin','1f427'],['Q','Queen','1f478'],['R','Rabbit','1f430'],['S','Sun','2600'],['T','Tiger','1f42f'],
  ['U','Umbrella','2602'],['V','Violin','1f3bb'],['W','Watermelon','1f349'],['X','X-ray','1fa7b'],['Y','Yo-yo','1fa80'],['Z','Zebra','1f993']];
var NUMBERS = [['One','Apple','1f34e'],['Two','Stars','2b50'],['Three','Balloons','1f388'],['Four','Fish','1f41f'],['Five','Cars','1f697'],
  ['Six','Butterflies','1f98b'],['Seven','Flowers','1f338'],['Eight','Ducks','1f986'],['Nine','Strawberries','1f353'],['Ten','Balls','26bd']];
var COLORS = [['Red','#f23b3b'],['Blue','#2476f2'],['Green','#27b34a'],['Yellow','#ffd21f'],['Orange','#ff8a1f'],
  ['Purple','#8e44d6'],['Pink','#ff6fb1'],['Brown','#8d5a32'],['Black','#222222'],['White','#ffffff']];
var SHAPES = [
  ['Circle', '<circle cx="50" cy="50" r="44"/>'],
  ['Square', '<rect x="8" y="8" width="84" height="84"/>'],
  ['Triangle', '<polygon points="50,6 95,90 5,90"/>'],
  ['Rectangle', '<rect x="3" y="24" width="94" height="52"/>'],
  ['Star', '<polygon points="50,4 62,37 97,38 69,59 79,93 50,73 21,93 31,59 3,38 38,37"/>'],
  ['Heart', '<path d="M50 92C15 66 3 48 6 31C10 8 39 6 50 27C61 6 90 8 94 31C97 48 85 66 50 92Z"/>'],
  ['Oval', '<ellipse cx="50" cy="50" rx="47" ry="31"/>'],
  ['Diamond', '<polygon points="50,3 90,50 50,97 10,50"/>']];
var ANIMALS = [['Cow','1f42e','Moo, moo'],['Dog','1f436','Woof, woof'],['Cat','1f431','Meow, meow'],['Lion','1f981','Roar'],
  ['Duck','1f986','Quack, quack'],['Sheep','1f411','Baa, baa'],['Pig','1f437','Oink, oink'],['Frog','1f438','Ribbit, ribbit'],
  ['Horse','1f434','Neigh'],['Rooster','1f413','Cock a doodle doo'],['Monkey','1f435','Ooh ooh, ah ah'],['Elephant','1f418','Toot, toot']];

function img(code, w, extra) { return '<img src="img/' + code + '.svg" style="width:' + w + 'px;height:' + w + 'px;' + (extra || '') + '">'; }
function shape(i, fill) { return '<svg viewBox="0 0 100 100" fill="' + fill + '" stroke="#2b2a55" stroke-width="2.5" stroke-linejoin="round">' + SHAPES[i][1] + '</svg>'; }
function blob(hex) { return '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="' + hex + '" stroke="#2b2a55" stroke-width="2.5"/><ellipse cx="34" cy="30" rx="12" ry="8" fill="#fff" opacity=".55"/></svg>'; }

var TOPICS = {
  abc: { title: 'ABC Letters', color: '#ff5d73', icon: '1f524', n: LETTERS.length,
    card: function (i) { var d = LETTERS[i]; return '<div class="abs big" style="left:20px;top:70px;width:380px;color:#ff5d73">' + d[0] + d[0].toLowerCase() + '</div><div class="abs" style="left:430px;top:45px;width:320px">' + img(d[2], 250) + '<div class="word">' + d[1] + '</div></div>'; },
    speak: function (i) { var d = LETTERS[i]; return d[0] + '. ' + d[0] + ' is for ' + d[1]; },
    choice: function (i) { return '<div class="letter" style="color:#ff5d73">' + LETTERS[i][0] + '</div>'; },
    question: function (i) { return 'Find the letter ' + LETTERS[i][0]; } },
  num: { title: 'Numbers', color: '#ff9f1c', icon: '1f522', n: NUMBERS.length,
    card: function (i) {
      var d = NUMBERS[i], h = '<div class="abs big" style="left:10px;top:40px;width:270px;color:#ff8a00">' + (i + 1) + '</div><div class="abs word" style="left:10px;top:310px;width:270px">' + d[0] + '</div>';
      var per = i < 5 ? Math.min(i + 1, 3) : Math.ceil((i + 1) / 2), size = per > 4 ? 82 : 110, rows = Math.ceil((i + 1) / per);
      for (var k = 0; k <= i; k++) {
        var x = 290 + (470 - per * size) / 2 + (k % per) * size, y = (414 - rows * size) / 2 + Math.floor(k / per) * size;
        h += '<div class="abs pop" style="left:' + x + 'px;top:' + y + 'px;animation-delay:' + k * 0.12 + 's;animation-fill-mode:backwards">' + img(d[2], size - 10) + '</div>';
      }
      return h;
    },
    speak: function (i) { var c = []; for (var k = 0; k <= i; k++) c.push(NUMBERS[k][0]); var d = NUMBERS[i]; return c.join(', ') + '. ' + d[0] + ' ' + (i ? d[1] : d[1]) + '!'; },
    choice: function (i) { return '<div class="letter" style="color:#ff8a00">' + (i + 1) + '</div>'; },
    question: function (i) { return 'Find the number ' + (i + 1); } },
  color: { title: 'Colours', color: '#8e5cf7', icon: '1f3a8', n: COLORS.length,
    card: function (i) { var c = COLORS[i]; return '<div class="abs" style="left:0;top:20px;width:784px"><div style="width:290px;height:290px;margin:0 auto">' + blob(c[1]) + '</div><div class="word">' + c[0] + '</div></div>'; },
    speak: function (i) { return 'This is ' + COLORS[i][0]; },
    choice: function (i) { return blob(COLORS[i][1]); },
    question: function (i) { return 'Find the colour ' + COLORS[i][0]; } },
  shape: { title: 'Shapes', color: '#12b886', icon: '1f537', n: SHAPES.length,
    card: function (i) { return '<div class="abs" style="left:0;top:20px;width:784px"><div style="width:290px;height:290px;margin:0 auto">' + shape(i, COLORS[i % 7][1]) + '</div><div class="word">' + SHAPES[i][0] + '</div></div>'; },
    speak: function (i) { return 'This is a ' + SHAPES[i][0]; },
    choice: function (i) { return shape(i, '#35b8ff'); },
    question: function (i) { return 'Find the ' + SHAPES[i][0]; } },
  animal: { title: 'Animals', color: '#2f9bff', icon: '1f43e', n: ANIMALS.length,
    card: function (i) { var a = ANIMALS[i]; return '<div class="abs" style="left:0;top:20px;width:784px">' + img(a[1], 270) + '<div class="word">' + a[0] + '</div><div style="font-size:36px;color:#2f9bff">' + a[2] + '!</div></div>'; },
    speak: function (i) { var a = ANIMALS[i]; return 'The ' + a[0] + ' says, ' + a[2] + '!'; },
    choice: function (i) { return '<img src="img/' + ANIMALS[i][1] + '.svg">'; },
    question: function (i) { return 'Find the ' + ANIMALS[i][0]; } }
};
var MENU = ['abc', 'num', 'color', 'shape', 'animal', 'balloon'];

/* ---------- state ---------- */
var view = 'home', home = 0, topic, mode, idx = 0, focus, quiz, locked = false, timers = [], stars = 0;
try { stars = +localStorage.getItem('stars') || 0; } catch (e) {}
function later(f, ms) { timers.push(setTimeout(f, ms)); }
function clearTimers() { timers.forEach(clearTimeout); timers = []; locked = false; }
function rnd(n) { return Math.floor(Math.random() * n); }

function starBox() { return '<div class="stars" id="stars">' + img('2b50', 34) + '<span>' + stars + '</span></div>'; }
function addStar() {
  stars++;
  try { localStorage.setItem('stars', stars); } catch (e) {}
  var el = document.querySelector('#stars span'); if (el) el.textContent = stars;
}
function party(x, y) {
  for (var i = 0; i < 16; i++) {
    var p = document.createElement('img');
    p.src = 'img/' + (i % 3 ? '2b50' : '1f389') + '.svg'; p.className = 'fly';
    p.style.left = x + 'px'; p.style.top = y + 'px';
    var a = i / 16 * Math.PI * 2;
    p.style.setProperty('--x', Math.cos(a) * 280 + 'px'); p.style.setProperty('--y', Math.sin(a) * 250 + 'px');
    S.appendChild(p);
    (function (n) { setTimeout(function () { n.remove(); }, 1400); })(p);
  }
}

/* ---------- home ---------- */
function showHome(quiet) {
  clearTimers(); view = 'home';
  var h = '<div class="abs title">Little Stars Learning</div>' + starBox();
  MENU.forEach(function (k, i) {
    var t = TOPICS[k] || { title: 'Balloon Pop', color: '#f43fa0', icon: '1f388' };
    h += '<div class="abs f tile' + (i === home ? ' on' : '') + '" data-i="' + i + '" style="left:' + (85 + (i % 3) * 380) + 'px;top:' + (120 + Math.floor(i / 3) * 280) + 'px;background-color:' + t.color + '">' + img(t.icon, 140) + t.title + '</div>';
  });
  S.innerHTML = h + '<div class="abs hint" style="font-size:18px;top:690px">Pictures: Twemoji by Twitter and contributors, CC BY 4.0</div>';
  if (!quiet) say(TOPICS[MENU[home]] ? TOPICS[MENU[home]].title : 'Balloon Pop');
}
function open(i) {
  home = i;
  if (MENU[i] === 'balloon') return startBalloons();
  topic = TOPICS[MENU[i]]; idx = 0; showLearn();
}

/* ---------- learn and quiz ---------- */
function tabs() {
  return '<div class="abs title">' + topic.title + '</div>' + starBox() +
    ['Learn', 'Play'].map(function (n, i) {
      var key = i ? 'quiz' : 'learn';
      return '<div class="abs f tab' + (mode === key ? ' sel' : '') + (focus === 'tab' + i ? ' on' : '') + '" data-tab="' + i + '" style="left:' + (390 + i * 270) + 'px">' + n + '</div>';
    }).join('');
}
function hint(t) { return '<div class="abs hint">' + t + '</div>'; }
function showLearn(quiet) {
  clearTimers(); view = 'topic'; mode = 'learn'; if (quiet !== 'tabs') focus = 'card';
  S.innerHTML = tabs() +
    '<div class="abs f card pop' + (focus === 'card' ? ' on' : '') + '" data-card="1">' + topic.card(idx) + '</div>' +
    '<div class="abs arrow" data-step="-1" style="left:70px">&#8249;</div><div class="abs arrow" data-step="1" style="left:1100px">&#8250;</div>' +
    hint('&#9664; &#9654; next picture &nbsp;&#8226;&nbsp; OK hear it again &nbsp;&#8226;&nbsp; &#9650; Learn or Play');
  if (!quiet) say(topic.speak(idx));
}
function newQuiz() {
  clearTimers(); view = 'topic'; mode = 'quiz';
  var answer; do { answer = rnd(topic.n); } while (quiz && quiz.topic === topic && quiz.answer === answer);
  var opts = [answer];
  while (opts.length < 3) { var r = rnd(topic.n); if (opts.indexOf(r) < 0) opts.push(r); }
  opts.sort(function () { return Math.random() - 0.5; });
  quiz = { topic: topic, answer: answer, opts: opts, sel: 1 };
  focus = 'choice'; drawQuiz(); say(topic.question(answer));
}
function drawQuiz() {
  S.innerHTML = tabs() + '<div class="abs ask">' + topic.question(quiz.answer) + '</div>' +
    quiz.opts.map(function (o, i) {
      return '<div class="abs f choice' + (focus === 'choice' && quiz.sel === i ? ' on' : '') + '" data-c="' + i + '" style="left:' + (95 + i * 380) + 'px">' + topic.choice(o) + '</div>';
    }).join('') + hint('&#9664; &#9654; choose &nbsp;&#8226;&nbsp; OK answer &nbsp;&#8226;&nbsp; &#9650; Learn or Play');
}
function answer() {
  if (locked) return;
  var el = S.querySelector('[data-c="' + quiz.sel + '"]');
  if (quiz.opts[quiz.sel] === quiz.answer) {
    locked = true; sfx.good(); addStar(); party(230 + quiz.sel * 380, 440);
    say(['Well done!', 'Great job!', 'Super star!', 'You did it!'][rnd(4)]);
    later(newQuiz, 2200);
  } else {
    sfx.again(); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
    say('Try again. ' + topic.question(quiz.answer));
  }
}

/* ---------- balloon pop ---------- */
var balloons = [], bsel = 2, raf = 0;
var BX = [70, 310, 550, 790, 1030];
function balloonValue() {
  var r = rnd(2);
  if (r) { var n = rnd(10); return [String(n + 1), NUMBERS[n][0]]; }
  var l = rnd(26); return [LETTERS[l][0], LETTERS[l][0]];
}
function fillBalloon(b, y) {
  var v = balloonValue(), c = COLORS[rnd(7)];
  b.y = y; b.speed = 0.5 + Math.random() * 0.5; b.word = v[1]; b.gone = false;
  b.el.textContent = v[0]; b.el.style.background = c[1]; b.el.style.display = 'block';
}
function startBalloons() {
  clearTimers(); view = 'balloon'; bsel = 2;
  S.innerHTML = '<div class="abs title">Balloon Pop</div>' + starBox() + hint('&#9664; &#9654; choose a balloon &nbsp;&#8226;&nbsp; OK pop it');
  balloons = BX.map(function (x, i) {
    var el = document.createElement('div');
    el.className = 'balloon' + (i === bsel ? ' on' : ''); el.style.left = x + 'px'; el.setAttribute('data-b', i);
    S.appendChild(el);
    var b = { el: el }; fillBalloon(b, 180 + rnd(250)); el.style.top = b.y + 'px'; return b;
  });
  say('Pop the balloons!');
  cancelAnimationFrame(raf); raf = requestAnimationFrame(float);
}
function float() {
  if (view !== 'balloon') return;
  balloons.forEach(function (b) {
    b.y -= b.speed; if (b.y < -220) fillBalloon(b, 720);
    b.el.style.top = b.y + 'px';
  });
  raf = requestAnimationFrame(float);
}
function popBalloon() {
  var b = balloons[bsel];
  if (b.gone || b.y > 640) return;
  b.gone = true; b.el.style.display = 'none';
  sfx.pop(); addStar(); party(BX[bsel] + 70, Math.max(b.y, 40) + 80); say(b.word);
  later(function () { fillBalloon(b, 720); }, 700);
}

/* ---------- remote control ---------- */
function step(d) { idx = (idx + d + topic.n) % topic.n; sfx.move(); showLearn(); }
window.key = function (k) {
  if (view === 'home') {
    var h = home;
    if (k === 'left' && h % 3) h--;
    if (k === 'right' && h % 3 < 2) h++;
    if (k === 'up' && h > 2) h -= 3;
    if (k === 'down' && h < 3) h += 3;
    if (k === 'ok') return open(home);
    if (h !== home) { home = h; sfx.move(); showHome(); }
  } else if (view === 'balloon') {
    if (k === 'left' || k === 'right') {
      balloons[bsel].el.classList.remove('on');
      bsel = (bsel + (k === 'left' ? 4 : 1)) % 5;
      balloons[bsel].el.classList.add('on'); sfx.move();
    }
    if (k === 'ok') popBalloon();
  } else {
    if (focus.indexOf('tab') === 0) {
      var t = +focus[3];
      if (k === 'left' || k === 'right') { focus = 'tab' + (k === 'left' ? 0 : 1); sfx.move(); redraw(); }
      if (k === 'down') { focus = mode === 'quiz' ? 'choice' : 'card'; redraw(); }
      if (k === 'ok') { if (t) newQuiz(); else showLearn(); }
    } else if (k === 'up') {
      if (locked) return;
      focus = 'tab' + (mode === 'quiz' ? 1 : 0); sfx.move(); redraw();
    } else if (mode === 'learn') {
      if (k === 'left') step(-1);
      if (k === 'right') step(1);
      if (k === 'ok') say(topic.speak(idx));
    } else if (!locked) {
      if (k === 'left' && quiz.sel > 0) { quiz.sel--; sfx.move(); drawQuiz(); }
      if (k === 'right' && quiz.sel < 2) { quiz.sel++; sfx.move(); drawQuiz(); }
      if (k === 'ok') answer();
    }
  }
};
function redraw() { if (mode === 'quiz') drawQuiz(); else showLearn('tabs'); }
/* returns false when the app should close */
window.back = function () {
  if (view === 'home') return false;
  showHome(true); return true;
};

/* keyboard and touch, for phones, tablets and testing */
var MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok', ' ': 'ok' };
addEventListener('keydown', function (e) {
  if (MAP[e.key]) { e.preventDefault(); key(MAP[e.key]); }
  if (e.key === 'Escape' || e.key === 'Backspace') back();
});
addEventListener('click', function (e) {
  var el = e.target.closest('[data-i],[data-tab],[data-card],[data-step],[data-c],[data-b]');
  if (!el) return;
  var d = el.dataset;
  if (d.i) open(+d.i);
  else if (d.tab) { if (+d.tab) newQuiz(); else showLearn(); }
  else if (d.step) step(+d.step);
  else if (d.card) say(topic.speak(idx));
  else if (d.c) { if (!locked) { quiz.sel = +d.c; drawQuiz(); answer(); } }
  else if (d.b) { balloons[bsel].el.classList.remove('on'); bsel = +d.b; balloons[bsel].el.classList.add('on'); popBalloon(); }
});
showHome(true);
later(function () { say('Hello! Let us learn and play!'); }, 1200);

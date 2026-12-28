'use strict';
/* Exit button on the menu screen, with a "are you sure?" question.
   Works by touch and with the TV remote (Down to reach Exit, or Back on the menu). */
(function () {
  var MENUS = { home: 1, title: 1, hero: 1, menu: 1 };
  var gameKey = window.key, gameBack = window.back, focus = false, asking = false, yes = false;
  var side = document.getElementById('bg') ? 'left' : 'right';   // Little Stars keeps its stars top right
  var css = document.createElement('style');
  css.textContent =
    '#xl{position:absolute;left:0;top:0;width:1280px;height:720px;transform-origin:0 0;pointer-events:none;z-index:50;font-family:F,sans-serif;font-weight:700}' +
    '#xl button{pointer-events:auto;font:inherit;color:#fff;border:6px solid #fff;border-radius:40px;cursor:pointer;outline:0;box-shadow:0 6px 0 rgba(0,0,0,.3)}' +
    '#xl #xb{position:absolute;top:14px;' + side + ':22px;width:150px;height:64px;background:#e53935;font-size:30px}' +
    '#xd{position:absolute;left:0;top:0;width:1280px;height:720px;background:rgba(15,18,50,.75);pointer-events:auto;display:none}' +
    '#xc{position:absolute;left:260px;top:170px;width:760px;height:380px;border-radius:50px;background:#fff;text-align:center;color:#2b2a55}' +
    '#xc h2{margin:0;padding-top:70px;font-size:54px}' +
    '#xl #xn,#xl #xy{position:absolute;top:210px;width:300px;height:110px;font-size:36px}' +
    '#xn{left:55px;background:#27a34a}#xy{right:55px;background:#e53935}' +
    '#xl button.on{border-color:#ffd60a;box-shadow:0 0 0 8px #ff8a00;transform:scale(1.08)}';
  document.head.appendChild(css);
  var layer = document.createElement('div'); layer.id = 'xl';
  layer.innerHTML = '<button id="xb">&#10005; Exit</button><div id="xd"><div id="xc"><h2>Do you want to exit?</h2>' +
    '<button id="xn">No, play more</button><button id="xy">Yes, exit</button></div></div>';
  document.body.appendChild(layer);
  var btn = document.getElementById('xb'), dlg = document.getElementById('xd'), no = document.getElementById('xn'), ok = document.getElementById('xy');

  function place() {
    var k = Math.min(innerWidth / 1280, innerHeight / 720);
    layer.style.transform = 'translate(' + (innerWidth - 1280 * k) / 2 + 'px,' + (innerHeight - 720 * k) / 2 + 'px) scale(' + k + ')';
  }
  addEventListener('resize', place); place();
  function onMenu() { return !!MENUS[window.view]; }
  function speak(t) { if (window.Android) Android.speak(t); }
  function paint() {
    btn.style.display = onMenu() ? 'block' : 'none';
    if (!onMenu()) focus = false;
    btn.className = focus ? 'on' : '';
    dlg.style.display = asking ? 'block' : 'none';
    no.className = yes ? '' : 'on'; ok.className = yes ? 'on' : '';
  }
  function ask() { asking = true; yes = false; focus = false; speak('Do you want to exit?'); paint(); }
  function stay() { asking = false; paint(); }
  function leave() {
    if (window.Android && Android.exit) Android.exit(); else window.close();
  }
  window.key = function (k) {
    if (asking) {
      if (k === 'left') yes = false;
      if (k === 'right') yes = true;
      if (k === 'ok') { if (yes) leave(); else stay(); }
      return paint();
    }
    if (focus) {
      if (k === 'ok') return ask();
      if (k === 'up') focus = false;
      return paint();
    }
    // Little Stars has two rows of tiles, so Down leaves only from the bottom row
    if (k === 'down' && onMenu() && !(window.view === 'home' && window.home < 3)) { focus = true; speak('Exit'); return paint(); }
    gameKey(k); paint();
  };
  window.back = function () {
    if (asking) stay();
    else if (onMenu()) ask();
    else { gameBack(); paint(); }
    return true;
  };
  btn.addEventListener('click', function (e) { e.stopPropagation(); ask(); });
  no.addEventListener('click', function (e) { e.stopPropagation(); stay(); });
  ok.addEventListener('click', function (e) { e.stopPropagation(); leave(); });
  dlg.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
  setInterval(paint, 150);   // follow screen changes made by touch
  paint();
})();

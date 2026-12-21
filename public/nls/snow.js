(function () {
  var now = new Date();
  var m = now.getMonth(); // 11 = December
  var d = now.getDate();
  if (!(m === 11 && d >= 15 && d <= 26)) return;

  var canvas = document.getElementById('zizo-snow-canvas');
  var btn = document.getElementById('zizo-snow-toggle');
  if (!canvas || !btn) return;

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEY = 'zizolab_snow_enabled';
  var saved = localStorage.getItem(KEY);
  var userEnabled = saved === null ? !reduceMotion : saved === '1';

  var ctx = canvas.getContext('2d');
  var rafId = null;
  var flakes = [];
  var W = 0;
  var H = 0;

  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  // Only show gentle snowfall on Login screen or Dashboard (Overview) tab — auto-hide in Practice/Exam/etc.
  function isAllowedView() {
    var auth = document.getElementById('authScreen');
    if (auth && !auth.classList.contains('hidden')) return true;
    var appMain = document.getElementById('appMain');
    var dashTab = document.getElementById('tab-dashboard');
    if (appMain && !appMain.classList.contains('hidden') && dashTab && !dashTab.classList.contains('hidden')) {
      return true;
    }
    return false;
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = W < 640 ? 18 : 30;
    if (flakes.length !== count) {
      flakes = [];
      for (var i = 0; i < count; i++) {
        var isCrystal = i % 4 === 0;
        flakes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: isCrystal ? 4 + Math.random() * 3.2 : 1.8 + Math.random() * 2.1,
          vy: 0.38 + Math.random() * 0.65,
          vx: (Math.random() - 0.5) * 0.3,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.014,
          alpha: 0.38 + Math.random() * 0.28,
          crystal: isCrystal,
        });
      }
    }
  }

  function drawCrystal(x, y, r, rot, alpha, dark) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, r * 0.15);
    ctx.strokeStyle = dark
      ? 'rgba(224, 242, 254, ' + (alpha * 0.78).toFixed(2) + ')'
      : 'rgba(59, 130, 246, ' + (alpha * 0.52).toFixed(2) + ')';
    for (var k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.58);
      ctx.lineTo(-r * 0.26, -r * 0.78);
      ctx.moveTo(0, -r * 0.58);
      ctx.lineTo(r * 0.26, -r * 0.78);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, ' + alpha.toFixed(2) + ')';
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var dark = isDark();
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.phase += 0.012;
      f.x += f.vx + Math.sin(f.phase) * 0.3;
      f.y += f.vy;
      f.rot += f.vrot;
      if (f.y > H + 12) {
        f.y = -12;
        f.x = Math.random() * W;
      }
      if (f.x > W + 12) f.x = -12;
      if (f.x < -12) f.x = W + 12;

      if (f.crystal) {
        drawCrystal(f.x, f.y, f.r, f.rot, f.alpha, dark);
      } else {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r + 1, 0, Math.PI * 2);
        ctx.fillStyle = dark
          ? 'rgba(147, 197, 253, ' + (f.alpha * 0.3).toFixed(2) + ')'
          : 'rgba(59, 130, 246, ' + (f.alpha * 0.35).toFixed(2) + ')';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 0.76, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, ' + f.alpha.toFixed(2) + ')';
        ctx.fill();
      }
    }
    rafId = requestAnimationFrame(draw);
  }

  function updateState() {
    var allowed = isAllowedView();
    btn.classList.toggle('hidden', !allowed);
    var active = allowed && userEnabled;

    if (active) {
      document.body.classList.add('winter-snow');
      canvas.style.display = 'block';
      btn.classList.remove('off');
      resize();
      if (!rafId) rafId = requestAnimationFrame(draw);
    } else {
      document.body.classList.remove('winter-snow');
      canvas.style.display = 'none';
      btn.classList.toggle('off', !userEnabled);
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  }

  btn.addEventListener('click', function () {
    userEnabled = !userEnabled;
    localStorage.setItem(KEY, userEnabled ? '1' : '0');
    updateState();
  });

  window.addEventListener('resize', function () {
    if (isAllowedView() && userEnabled) resize();
  });

  // Watch view/tab visibility changes to auto-pause snow during Practice/Exam
  var obs = new MutationObserver(updateState);
  ['authScreen', 'appMain', 'tab-dashboard'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) obs.observe(el, { attributes: true, attributeFilter: ['class'] });
  });

  updateState();
})();

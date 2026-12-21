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
  var enabled = saved === null ? !reduceMotion : saved === '1';

  btn.classList.remove('hidden');

  var ctx = canvas.getContext('2d');
  var rafId = null;
  var flakes = [];
  var W = 0;
  var H = 0;

  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = W < 640 ? 28 : 48;
    if (flakes.length !== count) {
      flakes = [];
      for (var i = 0; i < count; i++) {
        var isCrystal = i % 3 === 0;
        flakes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: isCrystal ? 4.8 + Math.random() * 4.2 : 2.1 + Math.random() * 2.6,
          vy: 0.5 + Math.random() * 0.95,
          vx: (Math.random() - 0.5) * 0.4,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.018,
          alpha: 0.62 + Math.random() * 0.3,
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
    ctx.lineWidth = Math.max(1.1, r * 0.16);
    ctx.strokeStyle = dark
      ? 'rgba(224, 242, 254, ' + (alpha * 0.85).toFixed(2) + ')'
      : 'rgba(59, 130, 246, ' + (alpha * 0.6).toFixed(2) + ')';
    for (var k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.58);
      ctx.lineTo(-r * 0.28, -r * 0.8);
      ctx.moveTo(0, -r * 0.58);
      ctx.lineTo(r * 0.28, -r * 0.8);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, ' + alpha.toFixed(2) + ')';
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var dark = isDark();
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.phase += 0.015;
      f.x += f.vx + Math.sin(f.phase) * 0.38;
      f.y += f.vy;
      f.rot += f.vrot;
      if (f.y > H + 14) {
        f.y = -14;
        f.x = Math.random() * W;
      }
      if (f.x > W + 14) f.x = -14;
      if (f.x < -14) f.x = W + 14;

      if (f.crystal) {
        drawCrystal(f.x, f.y, f.r, f.rot, f.alpha, dark);
      } else {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r + 1.1, 0, Math.PI * 2);
        ctx.fillStyle = dark
          ? 'rgba(147, 197, 253, ' + (f.alpha * 0.35).toFixed(2) + ')'
          : 'rgba(59, 130, 246, ' + (f.alpha * 0.4).toFixed(2) + ')';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 0.78, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, ' + f.alpha.toFixed(2) + ')';
        ctx.fill();
      }
    }
    rafId = requestAnimationFrame(draw);
  }

  function updateState() {
    if (enabled) {
      document.body.classList.add('winter-snow');
      canvas.style.display = 'block';
      btn.classList.remove('off');
      resize();
      if (!rafId) rafId = requestAnimationFrame(draw);
    } else {
      document.body.classList.remove('winter-snow');
      canvas.style.display = 'none';
      btn.classList.add('off');
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  }

  btn.addEventListener('click', function () {
    enabled = !enabled;
    localStorage.setItem(KEY, enabled ? '1' : '0');
    updateState();
  });

  window.addEventListener('resize', function () {
    if (enabled) resize();
  });

  updateState();
})();

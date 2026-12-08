/* bg3d.js — 宇数智行 v4 · 3D 鎏金粒子网络背景
   伪 3D：透视投影 + 深度层次 + 鼠标/滚动视差；无外部依赖。
   降级：prefers-reduced-motion 只画静帧；标签页隐藏时暂停；窄屏自动减粒子。 */
(function () {
  if (window.__ysBg3d) return;
  window.__ysBg3d = true;

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'bg3d';
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');

  var W = 0, H = 0, DPR = 1;
  var P = [];                      // 粒子（单位立方体内）
  var rotY = 0.55, rotYt = 0.55;   // 目标角由鼠标驱动
  var rotX = -0.12, rotXt = -0.12;
  var mx = 0, my = 0;              // 鼠标归一化
  var running = true;
  var FOV = 2.1, SPREAD = 1.5;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.width = Math.floor(window.innerWidth * DPR);
    H = canvas.height = Math.floor(window.innerHeight * DPR);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    build();
    if (reduced) frame(true);
  }

  function build() {
    var area = window.innerWidth * window.innerHeight;
    var n = Math.max(130, Math.min(300, Math.round(area / 6800)));
    P = [];
    for (var i = 0; i < n; i++) {
      P.push({
        x: (Math.random() * 2 - 1) * SPREAD,
        y: (Math.random() * 2 - 1) * SPREAD * 0.72,
        z: (Math.random() * 2 - 1) * SPREAD,
        s: 0.45 + Math.random() * 0.55,          // 亮度系数
        w: Math.random() * Math.PI * 2,          // 漂浮相位
        g: Math.random() < 0.6                   // 金色 / 银白
      });
    }
  }

  var rotSpeed = 0.0016;
  function frame(staticFrame) {
    var cx = W / 2;
    var cy = H * 0.44 + window.scrollY * 0.05 * DPR;   // 滚动视差：网络缓慢下沉
    var S = Math.min(W, H) * 0.66;

    if (!staticFrame) {
      rotY += (rotYt - rotY) * 0.045 + rotSpeed;
      rotX += (rotXt - rotX) * 0.045;
    }

    var cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    var cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    var t = staticFrame ? 0 : Date.now() / 1000;

    var i, p, x, y, z, x1, z1, y1, z2, k;
    var pts = [];
    for (i = 0; i < P.length; i++) {
      p = P[i];
      x = p.x; y = p.y + Math.sin(p.w + t * 0.5) * 0.045; z = p.z;
      x1 = x * cosY + z * sinY;
      z1 = -x * sinY + z * cosY;
      y1 = y * cosX - z1 * sinX;
      z2 = y * sinX + z1 * cosX;
      k = FOV / (FOV + z2);
      if (k <= 0.12) continue;                    // 视锥背面剔除
      pts.push({
        sx: cx + x1 * k * S + mx * 46 * DPR * k,
        sy: cy + y1 * k * S + my * 30 * DPR * k,
        k: k, p: p
      });
    }

    ctx.clearRect(0, 0, W, H);

    // 连线（近金远银，透明度随深度衰减）
    var ld = 105 * DPR, ld2 = ld * ld;
    var j, a, b, dx, dy, d2, al;
    ctx.lineWidth = Math.max(0.6, 0.75 * DPR);
    for (i = 0; i < pts.length; i++) {
      a = pts[i];
      for (j = i + 1; j < pts.length; j++) {
        b = pts[j];
        dx = a.sx - b.sx; if (dx > ld || dx < -ld) continue;
        dy = a.sy - b.sy; if (dy > ld || dy < -ld) continue;
        d2 = dx * dx + dy * dy; if (d2 > ld2) continue;
        al = (1 - Math.sqrt(d2) / ld) * 0.30 * Math.min(a.k, b.k);
        var golden = a.p.g && b.p.g;
        ctx.strokeStyle = golden
          ? 'rgba(196,150,96,' + al.toFixed(3) + ')'
          : 'rgba(145,148,161,' + (al * 0.55).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
    }

    // 粒子（外晕 + 内核）
    for (i = 0; i < pts.length; i++) {
      var q = pts[i];
      var size = Math.max(0.55, 1.45 * q.k) * DPR;
      al = Math.min(1, 0.8 * q.k) * q.p.s;
      ctx.fillStyle = q.p.g
        ? 'rgba(204,145,102,' + (al * 0.20).toFixed(3) + ')'
        : 'rgba(226,227,233,' + (al * 0.15).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(q.sx, q.sy, size * 3.2, 0, 6.2832); ctx.fill();
      ctx.fillStyle = q.p.g
        ? 'rgba(255,216,170,' + al.toFixed(3) + ')'
        : 'rgba(255,255,255,' + (al * 0.9).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(q.sx, q.sy, size, 0, 6.2832); ctx.fill();
    }

    // 滚动越深，背景越收敛，保证正文可读性
    var fade = Math.max(0.32, 1 - window.scrollY / (window.innerHeight * 1.35) * 0.68);
    canvas.style.opacity = reduced ? 0.55 : fade.toFixed(3);
  }

  function loop() {
    if (!running) return;
    frame(false);
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', function (e) {
    mx = (e.clientX / window.innerWidth - 0.5) * 2;
    my = (e.clientY / window.innerHeight - 0.5) * 2;
    rotYt = 0.55 + mx * 0.24;
    rotXt = -0.12 + my * 0.18;
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    var wasRunning = running;
    running = !document.hidden;
    if (running && !wasRunning) loop();
  });

  resize();
  if (reduced) { frame(true); } else { loop(); }
})();

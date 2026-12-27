/* VOID-CULT-RAIN v5 realistic-canvas-rain
   Layered canvas rain: 3 depth layers (far misty drizzle -> near fast streaks),
   gusting wind slant, ground splashes/ripples, drifting mist, wet-glass droplets.
   Mobile-safe: DPR capped, drop count by width, pauses when tab hidden. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var c = document.createElement('canvas');
  c.id = 'realistic-rain'; c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none';
  document.body.appendChild(c);
  var x = c.getContext('2d'), W, H, DPR, drops = [], splashes = [], glass = [], mist = [], t = 0, run = true;

  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    c.width = W * DPR; c.height = H * DPR; x.setTransform(DPR, 0, 0, DPR, 0, 0);
    var n = Math.round(Math.min(240, Math.max(90, W / 5)));
    drops = [];
    for (var i = 0; i < n; i++) drops.push(spawn(true));
    glass = [];
    for (var g = 0; g < Math.min(46, W / 22); g++)
      glass.push({ x: Math.random() * W, y: Math.random() * H, r: .8 + Math.random() * 2.4,
                   v: 0, wait: Math.random() * 600 });
    mist = [];
    for (var m = 0; m < 5; m++)
      mist.push({ x: Math.random() * W, y: H * (.55 + Math.random() * .45),
                  r: 180 + Math.random() * 260, s: .12 + Math.random() * .3, a: .05 + Math.random() * .06 });
  }
  function spawn(anywhere) {
    var layer = Math.random();               // 0 far .. 1 near
    var depth = layer < .45 ? 0 : layer < .8 ? 1 : 2;
    return {
      x: Math.random() * (W + 200) - 100,
      y: anywhere ? Math.random() * H : -30 - Math.random() * 80,
      len: [9, 16, 27][depth] * (.7 + Math.random() * .7),
      spd: [7, 12, 19][depth] * (.75 + Math.random() * .55),
      wid: [.6, 1, 1.6][depth],
      alpha: [.16, .3, .48][depth] * (.6 + Math.random() * .7),
      depth: depth
    };
  }
  function frame() {
    if (!run) return;
    t += .016;
    var wind = Math.sin(t * .35) * 2.6 + Math.sin(t * 1.7) * .7;   // gusting slant
    x.clearRect(0, 0, W, H);

    // drifting mist near the ground
    for (var m = 0; m < mist.length; m++) {
      var mi = mist[m]; mi.x += mi.s + wind * .25;
      if (mi.x - mi.r > W) mi.x = -mi.r;
      var gr = x.createRadialGradient(mi.x, mi.y, 0, mi.x, mi.y, mi.r);
      gr.addColorStop(0, 'rgba(205,200,230,' + mi.a + ')');
      gr.addColorStop(1, 'rgba(205,200,230,0)');
      x.fillStyle = gr; x.beginPath(); x.arc(mi.x, mi.y, mi.r, 0, 7); x.fill();
    }

    // rain streaks, far layer first so near drops sit on top
    x.lineCap = 'round';
    for (var pass = 0; pass < 3; pass++) {
      for (var i = 0; i < drops.length; i++) {
        var d = drops[i]; if (d.depth !== pass) continue;
        var vx = wind * (0.6 + d.depth * .45), vy = d.spd;
        var mag = Math.hypot(vx, vy), ux = vx / mag, uy = vy / mag;
        var grad = x.createLinearGradient(d.x, d.y, d.x - ux * d.len, d.y - uy * d.len);
        grad.addColorStop(0, 'rgba(225,232,255,' + d.alpha + ')');
        grad.addColorStop(1, 'rgba(225,232,255,0)');
        x.strokeStyle = grad; x.lineWidth = d.wid;
        x.beginPath(); x.moveTo(d.x, d.y); x.lineTo(d.x - ux * d.len, d.y - uy * d.len); x.stroke();
        d.x += vx; d.y += vy;
        if (d.y > H - 4 - Math.random() * 26) {           // hits the ground
          if (d.depth > 0 && splashes.length < 90 && Math.random() < .55)
            splashes.push({ x: d.x, y: Math.min(H - 3, d.y), r: 1, a: .5, vr: 1.1 + Math.random() });
          drops[i] = spawn(false);
        } else if (d.x > W + 60 || d.x < -60) drops[i] = spawn(false);
      }
    }

    // splash ripples (flat ellipses, like puddles)
    for (var s = splashes.length - 1; s >= 0; s--) {
      var sp = splashes[s]; sp.r += sp.vr; sp.a -= .035;
      if (sp.a <= 0) { splashes.splice(s, 1); continue; }
      x.strokeStyle = 'rgba(215,225,255,' + sp.a + ')'; x.lineWidth = 1;
      x.beginPath(); x.ellipse(sp.x, sp.y, sp.r * 2.1, sp.r * .55, 0, 0, 7); x.stroke();
      if (sp.r < 4) { x.beginPath(); x.ellipse(sp.x, sp.y, sp.r, sp.r * .3, 0, 0, 7); x.stroke(); }
    }

    // wet-glass droplets: bead up, then occasionally trickle down leaving a trail
    for (var g = 0; g < glass.length; g++) {
      var gd = glass[g];
      if (gd.wait > 0) { gd.wait--; }
      else {
        gd.v += .045; gd.y += gd.v; gd.x += Math.sin(gd.y * .05) * .35;
        x.strokeStyle = 'rgba(220,228,255,.13)'; x.lineWidth = gd.r * 1.1;
        x.beginPath(); x.moveTo(gd.x, gd.y - gd.v * 3.2); x.lineTo(gd.x, gd.y); x.stroke();
        if (gd.y > H + 8) { gd.y = -6; gd.x = Math.random() * W; gd.v = 0; gd.wait = 200 + Math.random() * 700; }
      }
      var rg = x.createRadialGradient(gd.x - gd.r * .35, gd.y - gd.r * .35, 0, gd.x, gd.y, gd.r);
      rg.addColorStop(0, 'rgba(255,255,255,.5)');
      rg.addColorStop(.55, 'rgba(200,212,255,.16)');
      rg.addColorStop(1, 'rgba(200,212,255,.03)');
      x.fillStyle = rg; x.beginPath(); x.arc(gd.x, gd.y, gd.r, 0, 7); x.fill();
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    run = !document.hidden; if (run) requestAnimationFrame(frame);
  });
  resize(); requestAnimationFrame(frame);
})();

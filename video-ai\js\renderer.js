(function () {
  window.UzVideoAI = window.UzVideoAI || {};

  function drawSky(ctx, w, h, scene) {
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    if (scene.environment === 'space') {
      grad.addColorStop(0, '#040714');
      grad.addColorStop(1, '#101d3b');
    } else if (scene.timeOfDay === 'night') {
      grad.addColorStop(0, '#091124');
      grad.addColorStop(1, '#1d3258');
    } else if (scene.timeOfDay === 'sunrise') {
      grad.addColorStop(0, '#3b4f8a');
      grad.addColorStop(0.55, '#d97b84');
      grad.addColorStop(1, '#fcd388');
    } else if (scene.timeOfDay === 'sunset') {
      grad.addColorStop(0, '#2c2559');
      grad.addColorStop(0.55, '#c9564e');
      grad.addColorStop(1, '#f59e42');
    } else {
      grad.addColorStop(0, '#2563eb');
      grad.addColorStop(1, '#93c5fd');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  function drawCelestial(ctx, w, h, t, scene) {
    if (scene.environment === 'space' || scene.timeOfDay === 'night') {
      // Twinkling stars
      for (let i = 0; i < 65; i++) {
        const sx = ((i * 193) % w);
        const sy = ((i * 97) % (h * 0.65));
        const alpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3) + 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      if (scene.environment !== 'space') {
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(w * 0.82, h * 0.18, Math.min(w, h) * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const sunX = w * (0.2 + t * 0.04);
      const sunY = scene.timeOfDay === 'sunrise' || scene.timeOfDay === 'sunset' ? h * 0.44 : h * 0.18;
      const r = Math.min(w, h) * 0.065;
      const glow = ctx.createRadialGradient(sunX, sunY, r * 0.3, sunX, sunY, r * 2.4);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, r * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sunX, sunY, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawClouds(ctx, w, h, t, scene) {
    if (scene.environment === 'space') return;
    const count = scene.weather === 'rain' ? 7 : 5;
    ctx.fillStyle = scene.timeOfDay === 'night' ? 'rgba(148,163,184,0.22)' : scene.weather === 'rain' ? 'rgba(148,163,184,0.75)' : 'rgba(255,255,255,0.82)';
    for (let i = 0; i < count; i++) {
      const spd = scene.weather === 'wind' ? 95 : 35;
      const cx = ((i * 290 + t * spd) % (w + 260)) - 130;
      const cy = h * (0.12 + (i % 3) * 0.08);
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.arc(cx + 30, cy - 10, 42, 0, Math.PI * 2);
      ctx.arc(cx + 66, cy, 32, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCityEnv(ctx, w, h, t, scene) {
    const horizon = h * 0.68;
    // Skyline buildings
    const bCount = 12;
    const bw = w / bCount;
    for (let i = 0; i < bCount; i++) {
      const bh = h * (0.2 + ((i * 37) % 24) / 100);
      const bx = i * bw;
      ctx.fillStyle = scene.timeOfDay === 'night' ? '#131d31' : '#475569';
      ctx.fillRect(bx + 2, horizon - bh, bw - 4, bh);

      // Lit windows at night
      if (scene.timeOfDay === 'night' || scene.timeOfDay === 'sunset') {
        ctx.fillStyle = '#fde047';
        for (let wy = horizon - bh + 14; wy < horizon - 20; wy += 24) {
          for (let wx = bx + 10; wx < bx + bw - 16; wx += 18) {
            if ((wx + wy + i) % 3 !== 0) {
              ctx.fillRect(wx, wy, 9, 12);
            }
          }
        }
      }
    }

    // Asphalt Road
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, horizon, w, h - horizon);

    // Animated dashed lane markings
    ctx.fillStyle = '#facc15';
    const dashOffset = (t * 220 * scene.speedMult) % 90;
    for (let x = -90; x < w + 90; x += 90) {
      ctx.fillRect(x - dashOffset, horizon + (h - horizon) * 0.48, 48, 8);
    }

    // Streetlights
    for (let lx = 90; lx < w; lx += 220) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(lx, horizon - 115, 7, 115);
      ctx.fillRect(lx, horizon - 115, 26, 6);
      if (scene.timeOfDay === 'night' || scene.timeOfDay === 'sunset') {
        const lg = ctx.createRadialGradient(lx + 24, horizon - 108, 4, lx + 24, horizon - 70, 75);
        lg.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
        lg.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx + 24, horizon - 70, 75, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawNatureOrFarmEnv(ctx, w, h, t, scene) {
    const horizon = h * 0.66;
    const isSnow = scene.weather === 'snow';
    // Distant hills / mountains
    ctx.fillStyle = isSnow ? '#cbd5e1' : scene.timeOfDay === 'night' ? '#1e3a2f' : '#2e6f40';
    for (let i = 0; i < 5; i++) {
      const mx = (i - 0.5) * (w / 3.5);
      ctx.beginPath();
      ctx.moveTo(mx - 180, horizon);
      ctx.lineTo(mx + 120, horizon - (130 + (i % 2) * 70));
      ctx.lineTo(mx + 420, horizon);
      ctx.closePath();
      ctx.fill();
    }

    // Ground
    ctx.fillStyle = isSnow ? '#e2e8f0' : scene.environment === 'farm' ? '#5ca340' : '#3d8b40';
    ctx.fillRect(0, horizon, w, h - horizon);

    if (scene.environment === 'farm') {
      // Farm path + Cozy red/cream farmhouse
      ctx.fillStyle = '#c4a678';
      ctx.fillRect(0, horizon + 45, w, 46);

      const hx = w * 0.22;
      ctx.fillStyle = '#f7eed9';
      ctx.fillRect(hx - 65, horizon - 90, 130, 90);
      ctx.fillStyle = '#c24b37';
      ctx.beginPath();
      ctx.moveTo(hx - 80, horizon - 90);
      ctx.lineTo(hx, horizon - 145);
      ctx.lineTo(hx + 80, horizon - 90);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6b4226';
      ctx.fillRect(hx - 16, horizon - 52, 32, 52);
    }

    if (scene.environment === 'forest' || scene.environment === 'mountains') {
      for (let tx = 70; tx < w; tx += 150) {
        const sway = Math.sin(t * 2 + tx) * (scene.weather === 'wind' ? 6 : 2);
        ctx.fillStyle = '#5c3a1b';
        ctx.fillRect(tx - 7, horizon - 40, 14, 42);
        ctx.fillStyle = isSnow ? '#94a3b8' : '#1f6e34';
        ctx.beginPath();
        ctx.moveTo(tx - 38, horizon - 32);
        ctx.lineTo(tx + sway, horizon - 125);
        ctx.lineTo(tx + 38, horizon - 32);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawOceanEnv(ctx, w, h, t) {
    const horizon = h * 0.62;
    const seaGrad = ctx.createLinearGradient(0, horizon, 0, h);
    seaGrad.addColorStop(0, '#0284c7');
    seaGrad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizon, w, h - horizon);

    // Rolling wave crests
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.lineWidth = 4;
    for (let row = 0; row < 4; row++) {
      const yBase = horizon + 26 + row * 48;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const y = yBase + Math.sin(x * 0.02 + t * (2.5 + row * 0.5) + row) * 10;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function drawStadiumEnv(ctx, w, h) {
    const horizon = h * 0.64;
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, horizon, w, h - horizon);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(w * 0.08, horizon + 18, w * 0.84, h - horizon - 36);
    // Goalpost
    ctx.strokeRect(w * 0.8, horizon - 85, 70, 95);
  }

  function drawSubjects(ctx, w, h, t, scene) {
    const baseY = scene.environment === 'ocean' ? h * 0.64 : scene.environment === 'city' ? h * 0.78 : h * 0.74;

    if (scene.subjects.includes('space_objects') || scene.environment === 'space') {
      // Planet with ring
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(w * 0.75, h * 0.34, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(w * 0.75, h * 0.34, 96, 20, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (scene.subjects.includes('windmill')) {
      const wx = w * 0.76;
      const wy = h * 0.66;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(wx - 22, wy - 125, 44, 125);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(wx, wy - 125, 24, Math.PI, 0);
      ctx.fill();
      ctx.save();
      ctx.translate(wx, wy - 115);
      ctx.rotate(t * 1.4);
      ctx.fillStyle = '#78350f';
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(-5, 0, 10, 82);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(5, 18, 18, 56);
        ctx.fillStyle = '#78350f';
      }
      ctx.restore();
    }

    if (scene.subjects.includes('car')) {
      const cx = ((t * 210 * scene.speedMult) % (w + 320)) - 160;
      const cy = baseY;
      // Headlight beam at night
      if (scene.timeOfDay === 'night') {
        const beam = ctx.createLinearGradient(cx + 95, cy - 22, cx + 290, cy + 10);
        beam.addColorStop(0, 'rgba(254, 240, 138, 0.7)');
        beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(cx + 95, cy - 26);
        ctx.lineTo(cx + 310, cy - 60);
        ctx.lineTo(cx + 310, cy + 20);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = scene.primaryColor;
      ctx.beginPath();
      ctx.roundRect(cx - 95, cy - 42, 190, 42, 12);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(cx - 58, cy - 78, 112, 42, 14);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(cx - 46, cy - 70, 40, 26);
      ctx.fillRect(cx + 4, cy - 70, 42, 26);
      // Wheels
      [cx - 56, cx + 56].forEach((wx) => {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(wx, cy + 2, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(wx, cy + 2, 9, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (scene.subjects.includes('tractor')) {
      const tx = ((t * 115 * scene.speedMult) % (w + 260)) - 130;
      const ty = baseY - 4;
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(tx - 60, ty - 48, 110, 42);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(tx - 50, ty - 95, 55, 48);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(tx - 32, ty, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tx + 36, ty + 8, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    if (scene.subjects.includes('ship')) {
      const sx = ((t * 85 * scene.speedMult) % (w + 280)) - 140;
      const sy = h * 0.65 + Math.sin(t * 2.5) * 9;
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(sx - 85, sy);
      ctx.lineTo(sx + 85, sy);
      ctx.lineTo(sx + 58, sy + 36);
      ctx.lineTo(sx - 58, sy + 36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(sx - 5, sy);
      ctx.lineTo(sx - 5, sy - 110);
      ctx.lineTo(sx + 58, sy - 20);
      ctx.closePath();
      ctx.fill();
    }

    if (scene.subjects.includes('rocket')) {
      const rx = w * 0.25 + (t * 95 * scene.speedMult) % (w * 0.6);
      const ry = h * 0.78 - (t * 75 * scene.speedMult) % (h * 0.65);
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(0.55);
      // Flame
      ctx.fillStyle = Math.sin(t * 20) > 0 ? '#f97316' : '#facc15';
      ctx.beginPath();
      ctx.moveTo(-14, 48);
      ctx.lineTo(14, 48);
      ctx.lineTo(0, 92 + Math.sin(t * 25) * 14);
      ctx.closePath();
      ctx.fill();
      // Rocket body
      ctx.fillStyle = scene.primaryColor === '#ef4444' ? '#f8fafc' : scene.primaryColor;
      ctx.beginPath();
      ctx.roundRect(-22, -48, 44, 96, 18);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-22, -40);
      ctx.lineTo(22, -40);
      ctx.lineTo(0, -86);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, -10, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (scene.subjects.includes('plane')) {
      const px = ((t * 170 * scene.speedMult) % (w + 260)) - 130;
      const py = h * 0.28 + Math.sin(t * 2) * 14;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(px - 75, py - 14, 150, 28, 14);
      ctx.fill();
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.moveTo(px - 10, py);
      ctx.lineTo(px - 36, py - 44);
      ctx.lineTo(px + 20, py);
      ctx.closePath();
      ctx.fill();
    }

    if (scene.subjects.includes('ball')) {
      const bx = w * 0.2 + ((t * 160) % (w * 0.65));
      const by = baseY - Math.abs(Math.sin(t * 4.5)) * 130;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    if (scene.subjects.includes('robot')) {
      const rbx = w * 0.5 + Math.sin(t * 1.4) * 160;
      const rby = baseY - 40 + Math.sin(t * 4) * 10;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.roundRect(rbx - 26, rby - 36, 52, 56, 16);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rbx - 18, rby - 24, 36, 16);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(rbx - 12, rby - 20, 8, 8);
      ctx.fillRect(rbx + 4, rby - 20, 8, 8);
    }

    if (scene.subjects.includes('kinetic_text')) {
      // Dedicated clean kinetic motion scene when user writes custom topic
      for (let i = 0; i < 12; i++) {
        const ox = (w * (0.1 + i * 0.08) + Math.sin(t + i) * 35);
        const oy = (h * (0.2 + ((i * 23) % 60) / 100) + Math.cos(t * 1.3 + i) * 25);
        ctx.fillStyle = 'rgba(96, 165, 250, 0.2)';
        ctx.beginPath();
        ctx.arc(ox, oy, 22 + (i % 4) * 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(w * 0.036)}px Segoe UI, sans-serif`;
      ctx.textAlign = 'center';
      const scale = 1 + Math.sin(t * 2) * 0.03;
      ctx.translate(w / 2, h * 0.48);
      ctx.scale(scale, scale);
      ctx.fillText(scene.rawText.slice(0, 48), 0, 0);
      ctx.restore();
    }
  }

  function drawWeather(ctx, w, h, t, scene) {
    if (scene.weather === 'rain') {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 95; i++) {
        const rx = ((i * 83 + t * 180) % (w + 40)) - 20;
        const ry = ((i * 117 + t * 720) % (h + 40)) - 20;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 22);
        ctx.stroke();
      }
    } else if (scene.weather === 'snow') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      for (let i = 0; i < 80; i++) {
        const sx = ((i * 97 + Math.sin(t + i) * 35) % w + w) % w;
        const sy = ((i * 73 + t * 110) % h);
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3) + 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawCaptions(ctx, w, h, scene, showCaptions) {
    if (!showCaptions) return;
    const text = scene.rawText;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    const boxW = Math.min(w * 0.86, 860);
    const boxH = 54;
    ctx.beginPath();
    ctx.roundRect((w - boxW) / 2, h - 78, boxW, boxH, 14);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.round(Math.min(w, h) * 0.032)}px Segoe UI, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.length > 62 ? text.slice(0, 59) + '...' : text, w / 2, h - 51);
  }

  function renderFrame(ctx, w, h, t, scene, showCaptions) {
    ctx.clearRect(0, 0, w, h);
    drawSky(ctx, w, h, scene);
    drawCelestial(ctx, w, h, t, scene);
    drawClouds(ctx, w, h, t, scene);

    if (scene.environment === 'city') drawCityEnv(ctx, w, h, t, scene);
    else if (scene.environment === 'ocean') drawOceanEnv(ctx, w, h, t);
    else if (scene.environment === 'stadium') drawStadiumEnv(ctx, w, h);
    else if (scene.environment !== 'space') drawNatureOrFarmEnv(ctx, w, h, t, scene);

    drawSubjects(ctx, w, h, t, scene);
    drawWeather(ctx, w, h, t, scene);
    drawCaptions(ctx, w, h, scene, showCaptions);
  }

  window.UzVideoAI.Renderer = { renderFrame };
})();

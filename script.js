(() => {
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');

  const btnReplay = document.getElementById('btnReplay');
  const btnMusic = document.getElementById('btnMusic');
  const musicIcon = document.getElementById('musicIcon');
  const bgMusic = document.getElementById('bgMusic');
  const photoBg = document.querySelector('.photo-bg');

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let horizonY = height * 0.72;
  let centerX = width * 0.5;
  let skyCenterY = height * 0.38;

  let startTime = 0;
  let musicEnabled = false;

  // Fases de tiempo (en segundos) — sin reinicio automático
  const T_COUNTDOWN = 3.2; // 3, 2, 1
  const T_LAUNCH = 4.4;    // cohete subiendo
  const T_FINALE = 7.4;    // aparición fija de 2027 HAPPY NEW YEAR

  // Lienzo auxiliar para convertir texto en partículas de luz (efecto matriz de puntos)
  const textCanvas = document.createElement('canvas');
  const textCtx = textCanvas.getContext('2d');

  // Arreglos de partículas
  const stars = [];
  const mainBurstParticles = [];
  const sideFireworks = [];
  const goldenRain = [];
  let textPoints2027 = [];
  let textPointsHNY = [];
  let countdownCache = {};

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    horizonY = height * 0.72;
    centerX = width * 0.5;
    skyCenterY = height * 0.38;

    initStars();
    prepareTextDots();
  }

  function initStars() {
    stars.length = 0;
    for (let i = 0; i < 95; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * horizonY * 0.9,
        r: Math.random() * 1.4 + 0.4,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  // Convierte cualquier texto en coordenadas de puntos brillantes
  function sampleText(text, fontSize, yOffset, step) {
    textCanvas.width = Math.max(320, Math.floor(width));
    textCanvas.height = Math.max(200, Math.floor(height * 0.5));
    textCtx.clearRect(0, 0, textCanvas.width, textCanvas.height);

    textCtx.fillStyle = '#ffffff';
    textCtx.font = `900 ${fontSize}px 'Inter', Arial, sans-serif`;
    textCtx.textAlign = 'center';
    textCtx.textBaseline = 'middle';
    textCtx.fillText(text, textCanvas.width / 2, textCanvas.height / 2);

    const img = textCtx.getImageData(0, 0, textCanvas.width, textCanvas.height).data;
    const pts = [];
    for (let y = 0; y < textCanvas.height; y += step) {
      for (let x = 0; x < textCanvas.width; x += step) {
        const alpha = img[(y * textCanvas.width + x) * 4 + 3];
        if (alpha > 140) {
          pts.push({
            x: x - textCanvas.width / 2 + centerX,
            y: y - textCanvas.height / 2 + yOffset
          });
        }
      }
    }
    return pts;
  }

  function prepareTextDots() {
    const base = Math.min(width, height);
    const step = Math.max(4, Math.floor(base / 110));

    // Números de cuenta regresiva
    countdownCache = {
      '3': sampleText('3', Math.floor(base * 0.34), skyCenterY, step),
      '2': sampleText('2', Math.floor(base * 0.34), skyCenterY, step),
      '1': sampleText('1', Math.floor(base * 0.34), skyCenterY, step)
    };

    // Textos finales
    const size2027 = Math.min(width * 0.24, height * 0.16);
    const sizeHNY = Math.min(width * 0.088, height * 0.062);
    textPoints2027 = sampleText('2027', size2027, skyCenterY - size2027 * 0.18, step);
    textPointsHNY = sampleText('HAPPY NEW YEAR', sizeHNY, skyCenterY + size2027 * 0.56, Math.max(3, step - 1));
  }

  // Crea la gran explosión multicolor central
  function spawnMainBurst() {
    mainBurstParticles.length = 0;
    const palette = ['#ffd166', '#4cc9f0', '#ef476f', '#06d6a0', '#b5179e', '#ffffff', '#ff9f1c'];
    const total = 260;

    for (let i = 0; i < total; i++) {
      const ring = i < 110 ? 1 : (i < 200 ? 0.68 : 0.38);
      const angle = Math.random() * Math.PI * 2;
      const speed = (1.8 + Math.random() * 4.4) * ring * (Math.min(width, height) / 680);
      mainBurstParticles.push({
        x: centerX,
        y: skyCenterY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: palette[Math.floor(Math.random() * palette.length)],
        size: Math.random() * 2.4 + 1.1,
        life: 1,
        decay: 0.008 + Math.random() * 0.008
      });
    }

    // Lluvia dorada después de la explosión
    goldenRain.length = 0;
    for (let i = 0; i < 130; i++) {
      goldenRain.push({
        x: centerX + (Math.random() - 0.5) * width * 0.68,
        y: skyCenterY + (Math.random() - 0.5) * height * 0.25,
        vy: 0.7 + Math.random() * 1.4,
        alpha: 0.35 + Math.random() * 0.65,
        size: Math.random() * 1.8 + 0.8
      });
    }
  }

  // Pequeños fuegos artificiales a los lados del 2027
  function spawnSideFirework(x, y, color) {
    const sparks = [];
    const count = 48;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.6;
      sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 2 + 1
      });
    }
    sideFireworks.push({ sparks, color, life: 1 });
  }

  // Dibuja el puente iluminado y su reflejo sutil en el agua
  function drawBridge(t) {
    const leftTowerX = width * 0.22;
    const rightTowerX = width * 0.78;
    const towerTopY = horizonY - Math.min(height * 0.14, 110);
    const deckY = horizonY - 12;

    ctx.save();
    ctx.strokeStyle = 'rgba(130, 175, 255, 0.38)';
    ctx.lineWidth = 2;

    // Torres
    [leftTowerX, rightTowerX].forEach((tx) => {
      ctx.beginPath();
      ctx.moveTo(tx, horizonY + 8);
      ctx.lineTo(tx, towerTopY);
      ctx.stroke();

      // Luz superior
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(tx, towerTopY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Cables colgantes
    ctx.strokeStyle = 'rgba(120, 165, 255, 0.26)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, deckY);
    ctx.quadraticCurveTo(leftTowerX * 0.5, deckY - 12, leftTowerX, towerTopY + 6);
    ctx.quadraticCurveTo(centerX, deckY + 26, rightTowerX, towerTopY + 6);
    ctx.quadraticCurveTo((rightTowerX + width) * 0.5, deckY - 12, width, deckY);
    ctx.stroke();

    // Cubierta / luces de la ciudad sobre el puente
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, deckY);
    ctx.lineTo(width, deckY);
    ctx.stroke();

    for (let x = 8; x < width; x += 22) {
      const glow = 0.5 + 0.5 * Math.sin(t * 2.5 + x * 0.08);
      ctx.fillStyle = `rgba(255, 215, 130, ${0.4 + glow * 0.5})`;
      ctx.beginPath();
      ctx.arc(x, deckY, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Línea del agua y reflejos suaves
    const waterGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    waterGrad.addColorStop(0, 'rgba(6, 16, 40, 0.65)');
    waterGrad.addColorStop(1, 'rgba(2, 6, 18, 0.92)');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    for (let i = 0; i < 24; i++) {
      const rx = (i / 24) * width + Math.sin(t + i) * 8;
      const ry = horizonY + 12 + (i % 5) * 18;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 209, 102, 0.12)' : 'rgba(76, 201, 240, 0.12)';
      ctx.fillRect(rx, ry, 28, 2);
    }

    ctx.restore();
  }

  let burstSpawned = false;
  let lastSideFw = 0;

  function resetAnimation() {
    startTime = performance.now() / 1000;
    burstSpawned = false;
    lastSideFw = 0;
    mainBurstParticles.length = 0;
    sideFireworks.length = 0;
    goldenRain.length = 0;
    // Ocultamos la foto directamente al iniciar o repetir
    if (photoBg) {
      photoBg.style.opacity = '0';
      photoBg.style.transform = 'scale(1.03)';
    }
  }

  function animate(nowMs) {
    const now = nowMs / 1000;
    if (!startTime) startTime = now;
    const t = now - startTime;

    ctx.clearRect(0, 0, width, height);

    // Estrellas de fondo
    stars.forEach((s) => {
      const alpha = 0.35 + 0.45 * Math.sin(t * 2 + s.phase);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // FASE 1: Cuenta regresiva 3 - 2 - 1 con puntos de luz
    if (t < T_COUNTDOWN) {
      const digit = t < 1.05 ? '3' : (t < 2.1 ? '2' : '1');
      const pts = countdownCache[digit] || [];
      pts.forEach((p, idx) => {
        const twinkle = 0.7 + 0.3 * Math.sin(t * 8 + idx);
        ctx.fillStyle = `rgba(255, 248, 210, ${twinkle})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.9, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    // FASE 2: Cohete subiendo desde el puente
    else if (t < T_LAUNCH) {
      const p = (t - T_COUNTDOWN) / (T_LAUNCH - T_COUNTDOWN);
      const ry = horizonY - (horizonY - skyCenterY) * p;
      const grad = ctx.createLinearGradient(centerX, ry, centerX, ry + 55);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, '#ffd166');
      grad.addColorStop(1, 'rgba(255, 160, 50, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(centerX, ry);
      ctx.lineTo(centerX, ry + 55);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(centerX, ry, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // FASE 3 y 4: Explosión principal, revelación de la foto y 2027 / HAPPY NEW YEAR fijo
    else {
      if (!burstSpawned) {
        spawnMainBurst();
        burstSpawned = true;
        // Revelamos la foto de Kassy justo cuando explota el primer juego pirotécnico
        if (photoBg) {
          photoBg.style.opacity = '0.68';
          photoBg.style.transform = 'scale(1)';
        }
      }

      // Explosión central
      for (let i = mainBurstParticles.length - 1; i >= 0; i--) {
        const p = mainBurstParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.032; // gravedad
        p.vx *= 0.985;
        p.life -= p.decay;

        if (p.life <= 0) {
          mainBurstParticles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Lluvia dorada suave continua
      goldenRain.forEach((g) => {
        g.y += g.vy;
        if (g.y > horizonY) g.y = skyCenterY - 40;
        ctx.fillStyle = `rgba(255, 224, 140, ${g.alpha * 0.55})`;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // FASE 4: 2027 + HAPPY NEW YEAR fijo + fuegos artificiales a los lados
      if (t >= T_FINALE) {
        const fadeIn = Math.min(1, (t - T_FINALE) / 1.1);

        // Puntos dorados de 2027
        textPoints2027.forEach((p, idx) => {
          const twinkle = 0.72 + 0.28 * Math.sin(t * 5 + idx * 0.3);
          ctx.fillStyle = `rgba(255, 232, 165, ${fadeIn * twinkle})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.9, 0, Math.PI * 2);
          ctx.fill();
        });

        // Puntos plateados/celestes de HAPPY NEW YEAR
        textPointsHNY.forEach((p, idx) => {
          const twinkle = 0.7 + 0.3 * Math.sin(t * 4.5 + idx * 0.4);
          ctx.fillStyle = `rgba(220, 240, 255, ${fadeIn * twinkle})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.45, 0, Math.PI * 2);
          ctx.fill();
        });

        // Fuegos artificiales multicolor alrededor del 2027
        if (t - lastSideFw > 0.9) {
          lastSideFw = t;
          const colors = ['#4cc9f0', '#b5179e', '#06d6a0', '#ff9f1c', '#ef476f', '#ffd166'];
          const fx = width * (0.14 + Math.random() * 0.72);
          const fy = height * (0.12 + Math.random() * 0.22);
          spawnSideFirework(fx, fy, colors[Math.floor(Math.random() * colors.length)]);
        }

        for (let i = sideFireworks.length - 1; i >= 0; i--) {
          const fw = sideFireworks[i];
          fw.life -= 0.016;
          if (fw.life <= 0) {
            sideFireworks.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = fw.life;
          ctx.fillStyle = fw.color;
          fw.sparks.forEach((s) => {
            s.x += s.vx;
            s.y += s.vy;
            s.vy += 0.025;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        ctx.globalAlpha = 1;
      }
    }

    // Puente y agua en la parte inferior
    drawBridge(t);

    requestAnimationFrame(animate);
  }

  // Botón Repetir
  btnReplay.addEventListener('click', (e) => {
    e.stopPropagation();
    resetAnimation();
  });

  // Botón Música
  btnMusic.addEventListener('click', (e) => {
    e.stopPropagation();
    musicEnabled = !musicEnabled;
    btnMusic.classList.toggle('active', musicEnabled);
    musicIcon.textContent = musicEnabled ? '🎵' : '🔇';
    if (musicEnabled) {
      bgMusic.volume = 0.75;
      bgMusic.play().catch(() => {
        musicEnabled = false;
        btnMusic.classList.remove('active');
        musicIcon.textContent = '🔇';
      });
    } else {
      bgMusic.pause();
    }
  });

  // Toque en la pantalla lanza un fuego artificial extra
  canvas.addEventListener('pointerdown', (e) => {
    const colors = ['#ffd166', '#4cc9f0', '#ef476f', '#06d6a0', '#b5179e', '#ffffff'];
    spawnSideFirework(e.clientX, e.clientY, colors[Math.floor(Math.random() * colors.length)]);
  });

  window.addEventListener('resize', resize);

  resize();
  resetAnimation();
  requestAnimationFrame(animate);
})();
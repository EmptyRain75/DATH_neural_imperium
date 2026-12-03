const canvas = document.querySelector('#starfield-canvas');
if (canvas) {
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0, height = 0, dpr = 1, particles = [], frameId = 0;
  const pointer = { x: -1000, y: -1000 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(76, Math.max(28, Math.floor((width * height) / 19000)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - .5) * .22,
      vy: (Math.random() - .5) * .22,
      r: .7 + Math.random() * 1.2
    }));
    paint();
  }

  function color() {
    const value = getComputedStyle(document.documentElement).getPropertyValue('--blue').trim();
    return value || '#93c5fd';
  }

  function paint() {
    ctx.clearRect(0, 0, width, height);
    const accent = color();
    particles.forEach((p, i) => {
      if (!reducedMotion) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -5 || p.x > width + 5) p.vx *= -1;
        if (p.y < -5 || p.y > height + 5) p.vy *= -1;
      }
      const distanceToPointer = Math.hypot(p.x - pointer.x, p.y - pointer.y);
      const glow = distanceToPointer < 145 ? 1 - distanceToPointer / 145 : 0;
      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const distance = Math.hypot(p.x - q.x, p.y - q.y);
        if (distance < 142) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = accent;
          ctx.globalAlpha = (1 - distance / 142) * .115 + glow * .08;
          ctx.lineWidth = .7;
          ctx.stroke();
        }
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + glow * 1.2, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.globalAlpha = .28 + glow * .55;
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function animate() {
    paint();
    if (!reducedMotion && !document.hidden) frameId = requestAnimationFrame(animate);
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', (event) => { pointer.x = event.clientX; pointer.y = event.clientY; }, { passive: true });
  window.addEventListener('blur', () => { pointer.x = -1000; pointer.y = -1000; });
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frameId);
    if (!document.hidden && !reducedMotion) animate();
    else paint();
  });
  window.addEventListener('atlas:themechange', paint);
  resize();
  if (!reducedMotion) animate();
}

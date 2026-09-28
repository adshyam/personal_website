(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.getElementById("neural-field");
  const ctx = canvas.getContext("2d", { alpha: true });
  const stage = document.querySelector(".intelligence-stage");
  let width = 0;
  let height = 0;
  let dpr = 1;
  let frame = 0;
  let pointerX = 0;
  let pointerY = 0;
  let targetX = 0;
  let targetY = 0;
  let centerX = 0;
  let centerY = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  const particles = Array.from({ length: 118 }, (_, index) => {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const y = 1 - (index / 117) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = goldenAngle * index;
    return {
      x: Math.cos(theta) * radius,
      y,
      z: Math.sin(theta) * radius,
      seed: Math.random() * Math.PI * 2,
      size: .7 + Math.random() * 1.4
    };
  });

  const links = [];
  particles.forEach((a, index) => {
    const candidates = [];
    particles.slice(index + 1).forEach((b, offset) => {
      const distance = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      if (distance < .45) candidates.push({ index: index + offset + 1, distance });
    });
    candidates.sort((a, b) => a.distance - b.distance).slice(0, 3).forEach(item => links.push([index, item.index]));
  });

  const stars = Array.from({ length: 150 }, () => ({
    x: Math.random(),
    y: Math.random(),
    depth: Math.random(),
    size: .2 + Math.random() * 1.2,
    alpha: .06 + Math.random() * .34
  }));

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const stageRect = stage?.getBoundingClientRect();
    centerX = stageRect ? stageRect.left - rect.left + stageRect.width / 2 : width * .72;
    centerY = stageRect ? stageRect.top - rect.top + stageRect.height / 2 : height * .46;
  }

  function rotate(point) {
    const ay = frame * .0019 + pointerX * .48;
    const ax = -.14 + pointerY * .22;
    const cy = Math.cos(ay), sy = Math.sin(ay);
    const cx = Math.cos(ax), sx = Math.sin(ax);
    const x = point.x * cy - point.z * sy;
    const z = point.x * sy + point.z * cy;
    return { x, y: point.y * cx - z * sx, z: point.y * sx + z * cx };
  }

  function project(point) {
    const mobile = width < 900;
    const scale = Math.min(mobile ? width * .39 : width * .21, mobile ? 176 : height * .25);
    const perspective = 2.7 / (3.45 - point.z);
    return {
      x: centerX + point.x * scale * perspective,
      y: centerY + point.y * scale * perspective,
      z: point.z,
      scale: perspective
    };
  }

  function glow(x, y, radius, color) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "rgba(105,240,212,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function drawBackground() {
    stars.forEach(star => {
      const drift = reducedMotion ? 0 : (frame * (.012 + star.depth * .023)) % (width + 30);
      const x = (star.x * width - drift + width + 30) % (width + 30) - 15;
      ctx.beginPath();
      ctx.arc(x, star.y * height, star.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(205,224,218,${star.alpha})`;
      ctx.fill();
    });

    const aura = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, Math.min(width, height) * .35);
    aura.addColorStop(0, "rgba(105,240,212,.15)");
    aura.addColorStop(.25, "rgba(79,125,154,.08)");
    aura.addColorStop(1, "rgba(7,9,15,0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, width, height);
  }

  function drawNeuralMind() {
    const points = particles.map(particle => project(rotate(particle)));
    ctx.save();
    ctx.globalCompositeOperation = "screen";

    links.forEach(([a, b], index) => {
      const p1 = points[a];
      const p2 = points[b];
      const depth = (p1.z + p2.z + 2) / 4;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = `rgba(105,240,212,${.05 + depth * .22})`;
      ctx.lineWidth = .65 + depth * .55;
      ctx.stroke();

      if (index % 13 === 0) {
        const progress = reducedMotion ? .55 : (frame * .009 + index * .071) % 1;
        const x = p1.x + (p2.x - p1.x) * progress;
        const y = p1.y + (p2.y - p1.y) * progress;
        glow(x, y, 8, index % 2 ? "rgba(105,240,212,.86)" : "rgba(216,255,104,.82)");
      }
    });

    points.map((point, index) => ({ point, index })).sort((a, b) => a.point.z - b.point.z).forEach(({ point, index }) => {
      const pulse = reducedMotion ? .5 : (Math.sin(frame * .025 + particles[index].seed) + 1) / 2;
      const radius = particles[index].size * point.scale * (1.15 + pulse * .55);
      if (index % 9 === 0) glow(point.x, point.y, 12 + pulse * 7, "rgba(216,255,104,.4)");
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = index % 9 === 0 ? `rgba(216,255,104,${.58 + pulse * .35})` : `rgba(105,240,212,${.27 + (point.z + 1) * .27})`;
      ctx.fill();
    });

    for (let ring = 0; ring < 3; ring++) {
      const wave = reducedMotion ? .42 + ring * .16 : ((frame * .0032 + ring / 3) % 1);
      ctx.beginPath();
      ctx.arc(centerX, centerY, 35 + wave * Math.min(width < 900 ? 150 : 230, height * .25), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(216,255,104,${(1 - wave) * .12})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    pointerX += (targetX - pointerX) * .055;
    pointerY += (targetY - pointerY) * .055;
    drawBackground();
    drawNeuralMind();
    frame += 1;
    if (!reducedMotion) requestAnimationFrame(draw);
  }

  function pointerMove(event) {
    targetX = event.clientX / Math.max(width, 1) - .5;
    targetY = event.clientY / Math.max(height, 1) - .5;
    stage?.style.setProperty("--stage-x", `${targetX * 7}deg`);
    stage?.style.setProperty("--stage-y", `${targetY * -5}deg`);
    if (dragging) {
      targetX += (event.clientX - lastX) * .004;
      targetY += (event.clientY - lastY) * .004;
      lastX = event.clientX;
      lastY = event.clientY;
    }
  }

  canvas.addEventListener("pointerdown", event => {
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerup", () => { dragging = false; });
  canvas.addEventListener("pointercancel", () => { dragging = false; });
  window.addEventListener("resize", resize, { passive: true });
  document.fonts?.ready.then(resize);

  window.addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? window.scrollY / max : 0;
    document.querySelector(".scroll-progress").style.width = `${progress * 100}%`;
  }, { passive: true });

  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  }), { threshold: .12 });
  document.querySelectorAll(".reveal").forEach(element => observer.observe(element));

  if (!reducedMotion && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll("[data-tilt]").forEach(card => {
      card.addEventListener("mousemove", event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.setProperty("--mx", `${(x + .5) * 100}%`);
        card.style.setProperty("--my", `${(y + .5) * 100}%`);
        const strength = card.classList.contains("project-card") ? 5.5 : 3.5;
        card.style.transform = `perspective(1100px) rotateX(${-y * strength}deg) rotateY(${x * strength}deg) translateY(-4px)`;
      });
      card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    });

    const architecture = document.querySelector("[data-depth-scene]");
    const stack = architecture?.querySelector(".stack-scene");
    architecture?.addEventListener("mousemove", event => {
      const rect = architecture.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      stack.style.transform = `rotateX(${57 - y * 5}deg) rotateZ(${-28 + x * 5}deg) translateX(${5 + x * 3}%)`;
    });
    architecture?.addEventListener("mouseleave", () => { stack.style.transform = ""; });
  }

  document.getElementById("year").textContent = new Date().getFullYear();
  resize();
  draw();
})();

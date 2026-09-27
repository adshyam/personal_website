(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.getElementById("neural-field");
  const ctx = canvas.getContext("2d", { alpha: true });
  let width = 0, height = 0, dpr = 1;
  let rotationX = -0.12, rotationY = 0.45;
  let targetX = rotationX, targetY = rotationY;
  let dragging = false, lastX = 0, lastY = 0;
  let frame = 0;

  const nodes = [];
  const links = [];
  const stars = [];
  const nodeCount = 92;
  const phi = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < nodeCount; i++) {
    const y = 1 - (i / (nodeCount - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = phi * i;
    nodes.push({
      x: Math.cos(theta) * radius,
      y,
      z: Math.sin(theta) * radius,
      pulse: Math.random() * Math.PI * 2,
      size: Math.random() * 1.3 + .7
    });
  }

  for (let a = 0; a < nodes.length; a++) {
    const near = [];
    for (let b = a + 1; b < nodes.length; b++) {
      const dx = nodes[a].x - nodes[b].x;
      const dy = nodes[a].y - nodes[b].y;
      const dz = nodes[a].z - nodes[b].z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (distance < .44) near.push({ b, distance });
    }
    near.sort((m, n) => m.distance - n.distance).slice(0, 3).forEach(item => links.push([a, item.b]));
  }

  for (let i = 0; i < 85; i++) stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + .2, a: Math.random() * .45 + .08 });

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function rotate(node) {
    const cy = Math.cos(rotationY), sy = Math.sin(rotationY);
    const cx = Math.cos(rotationX), sx = Math.sin(rotationX);
    const x1 = node.x * cy - node.z * sy;
    const z1 = node.x * sy + node.z * cy;
    const y1 = node.y * cx - z1 * sx;
    const z2 = node.y * sx + z1 * cx;
    return { x: x1, y: y1, z: z2 };
  }

  function project(point) {
    const mobile = width < 800;
    const sceneX = mobile ? width * .53 : width * .72;
    const sceneY = mobile ? height * .31 : height * .47;
    const scaleBase = Math.min(width * (mobile ? .34 : .29), height * (mobile ? .23 : .36));
    const perspective = 2.8 / (3.35 - point.z);
    return { x: sceneX + point.x * scaleBase * perspective, y: sceneY + point.y * scaleBase * perspective, z: point.z, s: perspective };
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    stars.forEach(star => {
      ctx.beginPath(); ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(205,224,218,${star.a})`; ctx.fill();
    });

    if (!dragging && !reducedMotion) targetY += .0017;
    rotationX += (targetX - rotationX) * .055;
    rotationY += (targetY - rotationY) * .055;

    const points = nodes.map(node => project(rotate(node)));
    links.forEach(([a, b]) => {
      const p1 = points[a], p2 = points[b];
      const alpha = Math.max(.025, ((p1.z + p2.z) / 2 + 1.2) * .13);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = `rgba(105,240,212,${alpha})`; ctx.lineWidth = .65; ctx.stroke();
    });

    points.map((p, i) => ({ p, i })).sort((a, b) => a.p.z - b.p.z).forEach(({ p, i }) => {
      const glow = (Math.sin(frame * .025 + nodes[i].pulse) + 1) * .5;
      const radius = nodes[i].size * p.s * (1.35 + glow * .45);
      ctx.beginPath(); ctx.arc(p.x, p.y, radius + 4 * glow, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(105,240,212,${.025 + glow * .035})`; ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      const front = Math.max(0, (p.z + 1) / 2);
      ctx.fillStyle = i % 11 === 0 ? `rgba(216,255,104,${.5 + front * .5})` : `rgba(105,240,212,${.25 + front * .72})`;
      ctx.fill();
    });

    const center = project({ x: 0, y: 0, z: 0 });
    const gradient = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, Math.min(width, height) * .24);
    gradient.addColorStop(0, "rgba(105,240,212,.09)"); gradient.addColorStop(1, "rgba(105,240,212,0)");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
    frame++;
    if (!reducedMotion) requestAnimationFrame(draw);
  }

  function pointerDown(event) { dragging = true; lastX = event.clientX; lastY = event.clientY; canvas.setPointerCapture?.(event.pointerId); }
  function pointerMove(event) {
    if (!dragging) {
      const x = event.clientX / Math.max(width, 1) - .5;
      const y = event.clientY / Math.max(height, 1) - .5;
      targetY += x * .003; targetX = Math.max(-.55, Math.min(.4, -.12 + y * .26)); return;
    }
    targetY += (event.clientX - lastX) * .007;
    targetX = Math.max(-1, Math.min(1, targetX + (event.clientY - lastY) * .007));
    lastX = event.clientX; lastY = event.clientY;
  }
  function pointerUp() { dragging = false; }

  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointercancel", pointerUp);
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? window.scrollY / max : 0;
    document.querySelector(".scroll-progress").style.width = `${progress * 100}%`;
    if (!dragging) targetX = -.12 + Math.min(window.scrollY / 1600, .45);
  }, { passive: true });

  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add("visible"); observer.unobserve(entry.target); }
  }), { threshold: .12 });
  document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

  if (!reducedMotion && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll("[data-tilt]").forEach(card => {
      card.addEventListener("mousemove", event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.transform = `perspective(1100px) rotateX(${-y * 3.5}deg) rotateY(${x * 4.5}deg) translateY(-2px)`;
      });
      card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    });
  }

  document.getElementById("year").textContent = new Date().getFullYear();
  resize();
  draw();
})();

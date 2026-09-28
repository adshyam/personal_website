(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.getElementById("neural-field");
  const ctx = canvas.getContext("2d", { alpha: true });
  let width = 0, height = 0, dpr = 1;
  let mobileSceneX = 0, mobileSceneY = 0;
  let rotationX = -0.12, rotationY = 0.45;
  let targetX = rotationX, targetY = rotationY;
  let dragging = false, lastX = 0, lastY = 0;
  let frame = 0;
  let heroTravel = 0;

  const nodes = [];
  const links = [];
  const stars = [];
  const nodeCount = 132;
  const phi = Math.PI * (3 - Math.sqrt(5));
  const sceneStage = document.querySelector(".scene-stage");
  const dimensionSlider = document.getElementById("dimension-slider");
  const dimensionValue = document.getElementById("dimension-value");
  let dimensionTarget = 0;
  let dimensionCurrent = 0;
  const hypercubeVertices = Array.from({ length: 16 }, (_, index) => ({
    x: index & 1 ? 1 : -1,
    y: index & 2 ? 1 : -1,
    z: index & 4 ? 1 : -1,
    w: index & 8 ? 1 : -1
  }));
  const hypercubeEdges = [];
  for (let index = 0; index < 16; index++) {
    for (let axis = 0; axis < 4; axis++) {
      const other = index ^ (1 << axis);
      if (index < other) hypercubeEdges.push({ a: index, b: other, axis });
    }
  }
  const orbitRings = [
    { radius: 1.37, rx: .3, ry: .12, rz: -.22, speed: .006, phase: .2, color: "105,240,212" },
    { radius: 1.22, rx: 1.05, ry: -.2, rz: .48, speed: -.008, phase: 2.1, color: "216,255,104" },
    { radius: 1.48, rx: .75, ry: .82, rz: -.12, speed: .004, phase: 4.2, color: "123,140,255" }
  ];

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

  const signalLinks = links.filter((_, index) => index % 9 === 0).slice(0, 16);
  for (let i = 0; i < 130; i++) stars.push({ x: Math.random(), y: Math.random(), z: Math.random(), r: Math.random() * 1.5 + .2, a: Math.random() * .45 + .08 });

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    const mobileVisual = document.querySelector(".mobile-dimension-visual");
    if (mobileVisual && width < 900) {
      const visualRect = mobileVisual.getBoundingClientRect();
      mobileSceneX = visualRect.left - rect.left + visualRect.width / 2;
      mobileSceneY = visualRect.top - rect.top + visualRect.height / 2;
    }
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

  function rotateLocal(point, rx, ry, rz) {
    let { x, y, z } = point;
    let c = Math.cos(rx), s = Math.sin(rx);
    [y, z] = [y * c - z * s, y * s + z * c];
    c = Math.cos(ry); s = Math.sin(ry);
    [x, z] = [x * c - z * s, x * s + z * c];
    c = Math.cos(rz); s = Math.sin(rz);
    [x, y] = [x * c - y * s, x * s + y * c];
    return { x, y, z };
  }

  function project(point) {
    const mobile = width < 900;
    const sceneX = mobile ? mobileSceneX : width * .72;
    const sceneY = mobile ? mobileSceneY : height * .47;
    const scaleBase = Math.min(width * (mobile ? .42 : .29), height * (mobile ? .25 : .36)) * (1 + heroTravel * .16);
    const perspective = 2.8 / (3.35 - point.z);
    return { x: sceneX + point.x * scaleBase * perspective, y: sceneY + point.y * scaleBase * perspective, z: point.z, s: perspective };
  }

  function drawOrbitRing(ring, index) {
    const samples = 104;
    let previous = null;
    for (let i = 0; i <= samples; i++) {
      const angle = i / samples * Math.PI * 2;
      const local = rotateLocal({ x: Math.cos(angle) * ring.radius, y: 0, z: Math.sin(angle) * ring.radius }, ring.rx, ring.ry, ring.rz);
      const point = project(rotate(local));
      if (previous) {
        const alpha = Math.max(.025, (point.z + 1.5) * .075);
        ctx.beginPath(); ctx.moveTo(previous.x, previous.y); ctx.lineTo(point.x, point.y);
        ctx.strokeStyle = `rgba(${ring.color},${alpha})`; ctx.lineWidth = index === 1 ? 1 : .7; ctx.stroke();
      }
      previous = point;
    }
    const angle = frame * ring.speed + ring.phase;
    const satelliteLocal = rotateLocal({ x: Math.cos(angle) * ring.radius, y: 0, z: Math.sin(angle) * ring.radius }, ring.rx, ring.ry, ring.rz);
    const satellite = project(rotate(satelliteLocal));
    const glow = ctx.createRadialGradient(satellite.x, satellite.y, 0, satellite.x, satellite.y, 18);
    glow.addColorStop(0, `rgba(${ring.color},.95)`); glow.addColorStop(.2, `rgba(${ring.color},.35)`); glow.addColorStop(1, `rgba(${ring.color},0)`);
    ctx.fillStyle = glow; ctx.fillRect(satellite.x - 18, satellite.y - 18, 36, 36);
    ctx.beginPath(); ctx.arc(satellite.x, satellite.y, 2.4, 0, Math.PI * 2); ctx.fillStyle = `rgb(${ring.color})`; ctx.fill();
  }

  function drawHypercube() {
    dimensionCurrent += (dimensionTarget - dimensionCurrent) * (reducedMotion ? 1 : .065);
    const motion = reducedMotion ? 0 : frame;
    const xwAngle = .4 + dimensionCurrent * Math.PI * 1.8 + motion * .0023;
    const ywAngle = .3 + dimensionCurrent * Math.PI * .95 + motion * .0015;
    const zwAngle = -.22 + dimensionCurrent * Math.PI * .55;
    const mobile = width < 900;
    const projected = hypercubeVertices.map(vertex => {
      let { x, y, z, w } = vertex;
      let c = Math.cos(xwAngle), s = Math.sin(xwAngle);
      [x, w] = [x * c - w * s, x * s + w * c];
      c = Math.cos(ywAngle); s = Math.sin(ywAngle);
      [y, w] = [y * c - w * s, y * s + w * c];
      c = Math.cos(zwAngle); s = Math.sin(zwAngle);
      [z, w] = [z * c - w * s, z * s + w * c];
      const fourthPerspective = 2.65 / (3.35 - w);
      const size = mobile ? .55 : .7;
      const point = project(rotate({ x: x * fourthPerspective * size, y: y * fourthPerspective * size, z: z * fourthPerspective * size }));
      return { ...point, w };
    });

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    hypercubeEdges
      .map(edge => ({ ...edge, depth: (projected[edge.a].z + projected[edge.b].z) / 2 }))
      .sort((a, b) => a.depth - b.depth)
      .forEach(edge => {
        const p1 = projected[edge.a], p2 = projected[edge.b];
        const forward = Math.max(0, Math.min(1, (edge.depth + 1.5) / 3));
        const alpha = (mobile ? .96 : .8) * (.42 + forward * .58);
        const color = edge.axis === 3 ? `rgba(216,255,104,${alpha})` : edge.axis === 2 ? `rgba(185,154,255,${alpha * .88})` : `rgba(105,240,212,${alpha * .92})`;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = color; ctx.lineWidth = mobile ? (edge.axis === 3 ? 2.4 : 1.8) : (edge.axis === 3 ? 1.75 : 1.3);
        ctx.shadowBlur = edge.axis === 3 ? 16 : 11;
        ctx.shadowColor = edge.axis === 3 ? "rgba(216,255,104,.65)" : "rgba(105,240,212,.48)";
        ctx.stroke();
      });
    ctx.shadowBlur = 12;
    projected.forEach((point, index) => {
      const radius = index & 8 ? 3.1 : 2.3;
      ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = index & 8 ? "rgba(216,255,104,.95)" : "rgba(157,247,233,.85)";
      ctx.shadowColor = index & 8 ? "#d8ff68" : "#69f0d4";
      ctx.fill();
    });
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    stars.forEach(star => {
      const drift = (frame * (.015 + star.z * .025)) % (width + 40);
      const x = (star.x * width - drift + width + 40) % (width + 40) - 20;
      ctx.beginPath(); ctx.arc(x, star.y * height, star.r * (.6 + star.z * .7), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(205,224,218,${star.a})`; ctx.fill();
    });

    ctx.save();
    if (width < 900) ctx.globalAlpha = .37;
    if (!dragging && !reducedMotion) targetY += .0017;
    rotationX += (targetX - rotationX) * .055;
    rotationY += (targetY - rotationY) * .055;

    orbitRings.forEach(drawOrbitRing);
    const points = nodes.map(node => project(rotate(node)));
    links.forEach(([a, b]) => {
      const p1 = points[a], p2 = points[b];
      const alpha = Math.max(.025, ((p1.z + p2.z) / 2 + 1.2) * .13);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = `rgba(105,240,212,${alpha})`; ctx.lineWidth = .65; ctx.stroke();
    });

    signalLinks.forEach(([a, b], index) => {
      const p1 = points[a], p2 = points[b];
      const t = (frame * .009 + index * .17) % 1;
      const x = p1.x + (p2.x - p1.x) * t;
      const y = p1.y + (p2.y - p1.y) * t;
      const radius = 9 + Math.max(0, p1.z) * 4;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, index % 3 ? "rgba(105,240,212,.95)" : "rgba(216,255,104,.95)");
      glow.addColorStop(1, "rgba(105,240,212,0)");
      ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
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
    gradient.addColorStop(0, "rgba(105,240,212,.16)"); gradient.addColorStop(.28, "rgba(70,115,145,.08)"); gradient.addColorStop(1, "rgba(105,240,212,0)");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
    ctx.beginPath(); ctx.arc(center.x, center.y, 18 + Math.sin(frame * .025) * 3, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(216,255,104,.28)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
    drawHypercube();
    frame++;
    if (!reducedMotion) requestAnimationFrame(draw);
  }

  function pointerDown(event) { dragging = true; lastX = event.clientX; lastY = event.clientY; canvas.setPointerCapture?.(event.pointerId); }
  function pointerMove(event) {
    const px = event.clientX / Math.max(width, 1) - .5;
    const py = event.clientY / Math.max(height, 1) - .5;
    if (sceneStage) {
      sceneStage.style.setProperty("--scene-x", `${px * 7}deg`);
      sceneStage.style.setProperty("--scene-y", `${py * -5}deg`);
    }
    if (!dragging) {
      targetY += px * .003; targetX = Math.max(-.55, Math.min(.4, -.12 + py * .26)); return;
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
  dimensionSlider?.addEventListener("input", event => {
    dimensionTarget = Number(event.target.value) / 100;
    dimensionValue.textContent = String(event.target.value).padStart(2, "0");
    event.target.style.setProperty("--dimension-progress", `${event.target.value}%`);
    if (reducedMotion) draw();
  });
  window.addEventListener("resize", resize, { passive: true });
  document.fonts?.ready.then(resize);
  window.addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? window.scrollY / max : 0;
    document.querySelector(".scroll-progress").style.width = `${progress * 100}%`;
    heroTravel = Math.max(0, Math.min(1, window.scrollY / Math.max(window.innerHeight, 1)));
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
        card.style.setProperty("--mx", `${(x + .5) * 100}%`);
        card.style.setProperty("--my", `${(y + .5) * 100}%`);
        const strength = card.classList.contains("project-card") ? 5.5 : 3.5;
        card.style.transform = `perspective(1100px) rotateX(${-y * strength}deg) rotateY(${x * strength}deg) translateY(-4px) translateZ(0)`;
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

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
    centerX = stageRect ? stageRect.left - rect.left + stageRect.width / 2 : width * .5;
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
    const scale = Math.min(mobile ? width * .46 : width * .29, mobile ? 184 : height * .35);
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
  let resizeTimer;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 140);
  }, { passive: true });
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

  const metricElements = document.querySelectorAll("[data-count]");
  if (!reducedMotion && metricElements.length) {
    metricElements.forEach(element => {
      element.textContent = `0${element.dataset.suffix || ""}`;
    });
    const metricObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      const target = Number(element.dataset.count || 0);
      const suffix = element.dataset.suffix || "";
      const startedAt = performance.now();
      const duration = 1250;
      const update = now => {
        const progress = Math.min(1, (now - startedAt) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        element.textContent = `${Math.round(target * eased)}${suffix}`;
        if (progress < 1) requestAnimationFrame(update);
      };
      requestAnimationFrame(update);
      metricObserver.unobserve(element);
    }), { threshold: .6 });
    metricElements.forEach(element => metricObserver.observe(element));
  }

  const cursorGlow = document.querySelector(".cursor-glow");
  if (cursorGlow && !reducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    window.addEventListener("pointermove", event => {
      cursorGlow.style.setProperty("--cx", `${event.clientX}px`);
      cursorGlow.style.setProperty("--cy", `${event.clientY}px`);
      cursorGlow.classList.add("active");
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", () => cursorGlow.classList.remove("active"));
  }

  const themeToggle = document.querySelector(".theme-toggle");
  const applyTheme = theme => {
    const light = theme === "light";
    document.documentElement.dataset.theme = theme;
    themeToggle?.setAttribute("aria-pressed", String(light));
    themeToggle?.setAttribute("aria-label", `Switch to ${light ? "dark" : "light"} theme`);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    themeMeta?.setAttribute("content", light ? "#edf2ee" : "#07090f");
  };
  applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  themeToggle?.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(nextTheme);
    try { localStorage.setItem("shyam-theme", nextTheme); } catch (error) {}
  });

  const phoneButton = document.querySelector(".contact-phone");
  phoneButton?.addEventListener("click", async () => {
    const phone = phoneButton.dataset.phone || phoneButton.childNodes[0]?.textContent?.trim() || "";
    const hint = phoneButton.querySelector(".copy-hint");
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(phone);
      } else {
        const field = document.createElement("textarea");
        field.value = phone;
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        document.execCommand("copy");
        field.remove();
      }
      phoneButton.classList.add("copied");
      if (hint) hint.textContent = "Copied!";
      window.setTimeout(() => {
        phoneButton.classList.remove("copied");
        if (hint) hint.textContent = "click to copy";
      }, 1800);
    } catch (error) {
      if (hint) hint.textContent = "Copy unavailable";
    }
  });

  const githubPanel = document.querySelector("[data-github-user]");
  async function loadGithubActivity() {
    if (!githubPanel) return;
    const username = githubPanel.dataset.githubUser;
    const recent = document.getElementById("github-recent");
    try {
      const [profileResponse, reposResponse] = await Promise.all([
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers: { Accept: "application/vnd.github+json" } }),
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=100&type=owner`, { headers: { Accept: "application/vnd.github+json" } })
      ]);
      if (!profileResponse.ok || !reposResponse.ok) throw new Error("GitHub activity unavailable");
      const profile = await profileResponse.json();
      const repos = await reposResponse.json();
      const originalRepos = repos.filter(repo => !repo.fork);
      const totalStars = originalRepos.reduce((sum, repo) => sum + Number(repo.stargazers_count || 0), 0);
      document.getElementById("github-repos").textContent = String(profile.public_repos ?? originalRepos.length);
      document.getElementById("github-stars").textContent = String(totalStars);
      document.getElementById("github-followers").textContent = String(profile.followers ?? 0);
      recent.replaceChildren(...originalRepos.slice(0, 3).map(repo => {
        const link = document.createElement("a");
        link.className = "github-repo";
        link.href = repo.html_url;
        link.target = "_blank";
        link.rel = "noreferrer";
        const name = document.createElement("span");
        name.textContent = repo.name;
        const date = document.createElement("span");
        date.textContent = `Updated ${new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(new Date(repo.pushed_at))}`;
        link.append(name, date);
        return link;
      }));
      if (!recent.children.length) recent.innerHTML = '<a class="github-repo" href="https://github.com/adshyam" target="_blank" rel="noreferrer"><span>Explore public work</span><span>GitHub ↗</span></a>';
    } catch (error) {
      recent.innerHTML = '<a class="github-repo" href="https://github.com/adshyam" target="_blank" rel="noreferrer"><span>View current repositories</span><span>GitHub ↗</span></a>';
    }
  }
  loadGithubActivity();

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

  // ── Announcement rail ────────────────────────────────────
  const signalBar = document.querySelector(".signal-bar");
  document.querySelector(".signal-bar-close")?.addEventListener("click", () => {
    document.documentElement.classList.add("bar-dismissed");
    signalBar?.setAttribute("aria-hidden", "true");
  });

  // ── Interactive AI Systems Lab ───────────────────────────
  const labConsole = document.querySelector("[data-lab-console]");
  const labModes = {
    reason: {
      command: "reasoning_agent",
      overline: "01 / REASON",
      code: "R-01",
      accent: "#d8ff68",
      title: "Plan before acting.",
      copy: "Decompose complex goals, select tools deliberately, validate intermediate results, and return an answer with a clear evidence trail.",
      trace: [
        ["Parse objective and constraints", "done"],
        ["Generate an executable plan", "done"],
        ["Evaluate evidence and confidence", "ready"]
      ]
    },
    retrieve: {
      command: "grounded_retrieval",
      overline: "02 / RETRIEVE",
      code: "K-02",
      accent: "#69f0d4",
      title: "Ground every answer.",
      copy: "Search vector and graph knowledge, rerank the strongest evidence, preserve source context, and answer only when the signal is trustworthy.",
      trace: [
        ["Route query across knowledge stores", "done"],
        ["Rerank passages and graph paths", "done"],
        ["Compose a source-grounded response", "ready"]
      ]
    },
    perceive: {
      command: "multimodal_pipeline",
      overline: "03 / PERCEIVE",
      code: "M-03",
      accent: "#8a96ff",
      title: "Read beyond language.",
      copy: "Combine text, document structure, vision, sentiment, and time-series signals to reveal patterns that a single modality would miss.",
      trace: [
        ["Align text, vision, and signal inputs", "done"],
        ["Extract cross-modal representations", "done"],
        ["Score patterns against evaluation set", "ready"]
      ]
    }
  };

  function activateLabMode(modeName) {
    const mode = labModes[modeName];
    if (!mode || !labConsole) return;
    labConsole.closest(".capability-lab")?.style.setProperty("--lab-accent", mode.accent);
    document.querySelectorAll("[data-lab-mode]").forEach(button => {
      button.setAttribute("aria-selected", String(button.dataset.labMode === modeName));
    });
    document.getElementById("lab-command").textContent = mode.command;
    document.getElementById("lab-overline").textContent = mode.overline;
    document.getElementById("lab-mode-code").textContent = mode.code;
    document.getElementById("lab-mode-title").textContent = mode.title;
    document.getElementById("lab-mode-copy").textContent = mode.copy;

    const output = document.getElementById("lab-output");
    output.replaceChildren(...mode.trace.map(([label, state], index) => {
      const line = document.createElement("span");
      line.className = "trace-enter";
      line.style.animationDelay = reducedMotion ? "0ms" : `${index * 90}ms`;
      const number = document.createElement("i");
      number.textContent = String(index + 1).padStart(2, "0");
      const textNode = document.createTextNode(label);
      const status = document.createElement("b");
      status.textContent = state;
      line.append(number, textNode, status);
      return line;
    }));

    if (!reducedMotion) {
      ["lab-overline", "lab-mode-title", "lab-mode-copy"].forEach((id, index) => {
        document.getElementById(id)?.animate([
          { opacity: 0, transform: "translateY(12px)" },
          { opacity: 1, transform: "translateY(0)" }
        ], { duration: 420, delay: index * 45, easing: "cubic-bezier(.2,.8,.2,1)" });
      });
    }
  }

  document.querySelectorAll("[data-lab-mode]").forEach(button => {
    button.addEventListener("click", () => activateLabMode(button.dataset.labMode));
  });

  if (labConsole && !reducedMotion && window.matchMedia("(hover: hover)").matches) {
    labConsole.addEventListener("pointermove", event => {
      const rect = labConsole.getBoundingClientRect();
      labConsole.style.setProperty("--lx", `${((event.clientX - rect.left) / rect.width) * 100}%`);
      labConsole.style.setProperty("--ly", `${((event.clientY - rect.top) / rect.height) * 100}%`);
    }, { passive: true });
  }

  document.getElementById("year").textContent = new Date().getFullYear();
  resize();
  draw();

  // ── Page loader ──────────────────────────────────────────
  const loader = document.querySelector(".page-loader");
  if (loader) {
    window.addEventListener("load", () => {
      window.setTimeout(() => loader.classList.add("done"), 750);
    });
    window.setTimeout(() => loader.classList.add("done"), 2200);
  }

  // ── Typewriter morphing text ──────────────────────────────
  const typewriterEl = document.querySelector(".typewriter");
  if (typewriterEl && !reducedMotion) {
    const words = JSON.parse(typewriterEl.dataset.words || '["reason."]');
    const cursor = document.createElement("span");
    cursor.className = "typewriter-cursor";
    cursor.setAttribute("aria-hidden", "true");
    typewriterEl.insertAdjacentElement("afterend", cursor);
    let wordIndex = 0;
    let charIndex = words[0].length;
    let deleting = false;
    let paused = false;

    function typeStep() {
      const current = words[wordIndex];
      if (paused) {
        paused = false;
        window.setTimeout(typeStep, 1600);
        return;
      }
      if (!deleting) {
        if (charIndex < current.length) {
          typewriterEl.textContent = current.slice(0, ++charIndex);
          window.setTimeout(typeStep, 95 + Math.random() * 55);
        } else {
          paused = true;
          deleting = true;
          window.setTimeout(typeStep, 1600);
        }
      } else {
        if (charIndex > 0) {
          typewriterEl.textContent = current.slice(0, --charIndex);
          window.setTimeout(typeStep, 52);
        } else {
          deleting = false;
          wordIndex = (wordIndex + 1) % words.length;
          window.setTimeout(typeStep, 320);
        }
      }
    }
    window.setTimeout(typeStep, 2800);
  }

  // ── Active nav section highlighting ──────────────────────
  const navLinks = document.querySelectorAll(".nav-links a[href^='#']");
  const sections = Array.from(navLinks).map(link => document.querySelector(link.getAttribute("href"))).filter(Boolean);
  const navObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => link.classList.remove("nav-active"));
        const active = document.querySelector(`.nav-links a[href='#${entry.target.id}']`);
        active?.classList.add("nav-active");
      }
    });
  }, { rootMargin: "-40% 0px -55% 0px", threshold: 0 });
  sections.forEach(section => navObserver.observe(section));

  // ── Timeline draw animation ───────────────────────────────
  const timeline = document.querySelector(".timeline");
  if (timeline) {
    const timelineObserver = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        timeline.classList.add("drawn");
        timelineObserver.disconnect();
      }
    }, { threshold: .08 });
    timelineObserver.observe(timeline);
  }

  // ── Back to top button ────────────────────────────────────
  const backToTop = document.querySelector(".back-to-top");
  if (backToTop) {
    window.addEventListener("scroll", () => {
      backToTop.classList.toggle("visible", window.scrollY > 500);
    }, { passive: true });
    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
})();

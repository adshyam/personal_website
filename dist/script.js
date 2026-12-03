(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── 1. Interactive 3D Neural Field Canvas ─────────────────────────────── */
  const canvas = document.getElementById("neural-field");
  const ctx = canvas?.getContext("2d", { alpha: true });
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

  const particles = Array.from({ length: 112 }, (_, index) => {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const y = 1 - (index / 111) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = goldenAngle * index;
    return {
      x: Math.cos(theta) * radius,
      y,
      z: Math.sin(theta) * radius,
      seed: Math.random() * Math.PI * 2,
      size: 0.7 + Math.random() * 1.35
    };
  });

  const links = [];
  particles.forEach((a, index) => {
    const candidates = [];
    particles.slice(index + 1).forEach((b, offset) => {
      const distance = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      if (distance < 0.45) candidates.push({ index: index + offset + 1, distance });
    });
    candidates.sort((a, b) => a.distance - b.distance).slice(0, 3).forEach(item => links.push([index, item.index]));
  });

  const stars = Array.from({ length: 130 }, () => ({
    x: Math.random(),
    y: Math.random(),
    depth: Math.random(),
    size: 0.25 + Math.random() * 1.15,
    alpha: 0.06 + Math.random() * 0.3
  }));

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    centerX = width < 1120 ? width * 0.5 : width * 0.72;
    centerY = height * 0.47;
  }

  function rotatePoint(point) {
    const ay = frame * 0.0018 + pointerX * 0.48;
    const ax = -0.14 + pointerY * 0.22;
    const cy = Math.cos(ay);
    const sy = Math.sin(ay);
    const cx = Math.cos(ax);
    const sx = Math.sin(ax);
    const x = point.x * cy - point.z * sy;
    const z = point.x * sy + point.z * cy;
    return { x, y: point.y * cx - z * sx, z: point.y * sx + z * cx };
  }

  function projectPoint(point) {
    const mobile = width < 900;
    const scale = Math.min(mobile ? width * 0.42 : width * 0.27, mobile ? 170 : height * 0.34);
    const perspective = 2.7 / (3.45 - point.z);
    return {
      x: centerX + point.x * scale * perspective,
      y: centerY + point.y * scale * perspective,
      z: point.z,
      scale: perspective
    };
  }

  function drawGlow(x, y, radius, color) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "rgba(105,240,212,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function drawScene() {
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, width, height);
    pointerX += (targetX - pointerX) * 0.055;
    pointerY += (targetY - pointerY) * 0.055;

    stars.forEach(star => {
      const drift = reducedMotion ? 0 : (frame * (0.012 + star.depth * 0.022)) % (width + 30);
      const x = (star.x * width - drift + width + 30) % (width + 30) - 15;
      ctx.beginPath();
      ctx.arc(x, star.y * height, star.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(205,224,218,${star.alpha})`;
      ctx.fill();
    });

    const aura = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, Math.min(width, height) * 0.36);
    aura.addColorStop(0, "rgba(105,240,212,.14)");
    aura.addColorStop(0.28, "rgba(79,125,154,.07)");
    aura.addColorStop(1, "rgba(7,9,15,0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, width, height);

    const points = particles.map(particle => projectPoint(rotatePoint(particle)));
    ctx.save();
    ctx.globalCompositeOperation = "screen";

    links.forEach(([a, b], index) => {
      const p1 = points[a];
      const p2 = points[b];
      const depth = (p1.z + p2.z + 2) / 4;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = `rgba(105,240,212,${0.05 + depth * 0.21})`;
      ctx.lineWidth = 0.65 + depth * 0.52;
      ctx.stroke();

      if (index % 13 === 0) {
        const progress = reducedMotion ? 0.55 : (frame * 0.0088 + index * 0.071) % 1;
        const x = p1.x + (p2.x - p1.x) * progress;
        const y = p1.y + (p2.y - p1.y) * progress;
        drawGlow(x, y, 7.5, index % 2 ? "rgba(105,240,212,.84)" : "rgba(216,255,104,.8)");
      }
    });

    points
      .map((point, index) => ({ point, index }))
      .sort((a, b) => a.point.z - b.point.z)
      .forEach(({ point, index }) => {
        const pulse = reducedMotion ? 0.5 : (Math.sin(frame * 0.025 + particles[index].seed) + 1) / 2;
        const radius = particles[index].size * point.scale * (1.1 + pulse * 0.5);
        if (index % 9 === 0) drawGlow(point.x, point.y, 11 + pulse * 6, "rgba(216,255,104,.38)");
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
        ctx.fillStyle =
          index % 9 === 0
            ? `rgba(216,255,104,${0.56 + pulse * 0.34})`
            : `rgba(105,240,212,${0.25 + (point.z + 1) * 0.26})`;
        ctx.fill();
      });

    for (let ring = 0; ring < 3; ring++) {
      const wave = reducedMotion ? 0.42 + ring * 0.16 : (frame * 0.003 + ring / 3) % 1;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 34 + wave * Math.min(width < 900 ? 140 : 215, height * 0.24), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(216,255,104,${(1 - wave) * 0.11})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    frame += 1;
    if (!reducedMotion) requestAnimationFrame(drawScene);
  }

  if (canvas) {
    canvas.addEventListener("pointerdown", event => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.setPointerCapture?.(event.pointerId);
    });
    canvas.addEventListener("pointermove", event => {
      targetX = event.clientX / Math.max(width, 1) - 0.5;
      targetY = event.clientY / Math.max(height, 1) - 0.5;
      if (dragging) {
        targetX += (event.clientX - lastX) * 0.004;
        targetY += (event.clientY - lastY) * 0.004;
        lastX = event.clientX;
        lastY = event.clientY;
      }
    });
    canvas.addEventListener("pointerup", () => { dragging = false; });
    canvas.addEventListener("pointercancel", () => { dragging = false; });
    let resizeTimer;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resizeCanvas, 140);
    }, { passive: true });
    document.fonts?.ready.then(resizeCanvas);
    resizeCanvas();
    drawScene();
  }

  /* ── 2. Interactive Python & AI/ML Workbench (#lab) ────────────────────── */
  const labConsole = document.querySelector("[data-lab-console]");
  const labModes = {
    agentic: {
      filename: "agent_orchestrator.py",
      command: "agents.banking_graph --verify",
      overline: "01 / AGENTIC PYTHON",
      codeTag: "PY-01",
      accent: "#d8ff68",
      title: "Deterministic multi-agent workflows.",
      copy: "Typed Python state graphs with LangGraph, Pydantic schema contracts, iterative tool/SQL self-correction, and Langfuse trace evaluation.",
      dialValue: "96.4%",
      dialLabel: "eval pass",
      footer: ["LangGraph · Pydantic · Langfuse", "Latency 0.42s", "Eval Score 96.4%"],
      bars: [
        ["Schema Validation Pass", "99.2%", 99],
        ["Tool Self-Correction", "96.4%", 96],
        ["E2E Benchmark Coverage", "94.0%", 94]
      ],
      rawCode: `from typing import TypedDict
from pydantic import BaseModel, Field
from langgraph.graph import StateGraph, END

class Assessment(BaseModel):
    fit_score: float = Field(ge=0.0, le=1.0)
    gaps: list[str]
    evidence_ids: list[str]

class AgentState(TypedDict):
    query: str
    context: list[str]
    result: Assessment | None
    retries: int

def validate_node(state: AgentState) -> str:
    if state["result"] and state["result"].evidence_ids:
        return END
    return "plan_and_retrieve" if state["retries"] < 2 else END

graph = StateGraph(AgentState)
graph.add_conditional_edges("verify", validate_node)`,
      htmlCode: `<span class="tok-kw">from</span> typing <span class="tok-kw">import</span> <span class="tok-cls">TypedDict</span>
<span class="tok-kw">from</span> pydantic <span class="tok-kw">import</span> <span class="tok-cls">BaseModel</span>, <span class="tok-fn">Field</span>
<span class="tok-kw">from</span> langgraph.graph <span class="tok-kw">import</span> <span class="tok-cls">StateGraph</span>, END

<span class="tok-kw">class</span> <span class="tok-cls">Assessment</span>(BaseModel):
    fit_score: <span class="tok-cls">float</span> = <span class="tok-fn">Field</span>(ge=<span class="tok-num">0.0</span>, le=<span class="tok-num">1.0</span>)
    gaps: <span class="tok-cls">list</span>[<span class="tok-cls">str</span>]
    evidence_ids: <span class="tok-cls">list</span>[<span class="tok-cls">str</span>]

<span class="tok-kw">class</span> <span class="tok-cls">AgentState</span>(TypedDict):
    query: <span class="tok-cls">str</span>; context: <span class="tok-cls">list</span>[<span class="tok-cls">str</span>]
    result: <span class="tok-cls">Assessment</span> | <span class="tok-kw">None</span>; retries: <span class="tok-cls">int</span>

<span class="tok-kw">def</span> <span class="tok-fn">validate_node</span>(state: <span class="tok-cls">AgentState</span>) -&gt; <span class="tok-cls">str</span>:
    <span class="tok-kw">if</span> state[<span class="tok-str">"result"</span>] <span class="tok-kw">and</span> state[<span class="tok-str">"result"</span>].evidence_ids:
        <span class="tok-kw">return</span> END
    <span class="tok-kw">return</span> <span class="tok-str">"plan_and_retrieve"</span> <span class="tok-kw">if</span> state[<span class="tok-str">"retries"</span>] &lt; <span class="tok-num">2</span> <span class="tok-kw">else</span> END

graph = <span class="tok-cls">StateGraph</span>(AgentState)
graph.<span class="tok-fn">add_conditional_edges</span>(<span class="tok-str">"verify"</span>, validate_node)`,
      trace: [
        ["Parse banking Fit/Delta objective & strict Pydantic schema", "18ms · done"],
        ["Route RAG + PostgreSQL + REST tools via LangGraph state", "214ms · done"],
        ["Verify evidence citations & log trace to Langfuse", "188ms · pass"]
      ]
    },
    retrieval: {
      filename: "leann_graph_rag.py",
      command: "retrieval.leann_hybrid --bench",
      overline: "02 / VECTOR & GRAPH RAG",
      codeTag: "PY-02",
      accent: "#69f0d4",
      title: "Half the vector footprint. Graph-grounded answers.",
      copy: "LeaNN storage-optimized approximate nearest-neighbor search fused with GLiNER zero-shot NER and Neo4j Graph RAG for 30+ page enterprise documents.",
      dialValue: "-50%",
      dialLabel: "storage cut",
      footer: ["LeaNN · FAISS · Neo4j · GLiNER", "Recall@10 Parity", "Memory -50%"],
      bars: [
        ["Embedding Storage Saved", "50%+", 88],
        ["Recall Parity vs HNSW", "98.1%", 98],
        ["Graph Grounding Precision", "95.3%", 95]
      ],
      rawCode: `import numpy as np
from neo4j import GraphDatabase

def hybrid_graph_rag(query_vec: np.ndarray, entities: list[str], top_k: int = 8):
    # 1. LeaNN low-storage ANN retrieval (>50% memory reduction vs FAISS/HNSW)
    dense_hits = leann_index.search(query_vec, k=top_k, ef_search=64)

    # 2. Traverse Neo4j entity neighborhood extracted via GLiNER NER
    cypher = """
    MATCH (e:Entity)-[r*1..2]-(ctx:Chunk)
    WHERE e.name IN $entities
    RETURN ctx.id AS id, ctx.text AS text, count(r) AS hops
    LIMIT 12
    """
    graph_hits = neo4j_session.run(cypher, entities=entities).data()
    return reciprocal_rank_fusion(dense_hits, graph_hits, k=60)`,
      htmlCode: `<span class="tok-kw">import</span> numpy <span class="tok-kw">as</span> np
<span class="tok-kw">from</span> neo4j <span class="tok-kw">import</span> <span class="tok-cls">GraphDatabase</span>

<span class="tok-kw">def</span> <span class="tok-fn">hybrid_graph_rag</span>(q_vec: np.ndarray, entities: <span class="tok-cls">list</span>[<span class="tok-cls">str</span>]):
    <span class="tok-cm"># 1. LeaNN low-storage ANN (-50% RAM vs FAISS / HNSW)</span>
    dense = leann_index.<span class="tok-fn">search</span>(q_vec, k=<span class="tok-num">8</span>, ef_search=<span class="tok-num">64</span>)

    <span class="tok-cm"># 2. Traverse Neo4j entity graph built with GLiNER NER</span>
    cypher = <span class="tok-str">"""
    MATCH (e:Entity)-[r*1..2]-(ctx:Chunk)
    WHERE e.name IN $entities
    RETURN ctx.id AS id, ctx.text AS text LIMIT 12
    """</span>
    graph = neo4j_session.<span class="tok-fn">run</span>(cypher, entities=entities).<span class="tok-fn">data</span>()
    <span class="tok-kw">return</span> <span class="tok-fn">reciprocal_rank_fusion</span>(dense, graph, k=<span class="tok-num">60</span>)`,
      trace: [
        ["Query LeaNN quantized graph index (-50% RAM footprint)", "12ms · done"],
        ["Extract zero-shot entities with GLiNER & traverse Neo4j", "39ms · done"],
        ["Fuse & rerank top evidence passages via RRF", "14ms · ready"]
      ]
    },
    vision: {
      filename: "vision_docai_pipeline.py",
      command: "vision.eval_channel_attn --gpu",
      overline: "03 / DEEP LEARNING & VISION",
      codeTag: "PY-03",
      accent: "#ffbe5c",
      title: "From 70% to 94% accuracy in visual AI.",
      copy: "Custom PyTorch VGG19 channel-attention networks with focal loss, Detectron2 segmentation, OpenCV video pipelines, and custom GCP Document AI parsers.",
      dialValue: "94%",
      dialLabel: "doc ai acc",
      footer: ["PyTorch · OpenCV · GCP DocAI", "Lift +24 pts", "Focal Loss Balanced"],
      bars: [
        ["Medical DocAI Accuracy", "94.0%", 94],
        ["Baseline OCR Prior", "70.0%", 70],
        ["Multi-Head CV F1-Score", "92.6%", 93]
      ],
      rawCode: `import torch
import torch.nn as nn

class ChannelAttention(nn.Module):
    def __init__(self, channels: int, reduction: int = 16):
        super().__init__()
        self.pool = nn.AdaptiveAvgPool2d(1)
        self.fc = nn.Sequential(
            nn.Linear(channels, channels // reduction, bias=False),
            nn.ReLU(inplace=True),
            nn.Linear(channels // reduction, channels, bias=False),
            nn.Sigmoid(),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        b, c, _, _ = x.shape
        weights = self.fc(self.pool(x).view(b, c)).view(b, c, 1, 1)
        return x * weights  # Multi-head VGG19 + Focal Loss`,
      htmlCode: `<span class="tok-kw">import</span> torch
<span class="tok-kw">import</span> torch.nn <span class="tok-kw">as</span> nn

<span class="tok-kw">class</span> <span class="tok-cls">ChannelAttention</span>(nn.Module):
    <span class="tok-kw">def</span> <span class="tok-fn">__init__</span>(self, channels: <span class="tok-cls">int</span>, reduction: <span class="tok-cls">int</span> = <span class="tok-num">16</span>):
        <span class="tok-fn">super</span>().<span class="tok-fn">__init__</span>()
        self.pool = nn.<span class="tok-cls">AdaptiveAvgPool2d</span>(<span class="tok-num">1</span>)
        self.fc = nn.<span class="tok-cls">Sequential</span>(
            nn.<span class="tok-cls">Linear</span>(channels, channels // reduction, bias=<span class="tok-kw">False</span>),
            nn.<span class="tok-cls">ReLU</span>(inplace=<span class="tok-kw">True</span>),
            nn.<span class="tok-cls">Linear</span>(channels // reduction, channels, bias=<span class="tok-kw">False</span>),
            nn.<span class="tok-cls">Sigmoid</span>(),
        )

    <span class="tok-kw">def</span> <span class="tok-fn">forward</span>(self, x: torch.Tensor) -&gt; torch.Tensor:
        b, c, _, _ = x.shape
        w = self.<span class="tok-fn">fc</span>(self.<span class="tok-fn">pool</span>(x).<span class="tok-fn">view</span>(b, c)).<span class="tok-fn">view</span>(b, c, <span class="tok-num">1</span>, <span class="tok-num">1</span>)
        <span class="tok-kw">return</span> x * w  <span class="tok-cm"># Multi-head VGG19 + Focal Loss</span>`,
      trace: [
        ["Ingest scanned medical forms & camera frames via OpenCV", "29ms · done"],
        ["Run Channel-Attention CNN + custom GCP Document AI parser", "84ms · done"],
        ["Validate extraction fields (70% -> 94% accuracy lift)", "11ms · verified"]
      ]
    },
    quant: {
      filename: "quant_finance_pipeline.py",
      command: "quant_finance.signal --backtest",
      overline: "04 / PHD PROJECT · QUANT FINANCE",
      codeTag: "PY-04",
      accent: "#8d9eff",
      title: "Quant Finance: timestamp-safe multimodal signals.",
      copy: "PhD Research Assistant project at USM uniting event-aware LLM intelligence, FinBERT multimodal forecasting, and computer-vision candlestick backtesting.",
      dialValue: "0-Leak",
      dialLabel: "time safe",
      footer: ["Quant Finance · FinBERT · CV", "3 Research Pillars", "Cross-Sectional Rank"],
      bars: [
        ["Timestamp Leakage Guard", "100%", 100],
        ["Event Evidence Grounding", "97.5%", 98],
        ["Multimodal Signal Lift", "89.0%", 89]
      ],
      rawCode: `import pandas as pd
import numpy as np

def build_multimodal_signal(events: pd.DataFrame, prices: pd.DataFrame) -> pd.DataFrame:
    # Strict point-in-time merge prevents look-ahead leakage
    aligned = pd.merge_asof(
        events.sort_values("published_utc"),
        prices.sort_values("bar_utc"),
        left_on="published_utc", right_on="bar_utc",
        by="ticker", direction="backward",
    )
    # Fuse FinBERT sentiment + LLM event polarity + CV candlestick embedding
    features = np.hstack([aligned[["finbert_z", "event_shock"]], vision_emb])
    aligned["alpha_rank"] = xgb_ranker.predict(features)
    return aligned.groupby("trade_date")["alpha_rank"].rank(pct=True)`,
      htmlCode: `<span class="tok-kw">import</span> pandas <span class="tok-kw">as</span> pd
<span class="tok-kw">import</span> numpy <span class="tok-kw">as</span> np

<span class="tok-kw">def</span> <span class="tok-fn">build_signal</span>(events: pd.DataFrame, prices: pd.DataFrame):
    <span class="tok-cm"># Point-in-time merge prevents look-ahead leakage</span>
    aligned = pd.<span class="tok-fn">merge_asof</span>(
        events.<span class="tok-fn">sort_values</span>(<span class="tok-str">"published_utc"</span>),
        prices.<span class="tok-fn">sort_values</span>(<span class="tok-str">"bar_utc"</span>),
        left_on=<span class="tok-str">"published_utc"</span>, right_on=<span class="tok-str">"bar_utc"</span>,
        by=<span class="tok-str">"ticker"</span>, direction=<span class="tok-str">"backward"</span>,
    )
    <span class="tok-cm"># Fuse FinBERT + LLM event shock + CV candlestick emb</span>
    X = np.<span class="tok-fn">hstack</span>([aligned[[<span class="tok-str">"finbert_z"</span>, <span class="tok-str">"shock"</span>]], cv_emb])
    aligned[<span class="tok-str">"rank"</span>] = xgb_ranker.<span class="tok-fn">predict</span>(X)
    <span class="tok-kw">return</span> aligned.<span class="tok-fn">groupby</span>(<span class="tok-str">"date"</span>)[<span class="tok-str">"rank"</span>].<span class="tok-fn">rank</span>(pct=<span class="tok-kw">True</span>)`,
      trace: [
        ["Deduplicate corporate events with strict UTC timestamp guard", "34ms · done"],
        ["Score FinBERT sentiment & extract candlestick vision tensor", "112ms · done"],
        ["Generate cross-sectional rank for backtest evaluation", "26ms · ready"]
      ]
    }
  };

  let currentLabMode = "agentic";
  let traceTimers = [];

  function clearTraceTimers() {
    traceTimers.forEach(id => window.clearTimeout(id));
    traceTimers = [];
  }

  function renderTrace(mode, animateSteps = false) {
    const output = document.getElementById("lab-output");
    const statusPill = document.getElementById("lab-trace-status");
    if (!output) return;
    clearTraceTimers();

    if (!animateSteps || reducedMotion) {
      if (statusPill) {
        statusPill.textContent = "VERIFIED";
        statusPill.classList.remove("is-running");
      }
      output.replaceChildren(
        ...mode.trace.map(([label, state], index) => {
          const row = document.createElement("div");
          row.className = "trace-row trace-enter";
          row.style.animationDelay = reducedMotion ? "0ms" : `${index * 70}ms`;
          const num = document.createElement("i");
          num.textContent = String(index + 1).padStart(2, "0");
          const txt = document.createElement("span");
          txt.textContent = label;
          const badge = document.createElement("b");
          badge.textContent = state;
          row.append(num, txt, badge);
          return row;
        })
      );
      return;
    }

    if (statusPill) {
      statusPill.textContent = "EXECUTING…";
      statusPill.classList.add("is-running");
    }
    output.replaceChildren();
    mode.trace.forEach(([label, state], index) => {
      const id = window.setTimeout(() => {
        const row = document.createElement("div");
        row.className = "trace-row trace-enter";
        const num = document.createElement("i");
        num.textContent = String(index + 1).padStart(2, "0");
        const txt = document.createElement("span");
        txt.textContent = label;
        const badge = document.createElement("b");
        badge.textContent = state;
        row.append(num, txt, badge);
        output.appendChild(row);
        if (index === mode.trace.length - 1 && statusPill) {
          statusPill.textContent = "VERIFIED";
          statusPill.classList.remove("is-running");
        }
      }, 180 + index * 280);
      traceTimers.push(id);
    });
  }

  function activateLabMode(modeName, runAnimated = false) {
    const mode = labModes[modeName];
    if (!mode || !labConsole) return;
    currentLabMode = modeName;

    labConsole.closest(".capability-lab")?.style.setProperty("--lab-accent", mode.accent);
    document.querySelectorAll("[data-lab-mode]").forEach(btn => {
      btn.setAttribute("aria-selected", String(btn.dataset.labMode === modeName));
    });

    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };

    setText("lab-filename", mode.filename);
    setText("lab-command", mode.command);
    setText("lab-overline", mode.overline);
    setText("lab-mode-code", mode.codeTag);
    setText("lab-mode-title", mode.title);
    setText("lab-mode-copy", mode.copy);
    setText("lab-dial-value", mode.dialValue);
    setText("lab-dial-label", mode.dialLabel);
    setText("lab-footer-left", mode.footer[0]);
    setText("lab-footer-mid", mode.footer[1]);
    setText("lab-footer-right", mode.footer[2]);

    const codeEl = document.querySelector("#lab-code code");
    if (codeEl) codeEl.innerHTML = mode.htmlCode;

    const barsContainer = document.getElementById("lab-bars");
    if (barsContainer) {
      barsContainer.replaceChildren(
        ...mode.bars.map(([label, val, pct]) => {
          const item = document.createElement("div");
          item.className = "t-bar-item";
          const head = document.createElement("div");
          head.className = "t-bar-head";
          const name = document.createElement("span");
          name.textContent = label;
          const strong = document.createElement("strong");
          strong.textContent = val;
          head.append(name, strong);
          const track = document.createElement("div");
          track.className = "t-bar-track";
          const fill = document.createElement("div");
          fill.className = "t-bar-fill";
          fill.style.width = `${pct}%`;
          track.appendChild(fill);
          item.append(head, track);
          return item;
        })
      );
    }

    renderTrace(mode, runAnimated);
  }

  document.querySelectorAll("[data-lab-mode]").forEach(button => {
    button.addEventListener("click", () => activateLabMode(button.dataset.labMode, false));
  });

  document.getElementById("lab-run-btn")?.addEventListener("click", () => {
    activateLabMode(currentLabMode, true);
  });

  const labCopyBtn = document.getElementById("lab-copy-btn");
  labCopyBtn?.addEventListener("click", async () => {
    const raw = labModes[currentLabMode]?.rawCode || "";
    try {
      await copyText(raw);
      labCopyBtn.textContent = "Copied!";
      window.setTimeout(() => { labCopyBtn.textContent = "Copy"; }, 1600);
    } catch {
      labCopyBtn.textContent = "Failed";
      window.setTimeout(() => { labCopyBtn.textContent = "Copy"; }, 1600);
    }
  });

  // Case study links that jump directly into the corresponding Python pattern
  document.querySelectorAll("[data-jump-mode]").forEach(link => {
    link.addEventListener("click", () => {
      const targetMode = link.dataset.jumpMode;
      if (targetMode && labModes[targetMode]) {
        window.setTimeout(() => activateLabMode(targetMode, true), 350);
      }
    });
  });

  if (labConsole) {
    activateLabMode("agentic", false);
    if (!reducedMotion && window.matchMedia("(hover: hover)").matches) {
      labConsole.addEventListener("pointermove", event => {
        const rect = labConsole.getBoundingClientRect();
        labConsole.style.setProperty("--lx", `${((event.clientX - rect.left) / rect.width) * 100}%`);
        labConsole.style.setProperty("--ly", `${((event.clientY - rect.top) / rect.height) * 100}%`);
      }, { passive: true });
    }
  }

  /* ── 3. Interactive 4-Layer Architecture Inspector ─────────────────────── */
  const archLayers = {
    "04": {
      tag: "LAYER 04 · ACTIVE",
      title: "Agent Orchestration & Evaluation",
      desc: "Multi-agent Python state machines with LangGraph, Pydantic contracts, tool routing, automated unit/E2E benchmarks, and Langfuse tracing."
    },
    "03": {
      tag: "LAYER 03 · ACTIVE",
      title: "Knowledge Graphs & Vector Retrieval",
      desc: "Hybrid Graph RAG combining LeaNN low-storage ANN indexing (-50% RAM), FAISS/HNSW, Redis Vector, Azure AI Search, GLiNER NER, and Neo4j."
    },
    "02": {
      tag: "LAYER 02 · ACTIVE",
      title: "Models, Deep Learning & Classical ML",
      desc: "PyTorch, TensorFlow, BERT/FinBERT, VGG19 Channel-Attention, Detectron2, OpenCV, Scikit-Learn, XGBoost, ARIMA, and statistical optimization."
    },
    "01": {
      tag: "LAYER 01 · ACTIVE",
      title: "Multi-Cloud & Production MLOps",
      desc: "End-to-end containerized serving and automated ETL/training across Azure (AKS/OpenAI), GCP (Vertex AI/DocAI/BigQuery), AWS (SageMaker/Lambda), Docker, MLflow, Databricks, and Airflow."
    }
  };

  function setArchLayer(layerId) {
    const info = archLayers[layerId];
    if (!info) return;
    document.querySelectorAll("[data-arch-layer]").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.archLayer === layerId);
    });
    const tag = document.querySelector(".arch-callout-tag");
    const title = document.getElementById("arch-callout-title");
    const desc = document.getElementById("arch-callout-desc");
    if (tag) tag.textContent = info.tag;
    if (title) title.textContent = info.title;
    if (desc) desc.textContent = info.desc;
  }

  document.querySelectorAll("[data-arch-layer]").forEach(btn => {
    btn.addEventListener("mouseenter", () => setArchLayer(btn.dataset.archLayer));
    btn.addEventListener("focus", () => setArchLayer(btn.dataset.archLayer));
    btn.addEventListener("click", () => setArchLayer(btn.dataset.archLayer));
  });

  /* ── 4. Interactive Expertise Domain Filter ────────────────────────────── */
  const skillFilterBtns = document.querySelectorAll("[data-skill-filter]");
  const skillCards = document.querySelectorAll("[data-skill-group]");
  skillFilterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const selected = btn.dataset.skillFilter;
      skillFilterBtns.forEach(b => b.setAttribute("aria-selected", String(b === btn)));
      skillCards.forEach(card => {
        const match = selected === "all" || card.dataset.skillGroup === selected;
        card.classList.toggle("is-filtered-out", !match);
        if (match) card.classList.add("visible");
      });
    });
  });

  /* ── 5. 60-Second Recruiter Brief Modal ────────────────────────────────── */
  const briefModal = document.getElementById("brief-modal");
  const copyBriefBtn = document.getElementById("copy-brief-btn");

  function openBriefModal() {
    if (!briefModal) return;
    briefModal.hidden = false;
    document.body.classList.add("modal-open");
    closeMobileDrawer();
    briefModal.querySelector(".brief-close")?.focus();
  }

  function closeBriefModal() {
    if (!briefModal || briefModal.hidden) return;
    briefModal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  document.querySelectorAll("[data-open-brief]").forEach(btn => {
    btn.addEventListener("click", openBriefModal);
  });
  document.querySelectorAll("[data-close-brief]").forEach(el => {
    el.addEventListener("click", closeBriefModal);
  });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeBriefModal();
      closeMobileDrawer();
    }
  });

  const recruiterSummaryText = [
    "Shyam Adhikari | Senior AI/ML & Python Engineer (9+ Years Experience)",
    "Education: PhD in Computer Science (AI, USM - In Progress) | MS in Applied AI (USD) | BS in Applied Mathematics (UNM)",
    "Core Stack: Python, SQL, PySpark, PyTorch, TensorFlow, Scikit-Learn, XGBoost, LangGraph, LangChain, Azure OpenAI, Gemini, Claude, BERT/FinBERT, OpenCV, Detectron2, Neo4j, FAISS/HNSW/LeaNN, Docker, Kubernetes, MLflow, Databricks, Airflow (Azure, GCP, AWS)",
    "Highlights: Multi-agent banking workflows (Globant/Temenos), PhD Research Assistant on Quant Finance (USM), >50% vector storage cut via LeaNN (HTC Global), 70% -> 94% medical Document AI accuracy (Cardinal Health), NLP Team Lead (Harvard in Tech), AWS SageMaker/Lambda ML (Verizon), PySpark Fraud ML (Capital One).",
    "Contact: shyamadhikari202@gmail.com | +1 513 360 8642 | Portfolio: https://shyam-adhikari.me | LinkedIn: https://www.linkedin.com/in/shyam-adhikari | GitHub: https://github.com/adshyam"
  ].join("\n");

  copyBriefBtn?.addEventListener("click", async () => {
    try {
      await copyText(recruiterSummaryText);
      copyBriefBtn.textContent = "Copied Candidate Summary ✓";
      window.setTimeout(() => { copyBriefBtn.textContent = "Copy Summary for ATS / Team"; }, 2200);
    } catch {
      copyBriefBtn.textContent = "Copy unavailable";
    }
  });

  /* ── 6. Mobile Navigation Drawer ───────────────────────────────────────── */
  const mobileToggle = document.querySelector(".mobile-menu-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");

  function closeMobileDrawer() {
    if (!mobileToggle || !mobileDrawer) return;
    mobileToggle.setAttribute("aria-expanded", "false");
    mobileDrawer.hidden = true;
    document.body.classList.remove("modal-open");
  }

  mobileToggle?.addEventListener("click", () => {
    if (!mobileDrawer) return;
    const isOpen = mobileToggle.getAttribute("aria-expanded") === "true";
    if (isOpen) {
      closeMobileDrawer();
    } else {
      mobileToggle.setAttribute("aria-expanded", "true");
      mobileDrawer.hidden = false;
      document.body.classList.add("modal-open");
    }
  });

  mobileDrawer?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMobileDrawer);
  });

  /* ── 7. Accurate Scroll-Spy, Progress Bar & Non-Overlapping Back-to-Top ── */
  const scrollProgress = document.querySelector(".scroll-progress");
  const navLinks = Array.from(document.querySelectorAll(".nav-links a[href^='#']"));
  const navTargets = navLinks
    .map(link => ({ link, section: document.querySelector(link.getAttribute("href")) }))
    .filter(item => item.section);
  const backToTop = document.querySelector(".back-to-top");

  function updateOnScroll() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
    if (scrollProgress) scrollProgress.style.width = `${progress * 100}%`;

    if (backToTop) backToTop.classList.toggle("visible", window.scrollY > 480);

    // Accurate viewport-anchor scroll-spy across all sections down to the bottom
    const anchorY = window.scrollY + window.innerHeight * 0.34;
    let activeItem = null;
    for (const item of navTargets) {
      if (item.section.offsetTop <= anchorY) activeItem = item;
    }
    navLinks.forEach(link => link.classList.remove("nav-active"));
    activeItem?.link.classList.add("nav-active");
  }

  window.addEventListener("scroll", updateOnScroll, { passive: true });
  updateOnScroll();

  backToTop?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Hide floating Back-to-Top whenever footer is visible so it never overlaps footer link
  const footer = document.querySelector(".site-footer");
  if (footer && backToTop) {
    const footerObserver = new IntersectionObserver(entries => {
      backToTop.classList.toggle("near-footer", entries[0].isIntersecting);
    }, { threshold: 0.05 });
    footerObserver.observe(footer);
  }

  /* ── 8. Reveal Animations, Counters, Typewriter & Timeline ─────────────── */
  const revealObserver = new IntersectionObserver(
    entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    }),
    { threshold: 0.08 }
  );
  document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

  const metricElements = document.querySelectorAll("[data-count]");
  if (!reducedMotion && metricElements.length) {
    const metricObserver = new IntersectionObserver(
      entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.count || 0);
        const prefix = el.dataset.prefix || "";
        const suffix = el.dataset.suffix || "";
        const startedAt = performance.now();
        const duration = 1100;
        const tick = now => {
          const p = Math.min(1, (now - startedAt) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        metricObserver.unobserve(el);
      }),
      { threshold: 0.4 }
    );
    metricElements.forEach(el => metricObserver.observe(el));
  }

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
          window.setTimeout(typeStep, 90 + Math.random() * 50);
        } else {
          paused = true;
          deleting = true;
          window.setTimeout(typeStep, 1600);
        }
      } else {
        if (charIndex > 0) {
          typewriterEl.textContent = current.slice(0, --charIndex);
          window.setTimeout(typeStep, 48);
        } else {
          deleting = false;
          wordIndex = (wordIndex + 1) % words.length;
          window.setTimeout(typeStep, 280);
        }
      }
    }
    window.setTimeout(typeStep, 2400);
  }

  const timeline = document.querySelector(".timeline");
  if (timeline) {
    const timelineObserver = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        timeline.classList.add("drawn");
        timelineObserver.disconnect();
      }
    }, { threshold: 0.08 });
    timelineObserver.observe(timeline);
  }

  /* ── 9. Theme Toggle, Cursor Glow, Tilt, Clipboard & Announcement Bar ──── */
  const themeToggle = document.querySelector(".theme-toggle");
  const applyTheme = theme => {
    const light = theme === "light";
    document.documentElement.dataset.theme = theme;
    themeToggle?.setAttribute("aria-pressed", String(light));
    themeToggle?.setAttribute("aria-label", `Switch to ${light ? "dark" : "light"} theme`);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", light ? "#eef3ef" : "#07090f");
  };
  applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  themeToggle?.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(nextTheme);
    try { localStorage.setItem("shyam-theme", nextTheme); } catch {}
  });

  const cursorGlow = document.querySelector(".cursor-glow");
  if (cursorGlow && !reducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    window.addEventListener("pointermove", event => {
      cursorGlow.style.setProperty("--cx", `${event.clientX}px`);
      cursorGlow.style.setProperty("--cy", `${event.clientY}px`);
      cursorGlow.classList.add("active");
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", () => cursorGlow.classList.remove("active"));
  }

  if (!reducedMotion && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll("[data-tilt]").forEach(card => {
      card.addEventListener("mousemove", event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty("--mx", `${(x + 0.5) * 100}%`);
        card.style.setProperty("--my", `${(y + 0.5) * 100}%`);
        if (!card.classList.contains("project-card")) {
          card.style.transform = `perspective(1100px) rotateX(${-y * 3.2}deg) rotateY(${x * 3.2}deg) translateY(-3px)`;
        }
      });
      card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    });

    const architecture = document.querySelector("[data-depth-scene]");
    const stack = architecture?.querySelector(".stack-scene");
    architecture?.addEventListener("mousemove", event => {
      if (window.innerWidth <= 680 || !stack) return;
      const rect = architecture.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      stack.style.transform = `rotateX(${52 - y * 4}deg) rotateZ(${-24 + x * 4}deg) translate3d(${x * 12}px, 44px, 0)`;
    });
    architecture?.addEventListener("mouseleave", () => {
      if (stack) stack.style.transform = "";
    });
  }

  const signalBar = document.querySelector(".signal-bar");
  document.querySelector(".signal-bar-close")?.addEventListener("click", () => {
    document.documentElement.classList.add("bar-dismissed");
    signalBar?.setAttribute("aria-hidden", "true");
  });

  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const field = document.createElement("textarea");
    field.value = text;
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    document.execCommand("copy");
    field.remove();
  }

  const phoneButton = document.querySelector(".contact-phone");
  phoneButton?.addEventListener("click", async () => {
    const phone = phoneButton.dataset.phone || "+15133608642";
    const hint = phoneButton.querySelector(".copy-hint");
    try {
      await copyText(phone);
      phoneButton.classList.add("copied");
      if (hint) hint.textContent = "Copied!";
      window.setTimeout(() => {
        phoneButton.classList.remove("copied");
        if (hint) hint.textContent = "Click to copy";
      }, 1800);
    } catch {
      if (hint) hint.textContent = "Copy unavailable";
    }
  });

  /* ── 10. Live GitHub Activity Panel ────────────────────────────────────── */
  const githubPanel = document.querySelector("[data-github-user]");
  async function loadGithubActivity() {
    if (!githubPanel) return;
    const username = githubPanel.dataset.githubUser;
    const recent = document.getElementById("github-recent");
    try {
      const [profileResponse, reposResponse] = await Promise.all([
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
          headers: { Accept: "application/vnd.github+json" }
        }),
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=100&type=owner`, {
          headers: { Accept: "application/vnd.github+json" }
        })
      ]);
      if (!profileResponse.ok || !reposResponse.ok) throw new Error("GitHub unavailable");
      const profile = await profileResponse.json();
      const repos = await reposResponse.json();
      const originalRepos = repos.filter(repo => !repo.fork);
      const totalStars = originalRepos.reduce((sum, repo) => sum + Number(repo.stargazers_count || 0), 0);
      const reposEl = document.getElementById("github-repos");
      const starsEl = document.getElementById("github-stars");
      const followersEl = document.getElementById("github-followers");
      if (reposEl) reposEl.textContent = String(profile.public_repos ?? originalRepos.length);
      if (starsEl) starsEl.textContent = String(totalStars);
      if (followersEl) followersEl.textContent = String(profile.followers ?? 0);

      recent.replaceChildren(
        ...originalRepos.slice(0, 3).map(repo => {
          const link = document.createElement("a");
          link.className = "github-repo";
          link.href = repo.html_url;
          link.target = "_blank";
          link.rel = "noreferrer";
          const name = document.createElement("span");
          name.textContent = repo.language ? `${repo.name} · ${repo.language}` : repo.name;
          const date = document.createElement("span");
          date.textContent = `Updated ${new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(new Date(repo.pushed_at))}`;
          link.append(name, date);
          return link;
        })
      );
      if (!recent.children.length) {
        recent.innerHTML = '<a class="github-repo" href="https://github.com/adshyam" target="_blank" rel="noreferrer"><span>Explore public Python &amp; AI work</span><span>GitHub ↗</span></a>';
      }
    } catch {
      if (recent) {
        recent.innerHTML = '<a class="github-repo" href="https://github.com/adshyam" target="_blank" rel="noreferrer"><span>Explore Python, LLM &amp; ML repositories (@adshyam)</span><span>GitHub ↗</span></a>';
      }
    }
  }
  loadGithubActivity();

  /* ── 11. Year & Page Loader ────────────────────────────────────────────── */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const loader = document.querySelector(".page-loader");
  if (loader) {
    window.addEventListener("load", () => {
      window.setTimeout(() => loader.classList.add("done"), 550);
    });
    window.setTimeout(() => loader.classList.add("done"), 1800);
  }
})();

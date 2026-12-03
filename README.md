# Shyam Adhikari | Senior AI/ML & Python Engineer Portfolio

[![Live Portfolio](https://img.shields.io/badge/Live%20Site-shyam--adhikari.me-d8ff68?style=for-the-badge&logo=githubpages&logoColor=07090f)](https://shyam-adhikari.me/)
[![Deploy to GitHub Pages](https://github.com/adshyam/personal_website/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/adshyam/personal_website/actions/workflows/deploy-pages.yml)
[![Zero Dependencies](https://img.shields.io/badge/Stack-HTML5%20%C2%B7%20CSS3%20%C2%B7%20Vanilla%20JS-69f0d4?style=flat-square)](https://shyam-adhikari.me/)

Personal engineering portfolio for **Shyam Adhikari** — Senior AI/ML & Python Engineer with **9+ years of production experience** across enterprise banking, healthcare, retail, and telecom, backed by a **B.S. in Applied Mathematics (UNM)**, **M.S. in Applied Artificial Intelligence (USD)**, and **PhD in Computer Science, AI Specialization (USM, in progress)**.

**Live Website:** [https://shyam-adhikari.me/](https://shyam-adhikari.me/)

---

## Key Highlights

- **Above-the-Fold Recruiter Command Hero:** Interactive 3D neural constellation canvas, syntax-highlighted Python profile card (`shyam_ai_profile.py`), three-degree academic pedigree ribbon, and verified impact KPIs (`9+` years, `3 Degrees`, `70% -> 94%` Doc AI accuracy, `-50%` vector footprint).
- **Interactive Python & AI/ML Workbench (`#lab`):** Inspect and simulate four core production architectures in typed Python 3.12 with live execution traces, copy-to-clipboard code blocks, and benchmark telemetry:
  1. **Agentic AI** (`agent_orchestrator.py`) — LangGraph multi-agent orchestration, Pydantic schemas, Langfuse observability
  2. **RAG & Graph** (`leann_graph_rag.py`) — LeaNN low-storage vector search (`-50%` RAM vs. FAISS/HNSW) + GLiNER NER + Neo4j Graph RAG
  3. **Vision & DL** (`vision_docai_pipeline.py`) — PyTorch VGG19 Channel-wise Attention + GCP Document AI (`70% -> 94%`)
  4. **Quant Finance** (`quant_finance_pipeline.py`) — PhD Research Assistant pipeline with timestamp-safe event alignment, FinBERT, and CV candlestick embeddings
- **Flagship Doctoral Project Showcase (`#research`):** Dedicated **Quant Finance** umbrella showcase organizing all three USM PhD research pillars (*Event-Aware Intelligence*, *Multimodal Forecasting*, and *Backtestable Signals*) alongside a live GitHub activity panel.
- **60-Second Recruiter Brief Modal:** Instant hiring snapshot with target roles, core Python/AI/ML stack, enterprise track record, direct resume PDF download, and one-click ATS summary copy.
- **Filterable 6-Domain Mastery Matrix & Interactive 4-Layer Architecture:** Explore Python engineering, agentic AI, classical statistical ML, deep learning/CV/NLP, retrieval systems, and Azure/GCP/AWS MLOps.
- **Zero Build Step & Fast Load:** Pure semantic HTML5, modern responsive CSS3 (dark & light themes + mobile navigation drawer + reduced-motion support), and lightweight vanilla JavaScript.

---

## Repository Structure

```text
.
├── .github/
│   └── workflows/
│       └── deploy-pages.yml        # Automated GitHub Pages deployment
├── dist/
│   ├── CNAME                       # Custom domain: shyam-adhikari.me
│   ├── index.html                  # Semantic single-page portfolio
│   ├── styles.css                  # Responsive dark/light design system
│   ├── script.js                   # Interactive canvas, Python lab, filters & modal
│   ├── .nojekyll                   # Bypass Jekyll for fast static serving
│   └── assets/
│       ├── Shyam_Adhikari_Sr_AI_Engineer.pdf
│       ├── shyam-adhikari-portrait.webp
│       ├── shyam-adhikari-portrait.png
│       └── favicon.svg
├── .gitignore
└── README.md
```

---

## Run Locally

No build tools or package installs are required. Serve `dist/` with Python:

```bash
python3 -m http.server 8000 --directory dist
```

Then open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in your browser.

---

## Deployment & Custom Domain

### Automatic Deployment (GitHub Pages + Custom Domain)
Every push to the `main` branch automatically triggers [deploy-pages.yml](.github/workflows/deploy-pages.yml) and publishes `dist/` directly to **[https://shyam-adhikari.me/](https://shyam-adhikari.me/)** with HTTPS enabled.

### Connecting a Custom Domain Later (e.g., `.me` or `.com`)
1. Purchase or claim a domain (for example, a free 1-year `.me` domain via the [GitHub Student Developer Pack](https://education.github.com/pack)).
2. Add your domain in **GitHub Repository Settings → Pages → Custom domain** (and add a `dist/CNAME` file containing your domain name).
3. Point your domain's DNS records to GitHub Pages (`A` records `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` and `CNAME` for `www` -> `adshyam.github.io`).
4. Enable **Enforce HTTPS** in GitHub Pages settings.

---

## Connect

- **Email:** [shyamadhikari202@gmail.com](mailto:shyamadhikari202@gmail.com)
- **LinkedIn:** [linkedin.com/in/shyam-adhikari](https://www.linkedin.com/in/shyam-adhikari)
- **GitHub:** [github.com/adshyam](https://github.com/adshyam)
- **Resume:** [Download PDF](dist/assets/Shyam_Adhikari_Sr_AI_Engineer.pdf)

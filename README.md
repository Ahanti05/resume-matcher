# Resume Matcher

An honest, transparent resume-to-job-description matcher built for students applying to software developer internships. Upload a text-based PDF resume and paste a target job description to inspect your match score, matched and missing JD keywords, semantic similarity, and rule-based improvement tips—processed strictly in memory.

---
**Live demo:** https://resume-matcher-beta-six.vercel.app
**API docs:** https://resume-matcher-ot2l.onrender.com/docs

> The first request can take about 30 to 60 seconds, because the free server sleeps when unused.

## Screenshots

> Add your own screenshots in `docs/screenshots/` before publishing.

| View | Placeholder |
| --- | --- |
| Landing Hero & Analyzer (Dark Mode) | `![Hero & Analyzer](docs/screenshots/hero-analyzer-dark.png)` |
| Results Dashboard & Score Breakdown | `![Results Dashboard](docs/screenshots/results-dashboard.png)` |
| Light Mode & Live Stats Footer | `![Light Mode](docs/screenshots/light-mode-footer.png)` |

---

## Features

- **Drag-and-drop PDF upload**: Validates `.pdf` extension, `%PDF-` magic bytes, and 5 MB file limit; shows clear errors for scanned/image-only or encrypted PDFs.
- **Curated internship skills engine**: Matches 70+ software engineering skills across 6 categories (`Languages`, `Frameworks & Libraries`, `Databases`, `Cloud & DevOps`, `Tools & Practices`, `Soft Skills`) with alias normalization (e.g., `js` → `JavaScript`, `node` → `Node.js`, `react.js` → `React`, `postgres` → `PostgreSQL`, `k8s` → `Kubernetes`) and boundary-safe matching.
- **Transparent scoring**: Combines deterministic keyword coverage with sentence-transformer semantic similarity (`all-MiniLM-L6-v2`) and shows both parts plus an expandable formula panel.
- **Honest, rule-based fix tips**: Suggestions are tied directly to missing JD skills and always remind users: *"Add this only if you truly have this skill."*
- **Built-in fictional samples**: Includes 1 fictional student resume PDF (`samples/sample_resume.pdf`) and 3 internship JDs (`samples/jd_*.txt`) for instant testing.
- **Accessible, responsive UI**: Dark mode default with light mode toggle, keyboard navigation, ARIA labels, `prefers-reduced-motion` support, lazy-loaded hero canvas, and plain-text report export.
- **Real usage stats only**: SQLite tracks only anonymous aggregate counts (`total_analyses`, `total_feedback`, `average_rating`)—never resumes or JDs.

---

## Architecture

```mermaid
flowchart LR
    U[Student Browser<br/>React + Vite + Tailwind + Framer Motion] -->|POST /analyze<br/>PDF + JD text| API[FastAPI Backend]
    U -->|POST /feedback| API
    U -->|GET /stats| API

    subgraph Backend [FastAPI In-Memory Pipeline]
        API --> RL[Sliding-Window Rate Limiter]
        RL --> PDF[pypdf Text Extractor<br/>In-Memory BytesIO]
        PDF --> KW[Curated Skills & Alias Matcher]
        PDF --> EMB[all-MiniLM-L6-v2 Embedder<br/>Loaded Once at Startup]
        KW --> SCORE[Weighted Score Formula<br/>0.6*coverage + 0.4*similarity]
        EMB --> SCORE
        SCORE --> TIPS[Rule-Based Tips Generator]
    end

    API -->|Anonymous Counts & Ratings Only| DB[(SQLite<br/>usage_counters + feedback)]
```

---

## Exact Score Formula

$$\text{final\_score} = 0.6 \times \text{keyword\_coverage} + 0.4 \times \text{semantic\_similarity}$$

Where:
- `keyword_coverage` = $\frac{\text{matched JD keywords}}{\text{total JD keywords}}$ (from the curated skills dictionary; `0.0` if the JD contains zero curated keywords).
- `semantic_similarity` = $\text{clip}(\cos(\text{embed}(\text{resume}), \text{embed}(\text{JD})), 0, 1)$ computed using `sentence-transformers/all-MiniLM-L6-v2`.
- Both sub-scores and `final_score` are displayed on a `0–100` scale in the UI and API response.

---

## Local Setup

### Prerequisites
- Python 3.12+
- Node.js 20+ and npm

### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open `http://127.0.0.1:5173/` (or `http://localhost:5173/`).

---

## API Documentation

### `GET /health`
Returns service status and whether `all-MiniLM-L6-v2` is loaded.
```json
{
  "status": "ok",
  "model_loaded": true,
  "model_name": "all-MiniLM-L6-v2"
}
```

### `POST /analyze` (`multipart/form-data`)
- `resume`: PDF file (`<= 5 MB`, text-based)
- `jd`: Job description string (`50–25,000` characters)

Returns `score`, `keyword_coverage`, `semantic_similarity`, `matched[]`, `missing[]`, `tips[]`, `word_count`, `limits`, and `breakdown`.

### `POST /feedback` (`application/json`)
```json
{
  "rating": 5,
  "comment": "Clear keyword breakdown"
}
```
Returns `201 Created`. Do not submit personal data.

### `GET /stats`
Returns real aggregate counts from SQLite:
```json
{
  "total_analyses": 1,
  "total_feedback": 1,
  "average_rating": 5.0
}
```

---

## Deployment

### Backend on Hugging Face Spaces (Docker)
1. Create a new Space on Hugging Face using the **Docker** SDK.
2. Push the contents of `backend/` (including `backend/Dockerfile`, `backend/requirements.txt`, and `backend/app/`) to the Space repo.
3. `backend/Dockerfile` exposes port `7860`, runs as non-root user `user` (UID `1000`), installs CPU PyTorch + dependencies, and pre-downloads `all-MiniLM-L6-v2` during build.
4. Set Space environment variable `CORS_ORIGINS` to your deployed Vercel frontend URL (e.g. `https://your-app.vercel.app`).

### Frontend on Vercel
1. Import the repository in Vercel and set the **Root Directory** to `frontend`.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`).
3. Set environment variable `VITE_API_URL` to your Hugging Face Space URL (e.g. `https://your-username-resume-matcher.hf.space`).
4. `frontend/vercel.json` is included for clean routing.

---

## Limitations

- **No OCR**: Scanned image-only PDFs or heavily stylized PDFs without embedded text streams cannot be read and return a clear error.
- **Curated dictionary scope**: Keyword coverage checks against the curated software-internship dictionary (`backend/app/skills_dict.py`). Specialized niche tools outside that list rely on the 40% semantic similarity component.
- **Not a hiring guarantee**: The score reflects text alignment, not project quality, GPA, code readability, or recruiter preferences.

## Privacy Note

Your resume is processed in memory and not stored. Uploaded PDFs and pasted job descriptions are never written to disk, logged, or inserted into SQLite. Only anonymous aggregate counters (`total_analyses`) and optional anonymous feedback (`rating`, `comment`) are persisted.

## Future Work

- Support `.docx` resumes alongside PDFs.
- Allow users to toggle/export custom skills or inspect per-section (Projects vs. Skills) keyword hits.
- Add multi-JD comparison to rank which internship postings fit a resume best.

---

## How I Tested This

All checks below were run locally against the repository:

1. **Sample Resume Generation**:
   - Command: `backend\.venv\Scripts\python.exe samples\generate_sample_resume.py`
   - Result: Generated `samples/sample_resume.pdf` and `frontend/public/samples/sample_resume.pdf` (`Jordan Rivera`, fictional sample).
2. **Backend Unit & API Tests (`pytest`)**:
   - Command: `cd backend && .\.venv\Scripts\python.exe -m pytest -v`
   - Result: **21 passed** (`test_keyword_extractor.py`, `test_pdf_parser.py`, `test_scoring.py`, `test_api.py`).
3. **Frontend Linting, Formatting, Component Tests, and Production Build**:
   - Commands: `cd frontend && npm run lint && npm run format:check && npm run test && npm run build`
   - Result: ESLint passed (0 errors), Prettier check passed, **6/6 Vitest tests passed** (`Analyzer.test.jsx`, `ResultsDashboard.test.jsx`, `StatsFooter.test.jsx`), and Vite production build succeeded (`dist/` generated).
4. **Live End-to-End Verification with Real `all-MiniLM-L6-v2` Model & Browser**:
   - Started FastAPI (`uvicorn app.main:app --host 127.0.0.1 --port 8000`) and Vite (`npm run dev -- --host 127.0.0.1 --port 5173`).
   - Verified `samples/sample_resume.pdf` against `samples/jd_backend_intern.txt` in the live browser:
     - `0` console errors, `37/37` HTTP requests succeeded (`GET /stats`, `POST /analyze`, `POST /feedback`).
     - Real output: `score = 58.8 / 100`, `keyword_coverage = 57.9%` (`11/19` matched), `semantic_similarity = 60.2%`, `word_count = 214`.
     - Live DB stats updated honestly from `0 / 0 / —` to `1 / 1 / 5.0 / 5`.

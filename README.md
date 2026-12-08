# DataLens AI

DataLens AI is an explainable machine-learning preprocessing recommendation system. It profiles tabular datasets (`.csv` / `.xlsx`), extracts meta-features, generates candidate `ColumnTransformer` pipelines via a deterministic rule engine, benchmarks them with 5-fold cross-validation, ranks them with a multi-objective utility function, and explains the winner using TreeSHAP and a grounded narrative.

---

## Quick Start with Docker Compose

From the repository root:

```bash
docker compose up --build
```

- **Frontend Dashboard:** http://localhost:5173
- **Backend API & Swagger Docs:** http://localhost:8000/docs
- **Backend Health Check:** http://localhost:8000/health

---

## Local Development Setup

### 1. Backend (`backend/`)

```powershell
cd backend
python -m pip install -r requirements.txt
python -m pytest tests -v
python -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (`frontend/`)

Requires Node.js 18+.

```powershell
cd frontend
npm.cmd install
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

*(On Windows PowerShell, `npm.cmd` avoids `npm.ps1` execution policy blocks; or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.)*

---

## Synthetic Benchmark Datasets

Three reproducible synthetic datasets (300 rows each, no personal data) live in `backend/benchmarks/`:

1. `benchmark_classification_clean.csv` — Clean binary classification (`target`) with numeric + low-cardinality categorical features.
2. `benchmark_regression_skewed.csv` — Regression (`target`) with log-normal skewness, 15% missingness, and outliers.
3. `benchmark_mixed_quality.csv` — Imbalanced 3-class classification (`target`) with high-cardinality categoricals (25 segments) and missingness.

Regenerate them anytime with:

```powershell
python backend/benchmarks/generate_datasets.py
```

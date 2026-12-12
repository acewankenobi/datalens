from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.analysis_service import AnalysisService

client = TestClient(app)
BENCHMARK_DIR = Path(__file__).resolve().parent.parent / "benchmarks"


@pytest.mark.parametrize(
    "filename,task_type",
    [
        ("benchmark_classification_clean.csv", "classification"),
        ("benchmark_regression_skewed.csv", "regression"),
        ("benchmark_mixed_quality.csv", "classification"),
    ],
)
def test_benchmark_datasets_end_to_end(filename: str, task_type: str):
    dataset_path = BENCHMARK_DIR / filename
    assert dataset_path.exists(), f"Missing benchmark dataset: {dataset_path}"

    with dataset_path.open("rb") as f:
        upload_res = client.post(
            "/api/v1/upload",
            files={"file": (filename, f, "text/csv")},
            data={"target_column": "target", "task_type": task_type},
        )

    assert upload_res.status_code == 200
    analysis_id = upload_res.json()["analysis_id"]

    AnalysisService.run_pipeline_sync(analysis_id)

    status_res = client.get(f"/api/v1/analysis/{analysis_id}/status")
    assert status_res.status_code == 200
    assert status_res.json()["status"] == "COMPLETED"
    assert status_res.json()["progress_percent"] == 100

    profile_res = client.get(f"/api/v1/analysis/{analysis_id}/profile")
    assert profile_res.status_code == 200
    assert profile_res.json()["profile"]["total_rows"] == 300

    bench_res = client.get(f"/api/v1/analysis/{analysis_id}/benchmark")
    assert bench_res.status_code == 200
    assert len(bench_res.json()["benchmarks"]) >= 2

    rec_res = client.get(
        f"/api/v1/analysis/{analysis_id}/recommendation?weight_perf=0.7&weight_time=0.3"
    )
    assert rec_res.status_code == 200
    rec_data = rec_res.json()
    assert len(rec_data["decision"]["leaderboard"]) >= 2
    assert len(rec_data["shap"]["top_features"]) > 0
    assert len(rec_data["explanation"]["narrative"]) > 0

    export_res = client.get(f"/api/v1/analysis/{analysis_id}/export/script")
    assert export_res.status_code == 200
    assert "def build_datalens_pipeline()" in export_res.text

    preview_res = client.get(
        f"/api/v1/analysis/{analysis_id}/processed/preview?limit=5"
    )
    assert preview_res.status_code == 200
    preview_data = preview_res.json()
    assert preview_data["processed_shape"][0] == 300
    assert len(preview_data["preview_rows"]) == 5
    assert "target" in preview_data["columns"]

    csv_res = client.get(
        f"/api/v1/analysis/{analysis_id}/export/processed-csv"
    )
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert len(csv_res.text.strip().splitlines()) == 301


def test_api_error_handling_paths():
    # 1. Unsupported file type
    bad_file = client.post(
        "/api/v1/upload",
        files={"file": ("notes.txt", b"a,b\n1,2\n", "text/plain")},
        data={"target_column": "b", "task_type": "classification"},
    )
    assert bad_file.status_code == 400

    # 2. Missing target column
    bad_target = client.post(
        "/api/v1/upload",
        files={"file": ("data.csv", b"a,b\n1,0\n2,1\n", "text/csv")},
        data={"target_column": "missing_col", "task_type": "classification"},
    )
    assert bad_target.status_code == 422

    # 3. Unknown analysis_id -> 404
    assert client.get("/api/v1/analysis/nonexistent-id/status").status_code == 404
    assert client.get("/api/v1/analysis/nonexistent-id/profile").status_code == 404
    assert client.get("/api/v1/analysis/nonexistent-id/benchmark").status_code == 404
    assert client.get("/api/v1/analysis/nonexistent-id/recommendation").status_code == 404
    assert client.post("/api/v1/analysis/nonexistent-id/start").status_code == 404

    # 4. Premature access before pipeline runs -> 425 / 400
    valid_rows = "\n".join(f"{i},{i % 2}" for i in range(25))
    valid_csv = f"a,b\n{valid_rows}\n".encode()
    valid_upload = client.post(
        "/api/v1/upload",
        files={"file": ("data.csv", valid_csv, "text/csv")},
        data={"target_column": "b", "task_type": "classification"},
    )
    assert valid_upload.status_code == 200
    aid = valid_upload.json()["analysis_id"]
    assert client.get(f"/api/v1/analysis/{aid}/profile").status_code == 425
    assert client.get(f"/api/v1/analysis/{aid}/benchmark").status_code == 425
    assert client.get(f"/api/v1/analysis/{aid}/recommendation").status_code == 425
    assert client.get(f"/api/v1/analysis/{aid}/export/script").status_code == 400

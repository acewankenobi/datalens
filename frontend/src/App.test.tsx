import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import App from "./App";

const mockProfile = {
  profile: {
    total_rows: 100,
    total_columns: 4,
    memory_usage_mb: 0.02,
    overall_missing_ratio: 0.05,
    duplicate_rows_count: 0,
    columns: {
      num_1: {
        name: "num_1",
        dtype: "float64",
        is_numeric: true,
        missing_count: 0,
        missing_ratio: 0,
        unique_count: 100,
        cardinality_ratio: 1,
        mean: 10.1,
        median: 10.0,
        std: 2.0,
        skewness: 0.1,
        outlier_count: 1,
        outlier_ratio: 0.01,
      },
    },
    target: {
      name: "target",
      task_type: "classification",
      missing_count: 0,
    },
  },
  meta_features: {
    n_rows: 100,
    n_features: 3,
    num_cat_ratio: 0.67,
    missing_cell_ratio: 0.05,
    outlier_cell_ratio: 0.01,
    mean_skewness: 0.1,
    max_cardinality: 3,
    class_imbalance_ratio: 0.95,
  },
};

const mockBenchmark = {
  candidates: [
    {
      id: "pipe_baseline",
      name: "Standard Baseline",
      description: "Mean Imputation + StandardScaler",
      num_imputer: "mean",
      num_scaler: "standard",
      cat_imputer: "most_frequent",
      cat_encoder: "onehot",
      activated_rules: ["baseline_strategy"],
    },
  ],
  benchmarks: [
    {
      pipeline_id: "pipe_baseline",
      pipeline_name: "Standard Baseline",
      task_type: "classification",
      mean_primary_metric: 0.9,
      std_primary_metric: 0.02,
      metrics_summary: { primary: 0.9 },
      mean_fit_time_seconds: 0.12,
      peak_memory_mb: 10.5,
      folds: [],
    },
  ],
};

const mockRecommendation = {
  decision: {
    winning_pipeline_id: "pipe_baseline",
    winning_pipeline_name: "Standard Baseline",
    weights_applied: { weight_performance: 0.8, weight_runtime: 0.2 },
    leaderboard: [
      {
        pipeline_id: "pipe_baseline",
        pipeline_name: "Standard Baseline",
        rank: 1,
        utility_score: 0.95,
        raw_primary_metric: 0.9,
        raw_fit_time_seconds: 0.12,
        normalized_primary_metric: 1.0,
        normalized_fit_time: 1.0,
      },
    ],
    selection_reason: "Selected 'Standard Baseline' as Rank 1.",
  },
  shap: {
    top_features: [
      { feature_name: "num_1", importance_score: 0.245 },
    ],
    explanation_type: "TreeExplainer",
  },
  explanation: {
    narrative: "DataLens evaluated 1 candidate preprocessing pipeline.",
    is_fallback: true,
  },
};

describe("DataLens Dashboard Flow", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("uploads CSV, polls to completion, and renders profile, leaderboard, SHAP, and export link", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/v1/upload")) {
        return new Response(
          JSON.stringify({
            analysis_id: "test-1234",
            filename: "sample.csv",
            status: "UPLOADED",
            target_column: "target",
            task_type: "classification",
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/api/v1/analysis/test-1234/start")) {
        return new Response(
          JSON.stringify({ message: "started", analysis_id: "test-1234" }),
          { status: 200 }
        );
      }
      if (url.endsWith("/api/v1/analysis/test-1234/status")) {
        return new Response(
          JSON.stringify({
            analysis_id: "test-1234",
            status: "COMPLETED",
            progress_percent: 100,
            error_message: null,
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/api/v1/analysis/test-1234/profile")) {
        return new Response(JSON.stringify(mockProfile), { status: 200 });
      }
      if (url.endsWith("/api/v1/analysis/test-1234/benchmark")) {
        return new Response(JSON.stringify(mockBenchmark), { status: 200 });
      }
      if (url.includes("/api/v1/analysis/test-1234/recommendation")) {
        return new Response(JSON.stringify(mockRecommendation), { status: 200 });
      }
      if (url.includes("/api/v1/analysis/test-1234/processed/preview")) {
        return new Response(
          JSON.stringify({
            pipeline_id: "pipe_baseline",
            pipeline_name: "Standard Baseline",
            original_shape: [100, 4],
            processed_shape: [100, 4],
            columns: ["num_1", "target"],
            preview_rows: [{ num_1: 0.1234, target: 1 }],
          }),
          { status: 200 }
        );
      }
      return new Response("Not Found", { status: 404 });
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    const file = new File(["num_1,target\n1.0,0\n2.0,1\n"], "sample.csv", {
      type: "text/csv",
    });
    const fileInput = screen.getByTestId("file-input");
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText("sample.csv")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText("Target Column"), {
      target: { value: "target" },
    });

    const submitBtn = screen.getByRole("button", {
      name: /Upload & Run Benchmark/i,
    });
    fireEvent.click(submitBtn);

    await waitFor(
      () => {
        expect(
          screen.getByText(/2. Dataset Profile & Meta-Features/i)
        ).toBeInTheDocument();
      },
      { timeout: 3000 }
    );

    expect(
      screen.getByText(/3. Multi-Objective Benchmark Leaderboard/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/4. SHAP Feature Importance/i)).toBeInTheDocument();
    expect(
      screen.getByText(/DataLens evaluated 1 candidate preprocessing pipeline./i)
    ).toBeInTheDocument();

    const downloadLink = screen.getByRole("link", {
      name: /Download pipeline.py/i,
    });
    expect(downloadLink).toHaveAttribute(
      "href",
      "/api/v1/analysis/test-1234/export/script"
    );

    const csvDownloadLink = screen.getByRole("link", {
      name: /Download processed_dataset.csv/i,
    });
    expect(csvDownloadLink).toHaveAttribute(
      "href",
      "/api/v1/analysis/test-1234/export/processed-csv?pipeline_id=pipe_baseline"
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Process & Preview Data/i })
    );
    await waitFor(() => {
      expect(screen.getByText(/Processed Preview — Standard Baseline/i)).toBeInTheDocument();
    });
  });
});

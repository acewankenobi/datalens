import type {
  BenchmarkResponse,
  ProcessedPreviewResponse,
  ProfileResponse,
  RecommendationResponse,
  StatusResponse,
  TaskType,
  UploadResponse,
} from "../types/api";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";

async function handleJsonResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) {
        detail = typeof errBody.detail === "string" ? errBody.detail : JSON.stringify(errBody.detail);
      }
    } catch {
      // ignore parse errors
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export async function checkHealth(): Promise<{ status: string; system: string }> {
  const res = await fetch(`${API_BASE}/health`);
  return handleJsonResponse(res);
}

export async function uploadDataset(
  file: File,
  targetColumn: string,
  taskType: TaskType
): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("target_column", targetColumn);
  formData.append("task_type", taskType);

  const res = await fetch(`${API_BASE}/api/v1/upload`, {
    method: "POST",
    body: formData,
  });
  return handleJsonResponse(res);
}

export async function startAnalysis(
  analysisId: string
): Promise<{ message: string; analysis_id: string }> {
  const res = await fetch(`${API_BASE}/api/v1/analysis/${analysisId}/start`, {
    method: "POST",
  });
  return handleJsonResponse(res);
}

export async function getAnalysisStatus(analysisId: string): Promise<StatusResponse> {
  const res = await fetch(`${API_BASE}/api/v1/analysis/${analysisId}/status`);
  return handleJsonResponse(res);
}

export async function getAnalysisProfile(analysisId: string): Promise<ProfileResponse> {
  const res = await fetch(`${API_BASE}/api/v1/analysis/${analysisId}/profile`);
  return handleJsonResponse(res);
}

export async function getAnalysisBenchmark(analysisId: string): Promise<BenchmarkResponse> {
  const res = await fetch(`${API_BASE}/api/v1/analysis/${analysisId}/benchmark`);
  return handleJsonResponse(res);
}

export async function getAnalysisRecommendation(
  analysisId: string,
  weightPerf = 0.8,
  weightTime = 0.2
): Promise<RecommendationResponse> {
  const params = new URLSearchParams({
    weight_perf: weightPerf.toFixed(2),
    weight_time: weightTime.toFixed(2),
  });
  const res = await fetch(
    `${API_BASE}/api/v1/analysis/${analysisId}/recommendation?${params.toString()}`
  );
  return handleJsonResponse(res);
}

export async function fetchExportScript(analysisId: string): Promise<string> {
  const res = await fetch(`${API_BASE}/api/v1/analysis/${analysisId}/export/script`);
  if (!res.ok) {
    throw new Error(`Failed to fetch export script (${res.status})`);
  }
  return res.text();
}

export function getExportScriptUrl(analysisId: string): string {
  return `${API_BASE}/api/v1/analysis/${analysisId}/export/script`;
}

export async function fetchProcessedPreview(
  analysisId: string,
  pipelineId?: string,
  limit = 10
): Promise<ProcessedPreviewResponse> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (pipelineId) {
    params.set("pipeline_id", pipelineId);
  }
  const res = await fetch(
    `${API_BASE}/api/v1/analysis/${analysisId}/processed/preview?${params.toString()}`
  );
  return handleJsonResponse(res);
}

export function getProcessedCsvUrl(
  analysisId: string,
  pipelineId?: string
): string {
  const params = new URLSearchParams();
  if (pipelineId) {
    params.set("pipeline_id", pipelineId);
  }
  const qs = params.toString();
  return `${API_BASE}/api/v1/analysis/${analysisId}/export/processed-csv${
    qs ? `?${qs}` : ""
  }`;
}

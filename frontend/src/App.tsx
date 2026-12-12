import { useEffect, useRef, useState } from "react";
import {
  getAnalysisBenchmark,
  getAnalysisProfile,
  getAnalysisRecommendation,
  getAnalysisStatus,
  startAnalysis,
  uploadDataset,
} from "./api/client";
import { BenchmarkLeaderboard } from "./components/BenchmarkLeaderboard";
import { ExportPanel } from "./components/ExportPanel";
import { ProfilingCards } from "./components/ProfilingCards";
import { ShapChart } from "./components/ShapChart";
import { UploadDropzone } from "./components/UploadDropzone";
import type {
  AnalysisState,
  BenchmarkResponse,
  ProfileResponse,
  RecommendationResponse,
  TaskType,
} from "./types/api";

export function App() {
  const [analysisId, setAnalysisId] = useState<string | null>(null);
  const [filename, setFilename] = useState<string | null>(null);
  const [status, setStatus] = useState<AnalysisState | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [profileData, setProfileData] = useState<ProfileResponse | null>(null);
  const [benchmarkData, setBenchmarkData] = useState<BenchmarkResponse | null>(null);
  const [recommendationData, setRecommendationData] =
    useState<RecommendationResponse | null>(null);

  const [weightPerf, setWeightPerf] = useState<number>(0.8);
  const [isUpdatingWeights, setIsUpdatingWeights] = useState<boolean>(false);

  const pollRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopPolling();
  }, []);

  const loadCompletedResults = async (id: string, perfWeight: number) => {
    const timeWeight = Math.max(0, Number((1 - perfWeight).toFixed(2)));
    const [prof, bench, rec] = await Promise.all([
      getAnalysisProfile(id),
      getAnalysisBenchmark(id),
      getAnalysisRecommendation(id, perfWeight, timeWeight),
    ]);
    setProfileData(prof);
    setBenchmarkData(bench);
    setRecommendationData(rec);
  };

  const handleUploadAndStart = async (
    file: File,
    targetColumn: string,
    taskType: TaskType
  ) => {
    stopPolling();
    setIsSubmitting(true);
    setError(null);
    setProfileData(null);
    setBenchmarkData(null);
    setRecommendationData(null);
    setProgress(5);

    try {
      const uploaded = await uploadDataset(file, targetColumn, taskType);
      setAnalysisId(uploaded.analysis_id);
      setFilename(uploaded.filename);
      setStatus(uploaded.status);
      setProgress(10);

      await startAnalysis(uploaded.analysis_id);

      pollRef.current = window.setInterval(async () => {
        try {
          const st = await getAnalysisStatus(uploaded.analysis_id);
          setStatus(st.status);
          setProgress(st.progress_percent);

          if (st.status === "COMPLETED") {
            stopPolling();
            await loadCompletedResults(uploaded.analysis_id, weightPerf);
            setIsSubmitting(false);
          } else if (st.status === "FAILED") {
            stopPolling();
            setError(st.error_message ?? "Analysis failed.");
            setIsSubmitting(false);
          }
        } catch (pollErr) {
          stopPolling();
          setError(
            pollErr instanceof Error
              ? pollErr.message
              : "Failed to poll analysis status."
          );
          setIsSubmitting(false);
        }
      }, 600);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
      setIsSubmitting(false);
    }
  };

  const handleWeightChange = async (newPerfWeight: number) => {
    setWeightPerf(newPerfWeight);
    if (!analysisId || status !== "COMPLETED") return;

    setIsUpdatingWeights(true);
    try {
      const timeWeight = Math.max(0, Number((1 - newPerfWeight).toFixed(2)));
      const rec = await getAnalysisRecommendation(
        analysisId,
        newPerfWeight,
        timeWeight
      );
      setRecommendationData(rec);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to recalculate weights."
      );
    } finally {
      setIsUpdatingWeights(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-dot" aria-hidden="true" />
            <div>
              <h1>DataLens</h1>
              <p className="muted small">
                Explainable Tabular Preprocessing &amp; Benchmarking Dashboard
              </p>
            </div>
          </div>
          {analysisId && (
            <div className="session-pill">
              <span className="muted small">Session:</span>{" "}
              <code>{analysisId.slice(0, 8)}</code>
              {filename && <span className="muted small">• {filename}</span>}
            </div>
          )}
        </div>
      </header>

      <main className="main-content">
        <UploadDropzone
          onSubmit={handleUploadAndStart}
          isSubmitting={isSubmitting}
          error={error}
        />

        {status && status !== "COMPLETED" && (
          <section className="card status-card" aria-label="Analysis Progress">
            <div className="status-row">
              <strong>Pipeline Status: {status}</strong>
              <span>{progress}%</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
          </section>
        )}

        {profileData && (
          <ProfilingCards
            profile={profileData.profile}
            metaFeatures={profileData.meta_features}
          />
        )}

        {benchmarkData && recommendationData && (
          <BenchmarkLeaderboard
            decision={recommendationData.decision}
            benchmarks={benchmarkData.benchmarks}
            candidates={benchmarkData.candidates}
            weightPerf={weightPerf}
            onWeightChange={handleWeightChange}
            isUpdatingWeights={isUpdatingWeights}
          />
        )}

        {recommendationData && (
          <ShapChart
            shap={recommendationData.shap}
            explanation={recommendationData.explanation}
          />
        )}

        {analysisId &&
          status === "COMPLETED" &&
          recommendationData &&
          benchmarkData && (
            <ExportPanel
              analysisId={analysisId}
              winningPipelineId={
                recommendationData.decision.winning_pipeline_id
              }
              winningPipelineName={
                recommendationData.decision.winning_pipeline_name
              }
              candidates={benchmarkData.candidates}
            />
          )}
      </main>
    </div>
  );
}

export default App;

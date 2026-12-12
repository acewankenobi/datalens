import React, { useState } from "react";
import {
  fetchExportScript,
  fetchProcessedPreview,
  getExportScriptUrl,
  getProcessedCsvUrl,
} from "../api/client";
import type { PipelineBlueprint, ProcessedPreviewResponse } from "../types/api";

interface ExportPanelProps {
  analysisId: string;
  winningPipelineId: string;
  winningPipelineName: string;
  candidates: PipelineBlueprint[];
}

export const ExportPanel: React.FC<ExportPanelProps> = ({
  analysisId,
  winningPipelineId,
  winningPipelineName,
  candidates,
}) => {
  const [scriptPreview, setScriptPreview] = useState<string | null>(null);
  const [isLoadingScript, setIsLoadingScript] = useState(false);
  const [selectedPipelineId, setSelectedPipelineId] =
    useState<string>(winningPipelineId);
  const [processedPreview, setProcessedPreview] =
    useState<ProcessedPreviewResponse | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleTogglePreview = async () => {
    if (scriptPreview !== null) {
      setScriptPreview(null);
      return;
    }
    setIsLoadingScript(true);
    setError(null);
    try {
      const code = await fetchExportScript(analysisId);
      setScriptPreview(code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load script.");
    } finally {
      setIsLoadingScript(false);
    }
  };

  const handleProcessPreview = async () => {
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetchProcessedPreview(analysisId, selectedPipelineId, 10);
      setProcessedPreview(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to process dataset."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = async () => {
    if (!scriptPreview) return;
    await navigator.clipboard.writeText(scriptPreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="card" aria-label="Process and Export Pipeline">
      <div className="card-header">
        <div>
          <h2>6. Process Dataset &amp; Export Pipeline</h2>
          <p className="muted">
            Apply a preprocessing pipeline to transform your dataset, or download
            the standalone scikit-learn script for{" "}
            <strong>{winningPipelineName}</strong>.
          </p>
        </div>
        <div className="button-group">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleTogglePreview}
            disabled={isLoadingScript}
          >
            {isLoadingScript
              ? "Loading..."
              : scriptPreview !== null
              ? "Hide Script"
              : "Preview Script"}
          </button>
          <a
            className="btn btn-primary"
            href={getExportScriptUrl(analysisId)}
            download="pipeline.py"
          >
            Download pipeline.py
          </a>
        </div>
      </div>

      <div className="weight-control">
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="process-pipeline-select">
              Pipeline to Apply to Dataset
            </label>
            <select
              id="process-pipeline-select"
              value={selectedPipelineId}
              onChange={(e) => {
                setSelectedPipelineId(e.target.value);
                setProcessedPreview(null);
              }}
              disabled={isProcessing}
            >
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.id === winningPipelineId ? " (Recommended)" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="form-actions button-group">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleProcessPreview}
              disabled={isProcessing}
            >
              {isProcessing ? "Processing..." : "Process & Preview Data"}
            </button>
            <a
              className="btn btn-primary"
              href={getProcessedCsvUrl(analysisId, selectedPipelineId)}
              download="processed_dataset.csv"
            >
              Download processed_dataset.csv
            </a>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {processedPreview && (
        <div className="code-preview-wrapper">
          <div className="code-preview-toolbar">
            <span>
              Processed Preview — {processedPreview.pipeline_name} (
              {processedPreview.original_shape[0]}×
              {processedPreview.original_shape[1]} →{" "}
              {processedPreview.processed_shape[0]}×
              {processedPreview.processed_shape[1]})
            </span>
            <span className="muted small">
              Showing first {processedPreview.preview_rows.length} rows
            </span>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  {processedPreview.columns.map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {processedPreview.preview_rows.map((row, idx) => (
                  <tr key={idx}>
                    {processedPreview.columns.map((col) => (
                      <td key={col}>
                        {row[col] === null || row[col] === undefined
                          ? "—"
                          : String(row[col])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {scriptPreview !== null && (
        <div className="code-preview-wrapper">
          <div className="code-preview-toolbar">
            <span>pipeline.py</span>
            <button type="button" className="btn btn-small" onClick={handleCopy}>
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
          <pre className="code-block">
            <code>{scriptPreview}</code>
          </pre>
        </div>
      )}
    </section>
  );
};

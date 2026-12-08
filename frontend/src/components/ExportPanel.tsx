import React, { useState } from "react";
import { fetchExportScript, getExportScriptUrl } from "../api/client";

interface ExportPanelProps {
  analysisId: string;
  winningPipelineName: string;
}

export const ExportPanel: React.FC<ExportPanelProps> = ({
  analysisId,
  winningPipelineName,
}) => {
  const [scriptPreview, setScriptPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleTogglePreview = async () => {
    if (scriptPreview !== null) {
      setScriptPreview(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const code = await fetchExportScript(analysisId);
      setScriptPreview(code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load script.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!scriptPreview) return;
    await navigator.clipboard.writeText(scriptPreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="card" aria-label="Export Production Pipeline">
      <div className="card-header">
        <div>
          <h2>6. Export Reproducible Python Pipeline</h2>
          <p className="muted">
            Download a standalone scikit-learn <code>ColumnTransformer</code>{" "}
            script for <strong>{winningPipelineName}</strong>.
          </p>
        </div>
        <div className="button-group">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleTogglePreview}
            disabled={isLoading}
          >
            {isLoading
              ? "Loading..."
              : scriptPreview !== null
              ? "Hide Preview"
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

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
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

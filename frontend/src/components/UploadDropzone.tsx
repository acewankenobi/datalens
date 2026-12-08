import React, { useRef, useState } from "react";
import type { TaskType } from "../types/api";

interface UploadDropzoneProps {
  onSubmit: (file: File, targetColumn: string, taskType: TaskType) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
}

function parseCsvHeaders(text: string): string[] {
  const firstLine = text.split(/\r?\n/)[0] ?? "";
  if (!firstLine.trim()) return [];
  return firstLine
    .split(",")
    .map((h) => h.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
}

export const UploadDropzone: React.FC<UploadDropzoneProps> = ({
  onSubmit,
  isSubmitting,
  error,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  const [targetColumn, setTargetColumn] = useState<string>("");
  const [taskType, setTaskType] = useState<TaskType>("classification");
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setLocalError(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".csv") && !lower.endsWith(".xlsx")) {
      setLocalError("Only .csv and .xlsx files are supported.");
      return;
    }
    setSelectedFile(file);

    if (lower.endsWith(".csv")) {
      try {
        const slice = file.slice(0, 8192);
        const text = await slice.text();
        const headers = parseCsvHeaders(text);
        setColumns(headers);
        if (headers.length > 0) {
          const defaultTarget =
            headers.find((h) => h.toLowerCase() === "target") ??
            headers[headers.length - 1];
          setTargetColumn(defaultTarget);
        }
      } catch {
        setColumns([]);
      }
    } else {
      setColumns([]);
    }
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!selectedFile) {
      setLocalError("Please select a CSV or XLSX dataset file.");
      return;
    }
    if (!targetColumn.trim()) {
      setLocalError("Please specify the target column name.");
      return;
    }
    await onSubmit(selectedFile, targetColumn.trim(), taskType);
  };

  const displayError = localError ?? error;

  return (
    <section className="card upload-card" aria-label="Dataset Upload">
      <div className="card-header">
        <div>
          <h2>1. Upload Tabular Dataset</h2>
          <p className="muted">
            Drop a CSV or XLSX file to profile distributions, benchmark candidate
            preprocessing pipelines, and generate SHAP + narrative explanations.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="upload-form">
        <div
          className={`dropzone ${isDragging ? "dropzone-active" : ""} ${
            selectedFile ? "dropzone-has-file" : ""
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          aria-label="Upload CSV or XLSX file"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx"
            className="sr-only"
            data-testid="file-input"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handleFile(file);
              }
            }}
          />
          <div className="dropzone-icon" aria-hidden="true">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          {selectedFile ? (
            <div className="dropzone-file-info">
              <strong>{selectedFile.name}</strong>
              <span className="muted">
                {(selectedFile.size / 1024).toFixed(1)} KB
                {columns.length > 0 ? ` • ${columns.length} columns detected` : ""}
              </span>
            </div>
          ) : (
            <div>
              <strong>Drag &amp; drop a CSV or XLSX file here</strong>
              <p className="muted">or click to browse from your computer</p>
            </div>
          )}
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="target-column">Target Column</label>
            {columns.length > 0 ? (
              <select
                id="target-column"
                value={targetColumn}
                onChange={(e) => setTargetColumn(e.target.value)}
                disabled={isSubmitting}
              >
                {columns.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="target-column"
                type="text"
                placeholder="e.g. target"
                value={targetColumn}
                onChange={(e) => setTargetColumn(e.target.value)}
                disabled={isSubmitting}
              />
            )}
          </div>

          <div className="form-field">
            <label htmlFor="task-type">Task Type</label>
            <select
              id="task-type"
              value={taskType}
              onChange={(e) => setTaskType(e.target.value as TaskType)}
              disabled={isSubmitting}
            >
              <option value="classification">Classification</option>
              <option value="regression">Regression</option>
            </select>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting || !selectedFile}
            >
              {isSubmitting ? "Running Analysis..." : "Upload & Run Benchmark"}
            </button>
          </div>
        </div>

        {displayError && (
          <div className="alert alert-error" role="alert">
            {displayError}
          </div>
        )}
      </form>
    </section>
  );
};

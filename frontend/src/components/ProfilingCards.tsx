import React from "react";
import type { DatasetProfile, MetaFeatures } from "../types/api";

interface ProfilingCardsProps {
  profile: DatasetProfile;
  metaFeatures: MetaFeatures;
}

function formatPercent(ratio: number): string {
  return `${(ratio * 100).toFixed(1)}%`;
}

function formatOptionalNumber(val?: number | null, decimals = 2): string {
  if (val === null || val === undefined || Number.isNaN(val)) return "—";
  return val.toFixed(decimals);
}

export const ProfilingCards: React.FC<ProfilingCardsProps> = ({
  profile,
  metaFeatures,
}) => {
  const columns = Object.values(profile.columns);

  return (
    <section className="section-stack" aria-label="Dataset Profiling">
      <div className="card">
        <div className="card-header">
          <div>
            <h2>2. Dataset Profile &amp; Meta-Features</h2>
            <p className="muted">
              Statistical summary and meta-feature vector used by the DataLens rule
              engine to synthesize candidate pipelines.
            </p>
          </div>
          <span className="badge badge-info">
            Target: {profile.target.name} ({profile.target.task_type})
          </span>
        </div>

        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="kpi-label">Rows × Columns</span>
            <strong className="kpi-value">
              {profile.total_rows.toLocaleString()} × {profile.total_columns}
            </strong>
            <span className="kpi-sub">
              {metaFeatures.n_features} predictive features
            </span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">Missing Cells</span>
            <strong className="kpi-value">
              {formatPercent(metaFeatures.missing_cell_ratio)}
            </strong>
            <span className="kpi-sub">
              Overall ratio: {formatPercent(profile.overall_missing_ratio)}
            </span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">Outlier Incidence</span>
            <strong className="kpi-value">
              {formatPercent(metaFeatures.outlier_cell_ratio)}
            </strong>
            <span className="kpi-sub">
              Mean |skew|: {metaFeatures.mean_skewness.toFixed(2)}
            </span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">Memory &amp; Duplicates</span>
            <strong className="kpi-value">
              {profile.memory_usage_mb.toFixed(2)} MB
            </strong>
            <span className="kpi-sub">
              {profile.duplicate_rows_count} duplicate rows
            </span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">Numeric / Cat Ratio</span>
            <strong className="kpi-value">
              {formatPercent(metaFeatures.num_cat_ratio)}
            </strong>
            <span className="kpi-sub">
              Max cat cardinality: {metaFeatures.max_cardinality}
            </span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">Class Imbalance Ratio</span>
            <strong className="kpi-value">
              {metaFeatures.class_imbalance_ratio.toFixed(2)}
            </strong>
            <span className="kpi-sub">
              Target missing: {profile.target.missing_count}
            </span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Feature-Level Profile ({columns.length} Features)</h3>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Column</th>
                <th>Type</th>
                <th>Missing</th>
                <th>Unique</th>
                <th>Mean / Median</th>
                <th>Std</th>
                <th>Skewness</th>
                <th>Outliers</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((col) => (
                <tr key={col.name}>
                  <td>
                    <strong>{col.name}</strong>
                    <div className="muted small">{col.dtype}</div>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        col.is_numeric ? "badge-neutral" : "badge-accent"
                      }`}
                    >
                      {col.is_numeric ? "Numeric" : "Categorical"}
                    </span>
                  </td>
                  <td>
                    {col.missing_count} ({formatPercent(col.missing_ratio)})
                  </td>
                  <td>
                    {col.unique_count} ({formatPercent(col.cardinality_ratio)})
                  </td>
                  <td>
                    {col.is_numeric
                      ? `${formatOptionalNumber(col.mean)} / ${formatOptionalNumber(
                          col.median
                        )}`
                      : col.top_categories
                      ? Object.keys(col.top_categories).slice(0, 2).join(", ")
                      : "—"}
                  </td>
                  <td>{col.is_numeric ? formatOptionalNumber(col.std) : "—"}</td>
                  <td>{col.is_numeric ? formatOptionalNumber(col.skewness) : "—"}</td>
                  <td>
                    {col.is_numeric && col.outlier_count !== null && col.outlier_count !== undefined
                      ? `${col.outlier_count} (${formatPercent(col.outlier_ratio ?? 0)})`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

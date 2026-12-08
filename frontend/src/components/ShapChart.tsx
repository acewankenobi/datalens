import React from "react";
import type { LLMExplanationResult, ShapExplanationResult } from "../types/api";

interface ShapChartProps {
  shap: ShapExplanationResult;
  explanation: LLMExplanationResult;
}

export const ShapChart: React.FC<ShapChartProps> = ({ shap, explanation }) => {
  const maxScore = Math.max(
    ...shap.top_features.map((f) => f.importance_score),
    0.0001
  );

  return (
    <section className="explainability-grid" aria-label="Explainability Insights">
      <div className="card">
        <div className="card-header">
          <div>
            <h2>4. SHAP Feature Importance</h2>
            <p className="muted">
              Global mean |SHAP| impact of transformed features on the winning
              pipeline ({shap.explanation_type}).
            </p>
          </div>
          <span className="badge badge-info">{shap.explanation_type}</span>
        </div>

        {shap.top_features.length === 0 ? (
          <p className="muted">No SHAP feature importances available.</p>
        ) : (
          <div className="shap-bars" role="list" aria-label="SHAP feature bars">
            {shap.top_features.map((feat) => {
              const pct = Math.max(2, (feat.importance_score / maxScore) * 100);
              return (
                <div className="shap-row" key={feat.feature_name} role="listitem">
                  <div className="shap-label" title={feat.feature_name}>
                    {feat.feature_name}
                  </div>
                  <div className="shap-track">
                    <div
                      className="shap-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="shap-value">
                    {feat.importance_score.toFixed(4)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2>5. Explainable Recommendation Narrative</h2>
            <p className="muted">
              Grounded summary generated strictly from observed meta-features and
              5-fold cross-validation metrics.
            </p>
          </div>
          <span className="badge badge-neutral">
            {explanation.is_fallback ? "Deterministic Engine" : "LLM Generated"}
          </span>
        </div>

        <blockquote className="narrative-box">{explanation.narrative}</blockquote>
      </div>
    </section>
  );
};

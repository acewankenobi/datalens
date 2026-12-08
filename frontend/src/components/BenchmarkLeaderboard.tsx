import React from "react";
import type {
  BenchmarkResult,
  DecisionResult,
  PipelineBlueprint,
} from "../types/api";

interface BenchmarkLeaderboardProps {
  decision: DecisionResult;
  benchmarks: BenchmarkResult[];
  candidates: PipelineBlueprint[];
  weightPerf: number;
  onWeightChange: (weightPerf: number) => void;
  isUpdatingWeights: boolean;
}

export const BenchmarkLeaderboard: React.FC<BenchmarkLeaderboardProps> = ({
  decision,
  benchmarks,
  candidates,
  weightPerf,
  onWeightChange,
  isUpdatingWeights,
}) => {
  const benchmarkMap = new Map(benchmarks.map((b) => [b.pipeline_id, b]));
  const candidateMap = new Map(candidates.map((c) => [c.id, c]));
  const weightTime = Math.max(0, 1 - weightPerf);

  return (
    <section className="card" aria-label="Benchmark Leaderboard">
      <div className="card-header">
        <div>
          <h2>3. Multi-Objective Benchmark Leaderboard</h2>
          <p className="muted">{decision.selection_reason}</p>
        </div>
        <span className="badge badge-success">
          Winner: {decision.winning_pipeline_name}
        </span>
      </div>

      <div className="weight-control">
        <div className="weight-labels">
          <label htmlFor="weight-slider">
            <strong>Optimization Trade-off:</strong> Performance{" "}
            {(weightPerf * 100).toFixed(0)}% / Runtime{" "}
            {(weightTime * 100).toFixed(0)}%
          </label>
          {isUpdatingWeights && (
            <span className="muted small">Recalculating ranks...</span>
          )}
        </div>
        <input
          id="weight-slider"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={weightPerf}
          onChange={(e) => onWeightChange(parseFloat(e.target.value))}
        />
        <div className="weight-scale muted small">
          <span>Prioritize Speed (0% Perf / 100% Time)</span>
          <span>Balanced (50% / 50%)</span>
          <span>Prioritize Accuracy (100% Perf / 0% Time)</span>
        </div>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Pipeline</th>
              <th>Utility Score</th>
              <th>Primary Metric</th>
              <th>Fit Time (s)</th>
              <th>Peak Memory</th>
              <th>Activated Rules</th>
            </tr>
          </thead>
          <tbody>
            {decision.leaderboard.map((item) => {
              const bench = benchmarkMap.get(item.pipeline_id);
              const blueprint = candidateMap.get(item.pipeline_id);
              const isWinner = item.pipeline_id === decision.winning_pipeline_id;

              return (
                <tr key={item.pipeline_id} className={isWinner ? "row-winner" : ""}>
                  <td>
                    <span className={`rank-pill ${isWinner ? "rank-winner" : ""}`}>
                      #{item.rank}
                    </span>
                  </td>
                  <td>
                    <strong>{item.pipeline_name}</strong>
                    {blueprint && (
                      <div className="muted small">{blueprint.description}</div>
                    )}
                  </td>
                  <td>
                    <div className="utility-cell">
                      <strong>{item.utility_score.toFixed(4)}</strong>
                      <div className="mini-bar-track">
                        <div
                          className="mini-bar-fill"
                          style={{ width: `${Math.min(100, item.utility_score * 100)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td>
                    <strong>{item.raw_primary_metric.toFixed(4)}</strong>
                    {bench && (
                      <div className="muted small">
                        ± {bench.std_primary_metric.toFixed(4)} (5-fold CV)
                      </div>
                    )}
                  </td>
                  <td>{item.raw_fit_time_seconds.toFixed(4)}s</td>
                  <td>{bench ? `${bench.peak_memory_mb.toFixed(2)} MB` : "—"}</td>
                  <td>
                    <div className="tag-list">
                      {blueprint?.activated_rules.map((rule) => (
                        <span key={rule} className="tag">
                          {rule}
                        </span>
                      )) ?? "—"}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};

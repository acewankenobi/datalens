export type TaskType = "classification" | "regression";

export type AnalysisState =
  | "UPLOADED"
  | "PROFILING"
  | "BENCHMARKING"
  | "COMPLETED"
  | "FAILED";

export interface UploadResponse {
  analysis_id: string;
  filename: string;
  status: AnalysisState;
  target_column: string;
  task_type: TaskType;
}

export interface StatusResponse {
  analysis_id: string;
  status: AnalysisState;
  progress_percent: number;
  error_message: string | null;
}

export interface ColumnProfile {
  name: string;
  dtype: string;
  is_numeric: boolean;
  missing_count: number;
  missing_ratio: number;
  unique_count: number;
  cardinality_ratio: number;
  mean?: number | null;
  median?: number | null;
  std?: number | null;
  min?: number | null;
  max?: number | null;
  skewness?: number | null;
  outlier_count?: number | null;
  outlier_ratio?: number | null;
  top_categories?: Record<string, number> | null;
}

export interface TargetProfile {
  name: string;
  task_type: string;
  missing_count: number;
  class_counts?: Record<string, number> | null;
  imbalance_ratio?: number | null;
  mean?: number | null;
  std?: number | null;
  skewness?: number | null;
}

export interface DatasetProfile {
  total_rows: number;
  total_columns: number;
  memory_usage_mb: number;
  overall_missing_ratio: number;
  duplicate_rows_count: number;
  columns: Record<string, ColumnProfile>;
  target: TargetProfile;
}

export interface MetaFeatures {
  n_rows: number;
  n_features: number;
  num_cat_ratio: number;
  missing_cell_ratio: number;
  outlier_cell_ratio: number;
  mean_skewness: number;
  max_cardinality: number;
  class_imbalance_ratio: number;
}

export interface ProfileResponse {
  profile: DatasetProfile;
  meta_features: MetaFeatures;
}

export interface PipelineBlueprint {
  id: string;
  name: string;
  description: string;
  num_imputer: string;
  num_scaler: string;
  cat_imputer: string;
  cat_encoder: string;
  activated_rules: string[];
}

export interface FoldMetric {
  fold: number;
  primary_metric: number;
  secondary_metrics: Record<string, number>;
  fit_time_seconds: number;
}

export interface BenchmarkResult {
  pipeline_id: string;
  pipeline_name: string;
  task_type: string;
  mean_primary_metric: number;
  std_primary_metric: number;
  metrics_summary: Record<string, number>;
  mean_fit_time_seconds: number;
  peak_memory_mb: number;
  folds: FoldMetric[];
}

export interface BenchmarkResponse {
  candidates: PipelineBlueprint[];
  benchmarks: BenchmarkResult[];
}

export interface CandidateScore {
  pipeline_id: string;
  pipeline_name: string;
  rank: number;
  utility_score: number;
  raw_primary_metric: number;
  raw_fit_time_seconds: number;
  normalized_primary_metric: number;
  normalized_fit_time: number;
}

export interface DecisionWeights {
  weight_performance: number;
  weight_runtime: number;
}

export interface DecisionResult {
  winning_pipeline_id: string;
  winning_pipeline_name: string;
  weights_applied: DecisionWeights;
  leaderboard: CandidateScore[];
  selection_reason: string;
}

export interface FeatureImportance {
  feature_name: string;
  importance_score: number;
}

export interface ShapExplanationResult {
  top_features: FeatureImportance[];
  explanation_type: string;
}

export interface LLMExplanationResult {
  narrative: string;
  is_fallback: boolean;
}

export interface RecommendationResponse {
  decision: DecisionResult;
  shap: ShapExplanationResult;
  explanation: LLMExplanationResult;
}

export interface ProcessedPreviewResponse {
  pipeline_id: string;
  pipeline_name: string;
  original_shape: [number, number];
  processed_shape: [number, number];
  columns: string[];
  preview_rows: Record<string, string | number | null>[];
}

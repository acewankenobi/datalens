"""Reproducible synthetic benchmark dataset generator for DataLens AI (M6)."""

from pathlib import Path
import numpy as np
import pandas as pd

BENCHMARK_DIR = Path(__file__).resolve().parent


def generate_all(n: int = 300, seed: int = 42) -> list[Path]:
    rng = np.random.default_rng(seed)
    outputs: list[Path] = []

    # 1. Clean Binary Classification
    num_a = rng.normal(loc=50.0, scale=10.0, size=n)
    num_b = rng.uniform(low=0.0, high=1.0, size=n)
    cat_a = rng.choice(["tier_low", "tier_mid", "tier_high"], size=n, p=[0.4, 0.4, 0.2])
    logit = 0.08 * (num_a - 50.0) + 1.5 * (num_b - 0.5) + (cat_a == "tier_high") * 0.9
    prob = 1.0 / (1.0 + np.exp(-logit))
    target_cls = (rng.random(n) < prob).astype(int)

    df_cls = pd.DataFrame({
        "num_a": np.round(num_a, 4),
        "num_b": np.round(num_b, 4),
        "cat_a": cat_a,
        "target": target_cls,
    })
    p1 = BENCHMARK_DIR / "benchmark_classification_clean.csv"
    df_cls.to_csv(p1, index=False)
    outputs.append(p1)

    # 2. Skewed Regression with Missingness & Outliers
    skewed_x = rng.lognormal(mean=2.0, sigma=0.9, size=n)
    outlier_x = rng.normal(loc=0.0, scale=1.0, size=n)
    outlier_x[:10] = rng.choice([-35.0, 40.0], size=10)
    missing_x = rng.normal(loc=10.0, scale=3.0, size=n)
    missing_x[rng.choice(n, int(n * 0.15), replace=False)] = np.nan
    cat_reg = rng.choice(["urban", "suburban", "rural"], size=n)
    target_reg = 20.0 + 3.5 * skewed_x + 2.0 * np.nan_to_num(missing_x, nan=10.0) + rng.normal(0, 5.0, size=n)

    df_reg = pd.DataFrame({
        "skewed_x": np.round(skewed_x, 4),
        "outlier_x": np.round(outlier_x, 4),
        "missing_x": np.round(missing_x, 4),
        "cat_reg": cat_reg,
        "target": np.round(target_reg, 4),
    })
    p2 = BENCHMARK_DIR / "benchmark_regression_skewed.csv"
    df_reg.to_csv(p2, index=False)
    outputs.append(p2)

    # 3. Mixed-Quality Multiclass Classification (High Cardinality + Imbalance + Missingness)
    feat_1 = rng.normal(loc=0.0, scale=2.0, size=n)
    feat_2 = rng.exponential(scale=1.5, size=n)
    feat_2[rng.choice(n, int(n * 0.10), replace=False)] = np.nan
    high_card = np.array([f"segment_{i % 25}" for i in range(n)])
    target_multi = rng.choice([0, 1, 2], size=n, p=[0.65, 0.25, 0.10])

    df_mixed = pd.DataFrame({
        "feat_1": np.round(feat_1, 4),
        "feat_2": np.round(feat_2, 4),
        "high_card_cat": high_card,
        "target": target_multi,
    })
    p3 = BENCHMARK_DIR / "benchmark_mixed_quality.csv"
    df_mixed.to_csv(p3, index=False)
    outputs.append(p3)

    return outputs


if __name__ == "__main__":
    paths = generate_all()
    for p in paths:
        print(f"Generated {p}")

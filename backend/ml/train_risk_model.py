"""Late-payment RISK PREDICTION model training script.

Pipeline (ML LAYER):
  1. Generate a synthetic demonstration dataset (clearly labelled as synthetic).
  2. Clean + encode categorical features (One-Hot Encoding via ColumnTransformer).
  3. Train/Test split (stratified, 80/20).
  4. Train a Logistic Regression classifier.
  5. Evaluate: accuracy, precision/recall/F1, confusion matrix.
  6. Save trained pipeline (joblib) + metrics (JSON).

IMPORTANT: This model is trained ONLY on synthetic sample data for academic
demonstration. It must not be claimed as accurate on real citizens. It is used
solely to prioritise helpful reminders - never to penalise or deny services,
and it uses no sensitive personal characteristics.
"""
import json
import os
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score, confusion_matrix,
    classification_report,
)

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.join(HERE, "models")
DATASET = os.path.join(HERE, "risk_training_data.csv")

CATEGORIES = ["Low", "Medium", "High"]
PROPERTY_TYPES = ["Individual House", "Apartment", "Residential Building", "Commercial Property"]
ZONES = ["A", "B", "C", "D"]


def generate_dataset(n: int = 600, seed: int = 42) -> pd.DataFrame:
    """Create a synthetic but structured dataset with realistic patterns."""
    rng = np.random.default_rng(seed)
    rows = []
    for _ in range(n):
        late_history = int(rng.choice([0, 0, 0, 1, 1, 2, 3, 4, 5], p=[.30, .15, .10, .14, .10, .09, .07, .03, .02]))
        tax_amount = float(rng.integers(1500, 40000))
        ptype = str(rng.choice(PROPERTY_TYPES, p=[.40, .25, .20, .15]))
        zone = str(rng.choice(ZONES, p=[.25, .30, .30, .15]))
        online_ratio = float(np.clip(rng.normal(0.6, 0.3), 0, 1))

        # Latent delay score (synthetic rules + noise)
        score = (
            1.9 * late_history
            + (0.000045 * tax_amount)
            + (0.8 if ptype == "Commercial Property" else 0.0)
            + (0.5 if zone == "A" else 0.0)
            - 1.7 * online_ratio
            + rng.normal(0, 0.9)
        )
        if score < 0.6:
            label = "Low"
        elif score < 2.1:
            label = "Medium"
        else:
            label = "High"
        rows.append({
            "late_payment_history": late_history,
            "tax_amount": round(tax_amount, 2),
            "property_type": ptype,
            "zone": zone,
            "online_payment_ratio": round(online_ratio, 3),
            "risk_level": label,
        })
    df = pd.DataFrame(rows)
    return df


def train(df: pd.DataFrame | None = None):
    os.makedirs(MODELS, exist_ok=True)
    if df is None:
        if os.path.exists(DATASET):
            df = pd.read_csv(DATASET)
        else:
            df = generate_dataset()
            df.to_csv(DATASET, index=False)

    # --- Clean ---
    df = df.dropna()
    df["late_payment_history"] = df["late_payment_history"].astype(int)
    df["tax_amount"] = df["tax_amount"].astype(float)
    df["online_payment_ratio"] = df["online_payment_ratio"].astype(float)
    df = df[df["risk_level"].isin(CATEGORIES)]

    X = df[["late_payment_history", "tax_amount", "property_type", "zone",
            "online_payment_ratio"]]
    y = df["risk_level"]

    numeric = ["late_payment_history", "tax_amount", "online_payment_ratio"]
    categorical = ["property_type", "zone"]
    pre = ColumnTransformer([
        ("num", StandardScaler(), numeric),
        ("cat", OneHotEncoder(handle_unknown="ignore"), categorical),
    ])

    clf = Pipeline([
        ("prep", pre),
        ("model", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)),
    ])

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    clf.fit(X_train, y_train)
    y_pred = clf.predict(X_test)

    metrics = {
        "model_type": "Logistic Regression (class_weight=balanced)",
        "dataset": "SYNTHETIC demonstration dataset (not real citizens)",
        "n_samples": int(len(df)),
        "n_features": list(X.columns),
        "classes": list(clf.classes_),
        "train_size": int(len(X_train)),
        "test_size": int(len(X_test)),
        "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "precision_weighted": round(float(precision_score(y_test, y_pred, average="weighted", zero_division=0)), 4),
        "recall_weighted": round(float(recall_score(y_test, y_pred, average="weighted", zero_division=0)), 4),
        "f1_weighted": round(float(f1_score(y_test, y_pred, average="weighted", zero_division=0)), 4),
        "confusion_matrix": {
            "labels": CATEGORIES,
            "matrix": confusion_matrix(y_test, y_pred, labels=CATEGORIES).tolist(),
        },
        "classification_report": classification_report(y_test, y_pred, zero_division=0),
        "disclaimer": ("Trained on synthetic sample data for academic demonstration only. "
                       "Use ONLY to prioritise helpful reminders - never to penalise, "
                       "deny services, or make automated decisions about citizens."),
    }

    import joblib
    joblib.dump(clf, os.path.join(MODELS, "risk_model.joblib"))
    with open(os.path.join(MODELS, "risk_metrics.json"), "w") as f:
        json.dump(metrics, f, indent=2)
    # also keep the dataset beside the model for documentation
    df.to_csv(DATASET, index=False)
    return metrics


if __name__ == "__main__":
    m = train()
    print("Training complete.")
    print(f"Accuracy: {m['accuracy']}  F1(w): {m['f1_weighted']}")
    print(m["classification_report"])

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    classification_report,
)

np.random.seed(42)
n_samples = 1000

income = np.random.normal(60000, 20000, n_samples).clip(15000, 180000)
debt_to_income = np.random.uniform(0.05, 0.75, n_samples)
payment_history = np.random.uniform(0.50, 1.00, n_samples)
credit_utilization = np.random.uniform(0.05, 0.95, n_samples)
late_payments = np.random.poisson(1.2, n_samples)
credit_age_years = np.random.randint(1, 25, n_samples)

risk_signal = (
    (income / 100000) * 1.8
    + payment_history * 3.0
    + (credit_age_years / 25) * 1.0
    - debt_to_income * 2.8
    - credit_utilization * 1.5
    - late_payments * 0.45
    + np.random.normal(0, 0.4, n_samples)
)
creditworthy = (risk_signal > 1.2).astype(int)

df = pd.DataFrame({
    "annual_income": income.round(2),
    "debt_to_income_ratio": debt_to_income.round(3),
    "payment_history_score": payment_history.round(3),
    "credit_utilization": credit_utilization.round(3),
    "late_payments_count": late_payments,
    "credit_age_years": credit_age_years,
    "creditworthy": creditworthy,
})

X = df.drop("creditworthy", axis=1)
y = df["creditworthy"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

models = {
    "Logistic Regression": LogisticRegression(random_state=42),
    "Decision Tree": DecisionTreeClassifier(max_depth=6, random_state=42),
    "Random Forest": RandomForestClassifier(n_estimators=100, random_state=42),
}

print("=== Credit Scoring Model Evaluation ===\n")
for name, model in models.items():
    model.fit(X_train_scaled, y_train)
    y_pred = model.predict(X_test_scaled)
    y_prob = model.predict_proba(X_test_scaled)[:, 1]

    print(f"Model: {name}")
    print(f"  Accuracy : {accuracy_score(y_test, y_pred):.4f}")
    print(f"  Precision: {precision_score(y_test, y_pred):.4f}")
    print(f"  Recall   : {recall_score(y_test, y_pred):.4f}")
    print(f"  F1-Score : {f1_score(y_test, y_pred):.4f}")
    print(f"  ROC-AUC  : {roc_auc_score(y_test, y_prob):.4f}\n")

print("=== Detailed Classification Report (Random Forest) ===")
rf_preds = models["Random Forest"].predict(X_test_scaled)
print(classification_report(y_test, rf_preds, target_names=["High Risk (0)", "Creditworthy (1)"]))
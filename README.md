# Credit Scoring Model

Machine learning classification pipeline to predict individual creditworthiness from financial history metrics, paired with an interactive Next.js dashboard.

## Features & Models
- **Features:** Annual income, debt-to-income ratio, payment history score, credit utilization, late payments count, and credit age.
- **Algorithms:** Logistic Regression, Decision Tree, and Random Forest (`scikit-learn`).
- **Metrics:** Accuracy, Precision, Recall, F1-Score, and ROC-AUC.

## Run the ML Model
```bash
pip install -r requirements.txt
python ml_model/credit_scoring.py
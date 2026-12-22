# AgroBangla ML Retraining Pipeline

Current live model: Random Forest, 300 trees, trained on 2,200 labelled
records (22 crops x 100). Held-out test accuracy 99.32% (437/440).
The model is not yet field-validated in Bangladesh; field data collected
through the app is the path to a stronger, locally validated model.

## Pipeline

1. **Collect** field submissions (crop, district, season, N/P/K, pH,
   temperature, humidity, rainfall, outcome) through the field-data form.
2. **Verify** each row: ranges against training ranges, duplicate checks,
   label sanity per crop/season, district validity.
3. **Split** stratified train/test (80/20) with a fixed random seed so
   results are reproducible.
4. **Compare** candidate models (Random Forest, Gradient Boosting,
   Decision Tree, SVM, Logistic Regression, KNN) with 5-fold
   cross-validation on the training split only.
5. **Select** by cross-validation score, then evaluate once on the held-out
   test set: accuracy, macro F1, per-crop precision/recall, confusion matrix.
6. **Check drift**: compare new field-data feature ranges and means against
   the training ranges; investigate large shifts before publishing.
7. **Publish** the exported model JSON to the website, bump the model
   version, and record data size, metrics and known limitations in
   `docs/MODEL-CARD.md`.

## Quality gates

- No model is published from synthetic or unlabelled data.
- Confidence shown in the app is the tree-vote share, not a yield guarantee.
- Out-of-range inputs are blocked or warned about in the UI.
- A new model must beat or match the current cross-validation score on
  comparable data before replacing it.

# Model Card — Crop Recommendation

- **Task:** supervised multi-class classification — recommend suitable crops
  from seven soil/environmental values (N, P, K, temperature, humidity, pH,
  rainfall).
- **Model:** Random Forest, 300 trees, trained in Python (scikit-learn),
  exported to JSON and run in the browser with identical tree traversal.
- **Data:** Kaggle Crop Recommendation Dataset — 2,200 records, 22 crops,
  100 records per crop, no missing values. Public/open data; not Bangladesh
  field data and not field-validated in Bangladesh.
- **Selection:** chosen by 5-fold cross-validation among six models
  (Logistic Regression, Decision Tree, Random Forest, Gradient Boosting,
  SVM, KNN) plus a baseline.
- **Measured results:** cross-validation accuracy 99.49%, held-out test
  accuracy 99.32% (437/440), macro F1 0.9932. The very clean, balanced
  dataset likely inflates accuracy versus real field conditions.
- **Outputs:** top-3 crops with probabilities (share of trees supporting each
  crop — model confidence, not certainty), reliability indicator,
  dataset-profile comparison, and distance-from-training-data indicator.
- **Guardrails:** inputs outside the dataset range are blocked; extreme pH
  (< 4.5 or > 8.5) and low confidence (< 50%) show warnings; a season
  caution is shown because the dataset has no season feature.
- **Intended use:** decision support — a first idea of suitable crops to
  verify with soil testing and local expert advice.
- **Not intended for:** yield, profit, fertilizer dose, disease, weather or
  irrigation guarantees.
- **Limitations:** only seven features (no soil texture, salinity, organic
  carbon, season, irrigation, micronutrients or market context); rainfall
  period and some nutrient units are not clearly documented in the dataset;
  some of the 22 crops are less relevant to Bangladesh; local varieties and
  Aus/Aman/Boro distinctions are not represented.
- **Retrain roadmap:** larger labeled dataset with local crops (bottle gourd,
  pumpkin, beans, winter vegetables) and added features (season, district,
  soil texture, salinity, irrigation, organic carbon); repeat model
  comparison, cross-validation and calibration; validate on held-out and,
  ideally, local field data before replacing this model. New crops are never
  added to the classifier without labeled training examples.

## Context layers around the model (not ML features)

- **Season fit (v9.4):** each top-3 crop shows whether it fits the current
  Bangladesh season (Rabi/Kharif-1/Kharif-2) from the crop guide. The ML
  probability is shown unchanged; season fit is never merged into a combined
  score. Apple/coffee/grapes are marked "season unknown" (not typical
  Bangladesh field crops). Measured need: over the full 2,200-row dataset the
  model's top-1 would be out of season for 31.9% (Rabi), 18.1% (Kharif-1)
  and 31.8% (Kharif-2) of rows if season were ignored.
- **District soil texture (v9.4):** sand/silt/clay % and USDA texture class
  for all 64 districts from ISRIC SoilGrids 2.0 (CC BY 4.0), 0–30 cm mean at
  district HQ points, extracted offline via WCS. Labelled map estimate, not a
  field soil test; shown as context only, not fed into the model.
- **Per-prediction explanation (v9.5):** occlusion sensitivity in the
  scientific view — each input is replaced once with the dataset median and
  the model re-run; the probability drop shows which values drove this
  result. Measures model behaviour, not soil causation.
- **Step-1 experiments (2026-12-20):** learning curve plateaus (352 rows
  99.00% → 1,760 rows 99.50%), tuning found no gain over current settings,
  only 2/440 test errors, both low-confidence. More rows of the same data
  will not materially improve this model; Bangladesh field data would.

## Wave 2 free-authentic context (v9.6)
- District soil pH/SOC/total-N: ISRIC SoilGrids 2.0 (CC BY 4.0), 0-30 cm map
  estimate at district HQ; not a field test, not model inputs. Absolute levels
  optimistic vs SRDI field data; relative comparison only.
- District season climate averages 2015-2024: ERA5 reanalysis via Open-Meteo
  (CC BY 4.0), 10-year mean, not station/WMO normals.
- Crop season table verified vs BARI/DAE/BAMIS/BJRI/CDB free sources;
  mothbeans/pomegranate/grapes/apple = season unknown (no established BD season).
- Salinity: no free+clearly-licensed district EC source found (FAO GSASmap/HWSD
  are CC BY-NC-SA; SRDI no licence) - not shown, no proxy invented.
- Robustness: conformal APS-95% coverage 95.7% set size 1.18 (in-distribution);
  nearest-class Mahalanobis OOD flag recommended for scientific view, not yet UI.

# AgroBangla

A bilingual smart farming assistant for Bangladesh: machine-learning crop
recommendation, seasonal crop guidance, live weather for all 64 districts,
soil education, market information with honest data sourcing, and farm
calculators.

## Features

- **Crop Choice (ML):** prediction history saved in the browser (restore,
  delete, clear), copy/share/print and a formatted PDF report of the recommendation, a model performance dashboard (real confusion matrix, feature importance, six-model comparison), a research section (dataset explorer with histograms and crop profiles, correlation heatmap, cross-validation comparison with baseline, per-crop precision/recall, three-mistake error analysis, reproducibility settings and a limitation tracker — all computed from the real training data), a what-if sensitivity chart, a top-3 profile radar chart, and a district historical seasonal-average preset (Open-Meteo archive, 2022–2024), Bangla/English voice
  readout of the result (device Bangla voice is selected automatically),
  a clean grouped input/result layout with a sticky action bar, reset and example values, and a district-weather
  preset that fills only current temperature and humidity (never rainfall,
  because the model needs a seasonal rainfall figure). A "Watch how it works" 3D-depth visualization re-runs the real 300 trees with the current inputs — dataset split, the seven values, real decision-tree question paths with actual thresholds, and an animated 300-tree vote count that lands on the exact result probability (rice example: 285/300 = 95%). It works for every predicted crop, not only rice: change the inputs, and the title, photo, tree paths and vote count all follow the new result. An optional narration toggle (off by default) reads each stage aloud in Bangla or English using the device's built-in voice, with written captions always shown; if the device has no Bangla voice, the app says so instead of reading Bangla with an English voice. A trained 300-tree
  Random Forest model runs entirely
  in the browser. Seven soil/weather inputs (N, P, K, temperature, humidity,
  pH, rainfall) produce a simple farmer-first result (best crop with a close-up plant photo, second/third options with photos, big voice readout) and top-3 crop recommendations with probabilities, a
  traffic-light reliability indicator, out-of-range blocking, extreme-pH and
  low-confidence guardrails, a season caution, and an expandable details
  section with a "why this crop?" dataset-profile table, distance-from-
  training-data indicator, probability explanation, and model card.
- **District explorer:** all 64 districts with search, division and
  favourites filters, favourite districts, weather refresh, map and weather
  source links, and one-click transfer of district temperature/humidity into
  crop choice, plus a
  schematic position map (dots by longitude/latitude, not boundaries), live
  Open-Meteo weather and 5-day forecast with source and fetch time, Bangladesh
  season detection (Rabi / Kharif-1 / Kharif-2), season-fit badges on the ML top-3 (guide context, never merged into model probability), district soil-texture estimates from ISRIC SoilGrids (CC BY 4.0, labelled map estimate), seasonal guidance crops, and
  links to crop choice and planning.
- **Season crop popup:** tapping a seasonal crop on the home page opens
  an animated detail popup with nutrition and health-benefit guidance
  (general information, no disease-cure claims) and a link into the planner.
- **Crop Planner:** a sowing calendar (pick a month, see crops sown then), a two-crop side-by-side comparison, favourite/bookmarked crops, favourites-only filter,
  sorting by name, season count or soil match, copy/print of the crop plan,
  and real-photo cards for all 32 guide crops and curated seasonal guidance for 32 crops (bottle gourd,
  pumpkin, country bean, winter vegetables, brinjal, chilli, onion, garlic,
  mustard, wheat, maize, bitter gourd, okra, papaya, banana, mango,
  watermelon, radish, spinach, rice and more) with search, season filter,
  reverse crop-profile lookup, and a soil-match comparison against each
  crop's typical ranges. Guide content is labeled as guidance, not ML.
- **Market & costs:** product categories with search, government price source
  links (Department of Agricultural Marketing, Trading Corporation of
  Bangladesh, Bangladesh Agricultural Development Corporation seed notices),
  your own price records saved in the browser with required market, date, unit (kg/maund/quintal/piece, auto-converted to per-kg) and source fields, change versus your previous entry (add, edit, delete,
  CSV export) with a trend chart of your entries (labeled as your data), and
  an editable cost, revenue and profit calculator with saved scenarios,
  reset and copy. No sample price is presented as a live price.
- **More:** grouped tool cards, a 12-month season calendar, a land/weight unit converter (bigha/decimal/acre, kg/maund), fertilizer bag calculation, and an interactive soil-layer cross-section with previous/next,
  copy and voice readout, a soil-pH meaning checker, fertilizer calculator
  with editable rates, irrigation water calculator, copy/voice/reset for
  calculator results, a leaf disease guide with symptoms and actions, and
  leaf-photo upload with preview and colour/quality observation.
- **Pure language modes:** Bangla mode shows Bangla UI text with Bangla
  numerals; English mode shows English UI text. Settings include language,
  light theme (bright by default), large text, and low-data mode — all
  persisted in the browser, with a reset option. A season-reminder section
  creates a local email draft or calendar (.ics) reminder; no account is
  created and no email is sent. Keyboard focus is visible, the district map
  is keyboard-operable, and empty/error states explain what to do next.
  Every control either performs a real action or is clearly labeled as a
  future feature with the reason.
- **Design:** bright cream/white surfaces with vivid green, lime, gold and sky
  accents; a full-viewport hero with an eight-photo real agriculture slideshow
  (automatic crossfade every 5.5 seconds with previous/pause/next controls,
  disabled in
  low-data/reduced-motion) under a light overlay that keeps the headline
  readable; real photos on the service cards and homepage sections; services
  below the fold reveal in sequence, once, on scroll; a polished dark theme
  (light by default); separate pages with hash routing (GitHub Pages safe);
  mobile bottom navigation.

## Model

- Dataset: Kaggle Crop Recommendation Dataset, 2,200 records, 22 crops.
- Algorithm: Random Forest (300 trees), selected by cross-validation among
  six compared models. Cross-validation accuracy 99.49%, test accuracy
  99.32%.
- The recommendation is decision support, not a yield guarantee. It has not
  been field-validated in Bangladesh. See `docs/MODEL-CARD.md`.

## Run locally

```bash
npm install
npm run dev
```

Open the printed local address (usually http://localhost:5173). No API key
or extra download is needed; see `docs/API-GUIDE.md`.

## Build

```bash
npm run build
```

## Project structure

- `src/App.tsx` — pages and interface
- `src/data.ts` — 64 districts and per-crop dataset profiles
- `src/ml/predict.ts` — browser inference for the trained model
- `src/ml/cropModel.json` — exported Random Forest
- `public/images/` — locally stored licensed photography
- `docs/` — API guide, model card, asset credits

## Roadmap

- Retrain with a larger labeled dataset including local crops, season, soil
  texture, salinity and irrigation features, then re-validate.
- Daily government price snapshots via a small backend for real
  today/yesterday/7-day market history.
- Validated leaf disease model before enabling detection.
- Weekly market price email with a backend and email service.

## Farmer profile and Phase 2 tools

- My Profile page: farmer profile, own plots, ML prediction history, favourite crops, settings, and login/signup.
- Accounts use Supabase (free tier). Copy `.env.example` to `.env`, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, and run `supabase/schema.sql` once in the Supabase SQL Editor. Without `.env`, data stays on the device.
- Phase 2 tools on the More page: disease guide, fertilizer dose calculator, yield/profit estimator, and a field-data submission form.

## Farmer profile, marketplace and offline support

- Farmer profile with plots, ML prediction history, favourites and settings
- Supabase-ready accounts and data sync (profiles, plots, predictions, field reports, marketplace listings, price alerts, reminders) with Row Level Security; see `supabase/schema.sql`
- Farmer marketplace for direct crop selling, price alerts from recorded prices, and social sharing
- Weather warnings, irrigation/fertilizer reminders, voice assistant, installable PWA with offline cache
- Leaf disease guide, fertilizer dose calculator, yield/profit estimator and field-data submission

Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable key only) to enable accounts and sync. Without them, data stays on the device.

## Professional platform (v11.0.0)

- **Trust and marketing:** model stats with named free sources
  (Open-Meteo, ISRIC SoilGrids, Kaggle), 3-step start, FAQ, user reviews,
  feedback form, and a referral link.
- **Farmer dashboard:** daily weather warning, due reminders, price alerts,
  latest ML advice, listings, and a getting-started checklist with progress.
- **Marketplace Pro:** listing photo preview, categories, price sorting,
  favourites, buyer inquiry/order form, phone and WhatsApp contact.
- **Admin and analytics:** `#/admin` is gated by `VITE_ADMIN_EMAILS`;
  database table counts, a 7-day local usage chart, and CSV export.
- **Reliability:** error boundary, toast notifications, form validation,
  keyboard focus states, SEO/Open Graph metadata, and PWA install/offline.
- **Client-ready:** `#/business` landing page with a demo-request form,
  privacy policy, and terms of use.
- New Supabase tables (`reviews`, `feedback`, `inquiries`, `demo_requests`)
  are added by re-running `supabase/schema.sql`; it is idempotent.
  Set `VITE_ADMIN_EMAILS=you@example.com` in `.env` for admin access.

## Smart platform (v12.0.0)

- **Smart search and notifications:** global search (Ctrl+K) across crops,
  districts, pages and marketplace listings with keyboard navigation, plus a
  notification centre for due reminders, price alerts, weather warnings and
  queued offline submissions.
- **Farmer community (`#/community`):** ask and answer questions, like posts,
  request expert advice, and share success stories (Supabase tables `community_questions`, `community_answers`,
  `expert_requests`, `success_stories`).
- **Smart farming tools (`#/tools`):** soil health score, fertilizer
  schedule by crop type and land size, 7-day Open-Meteo weather chart, crop-calendar
  reminders from the sowing date, and a printable farmer report.
- **Data and sharing:** one-file JSON backup export/import, QR and social
  share card, recently viewed items, and an offline sync queue that retries
  queued forms automatically when the connection returns.
- Community and tools pages are lazy-loaded for faster first load.
  Re-run `supabase/schema.sql` once to add the new tables (idempotent).

## Standard polish (v13.0.0)

- Full button, form and link audit: delete confirmations, form validation
  with clear messages, professional empty and loading states, and consistent
  pure Bangla / pure English wording on every surface.
- Breadcrumb navigation, back-to-top button, a proper 404 page for unknown
  addresses, per-page document titles, and an unsaved-changes guard in the
  profile edit dialog.
- Confident, precise copy throughout; scientific and legal notes live in the
  model card, privacy policy and terms of use.

## Smart planning update (v14.0.0)

Recent searches, saved ML scenario comparison, plot-wise crop plans with harvest countdown, marketplace search alerts with listing renewal and sharing, community reporting and best answers, font-size and reduce-motion settings, data export/clear, modal focus trapping and lazy-loaded images.

## Dynamic farmer update (v15.0.0)

- Recent activity feed and next-best-action guidance on the profile dashboard
- Market price trend sparkline with best and lowest recorded price
- Step-by-step farming action plan generated from the latest crop recommendation
- Community trending, newest and unanswered question views
- Profile completeness, achievement badges and a printable farmer card with QR code
- Keyboard shortcuts help (`?`) and a mobile quick-actions menu

# API Guide — AgroBangla v8.2

## Already integrated (nothing to download, no key needed)

### Open-Meteo weather API
- What it does: current temperature, humidity, precipitation and a 5-day
  forecast for any of the 64 districts.
- Key/signup: none. Free for non-commercial use.
- Where it is used: `src/App.tsx` — search for `api.open-meteo.com`.
  District coordinates are in `src/data.ts`.
- Example request:
  `https://api.open-meteo.com/v1/forecast?latitude=24.7471&longitude=90.4203&current=temperature_2m,relative_humidity_2m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FDhaka&forecast_days=5`
- Docs: https://open-meteo.com/en/docs
- Note: today's live rainfall is intentionally NOT fed into the ML model,
  because the training dataset's rainfall represents a seasonal-scale figure,
  not daily rain.

### Browser speech (voice readout)
- Built into the browser (`speechSynthesis`). Nothing to install or download.
  Bangla voice availability depends on the device.

### Your price records
- Saved in the browser (`localStorage`, key `ab-prices`). No server, no key.
  They are labeled as your own data everywhere they appear. Entries can be
  added, edited, deleted and exported as CSV.

### Browser-local storage (no server)
- Settings (`ab-settings`), selected/favourite districts (`ab-district`,
  `ab-fav-districts`), favourite crops (`ab-fav-crops`), ML prediction
  history (`ab-ml-history`), saved cost scenarios (`ab-scenarios`) and the
  reminder email (`ab-reminder-email`) live only in the visitor's browser.
- Leaf photos are analysed locally on a canvas (colour shares, brightness,
  size) for a quality observation only. Nothing is uploaded, and no disease
  is diagnosed.
- The season reminder uses a `mailto:` draft and a downloadable `.ics`
  calendar file. No email is sent by the site; a real newsletter needs a
  backend and an email service (see roadmap below).

## Not integrated yet — exact steps when you want them

General rule: keys for a public website must not be committed to GitHub.
Copy `.env.example` to `.env` (already git-ignored), paste the key there, and
read it in code as `import.meta.env.VITE_...`. Anything in a `VITE_` variable
is still visible in the built site, so for paid/private keys use a small
backend or serverless function that holds the key server-side.

### Government market prices (DAM / TCB)
- There is no simple free public API and no key to download. The Department
  of Agricultural Marketing publishes daily prices at
  https://market.dam.gov.bd/ and the Trading Corporation of Bangladesh
  publishes daily Dhaka retail prices at https://tcb.gov.bd/pages/daily-rmps
- To show real "today / yesterday / last 7 days" inside AgroBangla, a small
  backend or scheduled script must collect each day's published list and
  store dated snapshots in a database. Check each site's terms; prefer
  official downloads/feeds if offered.
- Until then, AgroBangla links to the official pages and records your own
  dated prices locally. Sample numbers are never labeled as live prices.

### Seed prices (BADC)
- Seed prices are fixed seasonally by notice (variety, class, season), not by
  a live API. Check notices at https://badc.gov.bd/ and enter the dated price
  into the cost calculator manually.

### Weekly market price email
1. Create an account with an email provider (for example Resend, Brevo or
   SendGrid) and verify your sending domain/address.
2. In the provider dashboard, open API Keys, create a key, and copy it once.
3. Put it in the backend/serverless environment as `EMAIL_API_KEY`
   (see `.env.example`) — never in frontend code or GitHub.
4. Add a subscribe form + database table with consent and unsubscribe, and a
   scheduled job that sends the weekly summary.
- The subscribe box is intentionally absent until this exists.

### Leaf disease detection
1. Train/validate an image model on labeled leaf photos (accuracy per disease
   class, tested on photos not used in training).
2. Either export it for in-browser inference (for example ONNX/TensorFlow.js)
   or host it behind a backend API.
3. If a hosted inference API needs a key, create the account, generate the
   key in its dashboard, and store it server-side as `DISEASE_API_KEY`.
- Detection is labeled "coming soon" until a validated model
  exists.

### Adding a district or changing coordinates
Edit `DISTRICTS` in `src/data.ts` (Bangla name, English name, division,
latitude, longitude). No API key change is needed.

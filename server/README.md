# Elementary Math API (Google Cloud Run)

Stateless, scale-to-zero Node.js + TypeScript service that powers:

- **Story Remix & Themed Word Problems** (`POST /api/v1/stories/remix`, `POST /api/v1/stories/worksheet`) — math-verified narratives backed by Gemini (`gemini-3.5-flash-lite`) with deterministic number checking and automatic fallback.
- **Printable Vector PDF Worksheets** (`POST /api/v1/pdf/worksheet`) — fast `pdfkit` PDF generation with Student Sheet + Teacher Answer Key pages (zero Chromium, 256Mi RAM).

Zero student PII, zero database, zero cookies, zero accounts, and zero request-body logging.

## Local Development

```powershell
# 1. Install backend dependencies
npm.cmd --prefix server install

# 2. (Optional) Provide your Gemini API key to test live Story Remix locally
$env:GEMINI_API_KEY = "your-key-here"
$env:PORT = "8080"

# 3. Start backend
npm.cmd --prefix server run dev

# 4. In a second terminal, start frontend pointing at localhost
$env:VITE_API_BASE_URL = "http://localhost:8080"
npm.cmd run dev
```

PDF downloads work even without `GEMINI_API_KEY`. Story Remix returns `503` when no key is set, and the frontend calmly falls back to its built-in stories.

## One-Time Google Cloud Setup

1. **Enable APIs** (replace `<PROJECT_ID>` with your GCP project ID):

```bash
gcloud config set project <PROJECT_ID>
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  secretmanager.googleapis.com \
  iamcredentials.googleapis.com
```

2. **Store your Gemini API key in Secret Manager**:

```bash
printf '%s' 'YOUR_GEMINI_API_KEY' | gcloud secrets create GEMINI_API_KEY --data-file=-
```

3. **Set a Billing Budget Alert** (recommended to protect credits):
   - Google Cloud Console -> Billing -> Budgets & alerts -> Create budget (e.g. \$5/month with 50%, 90%, 100% alerts).

4. **Deploy manually once (quickest way to get your Cloud Run URL)**:

```bash
gcloud run deploy elementarymath-api \
  --source ./server \
  --region us-central1 \
  --allow-unauthenticated \
  --min-instances 0 \
  --max-instances 2 \
  --memory 256Mi \
  --cpu 1 \
  --concurrency 20 \
  --timeout 30s \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --set-env-vars "^@^NODE_ENV=production@GEMINI_MODEL=gemini-3.5-flash-lite@ALLOWED_ORIGINS=https://elementarymath.org,https://www.elementarymath.org,https://5th-grade-math-studio.github.io"
```

To update `ALLOWED_ORIGINS` on an existing Cloud Run service without rebuilding:

```bash
gcloud run services update elementarymath-api \
  --region us-central1 \
  --update-env-vars "^@^ALLOWED_ORIGINS=https://elementarymath.org,https://www.elementarymath.org,https://5th-grade-math-studio.github.io"
```

5. **Connect the frontend**:
   - In GitHub -> Repo Settings -> Secrets and variables -> Actions -> **Variables**, add:
     - `VITE_API_BASE_URL` = your Cloud Run URL (or custom domain `https://api.elementarymath.org`).
   - Re-run the **Deploy to GitHub Pages** workflow so `dist/index.html` and `dist/_headers` lock `connect-src` to that exact single origin.

6. **Enable automatic Cloud Run deploys from GitHub Actions (`.github/workflows/deploy-cloud-run.yml`)**:
   - Configure **Workload Identity Federation** (no long-lived JSON keys) and add these GitHub Actions **Variables**:
     - `GCP_PROJECT_ID`
     - `GCP_REGION` (optional, defaults to `us-central1`)
     - `GCP_WORKLOAD_IDENTITY_PROVIDER`
     - `GCP_SERVICE_ACCOUNT`
   - Grant the deploy service account `roles/run.admin`, `roles/artifactregistry.writer`, `roles/cloudbuild.builds.editor`, and `roles/iam.serviceAccountUser`, and grant the Cloud Run runtime service account `roles/secretmanager.secretAccessor` on `GEMINI_API_KEY`.

7. **Optional Custom Domain**:
   - Map `api.elementarymath.org` in Cloud Run -> Domain Mappings so school firewalls see a single first-party domain.

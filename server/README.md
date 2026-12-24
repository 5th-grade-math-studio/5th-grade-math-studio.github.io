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

1. **Enable APIs** (replace `<PROJECT_ID>` with your GCP project ID, e.g. `elementary-math-518601`):

```bash
gcloud config set project <PROJECT_ID>
gcloud services enable \
  sts.googleapis.com \
  iamcredentials.googleapis.com \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  secretmanager.googleapis.com \
  --project=<PROJECT_ID>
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
   - The workflow triggers on pushes to `main` touching `server/**` or `.github/workflows/deploy-cloud-run.yml` (plus `workflow_dispatch`), runs `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` in `server/`, deploys `elementarymath-api` via **Workload Identity Federation** (zero static JSON keys), and smoke-checks `/api/v1/health` and `OPTIONS /api/v1/stories/remix` CORS preflight on both the Cloud Run service URL and `API_SMOKE_URL` (default `https://api.elementarymath.org`).
   - Run these one-time setup commands (project `elementary-math-518601`, project number `406456507169`, region `us-central1`) to create the WIF pool, OIDC provider locked to `refs/heads/main`, least-privilege deploy service account, and GitHub Actions repository variables:

```bash
# 1. Ensure required APIs are enabled (including sts.googleapis.com for WIF token exchange)
gcloud services enable \
  sts.googleapis.com \
  iamcredentials.googleapis.com \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  secretmanager.googleapis.com \
  --project=elementary-math-518601

# 2. Create Workload Identity Pool and GitHub OIDC Provider locked to main on this repo
gcloud iam workload-identity-pools create github-actions \
  --project=elementary-math-518601 \
  --location=global \
  --display-name="GitHub Actions Pool"

gcloud iam workload-identity-pools providers create-oidc github-repo \
  --project=elementary-math-518601 \
  --location=global \
  --workload-identity-pool=github-actions \
  --display-name="GitHub Repo Provider" \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.actor=assertion.actor,attribute.repository=assertion.repository,attribute.repository_owner=assertion.repository_owner" \
  --attribute-condition="assertion.repository=='5th-grade-math-studio/5th-grade-math-studio.github.io' && assertion.ref=='refs/heads/main'"

# 3. Create dedicated deploy service account & grant least-privilege roles
gcloud iam service-accounts create github-cloudrun-deployer \
  --project=elementary-math-518601 \
  --display-name="GitHub Actions Cloud Run Deployer"

for ROLE in roles/run.admin roles/artifactregistry.writer roles/cloudbuild.builds.editor roles/storage.objectAdmin; do
  gcloud projects add-iam-policy-binding elementary-math-518601 \
    --member="serviceAccount:github-cloudrun-deployer@elementary-math-518601.iam.gserviceaccount.com" \
    --role="$ROLE"
done

gcloud iam service-accounts add-iam-policy-binding \
  406456507169-compute@developer.gserviceaccount.com \
  --project=elementary-math-518601 \
  --member="serviceAccount:github-cloudrun-deployer@elementary-math-518601.iam.gserviceaccount.com" \
  --role="roles/iam.serviceAccountUser"

# Ensure the Cloud Run runtime service account can read GEMINI_API_KEY
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --project=elementary-math-518601 \
  --member="serviceAccount:406456507169-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"

# 4. Allow GitHub repo principalSet to impersonate the deploy service account via WIF
gcloud iam service-accounts add-iam-policy-binding \
  github-cloudrun-deployer@elementary-math-518601.iam.gserviceaccount.com \
  --project=elementary-math-518601 \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/406456507169/locations/global/workloadIdentityPools/github-actions/attribute.repository/5th-grade-math-studio/5th-grade-math-studio.github.io"

# 5. Set GitHub Actions repository variables (zero secrets/JSON keys needed)
gh variable set GCP_PROJECT_ID --body "elementary-math-518601" --repo 5th-grade-math-studio/5th-grade-math-studio.github.io
gh variable set GCP_REGION --body "us-central1" --repo 5th-grade-math-studio/5th-grade-math-studio.github.io
gh variable set GCP_WORKLOAD_IDENTITY_PROVIDER --body "projects/406456507169/locations/global/workloadIdentityPools/github-actions/providers/github-repo" --repo 5th-grade-math-studio/5th-grade-math-studio.github.io
gh variable set GCP_SERVICE_ACCOUNT --body "github-cloudrun-deployer@elementary-math-518601.iam.gserviceaccount.com" --repo 5th-grade-math-studio/5th-grade-math-studio.github.io
```

   - Optional variable: `API_SMOKE_URL` (defaults to `https://api.elementarymath.org` in the workflow smoke-check step).

7. **Optional Custom Domain**:
   - Map `api.elementarymath.org` in Cloud Run -> Domain Mappings so school firewalls see a single first-party domain.

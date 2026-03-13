# Infrastructure Guide

Three deployment paths, from zero-config local dev to production cloud.

---

## Path 1 — Local Docker Compose

The fastest way to get everything running. No cloud account needed.

### Prerequisites
- Docker Desktop (Mac/Windows) or Docker Engine + Compose plugin (Linux)

### Start

```bash
# From the repo root
docker compose -f infra/docker-compose.yml up -d

# First-time: copy and fill in env vars
cp infra/.env.local.docker .env.local
# Edit .env.local: fill in AUTH_SECRET and OAuth credentials

# Run migrations
npm run db:migrate

# Start Next.js dev server
npm run dev
```

### Services

| Service  | URL                          | Purpose                    |
|----------|------------------------------|----------------------------|
| Postgres | `localhost:5432`             | Database                   |
| MinIO    | `http://localhost:9000`      | S3-compatible file storage |
| MinIO UI | `http://localhost:9001`      | Storage browser (minioadmin/minioadmin) |
| pgAdmin  | `http://localhost:5050`      | DB GUI (start with `--profile tools`) |

### OAuth for local dev

You need at least one OAuth provider configured (even locally).

**GitHub** (easiest):
1. Go to https://github.com/settings/developers → New OAuth App
2. Homepage URL: `http://localhost:3000`
3. Callback URL: `http://localhost:3000/api/auth/callback/github`
4. Copy Client ID and Secret to `.env.local`

---

## Path 2 — AWS (EC2 + RDS + S3) with Terraform

Estimated cost: ~**$25–40/month**
- EC2 t4g.small: ~$12
- RDS db.t4g.micro: ~$15
- S3 (light usage): ~$1
- Data transfer: ~$2

### Prerequisites

```bash
# Install Terraform
brew install terraform              # macOS
# or: https://developer.hashicorp.com/terraform/downloads

# Install AWS CLI and configure
aws configure
```

### Deploy infrastructure

```bash
cd infra/terraform-aws

# Initialize
terraform init

# Preview changes
terraform plan -var="db_password=CHOOSE_A_STRONG_PASSWORD"

# Apply (takes ~10 min for RDS to come up)
terraform apply -var="db_password=CHOOSE_A_STRONG_PASSWORD"

# Get outputs
terraform output app_ip        # → your server IP
terraform output database_url  # → full connection string
```

### Deploy app

```bash
# SSH in and finish setup
ssh -i ~/.ssh/id_rsa app@$(terraform output -raw app_ip)
# Edit /home/app/civ5saves/.env.local — fill in AUTH_SECRET and OAuth keys

# Deploy from your machine
APP_HOST=$(terraform output -raw app_ip) ./infra/scripts/deploy-aws.sh
```

### Add a domain + TLS

```bash
# SSH into the server
ssh app@YOUR_IP

# Replace _ with your domain in nginx config
sudo sed -i 's/server_name _;/server_name yourdomain.com;/' \
  /etc/nginx/sites-available/civ5saves

# Get a free Let's Encrypt certificate
sudo certbot --nginx -d yourdomain.com
```

### Tear down

```bash
# ⚠ This deletes everything including the DB. Final snapshot is kept.
terraform destroy -var="db_password=SAME_PASSWORD"
```

---

## Path 3 — GCP (Cloud Run + Cloud SQL + GCS) with Terraform

Best for variable traffic — Cloud Run scales to zero when idle.

Estimated cost: **$10–20/month** (scales with usage)
- Cloud SQL db-f1-micro: ~$7
- Cloud Run: pay per request (likely ~$0–3 for light use)
- GCS: ~$1

### Prerequisites

```bash
# Install gcloud CLI
# https://cloud.google.com/sdk/docs/install

gcloud auth login
gcloud auth application-default login

# Install Terraform
brew install terraform
```

### Create GCP project

```bash
gcloud projects create civ5saves-prod --name="civ5saves"
gcloud config set project civ5saves-prod
gcloud billing accounts list                        # get BILLING_ACCOUNT_ID
gcloud billing projects link civ5saves-prod \
  --billing-account=BILLING_ACCOUNT_ID
```

### Deploy infrastructure

```bash
cd infra/terraform-gcp

terraform init

terraform apply \
  -var="project_id=civ5saves-prod" \
  -var="db_password=CHOOSE_A_STRONG_PASSWORD"

# Outputs:
# cloud_run_url       → your app URL (auto-assigned by Google)
# cloud_sql_connection → used in DATABASE_URL
# gcs_bucket          → storage bucket name
```

### Build and deploy app

```bash
# First deploy: build Docker image
GCP_PROJECT=civ5saves-prod ./infra/scripts/deploy-gcp.sh
```

The `DATABASE_URL` for Cloud Run uses the Cloud SQL socket path:
```
postgresql://civ5saves:PASSWORD@localhost:5432/civ5saves?host=/cloudsql/PROJECT:REGION:INSTANCE
```

### Add a custom domain

```bash
gcloud run domain-mappings create \
  --service civ5saves \
  --domain yourdomain.com \
  --region us-central1
```
Then add the CNAME/A records shown to your DNS provider.

---

## Path 4 — Vercel + Neon + Cloudflare R2 (zero infra)

The simplest production option. No Terraform, no servers to manage.

**Cost: ~$0–20/month** depending on usage
- Vercel hobby: free / Pro: $20/mo
- Neon free tier: generous (0.5 GB storage, enough to start)
- Cloudflare R2: free up to 10 GB storage, no egress fees

### 1. Database — Neon

1. Sign up at https://neon.tech
2. Create project → copy connection string
3. Run migrations: `DATABASE_URL="neon-url" npm run db:migrate`

### 2. Object storage — Cloudflare R2

1. Go to Cloudflare dashboard → R2 → Create bucket `civ5saves`
2. Settings → API tokens → Create token with Object Read & Write on `civ5saves`
3. Note the `Account ID` from the R2 overview page

```
STORAGE_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com
STORAGE_REGION=auto
STORAGE_ACCESS_KEY_ID=<token-id>
STORAGE_SECRET_ACCESS_KEY=<token-secret>
STORAGE_BUCKET=civ5saves
STORAGE_PUBLIC_URL=https://<your-custom-domain-or-dev-url>
```

### 3. Deploy — Vercel

```bash
npm install -g vercel
vercel           # follow prompts, connects to GitHub

# Set all env vars
vercel env add DATABASE_URL
vercel env add AUTH_SECRET
# ... etc for all vars in .env.example

# Production deploy
vercel --prod
```

Vercel auto-deploys on every push to `main`.

---

## CI/CD (GitHub Actions)

Set these repository secrets in GitHub Settings → Secrets:

| Secret | Used by |
|--------|---------|
| `SSH_PRIVATE_KEY` | AWS path |
| `APP_HOST` | AWS path |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | GCP path |
| `GCP_SERVICE_ACCOUNT` | GCP path |
| `GCP_PROJECT` | GCP path |

Set this repository **variable** (not secret):
- `DEPLOY_TARGET` = `aws` or `gcp`

For Vercel, install the Vercel GitHub integration — no extra workflow needed.

---

## Choosing a path

| | Local | AWS EC2 | GCP Cloud Run | Vercel + Neon |
|-|-------|---------|---------------|---------------|
| Setup time | 5 min | 30 min | 30 min | 15 min |
| Monthly cost | $0 | ~$30 | ~$15 | ~$0–20 |
| Scales to zero | — | No | Yes | Yes |
| Infra to manage | None | Server + DB | DB only | None |
| Best for | Dev | Full control | Variable traffic | Fastest launch |

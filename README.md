# civ5saves

A community platform for sharing, browsing, and discussing Civilization V save files.

Upload a `.Civ5Save` — the file is **parsed entirely in your browser** before anything is sent to the server. Only the structured metadata and the raw file reach the backend.

---

## Repository structure

```
civ5saves/
├── src/                        # Next.js application
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/           # Auth.js OAuth handlers
│   │   │   └── saves/          # REST API (list, upload, comments, ratings)
│   │   ├── saves/[id]/         # Save detail page (SSR)
│   │   ├── upload/             # Upload page
│   │   └── page.tsx            # Browse / search page
│   ├── components/             # React components
│   ├── lib/
│   │   ├── civ5parser.ts       # Binary parser (TypeScript, browser + Node)
│   │   ├── db.ts               # Postgres connection pool
│   │   ├── storage.ts          # R2 / S3 file upload
│   │   ├── auth.ts             # Auth.js config
│   │   └── queries.ts          # Typed DB query functions
│   └── types/                  # Shared TypeScript interfaces
│
├── db/
│   ├── schema.sql              # PostgreSQL schema with indexes
│   └── migrate.mjs             # One-command migration runner
│
├── standalone/                 # Self-contained browser demo + tests
│   ├── index.html              # Drag-and-drop save inspector (no server)
│   ├── civ5parser.js           # ES module parser (plain JS)
│   └── civ5parser.test.mjs     # Node.js test suite (174 tests, no framework)
│
├── infra/
│   ├── terraform-aws/          # AWS: EC2 + RDS + S3
│   └── terraform-gcp/          # GCP: Cloud Run + Cloud SQL + GCS
│
├── scripts/
│   ├── deploy-aws.sh           # rsync + SSH deploy to EC2
│   └── deploy-gcp.sh           # Docker build + Cloud Run deploy
│
├── .github/workflows/
│   └── deploy.yml              # CI: test → deploy (AWS or GCP)
│
├── docker-compose.yml          # Local dev: Postgres + MinIO
├── Dockerfile                  # Production image (Cloud Run / self-hosted)
└── INFRASTRUCTURE.md           # Full setup guide for all deployment paths
```

---

## Quick start (local)

### Prerequisites
- Node.js 20+
- Docker (for local Postgres + storage)

### 1. Clone and install

```bash
git clone https://github.com/your-username/civ5saves
cd civ5saves
npm install
```

### 2. Start local services

```bash
docker compose up -d
# Starts: PostgreSQL on :5432, MinIO on :9000 (UI at :9001)
```

### 3. Configure environment

```bash
cp .env.local.docker .env.local
```

Edit `.env.local` and set:
- `AUTH_SECRET` → `openssl rand -base64 32`
- `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` → [create a GitHub OAuth app](https://github.com/settings/developers)
  - Homepage: `http://localhost:3000`
  - Callback: `http://localhost:3000/api/auth/callback/github`

### 4. Run migrations

```bash
npm run db:migrate
```

### 5. Start the app

```bash
npm run dev
# → http://localhost:3000
```

---

## Standalone parser (no server needed)

Open `standalone/index.html` directly in a browser — drag in any `.Civ5Save` file.

```bash
# Run the test suite against real save files
mkdir standalone/saves
cp /path/to/*.Civ5Save standalone/saves/
node standalone/civ5parser.test.mjs
# 174/174 tests passed ✓
```

---

## API

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `GET`  | `/api/saves` | — | List/filter saves. Params: `civilization`, `difficulty`, `gameSpeed`, `mapType`, `aiCiv`, `search`, `page`, `sort` |
| `POST` | `/api/saves` | ✓ | Upload a `.Civ5Save`. Multipart: `file` |
| `GET`  | `/api/saves/:id` | — | Single save + presigned download URL |
| `DELETE` | `/api/saves/:id` | ✓ owner | Delete save + file |
| `GET`  | `/api/saves/:id/comments` | — | List comments |
| `POST` | `/api/saves/:id/comments` | ✓ | Post comment. Body: `{ body }` |
| `DELETE` | `/api/saves/:id/comments?commentId=` | ✓ owner | Delete comment |
| `GET`  | `/api/saves/:id/ratings` | — | Get current user's rating |
| `POST` | `/api/saves/:id/ratings` | ✓ | Rate 1–5. Body: `{ score }`. Upserts. |

---

## Deployment

See **[INFRASTRUCTURE.md](./INFRASTRUCTURE.md)** for full setup guides. Summary:

| Path | Cost | Setup time | Best for |
|------|------|------------|----------|
| Docker Compose (local) | $0 | 5 min | Development |
| Vercel + Neon + R2 | $0–20/mo | 15 min | Fastest production launch |
| GCP Cloud Run (Terraform) | ~$15/mo | 30 min | Variable traffic, scales to zero |
| AWS EC2 + RDS (Terraform) | ~$30/mo | 30 min | Full control, persistent server |

### Vercel + Neon + Cloudflare R2 (recommended first deploy)

```bash
# 1. Create a Neon database at https://neon.tech, copy connection string
# 2. Create a Cloudflare R2 bucket at https://dash.cloudflare.com
# 3. Deploy
npm i -g vercel
vercel
# Set env vars in Vercel dashboard or via: vercel env add DATABASE_URL
```

### AWS with Terraform

```bash
cd infra/terraform-aws
cp terraform.tfvars.example terraform.tfvars  # fill in db_password
terraform init && terraform apply
APP_HOST=$(terraform output -raw app_ip) ../scripts/deploy-aws.sh
```

### GCP with Terraform

```bash
cd infra/terraform-gcp
cp terraform.tfvars.example terraform.tfvars  # fill in project_id + db_password
terraform init && terraform apply
GCP_PROJECT=your-project-id ../scripts/deploy-gcp.sh
```

---

## Tech stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 14 (App Router) |
| Database | PostgreSQL 16 (`postgres` driver, GIN indexes on jsonb arrays) |
| Auth | Auth.js v5 — GitHub + Google OAuth |
| Storage | Cloudflare R2 or AWS S3 (S3-compatible API) |
| Validation | Zod |
| Styling | Tailwind CSS + EB Garamond + Cinzel |
| IaC | Terraform (AWS + GCP modules) |
| CI/CD | GitHub Actions |

---

## Environment variables

See `.env.example` for all variables. The minimum required to run:

```bash
DATABASE_URL=          # postgres connection string
AUTH_SECRET=           # openssl rand -base64 32
AUTH_GITHUB_ID=        # GitHub OAuth app
AUTH_GITHUB_SECRET=
STORAGE_ENDPOINT=      # R2/S3/MinIO endpoint
STORAGE_ACCESS_KEY_ID=
STORAGE_SECRET_ACCESS_KEY=
STORAGE_BUCKET=
STORAGE_PUBLIC_URL=
```

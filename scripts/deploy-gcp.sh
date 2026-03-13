#!/bin/bash
# deploy-gcp.sh — build and deploy to Cloud Run
# Usage: GCP_PROJECT=my-project ./scripts/deploy-gcp.sh
set -euo pipefail

GCP_PROJECT="${GCP_PROJECT:?Set GCP_PROJECT to your GCP project ID}"
REGION="${REGION:-us-central1}"
IMAGE="gcr.io/$GCP_PROJECT/civ5saves"
SERVICE="civ5saves"

echo "▶ Building Docker image…"
docker build -t "$IMAGE:latest" -t "$IMAGE:$(git rev-parse --short HEAD)" .

echo "▶ Pushing to GCR…"
docker push "$IMAGE:latest"
docker push "$IMAGE:$(git rev-parse --short HEAD)"

echo "▶ Deploying to Cloud Run…"
gcloud run deploy "$SERVICE" \
  --image "$IMAGE:latest" \
  --region "$REGION" \
  --project "$GCP_PROJECT" \
  --platform managed \
  --set-env-vars "$(cat .env.production | grep -v '^#' | grep -v '^$' | tr '\n' ',')" \
  --quiet

echo "✓ Deployed"
gcloud run services describe "$SERVICE" --region "$REGION" --project "$GCP_PROJECT" \
  --format "value(status.url)"

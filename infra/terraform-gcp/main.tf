terraform {
  required_version = ">= 1.6"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

# ─── Variables ────────────────────────────────────────────────────────────────

variable "project_id"  { description = "GCP project ID" }
variable "region"      { default = "us-central1" }
variable "db_password" { sensitive = true }
variable "app_name"    { default = "civ5saves" }

# ─── APIs ─────────────────────────────────────────────────────────────────────

resource "google_project_service" "apis" {
  for_each = toset([
    "run.googleapis.com",
    "sqladmin.googleapis.com",
    "storage.googleapis.com",
    "secretmanager.googleapis.com",
    "cloudresourcemanager.googleapis.com",
  ])
  service            = each.value
  disable_on_destroy = false
}

# ─── Cloud SQL (PostgreSQL) ───────────────────────────────────────────────────

resource "google_sql_database_instance" "postgres" {
  name             = "${var.app_name}-postgres"
  database_version = "POSTGRES_16"
  region           = var.region

  settings {
    tier              = "db-f1-micro"   # ~$7/mo — smallest available
    availability_type = "ZONAL"

    backup_configuration {
      enabled                        = true
      start_time                     = "02:00"
      point_in_time_recovery_enabled = true
      backup_retention_settings {
        retained_backups = 7
      }
    }

    database_flags {
      name  = "max_connections"
      value = "100"
    }

    insights_config {
      query_insights_enabled = true
    }
  }

  deletion_protection = true
  depends_on = [google_project_service.apis]
}

resource "google_sql_database" "app" {
  name     = "civ5saves"
  instance = google_sql_database_instance.postgres.name
}

resource "google_sql_user" "app" {
  name     = "civ5saves"
  instance = google_sql_database_instance.postgres.name
  password = var.db_password
}

# ─── GCS Bucket ───────────────────────────────────────────────────────────────

resource "google_storage_bucket" "saves" {
  name          = "${var.project_id}-${var.app_name}-files"
  location      = var.region
  force_destroy = false

  uniform_bucket_level_access = true

  lifecycle_rule {
    action { type = "AbortIncompleteMultipartUpload" }
    condition { age = 1 }
  }

  cors {
    origin          = ["*"]
    method          = ["GET", "PUT", "POST", "HEAD"]
    response_header = ["*"]
    max_age_seconds = 3600
  }
}

# Service account for the app
resource "google_service_account" "app" {
  account_id   = "${var.app_name}-app"
  display_name = "civ5saves app service account"
}

resource "google_storage_bucket_iam_member" "app_storage" {
  bucket = google_storage_bucket.saves.name
  role   = "roles/storage.objectAdmin"
  member = "serviceAccount:${google_service_account.app.email}"
}

resource "google_project_iam_member" "app_cloudsql" {
  project = var.project_id
  role    = "roles/cloudsql.client"
  member  = "serviceAccount:${google_service_account.app.email}"
}

# ─── Secret Manager (store env vars securely) ─────────────────────────────────

resource "google_secret_manager_secret" "db_password" {
  secret_id = "${var.app_name}-db-password"
  replication { auto {} }
  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_version" "db_password" {
  secret      = google_secret_manager_secret.db_password.id
  secret_data = var.db_password
}

resource "google_secret_manager_secret_iam_member" "app" {
  secret_id = google_secret_manager_secret.db_password.id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.app.email}"
}

# ─── Cloud Run ────────────────────────────────────────────────────────────────
# The actual Next.js image is built and pushed by CI.
# This resource manages the service config and env vars.

resource "google_cloud_run_v2_service" "app" {
  name     = var.app_name
  location = var.region

  template {
    service_account = google_service_account.app.email

    scaling {
      min_instance_count = 0   # scales to zero when idle
      max_instance_count = 10
    }

    containers {
      # Replace with your actual image after first build:
      # gcr.io/PROJECT_ID/civ5saves:latest
      image = "gcr.io/${var.project_id}/${var.app_name}:latest"

      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
        cpu_idle = true   # only allocate CPU during requests
      }

      env {
        name  = "NODE_ENV"
        value = "production"
      }
      env {
        name  = "STORAGE_BUCKET"
        value = google_storage_bucket.saves.name
      }
      env {
        name  = "STORAGE_REGION"
        value = var.region
      }
      # DATABASE_URL, AUTH_SECRET etc. are injected at deploy time
      # via CI secrets — see deploy.sh

      ports { container_port = 3000 }

      # Connect to Cloud SQL via Unix socket (no IP allowlisting needed)
      volume_mounts {
        name       = "cloudsql"
        mount_path = "/cloudsql"
      }
    }

    volumes {
      name = "cloudsql"
      cloud_sql_instance {
        instances = [google_sql_database_instance.postgres.connection_name]
      }
    }
  }

  depends_on = [google_project_service.apis]
}

# Allow unauthenticated (public) access to Cloud Run
resource "google_cloud_run_v2_service_iam_member" "public" {
  name     = google_cloud_run_v2_service.app.name
  location = var.region
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# ─── Outputs ──────────────────────────────────────────────────────────────────

output "cloud_run_url"        { value = google_cloud_run_v2_service.app.uri }
output "cloud_sql_connection" { value = google_sql_database_instance.postgres.connection_name }
output "gcs_bucket"           { value = google_storage_bucket.saves.name }
output "service_account"      { value = google_service_account.app.email }
output "database_url" {
  value     = "postgresql://civ5saves:${var.db_password}@localhost:5432/civ5saves?host=/cloudsql/${google_sql_database_instance.postgres.connection_name}"
  sensitive = true
}

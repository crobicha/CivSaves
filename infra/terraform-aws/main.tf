terraform {
  required_version = ">= 1.6"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Remote state — replace with your bucket/key, or remove for local state
  # backend "s3" {
  #   bucket = "your-tfstate-bucket"
  #   key    = "civ5saves/terraform.tfstate"
  #   region = "us-east-1"
  # }
}

provider "aws" {
  region = var.aws_region
}

# ─── Variables ────────────────────────────────────────────────────────────────

variable "aws_region"   { default = "us-east-1" }
variable "project"      { default = "civ5saves" }
variable "environment"  { default = "prod" }
variable "db_password"  {
  description = "RDS master password"
  sensitive   = true
}

locals {
  name = "${var.project}-${var.environment}"
  tags = { Project = var.project, Environment = var.environment, ManagedBy = "terraform" }
}

# ─── VPC ──────────────────────────────────────────────────────────────────────

resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true
  tags = merge(local.tags, { Name = "${local.name}-vpc" })
}

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id
  tags   = merge(local.tags, { Name = "${local.name}-igw" })
}

resource "aws_subnet" "public" {
  count                   = 2
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.${count.index}.0/24"
  availability_zone       = data.aws_availability_zones.available.names[count.index]
  map_public_ip_on_launch = true
  tags = merge(local.tags, { Name = "${local.name}-public-${count.index}" })
}

resource "aws_subnet" "private" {
  count             = 2
  vpc_id            = aws_vpc.main.id
  cidr_block        = "10.0.${count.index + 10}.0/24"
  availability_zone = data.aws_availability_zones.available.names[count.index]
  tags = merge(local.tags, { Name = "${local.name}-private-${count.index}" })
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.main.id
  }
  tags = merge(local.tags, { Name = "${local.name}-public-rt" })
}

resource "aws_route_table_association" "public" {
  count          = 2
  subnet_id      = aws_subnet.public[count.index].id
  route_table_id = aws_route_table.public.id
}

data "aws_availability_zones" "available" { state = "available" }

# ─── Security Groups ──────────────────────────────────────────────────────────

resource "aws_security_group" "app" {
  name        = "${local.name}-app"
  description = "Next.js app server"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "HTTP"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  ingress {
    description = "HTTPS"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  ingress {
    description = "SSH"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]  # tighten to your IP in production
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = merge(local.tags, { Name = "${local.name}-app-sg" })
}

resource "aws_security_group" "rds" {
  name        = "${local.name}-rds"
  description = "RDS PostgreSQL — only reachable from app"
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "PostgreSQL from app"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.app.id]
  }
  tags = merge(local.tags, { Name = "${local.name}-rds-sg" })
}

# ─── RDS (PostgreSQL) ─────────────────────────────────────────────────────────

resource "aws_db_subnet_group" "main" {
  name       = "${local.name}-db-subnets"
  subnet_ids = aws_subnet.private[*].id
  tags       = local.tags
}

resource "aws_db_instance" "postgres" {
  identifier        = "${local.name}-postgres"
  engine            = "postgres"
  engine_version    = "16"
  instance_class    = "db.t4g.micro"   # ~$13/mo, free tier eligible (db.t3.micro)
  allocated_storage = 20
  storage_type      = "gp3"

  db_name  = "civ5saves"
  username = "civ5saves"
  password = var.db_password

  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  backup_retention_period = 7
  skip_final_snapshot     = false
  final_snapshot_identifier = "${local.name}-final-snapshot"
  deletion_protection     = true

  # Enable Performance Insights (free tier: 7 days retention)
  performance_insights_enabled = true

  tags = local.tags
}

# ─── S3 Bucket ────────────────────────────────────────────────────────────────

resource "aws_s3_bucket" "saves" {
  bucket = "${local.name}-files"
  tags   = local.tags
}

resource "aws_s3_bucket_cors_configuration" "saves" {
  bucket = aws_s3_bucket.saves.id
  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "POST"]
    allowed_origins = ["*"]   # tighten to your domain in production
    max_age_seconds = 3000
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "saves" {
  bucket = aws_s3_bucket.saves.id
  rule {
    id     = "abort-multipart"
    status = "Enabled"
    abort_incomplete_multipart_upload { days_after_initiation = 1 }
  }
}

# IAM user for app to access S3
resource "aws_iam_user" "app" {
  name = "${local.name}-app"
  tags = local.tags
}

resource "aws_iam_access_key" "app" {
  user = aws_iam_user.app.name
}

resource "aws_iam_user_policy" "app_s3" {
  name = "${local.name}-s3"
  user = aws_iam_user.app.name
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:ListBucket"]
      Resource = [
        aws_s3_bucket.saves.arn,
        "${aws_s3_bucket.saves.arn}/*"
      ]
    }]
  })
}

# ─── EC2 (App server) ─────────────────────────────────────────────────────────

data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"]  # Canonical
  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }
}

resource "aws_key_pair" "deployer" {
  key_name   = "${local.name}-key"
  public_key = file("~/.ssh/id_rsa.pub")  # change to your public key path
}

resource "aws_instance" "app" {
  ami                    = data.aws_ami.ubuntu.id
  instance_type          = "t4g.small"   # ~$12/mo, arm64
  key_name               = aws_key_pair.deployer.key_name
  subnet_id              = aws_subnet.public[0].id
  vpc_security_group_ids = [aws_security_group.app.id]

  root_block_device {
    volume_size = 20
    volume_type = "gp3"
  }

  # Bootstrap: install Node, PM2, nginx
  user_data = templatefile("${path.module}/userdata.sh", {
    db_url         = "postgresql://civ5saves:${var.db_password}@${aws_db_instance.postgres.address}:5432/civ5saves"
    s3_bucket      = aws_s3_bucket.saves.bucket
    s3_region      = var.aws_region
    s3_access_key  = aws_iam_access_key.app.id
    s3_secret_key  = aws_iam_access_key.app.secret
  })

  tags = merge(local.tags, { Name = "${local.name}-app" })
}

resource "aws_eip" "app" {
  instance = aws_instance.app.id
  domain   = "vpc"
  tags     = merge(local.tags, { Name = "${local.name}-eip" })
}

# ─── Outputs ──────────────────────────────────────────────────────────────────

output "app_ip"          { value = aws_eip.app.public_ip }
output "rds_endpoint"    { value = aws_db_instance.postgres.address }
output "s3_bucket"       { value = aws_s3_bucket.saves.bucket }
output "s3_access_key"   { value = aws_iam_access_key.app.id; sensitive = true }
output "s3_secret_key"   { value = aws_iam_access_key.app.secret; sensitive = true }
output "database_url"    {
  value     = "postgresql://civ5saves:${var.db_password}@${aws_db_instance.postgres.address}:5432/civ5saves"
  sensitive = true
}

#!/bin/bash
set -e

# ==========================================
# AgentLens - AWS App Runner & RDS Deploy Script
# ==========================================
# This script provisions an Amazon RDS PostgreSQL database, builds the Next.js container,
# pushes it to ECR, and deploys it via AWS App Runner.
#
# Prerequisite: Ensure you have `aws` and `docker` CLIs installed and configured.
# Usage: ./aws-deploy.sh [region]

REGION=${1:-us-east-1}
PROJECT_NAME="agentlens"
ECR_REPO_NAME="$PROJECT_NAME-repo"
APP_RUNNER_SERVICE="$PROJECT_NAME-service"

echo "🚀 Starting AgentLens AWS Deployment in region $REGION..."

# 1. Ensure ECR Repository exists
echo "📦 Checking ECR repository..."
aws ecr describe-repositories --repository-names $ECR_REPO_NAME --region $REGION > /dev/null 2>&1 || \
aws ecr create-repository --repository-name $ECR_REPO_NAME --region $REGION

# 2. Get ECR Login and Build Image
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR_URI="$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$ECR_REPO_NAME"

echo "🔑 Logging into ECR..."
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com

echo "🐳 Building Docker image..."
# Run from the root of the monorepo
cd ..
docker build -t $PROJECT_NAME -f apps/web/Dockerfile .
docker tag $PROJECT_NAME:latest $ECR_URI:latest

echo "⬆️ Pushing Docker image to ECR..."
docker push $ECR_URI:latest

# 3. Database Provisioning
echo "--------------------------------------------------------"
echo "🗄️ Database Configuration"
echo "--------------------------------------------------------"
read -p "Do you want to automatically provision a new Amazon Aurora Serverless v2 PostgreSQL database? (y/N): " PROVISION_DB

if [[ "$PROVISION_DB" =~ ^[Yy]$ ]]; then
    echo "Creating Aurora PostgreSQL Serverless v2 cluster..."
    DB_PASSWORD=$(LC_ALL=C tr -dc A-Za-z0-9 </dev/urandom | head -c 16)
    
    aws rds create-db-cluster \
        --db-cluster-identifier agentlens-db-cluster \
        --engine aurora-postgresql \
        --engine-version 15.4 \
        --master-username postgres \
        --master-user-password "$DB_PASSWORD" \
        --serverless-v2-scaling-configuration MinCapacity=0.5,MaxCapacity=2.0 \
        --region $REGION

    aws rds create-db-instance \
        --db-instance-identifier agentlens-db-instance \
        --db-cluster-identifier agentlens-db-cluster \
        --engine aurora-postgresql \
        --db-instance-class db.serverless \
        --region $REGION

    echo "⏳ Waiting for cluster to become available (this can take ~5-10 minutes)..."
    aws rds wait db-cluster-available --db-cluster-identifier agentlens-db-cluster --region $REGION

    ENDPOINT=$(aws rds describe-db-clusters --db-cluster-identifier agentlens-db-cluster --query "DBClusters[0].Endpoint" --output text --region $REGION)
    
    DB_URL="postgres://postgres:${DB_PASSWORD}@${ENDPOINT}:5432/postgres"
    echo "✅ Database provisioned successfully!"
else
    echo "Please enter your production DATABASE_URL (or press Enter to use a placeholder):"
    read -r USER_DB_URL
    DB_URL=${USER_DB_URL:-"postgres://placeholder"}
fi

# 4. Deploy to AWS App Runner
echo "🏃‍♂️ Deploying to AWS App Runner..."

# Ensure ECR Access Role exists for App Runner
ROLE_NAME="AppRunnerECRAccessRole"
ROLE_ARN="arn:aws:iam::$ACCOUNT_ID:role/$ROLE_NAME"

aws iam get-role --role-name $ROLE_NAME > /dev/null 2>&1 || {
  echo "Creating IAM role $ROLE_NAME for ECR access..."
  cat <<EOF > trust-policy.json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": [
          "build.apprunner.amazonaws.com",
          "tasks.apprunner.amazonaws.com"
        ]
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
EOF
  aws iam create-role --role-name $ROLE_NAME --assume-role-policy-document file://trust-policy.json
  aws iam attach-role-policy --role-name $ROLE_NAME --policy-arn arn:aws:iam::aws:policy/service-role/AWSAppRunnerServicePolicyForECRAccess
  rm trust-policy.json
  echo "⏳ Waiting for IAM Role propagation..."
  sleep 10
}

# Create a temporary JSON configuration for AppRunner
cat <<EOF > apprunner.json
{
  "ServiceName": "$APP_RUNNER_SERVICE",
  "SourceConfiguration": {
    "ImageRepository": {
      "ImageIdentifier": "$ECR_URI:latest",
      "ImageRepositoryType": "ECR",
      "ImageConfiguration": {
        "Port": "3000",
        "RuntimeEnvironmentVariables": {
          "DATABASE_URL": "${DB_URL:-postgres://placeholder}"
        }
      },
      "AuthenticationConfiguration": {
        "AccessRoleArn": "$ROLE_ARN"
      }
    },
    "AutoDeploymentsEnabled": true
  },
  "InstanceConfiguration": {
    "Cpu": "1024",
    "Memory": "2048"
  }
}
EOF

# Check if service exists
SERVICE_ARN=$(aws apprunner list-services --region $REGION --query "ServiceSummaryList[?ServiceName=='$APP_RUNNER_SERVICE'].ServiceArn" --output text)

if [ -z "$SERVICE_ARN" ]; then
    echo "Creating new App Runner service..."
    aws apprunner create-service --cli-input-json file://apprunner.json --region $REGION
else
    echo "Updating existing App Runner service..."
    aws apprunner update-service --service-arn $SERVICE_ARN --source-configuration "`cat apprunner.json | jq .SourceConfiguration`" --region $REGION
fi

rm apprunner.json

echo "✅ Deployment initiated! Check the AWS console for the App Runner URL."
echo "Don't forget to run 'npm run push' in packages/db using your production DATABASE_URL to migrate the schema!"

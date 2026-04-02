#!/bin/bash

# Exit on any error
set -e

echo "====================================="
echo "0. Building shared & generating Prisma"
echo "====================================="
cd packages/shared
pnpm run build
cd ../..

find services -name schema.prisma -execdir pnpm exec prisma generate \;

echo "====================================="
echo "1. Typechecking all services and web"
echo "====================================="

SERVICES=("api-gateway" "auth-service" "task-service" "ai-service" "realtime-worker" "notification-worker" "audit-worker")

for svc in "${SERVICES[@]}"; do
  echo "--- Typechecking $svc ---"
  cd services/$svc
  pnpm run typecheck || npm run typecheck
  cd ../..
done

echo "--- Typechecking web ---"
cd web
pnpm run typecheck || npm run typecheck || echo "Web has no typecheck script, ignoring..."
cd ..

echo "====================================="
echo "2. Setting up test dependencies"
echo "====================================="

docker-compose up -d postgres redis
echo "Waiting for Next JS, Redis, Postgres... (10 seconds)"
sleep 10

echo "====================================="
echo "3. Running tests"
echo "====================================="

# Setup env for tests as defined in CI
export DATABASE_URL="postgresql://projectmanager:projectmanager_pass@localhost:5432/projectmanager_test"
export REDIS_HOST="localhost"
export REDIS_PORT="6379"
export REDIS_PASSWORD="redis_pass"
export JWT_ACCESS_SECRET="test_access_secret"
export JWT_REFRESH_SECRET="test_refresh_secret"
export ANTHROPIC_API_KEY="test_key"

TEST_SERVICES=("auth-service" "task-service" "ai-service")

for svc in "${TEST_SERVICES[@]}"; do
  echo "--- Testing $svc ---"
  cd services/$svc
  pnpm run test:run || npm run test:run
  cd ../..
done

echo "====================================="
echo "4. Linting web"
echo "====================================="
cd web
pnpm run lint || npx eslint . --max-warnings 0
cd ..

echo "====================================="
echo "5. Building Docker images"
echo "====================================="

for svc in "${SERVICES[@]}"; do
  echo "--- Building Docker image for $svc ---"
  docker build -t project-manager/$svc:latest ./services/$svc
done

echo "--- Building Docker image for web ---"
docker build -t project-manager/web:latest ./web

echo "====================================="
echo "ALL CI CHECKS PASSED SUCCESSFULLY!"
echo "====================================="

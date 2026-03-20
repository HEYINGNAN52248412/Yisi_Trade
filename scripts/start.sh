#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

# Check for .env file
if [ ! -f .env ]; then
  echo "No .env file found. Copying from .env.example..."
  cp .env.example .env
  echo "Please edit .env with your own DB_PASSWORD and JWT_SECRET, then re-run this script."
  exit 1
fi

# Build frontend
echo "Building frontend..."
cd frontend
npm ci
npm run build
cd ..

# Start all services
echo "Starting services..."
docker compose up --build -d

echo ""
echo "Yisi Trade is running!"
echo "  Open http://localhost in your browser"
echo "  Default admin login: admin@yisitrade.com / admin123"

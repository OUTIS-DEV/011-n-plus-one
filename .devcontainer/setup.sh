#!/usr/bin/env bash
# One-time setup for Codespaces / Dev Containers: dependencies, env file, seeded teams.
set -euo pipefail
npm ci
[ -f .env ] || cp .env.example .env
npm run db:setup
echo "Ready. Start the API with: npm run api   then measure it with: npm run load-dashboards"
echo "Run the checks with: npm test"

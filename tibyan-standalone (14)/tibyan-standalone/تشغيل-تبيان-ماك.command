#!/bin/bash
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Opening nodejs.org..."
  open "https://nodejs.org"
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "Installing app packages for the first time..."
  npm install
fi

if [ ! -f ".env" ]; then
  cp .env.example .env
fi

node server/index.js &
SERVER_PID=$!
trap "kill $SERVER_PID 2>/dev/null" EXIT

sleep 2
open "http://localhost:5173"
npm run dev

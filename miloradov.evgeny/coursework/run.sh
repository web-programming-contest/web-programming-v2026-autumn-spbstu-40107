#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Запуск Go-бэкенда на http://localhost:8080..."
(cd "$ROOT_DIR/backend" && go run main.go) &
BACK_PID=$!

echo "Запуск фронтенда на http://localhost:3000..."
(cd "$ROOT_DIR/frontend" && node server.js) &
FRONT_PID=$!

trap "kill $BACK_PID $FRONT_PID 2>/dev/null || true" EXIT INT TERM

echo "Приложение доступно по адресу: http://localhost:3000"
echo "Нажмите Ctrl+C для остановки обоих серверов."
wait

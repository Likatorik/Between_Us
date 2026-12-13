#!/bin/bash
set -eu
cd "$(dirname "$0")"
PYTHON=".local/voice/bin/python"
if [ ! -x "$PYTHON" ]; then
  PYTHON="$(command -v python3)"
  echo "Libra is not set up. Text chat is available."
fi
export BETWEEN_US_OPEN="${BETWEEN_US_OPEN:-1}"
exec "$PYTHON" "Between Us Development/companion/server.py"

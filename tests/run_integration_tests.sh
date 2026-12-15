#!/usr/bin/env bash
# Starts the integration test environment (tests/setup/up.sh), runs the test suite against
# it, and always stops it afterwards (tests/setup/down.sh), even if setup or tests fail.
# Arguments are passed on to pytest, e.g. tests/run_integration_tests.sh -k scaffold --headed
set -euo pipefail

TESTS_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

trap '"$TESTS_DIR/setup/down.sh"' EXIT

"$TESTS_DIR/setup/up.sh"
cd "$TESTS_DIR"
uv run pytest "$@"

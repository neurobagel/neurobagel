#!/usr/bin/env bash
# Stops the integration test environment started by tests/setup/up.sh and removes its
# containers, volumes, network and deployment folders. The built images are kept, so that
# the next build can use the cache. Safe to run when nothing is running.
set -euo pipefail

SETUP_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
REPO_ROOT=$(cd "$SETUP_DIR/../.." && pwd)
STACK_DIR=${NB_TEST_STACK_DIR:-$REPO_ROOT/tests/.stack}
NETWORK=nb_integration_test

for project in portal closed_node open_node; do
    echo "==> Stopping $project"
    docker compose -p "$project" down -v --remove-orphans
done

if docker network inspect "$NETWORK" > /dev/null 2>&1; then
    docker network rm "$NETWORK" > /dev/null
fi

# The graph containers write their setup logs into the deployment folders as root, so we
# delete the folders' contents from a container rather than as the current user.
if [ -d "$STACK_DIR" ]; then
    docker run --rm -v "$STACK_DIR:/stack" alpine find /stack -mindepth 1 -delete
    rmdir "$STACK_DIR"
fi

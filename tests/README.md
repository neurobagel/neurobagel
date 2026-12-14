# Tests

Repo-level tests for Neurobagel, written in Python with [pytest](https://docs.pytest.org) and [pytest-playwright](https://playwright.dev/python/docs/test-runners).

## Run locally

Requires [uv](https://docs.astral.sh/uv/).

```bash
cd tests
uv sync --group dev
uv run playwright install chromium
./run_integration_tests.sh
```

`run_integration_tests.sh` builds the Neurobagel images from the code in this repo, starts a closed node, an open node and a portal (`setup/up.sh`), runs pytest, and always stops everything afterwards (`setup/down.sh`). Extra arguments go to pytest, e.g. `./run_integration_tests.sh -k scaffold --headed`. It needs Docker with Compose.

While writing or debugging tests, keep the environment running between runs instead:

```bash
setup/up.sh
uv run pytest
setup/down.sh
```

The environment's ports are 8000 (closed node API), 8001 (open node API), 8080 (federation API) and 3000 (query tool). Its configuration is in `setup/*.ini`.

Defaults (Chromium, trace kept for failed tests, output in `test-results/`) are set in `pyproject.toml`. Open a trace with `uv run playwright show-trace test-results/<test>/trace.zip`.

## CI

`.github/workflows/integration-tests.yml` runs the suite. Traces of failed runs are uploaded as artifacts.

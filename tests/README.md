# Tests

Repo-level tests for Neurobagel, written in Python with [pytest](https://docs.pytest.org) and [pytest-playwright](https://playwright.dev/python/docs/test-runners).

## Run locally

Requires [uv](https://docs.astral.sh/uv/).

```bash
cd tests
uv sync --group dev
uv run playwright install chromium
uv run pytest
```

Defaults (Chromium, trace kept for failed tests, output in `test-results/`) are set in `pyproject.toml`. Open a trace with `uv run playwright show-trace test-results/<test>/trace.zip`.

## CI

`.github/workflows/integration-tests.yml` runs the suite. Traces of failed runs are uploaded as artifacts.

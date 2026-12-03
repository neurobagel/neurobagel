# Neurobagel

<div align="center">

[![Main branch checks status](https://img.shields.io/github/check-runs/neurobagel/neurobagel/main?style=flat-square&logo=github)](https://github.com/neurobagel/neurobagel/actions?query=branch:main)
[![Codecov](https://img.shields.io/codecov/c/github/neurobagel/neurobagel?style=flat-square&logo=codecov)](https://app.codecov.io/gh/neurobagel/neurobagel)
[![OpenSSF Scorecard](https://img.shields.io/ossf-scorecard/github.com/neurobagel/neurobagel?style=flat-square&label=openssf%20scorecard)](https://scorecard.dev/viewer/?uri=github.com/neurobagel/neurobagel)
[![License](https://img.shields.io/github/license/neurobagel/neurobagel?style=flat-square&color=purple)](LICENSE)

</div>

This repository holds the core Neurobagel tools and the deployment recipes.

| Tests  | Folder | What | Published as |
|---|---|---|---|
| [![api tests status](https://img.shields.io/github/actions/workflow/status/neurobagel/neurobagel/tool-api.yml?branch=main&style=flat-square&logo=github&label=tests)](https://github.com/neurobagel/neurobagel/actions/workflows/tool-api.yml) | [tools/api](tools/api) | Node API (n-API) | [![Docker Image Version (tag)](https://img.shields.io/docker/v/neurobagel/api/latest?style=flat-square&logo=docker&link=https%3A%2F%2Fhub.docker.com%2Fr%2Fneurobagel%2Fapi%2Ftags)](https://hub.docker.com/r/neurobagel/api/tags)|
| [![federation-api tests status](https://img.shields.io/github/actions/workflow/status/neurobagel/neurobagel/tool-federation-api.yml?branch=main&style=flat-square&logo=github&label=tests)](https://github.com/neurobagel/neurobagel/actions/workflows/tool-federation-api.yml) | [tools/federation-api](tools/federation-api) | Federation API (f-API) | [![Docker Image Version (tag)](https://img.shields.io/docker/v/neurobagel/federation_api/latest?style=flat-square&logo=docker&link=https%3A%2F%2Fhub.docker.com%2Fr%2Fneurobagel%2Ffederation_api%2Ftags)](https://hub.docker.com/r/neurobagel/federation_api/tags)|
| [![query-tool tests status](https://img.shields.io/github/actions/workflow/status/neurobagel/neurobagel/tool-query-tool.yml?branch=main&style=flat-square&logo=github&label=tests)](https://github.com/neurobagel/neurobagel/actions/workflows/tool-query-tool.yml) | [tools/query-tool](tools/query-tool) | Query tool | [![Docker Image Version (tag)](https://img.shields.io/docker/v/neurobagel/query_tool/latest?style=flat-square&logo=docker&link=https%3A%2F%2Fhub.docker.com%2Fr%2Fneurobagel%2Fquery_tool%2Ftags)](https://hub.docker.com/r/neurobagel/query_tool/tags)|
| [![configure-nb tests status](https://img.shields.io/github/actions/workflow/status/neurobagel/neurobagel/tool-configure-nb.yml?branch=main&style=flat-square&logo=github&label=tests)](https://github.com/neurobagel/neurobagel/actions/workflows/tool-configure-nb.yml)  | [tools/configure-nb](tools/configure-nb) | Configuration CLI (`configure-nb`) | [![PyPI - Version](https://img.shields.io/pypi/v/configure-nb?style=flat-square&logo=pypi&link=https%3A%2F%2Fimg.shields.io%2Fpypi%2Fv%2Fconfigure-nb)](https://pypi.org/project/configure-nb/)|
| no test  | [recipes](recipes) | Docker Compose recipes for deploying Neurobagel | GitHub Releases (tags `recipes-v<version>`) |
| no test  | [examples](examples) | Example data and API responses used by the tools' tests | not released |

The annotation tool and the CLI (`bagel`) are developed in their own repositories for now ([neurobagel/annotation-tool](https://github.com/neurobagel/annotation-tool), [neurobagel/bagel-cli](https://github.com/neurobagel/bagel-cli)).

The user documentation is at https://neurobagel.org.

## Working in this repository

Clone and install the commit hooks once:

```bash
git clone https://github.com/neurobagel/neurobagel.git
cd neurobagel
uv tool install pre-commit   # or: pipx install pre-commit
pre-commit install           # every tool's own hooks plus the repository-wide ones
```

- **One tool at a time.** Each tool keeps its own environment (`uv.lock` or `package-lock.json`), configs and commands: work from its folder (see "Local development environment" in DEVELOPING.md and the "Working in the monorepo" section of the tool's README).
- **Pull request titles are conventional commits** (`fix(api): ...`, `feat(query-tool): ...`, `docs: ...`). PRs are squash-merged with the title as the commit message, and the title decides the release. A PR that should release more than one tool needs one commit per tool and a merge commit.
- **Releases** are made by release-please from one combined release PR; each tool and recipes has its own version, changelog and tags `<name>-v<version>`.
- **The old repositories** (neurobagel/api, ...) are read-only mirrors of their folders here while the monorepo is on trial; keep each tool self-contained.

Details (CI, releases, publishing targets, dependency updates, shared configs, the mirror and the trial rules, repository settings) are in [DEVELOPING.md](DEVELOPING.md).

## License

[MIT](LICENSE)

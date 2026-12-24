<div align="center">

# recipes

Configuration files for a Neurobagel deployment.

</div>

> [!IMPORTANT]
> **Development of this repo has moved to the Neurobagel monorepo, [neurobagel/neurobagel](https://github.com/neurobagel/neurobagel)**, in the [`recipes`](https://github.com/neurobagel/neurobagel/tree/main/recipes) folder.
> The [neurobagel/recipes](https://github.com/neurobagel/recipes) repository is now a read-only mirror of that folder: please open issues and pull requests in the monorepo.
> To contribute, see [Working in the monorepo](#working-in-the-monorepo).

## How to use

For detailed instructions on deploying Neurobagel for your use case, see the official Neurobagel documentation on [setting up a local knowledge graph (node)](https://neurobagel.org/user_guide/getting_started/) and [configuration options](https://neurobagel.org/user_guide/config/).

### Deploying locally for testing

1. Clone the repository
    ```bash
    git clone https://github.com/neurobagel/recipes.git
    ```

2. Copy and rename the required template configuration files
   
    > [!NOTE]
    > Instead of editing these files by hand, consider [using the `configure-nb` tool](https://neurobagel.org/user_guide/production_deployment/#install-the-neurobagel-configuration-wizard).
   > You can install it with `pip install configure-nb`

    ```bash
    cp template.env .env
    cp local_nb_nodes.template.json local_nb_nodes.json
    ```

    Edit the [configuration file(s)](https://neurobagel.org/user_guide/config/) according to your deployment.
    **We strongly recommend changing the default passwords for your GraphDB instance, which are set using `NB_GRAPH_ADMIN_PASSWORD.txt` and `NB_GRAPH_PASSWORD.txt` in the ./secrets subdirectory by default.**

See comments in the `.env` file for more information.

3. In the repository root, start the default Docker Compose recipe

    ```bash
    docker compose up -d
    ```

A log file `DEPLOY.log` will be automatically created under `scripts/logs/` with a copy of the STDOUT from the automatic deployment process.

### Containers run as non-root users

The Neurobagel images (`init_data`, `api`, `federation_api`, `query_tool`) run as unprivileged users:
uid/gid `10001` for `init_data` and the APIs, and uid/gid `101` (nginx) for the query tool.

- **Upgrading an existing deployment:** the `neurobagel_data` volume created by older versions is owned by root,
  so `init_data` can't write to it anymore. Remove the volumes once before starting the new version
  (the node rebuilds its data from scratch on every start). Pass the same `--profile` flags you use for `up`:
    ```bash
    docker compose down -v
    docker compose up -d
    ```
- **Bind-mounted files must be readable by these users:** the data in `LOCAL_GRAPH_DATA`, `local_nb_nodes.json`,
  and the password files in the secrets directory. Docker Compose mounts secrets with their host permissions,
  so a secret file with mode `600` owned by your host user can't be read by the API. Use `644` (or give
  read access to uid `10001`).

## Working in the monorepo

Development happens in the Neurobagel monorepo ([neurobagel/neurobagel](https://github.com/neurobagel/neurobagel)), in `recipes`; [neurobagel/recipes](https://github.com/neurobagel/recipes) is a read-only mirror of that folder. Clone the monorepo to make changes:

```bash
git clone https://github.com/neurobagel/neurobagel.git
cd neurobagel
```

To deploy Neurobagel, nothing changes: follow the instructions above or the [documentation](https://neurobagel.org/user_guide/getting_started/).

To try a change to the recipes, deploy from the monorepo's `recipes/` folder. From the monorepo root:

```bash
cd recipes
cp template.env .env
cp local_nb_nodes.template.json local_nb_nodes.json
docker compose up -d
timeout 900 bash -c 'until grep "Finished setting up the Neurobagel graph backend." scripts/logs/DEPLOY.log >/dev/null 2>&1; do sleep 5; done'
docker compose ps
docker compose down -v
```

Pull request titles must be conventional commits, and releases (tags `recipes-v<version>`) are made from the monorepo; see [DEVELOPING.md](https://github.com/neurobagel/neurobagel/blob/main/DEVELOPING.md).

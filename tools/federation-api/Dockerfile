# We are using a two-stage build here because we use uv for dependency management
# But decide to keep it out of the production image.
# The Pre-build stage generates a pip compatible lockfile and then installs with pip
FROM ghcr.io/astral-sh/uv:alpine AS prebuild

WORKDIR /build

COPY pyproject.toml uv.lock ./
# We need to add --no-emit-project here to prevent the local source to be added to its own dependencies
RUN uv export --frozen --no-dev --no-hashes --no-emit-project -o requirements.txt

# Build stage
FROM python:3.13

# Run as an unprivileged user (https://docs.docker.com/build/building/best-practices/#user).
# The uid/gid is fixed and numeric so orchestrators (e.g. k8s runAsNonRoot) can verify it.
RUN groupadd --system --gid 10001 neurobagel \
    && useradd --system --uid 10001 --gid neurobagel --no-create-home --shell /usr/sbin/nologin neurobagel

WORKDIR /usr/src/
COPY --from=prebuild /build/requirements.txt /usr/src/requirements.txt

RUN pip install --no-cache-dir --upgrade -r /usr/src/requirements.txt

COPY ./app /usr/src/app

USER 10001:10001

# NB_API_PORT, representing the port on which the API will be exposed, 
# is an environment variable that will always have a default value of 8000 when building the image
# but can be overridden when running the container.
ENTRYPOINT uvicorn app.main:app --proxy-headers --forwarded-allow-ips=* --host 0.0.0.0 --port ${NB_API_PORT:-8000}

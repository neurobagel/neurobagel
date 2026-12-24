# syntax=docker/dockerfile:1
FROM python:3.11-slim

# Run as an unprivileged user (https://docs.docker.com/build/building/best-practices/#user).
# The uid/gid is fixed and numeric so orchestrators (e.g. k8s runAsNonRoot) can verify it.
RUN groupadd --system --gid 10001 neurobagel \
    && useradd --system --uid 10001 --gid neurobagel --no-create-home --shell /usr/sbin/nologin neurobagel

WORKDIR /app

COPY ./requirements.txt /app/requirements.txt

RUN pip install --no-cache-dir --upgrade -r /app/requirements.txt

COPY . /app/init_data

# /data is where the neurobagel_data volume is mounted. Docker initializes a *new* named volume with the
# ownership of the image's mount point, so the unprivileged user can write to it.
# NOTE: a volume created before this change is root-owned and must be removed once (e.g. `docker compose down -v`).
RUN mkdir /data && chown 10001:10001 /data

USER 10001:10001

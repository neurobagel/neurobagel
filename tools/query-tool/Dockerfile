# syntax=docker/dockerfile:1
FROM node:26-alpine AS build

WORKDIR /app

COPY . .

ENV NB_API_QUERY_URL="REPLACE_ME_NB_API_QUERY_URL_REPLACE_ME"
ENV NB_ENABLE_AUTH="REPLACE_ME_NB_ENABLE_AUTH_REPLACE_ME"
ENV NB_QUERY_CLIENT_ID="REPLACE_ME_NB_QUERY_CLIENT_ID_REPLACE_ME"
ENV NB_QUERY_APP_BASE_PATH="REPLACE_ME_NB_QUERY_APP_BASE_PATH_REPLACE_ME"

RUN npm ci

RUN npm run build


# nginx's official unprivileged variant: runs as uid/gid 101, keeps its pid and temp files under /tmp
# (https://docs.docker.com/build/building/best-practices/#user)
FROM nginxinc/nginx-unprivileged:alpine

# File setup needs root; we drop back to the unprivileged user at the end
USER root

# The entrypoint rewrites placeholders in the built files with `sed -i` at startup, which creates temp files
# next to them, so the html directory and its contents must be owned by the runtime user
COPY --from=build /app/dist /usr/share/nginx/html
RUN chown -R 101:101 /usr/share/nginx/html

COPY --chmod=755 entrypoint.sh /entrypoint.sh

WORKDIR /usr/share/nginx/html

# Now we will define a custom port for the webserver (NGINX)
# to listen on INSIDE of the container. The base image listens on 8080.
# The port must be above 1024, because nginx does not run as root.
ENV NGINX_PORT=5173
RUN sed -i "/listen/s/8080;/${NGINX_PORT};/" /etc/nginx/conf.d/default.conf \
    && grep -q "listen[[:space:]]*${NGINX_PORT};" /etc/nginx/conf.d/default.conf
EXPOSE ${NGINX_PORT}

USER 101:101

ENTRYPOINT [ "/entrypoint.sh" ]

CMD ["nginx", "-g", "daemon off;"]

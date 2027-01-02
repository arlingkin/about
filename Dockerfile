# Static site image for Fly.io. No build step: the repo files are served as-is.
FROM caddy:2.11-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY . /srv
# The server config is not part of the website.
RUN rm /srv/Caddyfile

#!/usr/bin/env bash
set -euo pipefail
# Run as root after building the API and web application.
install -d -o grcsvc -g grcsvc /opt/grc360/api /var/lib/grc360/evidence
install -d -o grcweb -g grcweb /opt/grc360/web
install -m 0640 services/api/target/grc-api.jar /opt/grc360/api/grc-api.jar
cp -a apps/web/.next apps/web/node_modules apps/web/package.json /opt/grc360/web/
install -m 0644 deploy/systemd/grc-api.service /etc/systemd/system/
install -m 0644 deploy/systemd/grc-web.service /etc/systemd/system/
systemctl daemon-reload
echo "Create /etc/grc360 environment files and review ownership/secrets before enabling services."

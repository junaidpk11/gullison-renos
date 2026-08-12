#!/bin/bash
set -euo pipefail

TARGET="${1:-/Users/maccell/Documents/gullison-renos}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SOURCE="$(cd "$SCRIPT_DIR/.." && pwd)"

if [ ! -d "$TARGET" ] || [ ! -f "$TARGET/Dockerfile" ]; then
  echo "ERROR: Gullison project not found at: $TARGET" >&2
  exit 1
fi

BACKUP="/tmp/gullison-reviewed-backup-$(date +%Y%m%d-%H%M%S)"
/bin/mkdir -p "$BACKUP"
/bin/cp "$TARGET/nginx.conf" "$BACKUP/nginx.conf" 2>/dev/null || true
/bin/cp "$TARGET/.dockerignore" "$BACKUP/.dockerignore" 2>/dev/null || true
/bin/cp "$TARGET/contact-api/server.js" "$BACKUP/contact-api-server.js" 2>/dev/null || true
/bin/cp "$TARGET/site/index.html" "$BACKUP/index.html" 2>/dev/null || true

# Remove known stale files that were previously inside the public web root.
/bin/rm -rf "$TARGET/site/.github"
/bin/rm -f \
  "$TARGET/site/README.md" \
  "$TARGET/site/index.html.before-brand-layout.bak" \
  "$TARGET/site/styles.css.before-brand-layout.bak" \
  "$TARGET/site/assets/PHOTO_CATEGORIES.json"

# Overlay reviewed files. Never touch the real Oracle/local .env secret.
/usr/bin/rsync -a \
  --exclude='.git/' \
  --exclude='.env' \
  --exclude='.DS_Store' \
  "$SOURCE/" "$TARGET/"

/usr/bin/python3 "$TARGET/scripts/audit_site.py"

echo "Reviewed Gullison project installed successfully."
echo "Backup of key pre-install files: $BACKUP"

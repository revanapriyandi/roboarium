#!/usr/bin/env bash
# Asks for everything that signing in needs, and keeps it in `.env` next to this file.
# Run it again to change something: Enter keeps what is there. Secrets are never shown.
set -euo pipefail
cd "$(dirname "$0")"
umask 077

known() { [ -f .env ] && sed -n "s/^$1='\(.*\)'$/\1/p" .env || true; }

# ask NAME "question" [secret]
ask() {
  local name=$1 question=$2 before given
  before=$(known "$name")
  if [ "${3:-}" = secret ]; then
    read -rsp "$question${before:+ [kept]}: " given && echo
  else
    read -rp "$question${before:+ [$before]}: " given
  fi
  given=${given:-$before}
  if [[ $given == *"'"* ]]; then
    echo "  A ' cannot be part of it." >&2
    exit 1
  fi
  printf -v "$name" %s "$given"
}

fail() {
  echo "  $1 Nothing was changed." >&2
  exit 1
}

ask ROBOARIUM_ORIGIN 'Address of this server, such as https://city.example'
ROBOARIUM_ORIGIN=${ROBOARIUM_ORIGIN%/}
[[ $ROBOARIUM_ORIGIN =~ ^https://[^/]+$ ]] || fail 'The address has to begin with https:// and end after the name.'
ask ROBOARIUM_OPERATOR 'Who runs it. Everybody can read this'
ask ROBOARIUM_CONTACT 'Mail address or https:// page for questions about data. Everybody can read this'
[ -n "$ROBOARIUM_OPERATOR" ] && [ -n "$ROBOARIUM_CONTACT" ] || fail 'People have to know who keeps their data.'

echo
echo "GitHub, callback URL: $ROBOARIUM_ORIGIN/auth/github/back"
ask ROBOARIUM_GITHUB_ID '  Client ID, or Enter to leave GitHub out'
ask ROBOARIUM_GITHUB_SECRET '  Client secret' secret
echo "Google, redirect URI: $ROBOARIUM_ORIGIN/auth/google/back"
ask ROBOARIUM_GOOGLE_ID '  Client ID, or Enter to leave Google out'
ask ROBOARIUM_GOOGLE_SECRET '  Client secret' secret
{ [ -n "$ROBOARIUM_GITHUB_ID" ] && [ -n "$ROBOARIUM_GITHUB_SECRET" ]; } ||
  { [ -n "$ROBOARIUM_GOOGLE_ID" ] && [ -n "$ROBOARIUM_GOOGLE_SECRET" ]; } ||
  fail 'At least one of them is needed, with its ID and its secret.'

port=$(known ROBOARIUM_PORT)
draft=$(mktemp .env.XXXXXX)
for name in ROBOARIUM_ORIGIN ROBOARIUM_OPERATOR ROBOARIUM_CONTACT ROBOARIUM_GITHUB_ID \
  ROBOARIUM_GITHUB_SECRET ROBOARIUM_GOOGLE_ID ROBOARIUM_GOOGLE_SECRET; do
  if [ -n "${!name}" ]; then echo "$name='${!name}'" >>"$draft"; fi
done
if [ -n "$port" ]; then echo "ROBOARIUM_PORT='$port'" >>"$draft"; fi
mv "$draft" .env

echo
docker compose up -d --wait
docker compose logs --tail 3 relay

#!/usr/bin/env bash
# Sends one email through a running platform and waits until it was really delivered.
# Works the same for compose.yaml and for the kind cluster. Needs curl and jq.
set -euo pipefail

api=${API_URL:-http://localhost:8080}
inbox=${INBOX_URL:-http://localhost:8025}
# A new recipient for every run, so an email of an earlier run is never counted.
recipient="smoke-$(date +%s)@example.com"

location=$(curl --fail --silent --show-error --dump-header - --output /dev/null \
  --request POST "$api/api/v1/notifications" \
  --header 'Content-Type: application/json' \
  --data "{\"recipient\": \"$recipient\", \"channel\": \"EMAIL\", \"subject\": \"Smoke test\", \"body\": \"The platform is up\"}" \
  | awk 'tolower($1) == "location:" { print $2 }' | tr -d '\r')
echo "notification: $location"

status=unknown
for _ in $(seq 1 30); do
  status=$(curl --fail --silent --show-error "$location" | jq --raw-output .status)
  if [ "$status" = "DELIVERED" ]; then break; fi
  sleep 1
done
echo "status: $status"
test "$status" = "DELIVERED"

# The email really went through SMTP, once: the fake server has it.
emails=$(curl --fail --silent --show-error "$inbox/api/v1/search?query=to:$recipient" | jq .messages_count)
echo "emails in the inbox: $emails"
test "$emails" = "1"

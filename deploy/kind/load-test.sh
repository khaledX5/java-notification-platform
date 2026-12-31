#!/usr/bin/env bash
# Sends many emails at once through the kind cluster, with a slow mail provider, and watches the backlog
# go down. Prints a line every few seconds and at the end how many emails were lost or sent twice.
#
#   docker cp deploy/kind/load-test.sh notification-platform-control-plane:/load-test.sh
#   docker exec notification-platform-control-plane bash /load-test.sh 600
#
# It runs inside the node of the cluster, because that has kubectl, curl and jq and can reach every port.
set -euo pipefail

count=${1:-600}
# Added to every answer of the mail server. One email takes about seven of them.
latency_ms=${LATENCY_MS:-80}
timeout_s=${TIMEOUT_S:-900}
run=$(date +%s)

export KUBECONFIG=/etc/kubernetes/admin.conf
api=http://localhost:30080/api/v1/notifications
inbox=http://localhost:30025/api/v1
mail_control=http://localhost:30474
worker=app.kubernetes.io/name=delivery-worker

ready_workers() {
  kubectl get pods --selector "$worker" --output json \
    | jq '[.items[] | select(.status.containerStatuses[0].ready)] | length'
}

# The recipients of all emails of this run, one line for each email. The run is part of the address, so
# late emails of an interrupted run are not counted.
recipients() {
  curl --fail --silent "$inbox/messages?limit=$((count * 3))" \
    | jq --raw-output --arg run "load-$run-" '.messages[].To[0].Address | select(startswith($run))'
}

echo "one answer of the mail server takes ${latency_ms} ms longer"
curl --silent --output /dev/null --request DELETE "$mail_control/proxies/smtp/toxics/slow" || true
curl --fail --silent --output /dev/null --request POST "$mail_control/proxies/smtp/toxics" \
  --data "{\"name\": \"slow\", \"type\": \"latency\", \"attributes\": {\"latency\": $latency_ms}}"
curl --fail --silent --output /dev/null --request DELETE "$inbox/messages"

# A recipient for every notification: the worker allows only ten emails at once for the same one.
requests=$(mktemp)
trap 'rm -f "$requests"' EXIT
for i in $(seq 1 "$count"); do
  cat >> "$requests" <<REQUEST
url = "$api"
header = "Content-Type: application/json"
data = "{\"recipient\": \"load-$run-$i@example.com\", \"channel\": \"EMAIL\", \"subject\": \"Load test\", \"body\": \"Number $i\"}"
output = /dev/null
write-out = "%{http_code}\n"
REQUEST
  if [ "$i" -lt "$count" ]; then echo next >> "$requests"; fi
done

start=$(date +%s)
accepted=$(curl --silent --parallel --parallel-max 20 --config "$requests" | grep -c '^201$' || true)
echo "accepted: $accepted of $count in $(($(date +%s) - start)) s"

printf '%8s %8s %8s\n' seconds emails workers
while true; do
  elapsed=$(($(date +%s) - start))
  # Without repeats: one email sent twice must not hide one that is still missing.
  delivered=$(recipients | sort --unique | wc -l)
  printf '%8s %8s %8s\n' "$elapsed" "$delivered" "$(ready_workers)"
  if [ "$delivered" -ge "$accepted" ] || [ "$elapsed" -ge "$timeout_s" ]; then break; fi
  sleep 5
done

# A repeated email may still be on its way.
sleep "${SETTLE_S:-10}"
sent=$(recipients | wc -l)
delivered=$(recipients | sort --unique | wc -l)
echo "finished after: $elapsed s"
echo "lost: $((accepted - delivered))"
echo "sent twice: $((sent - delivered))"
test "$accepted" -eq "$count" && test "$delivered" -eq "$count"

#!/usr/bin/env bash
# Runs the database migrations of an image as a Kubernetes Job and waits for the result.
# Exits with an error if they fail, so the deploy stops while the old site is still running.
# Usage: run-migrations.sh <image> [namespace]
set -euo pipefail

IMAGE="$1"
NAMESPACE="${2:-default}"
MANIFEST="$(dirname "$0")/../../k8s/migrate-job.yaml"

JOB=$(sed "s|IMAGE_PLACEHOLDER|${IMAGE}|" "$MANIFEST" | kubectl create -n "$NAMESPACE" -f - -o name)
echo "Created $JOB with $IMAGE"

# "kubectl wait" can only wait for one condition, and would hang on a failed Job when waiting for "complete".
# The Job ends itself after activeDeadlineSeconds (10 minutes). The limit here is a bit longer than that.
RESULT=""
END=$((SECONDS + 660))
while [ -z "$RESULT" ] && [ "$SECONDS" -lt "$END" ]; do
    sleep 3
    # A failed request to the cluster is tried again on the next round
    CONDITIONS=$(kubectl get "$JOB" -n "$NAMESPACE" -o jsonpath='{range .status.conditions[?(@.status=="True")]}{.type}{"\n"}{end}' || true)
    RESULT=$(grep -xE 'Complete|Failed' <<< "$CONDITIONS" || true)
done

echo "--- Migration logs"
kubectl logs "$JOB" -n "$NAMESPACE" || true

if [ "$RESULT" != "Complete" ]; then
    echo "--- Job details"
    kubectl describe "$JOB" -n "$NAMESPACE" || true
    kubectl describe pods -l "job-name=${JOB#*/}" -n "$NAMESPACE" | sed -n '/^Events:/,$p' || true
    echo "::error::Database migrations did not complete (${RESULT:-timed out}). The website was not updated."
    exit 1
fi

echo "Database migrations completed"

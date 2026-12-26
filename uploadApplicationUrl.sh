#!/bin/bash
# ENV Variables expected
# MESHERY_SERVER_BASE_URL
# UPLOAD_TYPE: can be "Kubernetes Manifest" | "Helm Chart" | "Docker Compose"
# MESHERY_TOKEN: Layer5 Cloud API token
# UPLOAD_URL: Pattern's url upload link

# # convert to uri-encoded str
# UPLOAD_TYPE=$(printf %s "$UPLOAD_TYPE" | jq -sRr @uri)

curl "$MESHERY_SERVER_BASE_URL/api/pattern/import" \
  -H 'Accept: */*' \
  -H 'Connection: close' \
  -H 'Content-Type: text/plain;charset=UTF-8' \
  -H "Cookie: meshery-provider=Layer5; token=$MESHERY_TOKEN;" \
  --data-raw "{\"url\": \"$UPLOAD_URL\"}" \
  --compressed | "$(dirname "$0")/extract-design-id.sh"

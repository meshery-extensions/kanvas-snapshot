#!/usr/bin/env bash
# Reads a POST /api/pattern/import response on stdin and prints the saved design ID.
# The documented contract is an array of saved designs, but some providers return a
# single design object, so both shapes are accepted.
# Exits non-zero with the response on stderr when no ID can be found.

RESPONSE=$(cat)

ID=$(printf '%s' "$RESPONSE" | jq -r 'if type == "array" then .[0].id else .id end // empty' 2>/dev/null)

if [ -z "$ID" ]; then
  echo "Error: could not read a design ID from the import response: $RESPONSE" >&2
  exit 1
fi

printf '%s\n' "$ID"

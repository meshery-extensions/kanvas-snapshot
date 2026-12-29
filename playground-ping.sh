#!/usr/bin/env bash
# Pings the Playground active server
# returns true if the playground responds wit 200
# else returns false

PLAYGROUND_PING_URL=https://playground.meshery.io/api/system/version
status=$(curl --silent --output /dev/null -w "%{http_code}" "$PLAYGROUND_PING_URL")

if [ "$status" = 200 ]
then
  echo true
else 
  echo false
fi

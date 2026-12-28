# Local entry points for kanvas-snapshot verification.
# These do not depend on GitHub Actions.

SHELL := /bin/bash
ROOT := $(CURDIR)
MESHERY_URL ?= https://playground.meshery.io
CLOUD_URL ?= https://cloud.layer5.io
APPLICATION_TYPE ?= Kubernetes Manifest
FILE_PATH ?= __tests__/manifest-test
CYPRESS_IMAGE ?= cypress/included:12.17.4

.PHONY: help test test-upload test-cypress test-playwright lint

help:
	@echo "make test-upload      Run upload-script unit tests"
	@echo "make test-cypress     Run the Cypress snapshot locally (needs MESHERY_TOKEN)"
	@echo "make test-playwright  Run Playwright tests (needs TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD)"
	@echo "make lint             Check shell scripts and workflow YAML"
	@echo "make test             test-upload plus lint"

test: test-upload lint

test-upload:
	bash __tests__/extract-design-id.test.sh
	node --test __tests__/node-file-upload.test.js

# Render a snapshot with Cypress. MESHERY_TOKEN comes from the environment.
# Set DESIGN_ID to reuse an existing design; otherwise FILE_PATH is imported first.
# USE_DOCKER=1 runs Cypress in $(CYPRESS_IMAGE).
test-cypress:
	@if [ -z "${MESHERY_TOKEN:-}" ]; then \
	  echo "MESHERY_TOKEN is empty. Export a Layer5 Cloud API token before running the snapshot."; \
	  exit 1; \
	fi
	@set -euo pipefail; \
	work=$$(mktemp -d); \
	trap 'rm -rf "$$work"' EXIT; \
	ln -s "$(ROOT)" "$$work/action"; \
	cd "$$work"; \
	if [ -n "${DESIGN_ID:-}" ]; then \
	  app_id="$$DESIGN_ID"; \
	else \
	  FILE_PATH="$(ROOT)/$(FILE_PATH)" ./action/manifest-merger.sh; \
	  app_id=$$(MESHERY_SERVER_BASE_URL="$(MESHERY_URL)" UPLOAD_TYPE="$(APPLICATION_TYPE)" MESHERY_TOKEN="$$MESHERY_TOKEN" ./action/uploadApplicationFile.sh); \
	  app_id=$$(echo "$$app_id" | sed 's/"//g'); \
	fi; \
	if [ -z "$$app_id" ]; then echo "could not determine a design ID"; exit 1; fi; \
	echo "design ID: $$app_id"; \
	if [ "${USE_DOCKER:-0}" = "1" ]; then \
	  docker run --rm \
	    -v "$$work:/work" -w /work/action/cypress-action \
	    -e CYPRESS_token="$$MESHERY_TOKEN" \
	    -e CYPRESS_applicationId="$$app_id" \
	    -e CYPRESS_BASE_URL="$(MESHERY_URL)" \
	    $(CYPRESS_IMAGE) --browser chrome; \
	else \
	  cd action/cypress-action; \
	  npm ci; \
	  CYPRESS_token="$$MESHERY_TOKEN" CYPRESS_applicationId="$$app_id" CYPRESS_BASE_URL="$(MESHERY_URL)" npx cypress run --browser chrome; \
	fi; \
	echo "screenshots:"; \
	find "$$work/action/cypress-action/cypress/screenshots" -name '*.png' -print || true; \
	mkdir -p "$(ROOT)/cypress-action/cypress/screenshots"; \
	cp -a "$$work/action/cypress-action/cypress/screenshots/." "$(ROOT)/cypress-action/cypress/screenshots/" 2>/dev/null || true

test-playwright:
	@if [ -z "${TEST_ADMIN_EMAIL:-}" ] || [ -z "${TEST_ADMIN_PASSWORD:-}" ]; then \
	  echo "TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD must be set."; \
	  exit 1; \
	fi
	cd playwright-action && npm ci && npx playwright install && npx playwright test

lint:
	shellcheck extract-design-id.sh uploadApplicationFile.sh uploadApplicationUrl.sh __tests__/extract-design-id.test.sh || true
	@python3 -c "import pathlib, sys, yaml; ps = list(pathlib.Path('.github/workflows').glob('*.y*ml')) + list(pathlib.Path('workflow-templates').glob('*.y*ml')) + [pathlib.Path('action.yml')]; [yaml.safe_load(p.read_text()) for p in ps]; print('yaml ok:', len(ps), 'files')"

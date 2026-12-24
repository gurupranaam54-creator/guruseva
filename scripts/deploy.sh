#!/usr/bin/env bash
# Build both containers and roll them out to AWS. Terraform shows the changes and
# asks for confirmation before anything is created or updated.
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -n "$(git status --porcelain)" ]]; then
  echo "Please commit your changes first, so each version can be traced." >&2
  exit 1
fi

tag="$(git rev-parse --short=12 HEAD)"
tf() { terraform -chdir=infra "$@"; }

# The image store has to exist before images can be uploaded to it.
if ! tf output -json repositories >/dev/null 2>&1; then
  tf apply -var "image_tag=$tag" -target=aws_ecr_repository.app
fi

profile="$(echo 'var.aws_profile' | tf console -var "image_tag=$tag" | tr -d '"')"
region="$(echo 'var.region' | tf console -var "image_tag=$tag" | tr -d '"')"
repo() { tf output -json repositories | python3 -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }

registry="$(repo api | cut -d/ -f1)"
aws ecr get-login-password --profile "$profile" --region "$region" |
  docker login --username AWS --password-stdin "$registry"

for part in api:backend web:frontend; do
  image="$(repo "${part%%:*}"):$tag"
  if docker manifest inspect "$image" >/dev/null 2>&1; then
    echo "$image is already uploaded."
  else
    docker buildx build --platform linux/arm64 --provenance=false --push -t "$image" "${part##*:}"
  fi
done

tf apply -var "image_tag=$tag"
echo "Live at: $(tf output -raw site_url)"

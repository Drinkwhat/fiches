#!/bin/sh
# Uso: AWS_PROFILE=profilo BUCKET=nome-del-bucket ./deploy.sh
set -eu
cd "$(dirname "$0")"
: "${BUCKET:?Imposta BUCKET}"

output() { aws cloudformation describe-stacks --region "$1" --stack-name "$2" --query "Stacks[0].Outputs[?OutputKey=='$3'].OutputValue" --output text; }

npm test
npm run build
aws cloudformation package --region eu-south-1 --template-file template.yaml --s3-bucket "$BUCKET" --output-template-file packaged.yaml > /dev/null
aws cloudformation deploy --region eu-south-1 --stack-name fiches --template-file packaged.yaml --capabilities CAPABILITY_IAM CAPABILITY_AUTO_EXPAND --no-fail-on-empty-changeset
aws cloudformation deploy --region us-east-1 --stack-name fiches-edge --template-file edge.yaml --parameter-overrides OriginDomain="$(output eu-south-1 fiches OriginDomain)" --no-fail-on-empty-changeset
echo "Fiches è su $(output us-east-1 fiches-edge Url)"

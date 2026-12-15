#!/usr/bin/env bash
# 서버에서 최신 main을 받아 다시 띄운다. 레포 맨 위 폴더에서: bash deploy/update.sh
set -euo pipefail
cd "$(dirname "$0")/.."

git pull --ff-only
.venv/bin/pip install -q -r backend/requirements.txt -r ai/requirements.txt

# 새로 생긴 테이블만 만든다. 기존 테이블에 컬럼이 늘었으면 이걸로는 안 된다 (deploy/README.md '테이블이 바뀌었을 때')
(cd backend && ../.venv/bin/flask --app run init-db)

(cd frontend && npm ci && npm run build)
sudo rsync -a --delete frontend/dist/ /var/www/youth-policy/

sudo systemctl restart youth-policy
sleep 2
systemctl is-active --quiet youth-policy && echo "배포 완료" || { echo "서버가 안 켜짐: journalctl -u youth-policy -n 50"; exit 1; }

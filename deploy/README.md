# 배포 (AWS EC2 + RDS MySQL)

```
브라우저 ──https──▶ [EC2: nginx] ─┬─ /        → 프론트 빌드 결과 (/var/www/youth-policy)
                                 └─ /api/... → gunicorn (127.0.0.1:5000) ──▶ [RDS: MySQL]
                                                  └ chroma_db/, ai/prepared/, ai/logs/ (EC2 디스크)
```

| 파일 | 하는 일 |
|---|---|
| `youth-policy.service` | 백엔드를 gunicorn으로 계속 띄워 둔다 (꺼지면 다시 켬) |
| `youth-policy-sync.service` / `.timer` | 매일 04시에 정책을 새로 받고 AI 검색 색인을 갱신한다 |
| `nginx.conf` | 프론트와 `/api`를 한 도메인에서 서빙한다 |
| `logrotate.conf` | AI 호출 기록 파일이 끝없이 커지지 않게 자른다 |
| `update.sh` | 새 코드를 받아 다시 배포한다 |

아래 경로는 모두 사용자 `ubuntu`, 레포 위치 `/home/ubuntu/p-project` 기준이다. 다르면 위 파일들의 경로도 같이 바꾼다.

## 1. AWS 준비

**계정을 만들면 제일 먼저 예산 알림을 건다.** Billing → Budgets → 월 $10 같은 작은 금액으로 이메일 알림.
2025년 7월 15일 이후에 만든 계정은 크레딧($100, 활동하면 최대 $200)을 쓰는 방식이고 6개월이 지나면 무료 플랜이 끝난다.

리전은 서울(ap-northeast-2).

**보안 그룹 두 개**
- `youth-ec2`: 인바운드 22(SSH, **내 IP만**), 80, 443(어디서나)
- `youth-rds`: 인바운드 3306, 소스는 **`youth-ec2` 보안 그룹** (IP 말고 보안 그룹을 고른다)

**RDS (MySQL)**
- 엔진 MySQL 8.4 (또는 8.0), 템플릿은 무료 티어/개발용
- `db.t4g.micro`, 스토리지 20GB gp3, 스토리지 자동 조정은 끈다
- 퍼블릭 액세스 **아니요**, 보안 그룹 `youth-rds`
- 마스터 사용자 이름·비밀번호는 따로 적어 둔다. 초기 DB 이름은 비워 둔다 (아래에서 직접 만든다)
- 자동 백업 7일 (켜 둔다)

**EC2**
- Ubuntu 24.04, `t3.small` (메모리 2GB. 1GB짜리 micro는 chromadb·langchain을 올리면 빠듯하다)
- 디스크 20GB gp3, 보안 그룹 `youth-ec2`, 키 페어 만들어서 받아 두기
- 탄력적 IP를 붙여 둔다 (재시작해도 주소가 안 바뀌게)

**도메인**: HTTPS에 필요하다. 하나 사서(또는 무료 서브도메인) A 레코드를 탄력적 IP로 연결한다.

## 2. 서버 처음 설정

SSH로 접속한 뒤 차례로 실행한다.

```bash
# 기본 도구
sudo apt update && sudo apt upgrade -y
sudo apt install -y python3-venv python3-pip nginx git mysql-client rsync
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# 한국 시간대 (서비스 파일에도 TZ가 있지만, 직접 치는 명령도 한국 시각이 되게)
sudo timedatectl set-timezone Asia/Seoul

# 스왑 2GB (메모리가 모자라 서버가 죽는 걸 막는다)
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# RDS 인증서 (DB 연결을 암호화한다)
curl -fsSL -o ~/rds-global-bundle.pem https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem
```

**DB와 전용 계정 만들기.** `<RDS 엔드포인트>`는 RDS 콘솔의 '연결 & 보안'에 있다.

```bash
mysql -h <RDS 엔드포인트> -u <마스터 사용자> -p --ssl-ca=$HOME/rds-global-bundle.pem
```
```sql
CREATE DATABASE youth_policy CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'youth'@'%' IDENTIFIED BY '<새 비밀번호>';
GRANT ALL PRIVILEGES ON youth_policy.* TO 'youth'@'%';
```

**코드와 패키지**

```bash
cd ~
git clone https://github.com/MUSCARI-1/p-project-0725.git p-project   # 폴더 이름을 p-project 로 (서비스 파일 경로와 맞춘다)
cd p-project
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt -r ai/requirements.txt
cp .env.example .env
nano .env
```

`.env`에 넣을 값:

```
YOUTHCENTER_API_KEY=...
GEMINI_API_KEY=...
DATABASE_URL=mysql+pymysql://youth:<비밀번호>@<RDS 엔드포인트>:3306/youth_policy?charset=utf8mb4&ssl_ca=/home/ubuntu/rds-global-bundle.pem
JWT_SECRET=<python3 -c "import secrets; print(secrets.token_urlsafe(32))" 결과>
FLASK_DEBUG=0
PROXY_COUNT=1
```

- 비밀번호에 `@ : / ? # %` 같은 문자가 있으면 주소가 깨진다. 영문·숫자로만 만들거나 URL 인코딩한다 (`@` → `%40`).
- `ssl_ca`를 빼도 연결은 되지만 암호화되지 않는다.
- 프론트와 API가 같은 도메인이라 `CORS_ORIGINS`와 `VITE_API_BASE`는 안 넣어도 된다.

**테이블 만들고 정책 받기** (AI 검색 색인까지 만들어서 몇 분 걸린다)

```bash
cd ~/p-project/backend
../.venv/bin/flask --app run init-db
../.venv/bin/flask --app run sync-policies
```

**프론트 빌드**

```bash
cd ~/p-project/frontend
npm ci && npm run build
sudo mkdir -p /var/www/youth-policy
sudo rsync -a --delete dist/ /var/www/youth-policy/
```

**서비스 등록**

```bash
cd ~/p-project
sudo cp deploy/youth-policy.service deploy/youth-policy-sync.service deploy/youth-policy-sync.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now youth-policy
sudo systemctl enable --now youth-policy-sync.timer
curl -s 127.0.0.1:5000/api/health      # {"status":"ok","db":true} 이면 된다

sudo cp deploy/logrotate.conf /etc/logrotate.d/youth-policy
```

**nginx와 HTTPS**

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/youth-policy
sudo nano /etc/nginx/sites-available/youth-policy     # server_name 을 내 도메인으로
sudo ln -s /etc/nginx/sites-available/youth-policy /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d <내 도메인>                    # HTTPS 설정과 자동 갱신까지 해 준다
```

## 3. 새 코드 배포

`main`에 합친 뒤 서버에서:

```bash
cd ~/p-project && bash deploy/update.sh
```

### 테이블이 바뀌었을 때

`init-db`(`db.create_all()`)는 **없는 테이블만 만들고 기존 테이블에 컬럼을 추가하지 않는다.**
로컬처럼 DB를 지우면 회원 데이터가 다 날아가므로, 서버에서는 컬럼을 직접 추가한다.

```bash
mysql -h <RDS 엔드포인트> -u youth -p --ssl-ca=$HOME/rds-global-bundle.pem youth_policy
```
```sql
-- 예: users에 컬럼이 하나 늘었을 때 (모델의 타입·기본값과 맞춘다)
ALTER TABLE users ADD COLUMN some_flag BOOL NOT NULL DEFAULT 0;
```

컬럼을 바꾸는 PR에는 이 `ALTER TABLE` 문을 같이 적어 둔다.

## 4. 운영

```bash
journalctl -u youth-policy -f              # 백엔드 로그 (요청·에러·AI 호출)
journalctl -u youth-policy-sync -n 50      # 마지막 정책 갱신 결과
systemctl list-timers youth-policy-sync.timer   # 다음 갱신 시각
sudo systemctl start youth-policy-sync     # 지금 바로 정책 갱신
sudo systemctl restart youth-policy        # 백엔드 재시작 (.env를 바꿨을 때)
```

## 5. 자주 나는 문제

| 증상 | 원인 |
|---|---|
| 새로고침하면 404 | nginx의 `try_files ... /index.html` 줄이 빠졌다 |
| 모든 사용자가 같이 429 | `.env`에 `PROXY_COUNT=1`이 없어서 모두 nginx IP 하나로 보인다 |
| `Can't connect to MySQL server` | RDS 보안 그룹 인바운드 소스가 `youth-ec2`가 아니다 |
| `Connections using insecure transport are prohibited` | `DATABASE_URL`에 `ssl_ca=...`가 빠졌다 |
| 회원 API만 500 | `.env`에 `JWT_SECRET`이 없다 |
| 서버가 갑자기 죽음 (`Killed`) | 메모리 부족. 스왑을 켰는지 확인 |
| 시각이 9시간 다르게 보임 | `TZ=Asia/Seoul`이 빠졌다 (서비스 파일, `timedatectl`) |

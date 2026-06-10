# Deploy BugHunter Suite ke VPS

Panduan deploy aplikasi ini di VPS sendiri (DigitalOcean, Hetzner, Contabo, AWS Lightsail, dll) dengan **scan engine beneran** (subfinder, ffuf, nuclei, dll) — bukan simulator.

## Arsitektur Production

```
┌────────────────┐
│  React Frontend│ (Vercel / Cloudflare Pages — free)
│  (bughunter.app)│
└───────┬────────┘
        │ HTTPS
┌───────▼────────┐
│  API Server    │ (VPS — Node.js/Hono atau Go)
│  + Auth        │
└───────┬────────┘
        │
   ┌────▼────┐         ┌──────────────┐
   │ Postgres│◄────────┤ BullMQ Queue │
   │ + Redis │         │ (Redis)      │
   └─────────┘         └───────┬──────┘
                               │ dispatch
                       ┌───────▼────────┐
                       │ Worker Pool    │
                       │ (Docker containers)
                       │ - subfinder    │
                       │ - ffuf         │
                       │ - katana       │
                       │ - nuclei       │
                       └────────────────┘
```

## Requirement VPS Minimum

| Spec | Minimum | Recommended |
|------|---------|-------------|
| CPU | 2 vCPU | 4 vCPU |
| RAM | 4 GB | 8 GB |
| Disk | 40 GB SSD | 80 GB SSD |
| Bandwidth | 1 TB | unmetered |
| OS | AlmaLinux 9 / Rocky 9 | AlmaLinux 9 |

**Provider rekomendasi (harga 2026):**
- **Hetzner CX22** — €4/bulan (2vCPU, 4GB, 40GB) — terbaik value
- **Contabo VPS S** — €5/bulan (4vCPU, 8GB, 200GB)
- **DigitalOcean** — $12/bulan (2vCPU, 2GB) — paling mudah setup

## Step-by-Step Install

### 1. Setup VPS dasar (AlmaLinux 9)

```bash
ssh root@your-vps-ip

# Update sistem
dnf update -y
dnf install -y dnf-plugins-core git curl policycoreutils-python-utils

# Install Docker dari repo resmi (versi terbaru, bukan podman bawaan)
dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Start & enable Docker
systemctl enable --now docker
docker --version
docker compose version

# Firewall (firewalld default di AlmaLinux)
systemctl enable --now firewalld
firewall-cmd --permanent --add-service=ssh
firewall-cmd --permanent --add-service=http
firewall-cmd --permanent --add-service=https
firewall-cmd --reload

# SELinux — set ke permissive khusus untuk container (atau biarkan enforcing dengan label tepat)
# Kalau ada masalah permission di volume mount, gunakan opsi :Z di compose
setenforce 0
sed -i 's/^SELINUX=enforcing/SELINUX=permissive/' /etc/selinux/config
# Note: lebih aman dengan SELINUX=enforcing + label volume. Lihat section "SELinux" di bawah.

# Create user (jangan jalanin sebagai root)
useradd -m -s /bin/bash bughunter
passwd bughunter
usermod -aG docker bughunter
usermod -aG wheel bughunter    # sudo access
su - bughunter
```

### 1b. (Opsional) Disable root SSH login

```bash
# kembali sebagai root sebentar
exit  # keluar dari user bughunter
sed -i 's/^#\?PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
# Pastikan SSH key user bughunter sudah disetup dulu sebelum disable password!
systemctl restart sshd
```

### 2. Clone project

```bash
cd ~
git clone https://github.com/yourname/bughunter-suite.git
cd bughunter-suite
```

### 3. Buat `docker-compose.yml`

```yaml
version: "3.9"

services:
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_DB: bughunter
      POSTGRES_USER: bughunter
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pg_data:/var/lib/postgresql/data
    networks: [bh]

  redis:
    image: redis:7-alpine
    restart: always
    volumes:
      - redis_data:/data
    networks: [bh]

  api:
    build: ./api
    restart: always
    environment:
      DATABASE_URL: postgres://bughunter:${DB_PASSWORD}@postgres:5432/bughunter
      REDIS_URL: redis://redis:6379
      JWT_SECRET: ${JWT_SECRET}
    depends_on: [postgres, redis]
    networks: [bh]

  worker:
    build: ./worker
    restart: always
    deploy:
      replicas: 2
    environment:
      DATABASE_URL: postgres://bughunter:${DB_PASSWORD}@postgres:5432/bughunter
      REDIS_URL: redis://redis:6379
    volumes:
      - wordlists:/wordlists
      - scan_results:/results
    depends_on: [postgres, redis]
    networks: [bh]

  frontend:
    build: ./frontend
    restart: always
    environment:
      VITE_API_URL: https://api.bughunter.yourdomain.com
    networks: [bh]

  caddy:
    image: caddy:2-alpine
    restart: always
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - caddy_data:/data
    depends_on: [api, frontend]
    networks: [bh]

volumes:
  pg_data:
  redis_data:
  wordlists:
  scan_results:
  caddy_data:

networks:
  bh:
```

### 4. Buat `Caddyfile` (auto HTTPS via Let's Encrypt)

```
bughunter.yourdomain.com {
    reverse_proxy frontend:3000
}

api.bughunter.yourdomain.com {
    reverse_proxy api:8080
}
```

### 5. Worker Dockerfile (yang penting — install semua tools)

`worker/Dockerfile`:
```dockerfile
FROM golang:1.22-alpine AS tools

RUN apk add --no-cache git ca-certificates curl
ENV GOPATH=/go PATH=$PATH:/go/bin

# Install bug hunting tools
RUN go install -v github.com/projectdiscovery/subfinder/v2/cmd/subfinder@latest
RUN go install -v github.com/projectdiscovery/httpx/cmd/httpx@latest
RUN go install -v github.com/projectdiscovery/katana/cmd/katana@latest
RUN go install -v github.com/projectdiscovery/nuclei/v3/cmd/nuclei@latest
RUN go install -v github.com/projectdiscovery/naabu/v2/cmd/naabu@latest
RUN go install -v github.com/ffuf/ffuf/v2@latest
RUN go install -v github.com/lc/gau/v2/cmd/gau@latest
RUN go install -v github.com/tomnomnom/waybackurls@latest
RUN go install -v github.com/jaeles-project/gospider@latest
RUN go install -v github.com/hakluke/hakrawler@latest

FROM node:20-alpine
COPY --from=tools /go/bin/* /usr/local/bin/

RUN apk add --no-cache python3 py3-pip git nmap
RUN pip3 install --no-cache-dir arjun --break-system-packages

# Update nuclei templates
RUN nuclei -update-templates

# Download wordlists
RUN mkdir -p /wordlists && cd /wordlists \
    && git clone --depth 1 https://github.com/danielmiessler/SecLists.git \
    && git clone --depth 1 https://github.com/six2dez/OneListForAll.git

WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm i -g pnpm && pnpm install
COPY . .
CMD ["node", "dist/worker.js"]
```

### 6. Worker code (Node.js + BullMQ)

`worker/src/worker.ts`:
```typescript
import { Worker } from "bullmq";
import { exec } from "child_process";
import { promisify } from "util";
import { Pool } from "pg";

const execAsync = promisify(exec);
const db = new Pool({ connectionString: process.env.DATABASE_URL });

const tools = {
  subfinder: (domain: string) => `subfinder -d ${domain} -silent`,
  httpx: (input: string) => `echo "${input}" | httpx -silent -title -tech-detect`,
  katana: (url: string) => `katana -u ${url} -d 3 -silent`,
  ffuf: (url: string, wordlist: string) => `ffuf -u ${url}/FUZZ -w ${wordlist} -mc 200,301,403 -s`,
  nuclei: (input: string) => `echo "${input}" | nuclei -silent -severity critical,high,medium`,
  // tambah tool lain
};

new Worker("scans", async (job) => {
  const { scanId, targetId, domain, steps } = job.data;
  for (const step of steps) {
    await db.query(`UPDATE scans SET status='running' WHERE id=$1`, [scanId]);
    const cmd = tools[step](domain);
    const { stdout } = await execAsync(cmd, { maxBuffer: 100 * 1024 * 1024 });
    const results = stdout.split("\n").filter(Boolean);

    // Simpan hasil ke DB
    for (const r of results) {
      await db.query(
        `INSERT INTO endpoints (target_id, url, source) VALUES ($1, $2, $3)`,
        [targetId, r, step]
      );
    }
  }
  await db.query(`UPDATE scans SET status='completed' WHERE id=$1`, [scanId]);
}, { connection: { url: process.env.REDIS_URL } });
```

### 7. Setup environment

```bash
cat > .env << EOF
DB_PASSWORD=$(openssl rand -hex 32)
JWT_SECRET=$(openssl rand -hex 64)
EOF
```

### 8. Build & start

```bash
docker compose build
docker compose up -d

# Cek logs
docker compose logs -f api
docker compose logs -f worker
```

### 9. DNS

Di registrar domain kamu, tambah A record:
- `bughunter.yourdomain.com` → IP VPS
- `api.bughunter.yourdomain.com` → IP VPS

Caddy auto-issue SSL Let's Encrypt setelah ~30 detik.

## Migrasi dari Figma Make ke VPS

Di project ini kamu sudah punya:
- ✅ Frontend React + Tailwind (`src/app/`)
- ✅ Type definitions (`mockData.ts`)
- ✅ Hono server template (`supabase/functions/server/index.tsx`)
- ✅ Store abstraction (`store.ts`) — tinggal swap BASE URL

**Yang perlu kamu tambah:**
- ❌ Auth (JWT signup/login)
- ❌ Postgres schema migration (`schema.sql`)
- ❌ BullMQ worker (`worker/src/worker.ts`)
- ❌ Tools installed di Docker image

## Production Checklist

- [ ] Domain + DNS configured
- [ ] HTTPS aktif (Caddy auto)
- [ ] Postgres backup harian (`pg_dump` + cron + upload S3)
- [ ] Rate limiting di API (express-rate-limit)
- [ ] Auth (JWT + bcrypt, or use Supabase Auth)
- [ ] Worker scaling: kalau scan banyak, `docker compose up -d --scale worker=5`
- [ ] Monitoring: Uptime Kuma untuk uptime check
- [ ] Resource quotas: limit memory per worker container
- [ ] Log aggregation: Grafana Loki or simple `docker logs`

## Biaya estimasi per bulan

| Item | Cost |
|------|------|
| VPS Hetzner CX22 | €4 |
| Domain (.com) | $12/tahun ≈ $1/bulan |
| Cloudflare DNS | gratis |
| **Total** | **~$6/bulan** |

## AlmaLinux-Specific Notes

### SELinux & Docker Volumes
Kalau SELinux enforcing, container ga bisa baca/tulis ke host volume tanpa label yang benar. Dua opsi:

**Opsi A — Permissive (paling cepat, kurang aman):**
```bash
setenforce 0
sed -i 's/^SELINUX=enforcing/SELINUX=permissive/' /etc/selinux/config
```

**Opsi B — Enforcing + label volume (recommended production):**
Tambah suffix `:Z` di setiap bind mount di `docker-compose.yml`:
```yaml
volumes:
  - ./schema.sql:/docker-entrypoint-initdb.d/01-schema.sql:ro,Z
  - ./Caddyfile:/etc/caddy/Caddyfile:ro,Z
```
Untuk named volumes (`pg_data`, `redis_data`, dll) tidak perlu — Docker handle otomatis.

### Firewalld vs Docker
Docker default bikin chain iptables sendiri. Kadang firewalld block port container. Solusi:
```bash
# Cek apakah Docker terdetect oleh firewalld
firewall-cmd --get-active-zones

# Kalau interface docker0 ga di zone trusted, tambah:
firewall-cmd --permanent --zone=trusted --add-interface=docker0
firewall-cmd --reload
```

### Swap (kalau RAM 4GB ngepas)
AlmaLinux minimal install kadang ga ada swap. Tambah 4GB swap biar worker ga OOM:
```bash
fallocate -l 4G /swapfile
chmod 600 /swapfile
mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

### EPEL (opsional untuk tools tambahan host)
```bash
dnf install -y epel-release
dnf install -y htop ncdu fail2ban
systemctl enable --now fail2ban
```

### Auto-update keamanan
```bash
dnf install -y dnf-automatic
sed -i 's/^apply_updates = no/apply_updates = yes/' /etc/dnf/automatic.conf
systemctl enable --now dnf-automatic.timer
```

## Ethical Reminder

⚠️ Pastikan hanya scan target yang kamu punya otorisasi explicit (bug bounty scope, owned asset, CTF). Scan tanpa izin = ilegal di banyak negara termasuk Indonesia (UU ITE Pasal 30).

## Next Steps Setelah VPS Up

1. Buat akun pertama (akan jadi admin)
2. Tambah target dengan scope
3. Klik Start Scan → worker beneran jalan subfinder, ffuf, nuclei
4. Hasil real masuk ke endpoint table
5. Setup cron untuk monitoring scope harian

Kalau stuck di salah satu step, kabarin aku — siap bantu debug.

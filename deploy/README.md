# BugHunter Suite — VPS Deployment

Production-ready Docker stack untuk self-host BugHunter Suite di VPS sendiri.

## Stack

- **Frontend** — React + Tailwind (served by nginx)
- **API** — Hono (Node.js) + JWT auth
- **Worker** — BullMQ + tools beneran (subfinder, httpx, katana, ffuf, gau, nuclei, arjun, naabu, dll)
- **Database** — Postgres 16
- **Queue** — Redis 7
- **Reverse Proxy** — Caddy (auto-HTTPS via Let's Encrypt)

## Quick Start (5 menit)

### 1. Sewa VPS
- **Rekomendasi**: Hetzner CX22 (€4/bulan, 2vCPU/4GB/40GB) atau Contabo VPS S (€5/bulan, 4vCPU/8GB)
- OS: Ubuntu 22.04 atau 24.04
- Domain: arahkan A record `bughunter.yourdomain.com` & `api.bughunter.yourdomain.com` ke IP VPS

### 2. SSH & install Docker
```bash
ssh root@your-vps-ip
curl -fsSL https://get.docker.com | sh
apt install -y git ufw
ufw allow 22,80,443/tcp && ufw --force enable

# Create non-root user
adduser bughunter && usermod -aG docker bughunter
su - bughunter
```

### 3. Clone & configure
```bash
git clone https://github.com/YOURUSERNAME/bughunter-suite.git
cd bughunter-suite/deploy

cp .env.example .env

# Generate secrets
sed -i "s/CHANGE_ME_RANDOM_HEX_32/$(openssl rand -hex 32)/" .env
sed -i "s/CHANGE_ME_RANDOM_HEX_64/$(openssl rand -hex 64)/" .env

# Edit domain
nano .env  # ganti FRONTEND_DOMAIN & API_DOMAIN
```

### 4. Bawa kode frontend ke folder `frontend/`
```bash
# Copy seluruh source frontend (src/, package.json, vite.config.ts, dll) ke deploy/frontend/
cp -r ../src ../package.json ../pnpm-lock.yaml ../vite.config.ts ../postcss.config.mjs frontend/

# Edit src/app/lib/store.ts:
# Ganti BASE jadi:
#   const BASE = import.meta.env.VITE_API_URL;
# Dan tambah Authorization header dari localStorage token, bukan publicAnonKey
```

### 5. Build & jalankan
```bash
docker compose build      # ~5-10 menit pertama (download tools, wordlists)
docker compose up -d
docker compose logs -f worker  # cek worker ready
```

### 6. Test
- Buka https://bughunter.yourdomain.com
- Signup akun pertama via API: `POST /auth/signup`
- Login → add target → Start Scan
- Worker akan eksekusi `subfinder`, `httpx`, `nuclei` beneran
- Hasil real masuk ke endpoint table

## Endpoints API

```
POST   /auth/signup           { email, password }
POST   /auth/login            { email, password }

GET    /targets                              (Auth)
POST   /targets                              (Auth) { name, scope[], oos[], tags[], platform }
DELETE /targets/:id                          (Auth)

GET    /scans?target=:id                     (Auth)
POST   /scans                                (Auth) { targetId, profile, steps[] }
DELETE /scans/:id                            (Auth)

GET    /subdomains?target=:id                (Auth)
GET    /endpoints?target=:id                 (Auth)
GET    /findings?target=:id                  (Auth)

GET    /profiles                             (Auth)
POST   /profiles                             (Auth) { name, description, steps[], schedule? }
DELETE /profiles/:id                         (Auth)
```

## Tools Termasuk di Worker Image

| Tool | Use Case |
|------|----------|
| subfinder | Subdomain enum |
| httpx | HTTP probe + tech detect |
| katana | Crawler |
| ffuf | Content discovery |
| gau, waybackurls | Passive URL collection |
| gospider, hakrawler | Spider |
| nuclei | Vuln scan (latest templates) |
| naabu | Port scan |
| dnsx | DNS resolver |
| subjack | Subdomain takeover |
| arjun | Parameter discovery |
| nmap | Network scan |

## Wordlists Termasuk

- `/wordlists/SecLists/` (~1.5 GB)
- `/wordlists/OneListForAll/` (~150 MB)

## Maintenance

```bash
# Update nuclei templates (mingguan)
docker compose exec worker nuclei -update-templates

# Update wordlists
docker compose exec worker sh -c "cd /wordlists/SecLists && git pull"

# Backup database
docker compose exec postgres pg_dump -U bughunter bughunter > backup-$(date +%F).sql

# Scale worker (kalau scan banyak)
docker compose up -d --scale worker=5

# Restart semua
docker compose restart

# Lihat resource usage
docker stats
```

## Monitoring (opsional)

Tambah ke `docker-compose.yml`:

```yaml
uptime:
  image: louislam/uptime-kuma:1
  restart: always
  ports: ["3001:3001"]
  volumes:
    - uptime_data:/app/data
```

Lalu buka `vps-ip:3001` untuk setup uptime monitor.

## Security Checklist Production

- [ ] Ubah default password Postgres (di `.env`)
- [ ] JWT_SECRET random minimal 64 char
- [ ] UFW firewall enabled (only 22/80/443)
- [ ] SSH key-only login (disable password)
- [ ] Fail2ban untuk SSH brute force protection
- [ ] Docker user namespaces enabled
- [ ] Worker resource limits (sudah ada di docker-compose: 2GB memory)
- [ ] Postgres backup harian via cron
- [ ] Rate limit di API (tambahkan `hono-rate-limiter`)
- [ ] Worker tidak boleh akses internal network — pastikan VPS-only

## Ethical & Legal

⚠️ **PENTING**: Tools di worker ini bisa eksekusi scan beneran ke target manapun. Pastikan:

1. Kamu **PUNYA OTORISASI EXPLICIT** untuk setiap target
2. Target dalam scope program bug bounty resmi
3. Atau target adalah aset yang kamu sendiri yang punya
4. Atau target adalah lab/CTF yang memang untuk testing

**Scan tanpa izin = pelanggaran hukum** (UU ITE Pasal 30 di Indonesia, CFAA di US, Computer Misuse Act di UK).

API memvalidasi `targets.scope[]` per user — tapi YOU are responsible untuk verify scope sebelum scan.

## Troubleshooting

**Build worker gagal "go: command not found"**
→ Restart Docker daemon, pastikan multi-stage build berjalan: `docker system prune -a && docker compose build worker --no-cache`

**Worker stuck "ECONNREFUSED redis:6379"**
→ `docker compose restart redis worker`, atau cek `docker compose logs redis`

**Caddy HTTPS gagal**
→ Pastikan DNS sudah propagate: `dig bughunter.yourdomain.com`. Cek log: `docker compose logs caddy`

**Scan run tapi 0 hasil**
→ Cek worker log: `docker compose logs -f worker`. Mungkin domain ga ada subdomain public, atau target memblokir IP VPS

**Database "relation does not exist"**
→ Drop volume & re-init: `docker compose down -v && docker compose up -d`

## Estimasi Biaya Bulanan

| Item | Cost |
|------|------|
| Hetzner CX22 VPS | €4 (~Rp 70rb) |
| Domain `.com` (Namecheap) | $12/tahun = $1/bulan (~Rp 17rb) |
| Cloudflare DNS | Free |
| **TOTAL** | **~Rp 87rb/bulan** |

Cukup buat hunting bug bounty serius — payouts H1 medium = $500+ = ROI cepat.

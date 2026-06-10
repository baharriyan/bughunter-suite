#!/usr/bin/env bash
# Upload BugHunter Suite ke GitHub repo kamu
# Cara pakai (di komputer LOKAL kamu setelah download project dari Figma Make):
#   chmod +x upload-to-github.sh
#   ./upload-to-github.sh

set -e

# ====== EDIT BAGIAN INI ======
GITHUB_USER=""                       # username GitHub kamu, contoh: "budihartono"
REPO_NAME="bughunter-suite"          # nama repo (bebas)
PRIVATE=true                         # true = private repo (recommended)
# ============================

if [ -z "$GITHUB_USER" ]; then
  echo "❌ Edit script ini dulu, set GITHUB_USER di atas"
  exit 1
fi

# Cek git terinstall
command -v git >/dev/null || { echo "❌ git belum terinstall"; exit 1; }

# Buat .gitignore biar secret & node_modules ga ke-push
cat > .gitignore << 'EOF'
node_modules/
dist/
.env
.env.local
.env.production
*.log
.DS_Store
.vscode/
.idea/
deploy/.env
*.pem
*.key
EOF

# Init repo
git init -b main
git add .
git commit -m "initial commit: BugHunter Suite"

# Set remote
echo ""
echo "============================================"
echo "📝 Sekarang buat repo di GitHub:"
echo "   https://github.com/new"
echo ""
echo "   Repository name: $REPO_NAME"
if [ "$PRIVATE" = "true" ]; then
  echo "   Visibility:      PRIVATE ✅"
else
  echo "   Visibility:      Public"
fi
echo "   JANGAN centang 'Initialize with README'"
echo ""
echo "   Setelah dibuat, copy URL HTTPS-nya."
echo "============================================"
echo ""
read -p "Sudah dibuat? Press Enter to continue..."

# Tambah remote & push
git remote add origin "https://github.com/${GITHUB_USER}/${REPO_NAME}.git"

echo ""
echo "🔐 Untuk push, kamu butuh Personal Access Token (PAT):"
echo "   1. Buka: https://github.com/settings/tokens/new"
echo "   2. Note: 'bughunter-suite-vps'"
echo "   3. Expiration: 90 days"
echo "   4. Scope: centang 'repo' (full control)"
echo "   5. Generate token, COPY (sekali tampil aja)"
echo ""
echo "   Saat 'git push' minta password, paste TOKEN-nya (BUKAN password GitHub)"
echo ""

git push -u origin main

echo ""
echo "✅ Selesai! Repo kamu: https://github.com/${GITHUB_USER}/${REPO_NAME}"
echo ""
echo "🚀 Di VPS, clone dengan:"
echo "   git clone https://github.com/${GITHUB_USER}/${REPO_NAME}.git"
echo "   cd ${REPO_NAME}/deploy"
echo "   cp .env.example .env"
echo "   # edit .env, set domain & generate secrets"
echo "   docker compose up -d"

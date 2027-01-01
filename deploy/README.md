# Deploy PERSIS Times: Vercel atau VPS

Deploy berjalan otomatis lewat workflow **Deploy** (`.github/workflows/deploy.yml`) setiap CI hijau di `main`,
atau manual dari tab **Actions → Deploy → Run workflow**.

## Sakelar tujuan

Variabel repo **`DEPLOY_TARGET`** (Settings → Secrets and variables → Actions → Variables):

| Nilai    | Efek                                              |
|----------|---------------------------------------------------|
| `vercel` | Deploy ke Vercel saja (bawaan bila kosong)        |
| `vps`    | Build image Docker → GHCR → deploy ke VPS         |
| `both`   | Keduanya                                          |

Situs yang dibuka pengunjung ditentukan **DNS `times.persis.or.id` di Cloudflare** (DNS only):

- Vercel: `CNAME` → `d28918b2c73024d1.vercel-dns-017.com`
- VPS: `A` → IP VPS

Login Google tidak perlu diubah selama domainnya sama. Database (Neon) dipakai bersama oleh keduanya.

## Secrets & variabel

| Nama | Jenis | Untuk |
|------|-------|-------|
| `VERCEL_TOKEN` | secret | Vercel (buat di vercel.com/account/tokens) |
| `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | variabel | Vercel (isi dari `.vercel/project.json`) |
| `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` | secret | VPS (kunci privat khusus deploy) |
| `VPS_PORT`, `VPS_KNOWN_HOSTS` | secret (opsional) | VPS (bawaan port 22; known_hosts dari `ssh-keyscan`) |
| `VPS_DIR` | variabel (opsional) | Folder deploy di VPS (bawaan `~/falak`) |
| `VPS_PLATFORM` | variabel (opsional) | `linux/amd64` (bawaan) atau `linux/arm64` |

## Menyiapkan VPS (sekali)

Syarat: Docker + Docker Compose v2, port 80/443 bebas, port SSH bisa diakses GitHub Actions,
user deploy anggota grup `docker`.

```bash
mkdir -p ~/falak && cd ~/falak
# salin docker-compose.yml, Caddyfile, env.example dari folder deploy/ repo ini
cp env.example .env && chmod 600 .env   # isi nilainya = env Production di Vercel
```

`FALAK_TAG` di `.env` diisi otomatis oleh workflow dengan **nomor run Deploy** (image tidak memakai `latest`).

## Rollback VPS

```bash
cd ~/falak
sed -i 's/^FALAK_TAG=.*/FALAK_TAG=<nomor run sebelumnya>/' .env
docker compose pull app && docker compose up -d
```

Daftar tag: github.com/hendisantika/falak/pkgs/container/falak

## Kembali ke Vercel

1. Set `DEPLOY_TARGET=vercel` (atau `both`), jalankan workflow Deploy.
2. Ubah DNS `times.persis.or.id` kembali ke `CNAME` Vercel.

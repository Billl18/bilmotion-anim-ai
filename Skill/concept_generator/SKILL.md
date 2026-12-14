---
name: bilmotion-concept-generator
description: >-
  Optional skill for designing cinematic 2D/isometric motion concepts and
  technical blueprints (Intro-Action-Outro vs Standby Seamless Loop) before
  writing BilMotion animation scripts.
---

# Skill Arsitek Konsep Gerak (`scratch/concept_prompt.txt` & `scratch/blueprint.txt`)

> **Catatan Opsional**: Skill ini memandu penyusunan konsep gerak terstruktur sebelum menulis kode JS animasi. Aturan gaya, tema, atau format pengiriman tetap mengikuti prompt pengguna.

## Alur 2-Tahap (Konsep Dulu, Baru Coding)
Memisahkan perancangan konsep dari penulisan kode mencegah animasi terlihat kaku atau sekadar memindahkan kotak di layar:

### 1. Susun Naskah Konsep (`scratch/concept_prompt.txt`)
- Tulis dalam **Bahasa Inggris deskriptif yang sinematis** sebagai **1 paragraf padat yang utuh** (hindari menyebutkan istilah kode/library seperti `SVG`, `GSAP`, `SvgScene`, `ctx`, `JavaScript` agar konsep fokus pada anatomi objek, atmosfer latar, dan koreografi gerak).
- **Gambar Referensi = State Hero Wajib, BUKAN Paksaan Frame 0**:
  - **`Intro–Action–Outro`** *(cocok untuk objek yang muncul/merakit)*: elemen masuk/merakit secara organik dari kanvas bersih di `0s`, membentuk **pose hero utuh sesuai referensi**, melakukan aksi utama di tengah, lalu menutup dengan halus.
  - **`Standby Seamless Loop`** *(cocok untuk siklus berulang)*: objek sudah berada di pose referensi pada `t = 0` dan bergerak siklis mulus kembali persis ke kondisi awal pada `t = duration`.
- Hindari pola klise yang itu-itu saja; bila ada teks dekoratif/UI pada konsep, ikuti arahan teks dari prompt user.

### 2. Susun Peta Teknis (`scratch/blueprint.txt`)
Tepat setelah `scratch/concept_prompt.txt` tersimpan, tulis ringkasan teknis singkat ke `scratch/blueprint.txt`:
- Judul, Kategori (`cutout_greenscreen` atau `full_footage`), Durasi (`6.0–12.0s`), Loop (`true` / `false`).
- Palet hex dari referensi/brief & **`heroFrac`** (`0.0..1.0` — titik waktu di mana adegan paling sesuai dengan pose hero utama, untuk parameter `--hero-time`).
- Daftar layer `<g>` dari belakang ke depan dan pemetaan fungsi gerak (`bm.sequence`, `bm.steeringTrack`, `bm.bounceTrajectory`, `bm.stepSpring`).

# BilMotion Animation Engine & Skills Workspace

Repository ini menyediakan **Headless 4K 60fps Flat-Design Animation Renderer + Skills** untuk produksi animasi microstock secara otomatis di **Gemini Web App Mode "Tugas"** (lintas akun Google).

## Alur Percabangan Otomatis (`Anim Code`)

Setiap kali dipanggil, AI wajib memeriksa folder Google Drive melalui integrasi resmi Google Drive dengan aturan **Auto-Create Tanpa Duplikat**:
0. **Pastikan Struktur Folder Drive Tersedia**:
   - Cari folder **`Anim Code`** di Google Drive. Jika **belum ada**, buat dulu; jika **sudah ada**, langsung gunakan (**JANGAN** buat duplikat).
   - Di dalam **`Anim Code`**, pastikan ada subfolder **`Konsep Animasi`**, **`Hasil Animasi`**, dan **`Sudah di Eksekusi`** (cek dulu: **buat otomatis hanya folder yang belum ada**, bila sudah ada **jangan dibuat lagi**).

Setelah folder dipastikan ada, periksa **`Anim Code / Konsep Animasi`**:

1. **Cabang A — Jika `Konsep Animasi` KOSONG (tidak ada file `.txt`)**:
   - **HANYA jalankan Mode Pembuatan Konsep** (`skill/concept_generator.md`) — JANGAN menulis kode animasi atau merender video di run ini!
   - Cek hari hari ini sesuai **WIB (Asia/Jakarta, UTC+7)**.
   - Cek daftar nama file di **`Anim Code / Sudah di Eksekusi`** khusus awalan **`Mesin_<Hari>_`** untuk menghindari konsep duplikat.
   - Buat tepat **5 konsep animasi berbeda** bertema hari ini, simpan sebagai **5 file `.txt`** terpisah di **`Anim Code / Konsep Animasi`** dengan nama `Mesin_<Hari>_<Nama_Konsep_Singkat>.txt`.

2. **Cabang B — Jika `Konsep Animasi` ADA file `.txt`**:
   - Ambil **HANYA 1 file `.txt` paling lama (FIFO)** dari **`Konsep Animasi`**.
   - Baca & patuhi **`skill/code_animation.md`** (termasuk wajib buat **`scratch/blueprint.txt`** koordinat sebelum menulis kode!).
   - Tulis kode animasi ke file `.js` (mis. `scratch/anim_job.js`), jalankan preview keyframe + close-up `1920x1080`:
     ```bash
     node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png
     ```
     Inspeksi visual **KEDUA** file (`scratch/preview.png` dan `scratch/preview_hero.png`) lalu perbaiki kode bila ada cacat/tabrakan tumpukan/clipping.
   - Render video final **4K UHD (`3840x2160`), `60 FPS`, True CBR target `~70-80 MB`** langsung ke folder projek **`output/<Judul>/<Judul>.mp4`** dan sertakan thumbnail preview bersih **`output/<Judul>/thumbnail_<Judul>.png`** (dengan `--hero-preview output/<Judul>/thumbnail_<Judul>.png`):
     ```bash
     node scripts/render_anim.mjs scratch/anim_job.js --out output/<Judul>/<Judul>.mp4 --hero-preview output/<Judul>/thumbnail_<Judul>.png
     ```
   - Kemas folder output ke **`output/<Judul>.zip`** via `python3 scripts/pack_output.py output/<Judul>` (langsung berisi `File Asli/<Judul>.mp4` & `Thumbnail/thumbnail_<Judul>.png` tanpa folder pembungkus ekstra!).
   - Hitung tanggal hari ini **WIB (`UTC+7`)** berformat **`<Hari>, DD-MM-YYYY`**: di dalam **`Anim Code / Hasil Animasi`**, cek/buat folder `<Hari>, DD-MM-YYYY` lalu unggah **`<Judul>.zip`** ke sana *(jika upload video ~75 MB gagal/timeout karena jaringan, laporkan jujur dan pastikan `.zip` tetap terkirim di chat!)*.
   - Setelah `.zip` berhasil dibuat, **pindahkan** file `.txt` yang barusan dikerjakan dari `Konsep Animasi` ke **`Sudah di Eksekusi`** dan **kirimkan `<Judul>.zip` di chat**.

## Aturan Eksekusi Aman (Anti Pop-up Konfirmasi)
- **DILARANG** menjalankan `python3 -c`, `bash -c`, `eval`, `cp`/`mv` atau command multi-baris / bertumpuk (`&&`, `;`).
- Selalu tulis script `.js` terlebih dahulu lalu jalankan satu baris melalui `node scripts/render_anim.mjs ...` & `python3 scripts/pack_output.py ...`.
- Jika `node_modules` belum terpasang di sandbox baru, `scripts/render_anim.mjs` atau `bash scripts/setup.sh` akan memasang `@napi-rs/canvas` + `@ffmpeg-installer/ffmpeg` secara otomatis (tanpa compile C++ berat).

# KKA Learning Repository

Repositori digital publik untuk materi Koding dan Kecerdasan Artifisial SMA kelas X, XI, dan XII, Tahun Pelajaran 2026/2027. Runtime tetap memakai HTML, CSS, JavaScript ES Modules, dan JSON tanpa backend. GitHub Pages membangun bundle produksi terpisah dengan esbuild.

## Menjalankan lokal

Karena data dimuat melalui `fetch`, jalankan server static sederhana dari folder proyek. Contohnya:

```bash
python -m http.server 8000
```

Buka `http://localhost:8000`. Jangan membuka `index.html` langsung melalui skema `file://`.

## Struktur materi

```text
materials/
└── kelas-x/
    └── semester-ganjil/
        └── bab-01-berpikir-komputasional/
            └── materi.pdf
```

File ditempatkan langsung di folder BAB. Jangan membuat folder pertemuan. Keterangan pertemuan, jika dibutuhkan, disimpan sebagai metadata file saja.

## Menambah file materi

1. Simpan file pada folder BAB yang sesuai.
2. Tambahkan objek ke array `files` pada JSON kelas yang sesuai di `data/`.
3. Gunakan `id` unik, `path` relatif dari root proyek, MIME `type`, `extension`, `category`, deskripsi, dan `previewable`. `size`, `meetingNumber`, dan `meetingLabel` bersifat opsional.
4. Pertahankan semua file pada array `files` milik BAB. Aplikasi menghitung `estimatedMeetings` dari `totalJP / 2`.
5. Commit dan push perubahan. Materi tidak disimpan di localStorage.

Contoh metadata:

```json
{
  "id": "x-bab-01-file-01",
  "name": "Materi Berpikir Komputasional.pdf",
  "path": "materials/kelas-x/semester-ganjil/bab-01-berpikir-komputasional/materi.pdf",
  "type": "application/pdf",
  "extension": "pdf",
  "category": "Materi",
  "description": "Materi pembelajaran.",
  "previewable": true
}
```

PDF, gambar, teks, kode sumber, audio, dan video didukung untuk preview browser. Format office dan format lain yang tidak didukung tetap dapat diunduh. Preview kode menampilkan teks yang aman tanpa menjalankan konten.

## Memperbarui kurikulum

Edit JSON kelas (`data/class-x.json`, `data/class-xi.json`, atau `data/class-xii.json`) mengikuti dokumen PROSEM. Pertahankan nama semester dan BAB, TP bersumber dari PROSEM, serta `totalJP` genap. Nilai `estimatedMeetings` dihitung aplikasi, bukan ditulis manual.

## GitHub Pages

1. Buat repository GitHub dan push source code.
2. Buka **Settings → Pages** dan pilih **GitHub Actions** sebagai source deployment.
3. Workflow `.github/workflows/deploy.yml` memasang tool build, membuat `dist/`, lalu menerbitkan folder tersebut.
4. Pada `js/config.js`, ganti `REPOSITORY_URL` dengan alamat repository untuk menampilkan tautannya pada footer dan halaman Tentang.
5. Aplikasi membangun URL aset dari script entry, sehingga mendukung root domain maupun project subpath GitHub Pages.

Untuk menjalankan source lokal, tidak diperlukan Node.js atau dependency. Deployment GitHub Pages memakai Node.js 22 dan esbuild untuk bundling, code splitting, tree shaking, serta minifikasi JavaScript dan CSS. Hindari mengunggah dokumen rahasia atau data pribadi. Pertimbangkan Git LFS atau penyimpanan lain untuk aset besar. Kode situs menggunakan MIT; hak file materi tetap pada pemiliknya kecuali dinyatakan lain.

## Kisi-kisi dan contoh soal STS, SAS, USP

Folder unggah manual tersedia di `materials/kelas-{x|xi|xii}/asesmen/{sts|sas|usp}/`. Setelah menaruh file, tambahkan metadata file ke grup kelas dan jenis asesmen yang sesuai pada `data/assessments.json`. Setiap metadata memakai format yang sama dengan file BAB (`id`, `name`, `path`, `type`, `extension`, `category`, `description`, `previewable`). Halaman STS, SAS, dan USP akan menampilkan file dari katalog tersebut.

## My KKA Profile dan KKA Arcade

Profil opsional dan progress arcade tersimpan hanya pada browser/perangkat lokal; tidak ada akun, backend, leaderboard, atau sinkronisasi antarperangkat. Reset profil tersedia dari dialog profil. Reset progress arcade dengan menghapus `kka_app_arcade_stats_v1` dan `kka_app_arcade_history_v1` dari penyimpanan situs browser.

Arcade tersedia pada `#/arcade`. Daftar game berada di `data/arcade/games.json`; setiap game menunjuk berkas soal JSON. Schema soal: `id`, `classLevel`, `difficulty` (`Easy`, `Medium`, `Hard`), `question`, `options`, `correctAnswer`, `explanation`, dan `hint`. Untuk menambah game, daftarkan metadata game dan berkas pertanyaan dalam format yang sama. Engine menampilkan satu soal pada satu waktu, memberi 100 poin untuk jawaban benar, dan tidak mengeksekusi kode contoh.

Bank soal arcade berisi pertanyaan editorial yang terpisah per game. Setiap sesi mengambil maksimal lima soal secara acak, mengacak urutan dan pilihan, serta menambahkan variasi angka/kasus yang dibuat generator lokal untuk kelima game. Generator memakai template terbatas yang sudah ditinjau; ia tidak menjalankan kode soal. Untuk mengubah atau menambah pertanyaan editorial, edit file JSON pada `data/arcade/`.

Potongan Python pada pertanyaan dirender sebagai blok kode ter-escape dengan syntax highlighting dan font JetBrains Mono (fallback Ubuntu Mono/Cascadia Code). Contoh Python mengikuti indentasi empat spasi; tantangan Bug Hunter menguji pengenalan hierarki blok tanpa menampilkan child yang sejajar dengan parent. Opsi jawaban hanya memakai format kode jika soal menetapkan `codeOptions` sebagai daftar string yang sama persis dengan opsi tersebut.

Preview gambar mendukung AVIF dan WebP. Metadata gambar boleh menyediakan `responsiveImages` berisi daftar `{ "path": "materials/gambar-640.webp", "width": 640 }` di dalam properti `avif`, `webp`, atau `fallback`, serta `imageSizes` opsional. Elemen gambar memakai `loading="lazy"`, `decoding="async"`, `srcset`, dan `sizes`; media audio/video baru diminta saat pengguna membuka preview dan menekan play.

Arcade dimuat lewat dynamic import setelah rutenya dibuka atau pengguna fokus/mengarahkan pointer ke tautan arcade. Metadata dimuat untuk katalog; file soal baru diambil saat game dimulai. Skeleton memakai ukuran hero, toolbar, dan kartu yang stabil untuk mengurangi layout shift. Service worker menyimpan shell dan aset statis yang pernah diminta, menggunakan jaringan lebih dulu untuk HTML dan JSON, serta cache offline sebagai fallback. Cache versi akan dibersihkan saat versi service worker dinaikkan.

Workflow Pages memaketkan `dist/` hasil build. Hosting GitHub Pages yang dipakai workflow ini mengelola kompresi transport; repository tidak dapat menyetel header HTTP atau memilih Brotli sendiri. Artefak upload Pages yang dikompresi adalah format paket deployment, bukan pengganti kompresi HTTP.

## Tipografi dan aksesibilitas

Skala teks memakai ukuran relatif agar ikut membesar saat pengguna memperbesar halaman. Teks isi ditargetkan 15–16 px dan label sekunder minimal 12 px; warna teks, status, aksen profil, dan fokus dipasangkan untuk menjaga kontras. Teks panjang dibiarkan membungkus alih-alih dipotong. Aturan ini mengikuti prinsip WCAG 2.2 AA untuk kontras teks, pembesaran teks, reflow, dan jarak teks. Pengguna dapat memakai zoom browser hingga 200% atau lebih sesuai kebutuhan.

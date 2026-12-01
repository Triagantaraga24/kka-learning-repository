# KKA Learning Repository

Repositori digital publik untuk materi Koding dan Kecerdasan Artifisial SMA kelas X, XI, dan XII, Tahun Pelajaran 2026/2027. Aplikasi menggunakan HTML, CSS, JavaScript ES Modules, dan JSON tanpa backend atau proses build.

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
2. Buka **Settings → Pages**, pilih deployment dari branch utama dan folder root.
3. Pada `js/config.js`, ganti `REPOSITORY_URL` dengan alamat repository untuk menampilkan tautannya pada footer dan halaman Tentang.
4. Aplikasi membangun URL aset dari lokasi `js/config.js`, sehingga mendukung root domain maupun project subpath GitHub Pages.

Tidak diperlukan Node.js, framework, dependency install, atau build step. Hindari mengunggah dokumen rahasia atau data pribadi. Pertimbangkan Git LFS atau penyimpanan lain untuk aset besar. Kode situs menggunakan MIT; hak file materi tetap pada pemiliknya kecuali dinyatakan lain.

## Kisi-kisi dan contoh soal STS, SAS, USP

Folder unggah manual tersedia di `materials/kelas-{x|xi|xii}/asesmen/{sts|sas|usp}/`. Setelah menaruh file, tambahkan metadata file ke grup kelas dan jenis asesmen yang sesuai pada `data/assessments.json`. Setiap metadata memakai format yang sama dengan file BAB (`id`, `name`, `path`, `type`, `extension`, `category`, `description`, `previewable`). Halaman STS, SAS, dan USP akan menampilkan file dari katalog tersebut.

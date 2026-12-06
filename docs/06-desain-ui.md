# 06. Desain UI

## Wajib: skill impeccable

Semua pekerjaan UI (layout, tipografi, warna, komponen, animasi, tampilan 3D, poles, kritik) dikerjakan dengan skill **impeccable**:

1. Sebelum menulis kode UI apa pun, muat skill impeccable dan berikan dokumen ini sebagai brief desain. Gunakan alurnya untuk menentukan arah visual final (shape), lalu bangun.
2. Simpan hasil keputusan desain impeccable (token final, aturan komponen) ke `DESIGN.md` di root proyek, dan pastikan `ui/styles/tokens.css` sama dengan isinya.
3. Setelah setiap fase UI, jalankan pass kritik/audit impeccable (hierarki, keterbacaan, kontras, konsistensi, state kosong dan error, keyboard), perbaiki temuannya, baru laporkan ke user.
4. Fase poles akhir juga lewat impeccable (polish, harden).
5. Jika skill impeccable tidak tersedia di sesi Claude Code, berhenti dan beri tahu user. Jangan mendesain tanpa skill itu.

Arah visual di bawah ini adalah titik awal dan batasan dari user. impeccable boleh menyempurnakan detailnya (skala tipe, jarak, nuansa warna, komponen), tetapi tidak boleh mengubah karakter utamanya (terang, "buku catatan lapangan gambut") dan tidak boleh mendekati gaya gambar referensi. Semua nilai desain tetap disimpan hanya di `tokens.css` (lihat `09-arsitektur-kode.md`).

## Arah visual: "Buku catatan lapangan gambut"

UI SILVAPYRO harus terasa seperti alat kerja peneliti lapangan yang rapi: kertas hangat, tanah gambut, lumut, dan bara. Terang, tenang, mudah dibaca di video. **Bukan** dashboard gelap navy-oranye seperti gambar referensi.

### Token warna (`styles/tokens.css`)

Palet earth tone dari referensi user (Blanket, Autumn Fern, Oak, Khaki Moss, Mushroom, Kimber), direvisi 5 Desember 2026. Nilai final dan aturan kontras ada di `DESIGN.md`.

| Token | Hex | Pakai untuk |
|---|---|---|
| `--paper` | `#F8F1E7` | latar halaman, isi laci tab |
| `--paper-2` | `#ECE3D4` | panel samping |
| `--ink` | `#2D2D23` | teks utama (Kimber) |
| `--ink-2` | `#5E5A4A` | teks sekunder |
| `--line` | `#D4C7B4` | garis, border (Mushroom) |
| `--header-band` | `#854628` | pita header (Autumn Fern) |
| `--khaki` | `#7C7458` | pita tab bawah saja (Khaki Moss) |
| `--accent` | `#854628` | aksen utama: item terpilih, fokus (Autumn Fern) |
| `--peat` | `#5A3A26` | gambut basah di 3D |
| `--peat-dry` | `#B48954` | gambut kering di 3D (Oak) |
| `--aman` | `#556338` | status Aman |
| `--siaga` | `#D99A2B` | status Siaga |
| `--darurat` | `#C8402A` | status Darurat, bara |
| `--water` | `#3F7389` | muka air tanah, kadar air, LoRa |
| `--ember-glow` | `#FF8A3D` | pendar bara di 3D |

- Latar 3D: gradasi pucat hangat (`#ECE6DA` ke `#F8F1E7`), kabut tipis di kejauhan. Tanah cutaway pakai `--peat` dan `--peat-dry`.
- Warna status selalu disertai teks dan ikon (jangan hanya warna).

### Tipografi

- Satu keluarga huruf (keputusan impeccable, disetujui user): **Atkinson Hyperlegible Next** untuk semua teks UI, **Atkinson Hyperlegible Mono** untuk angka sensor, kode, dan label specimen. Dipilih karena tetap terbaca setelah video dikompres.
- Ukuran dasar 15 px; mode presentasi 18 px. Angka live 22 sampai 28 px.
- Sertakan font lokal (folder `public/fonts`) supaya tetap jalan offline.

### Gaya elemen

- Sudut membulat 10 px, border 1 px `--line`, bayangan sangat halus.
- Ikon garis sederhana (bisa SVG buatan sendiri atau Lucide). Ikon sensor bergaya sketsa teknik.
- Sentuhan "buku catatan": tanpa pola grid di latar (dihapus atas permintaan user), label kecil huruf kapital renggang (seperti label specimen), tanggal dan jam simulasi bergaya cap stempel.
- Animasi halus dan cepat (150 sampai 250 ms), kecuali tween kamera (1 detik).

## Layout (1920 x 1080)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Header: logo teks SILVAPYRO | Simulasi ⓘ                           · jam sim │
├──────────────┬─────────────────────────────────────────────┬─────────────────┤
│ KOMPONEN     │ [catatan skenario: nama, deskripsi, momen]  │ SKENARIO        │
│ (grup)       │ [kartu detail komponen di bawah catatan     │ [1]..[6]        │
│ Sensing      │  saat dipilih]                              │ play/pause/kec. │
│  · DS18B20.. │            TAMPILAN 3D NODE                 │ timeline momen  │
│ Pemrosesan   │      + penampang tanah + label kedalaman    ├─────────────────┤
│ Komunikasi   │                                             │ STATUS NODE     │
│ Daya         │                                             │ gauge FHI       │
│ Struktur     │          slider "Buka enklosur" · Lihat utuh│ rincian FHI     │
├──────────────┴─────────────────────────────────────────────┤ hasil AI        │
│ Tab bawah: [Grafik sensor] [Alur node] [Jaringan LoRa]     │ AI vs threshold │
│ [Daya] [Rumus]  (sekitar 260 px, bisa diciutkan)           │                 │
└────────────────────────────────────────────────────────────┴─────────────────┘
```

- Panel kiri 260 px, kanan 360 px, sisanya 3D. Kolom kanan berjalan sampai bawah jendela supaya skenario, FHI, hasil AI, dan AI vs threshold muat di 1080 px tanpa scroll; tab bawah ada di bawah kolom kiri dan tengah.
- Deskripsi skenario dan keterangan momen kunci tampil sebagai catatan di kiri atas panggung 3D, dekat gambar yang dijelaskannya.
- Tab bawah:
  - **Grafik sensor**: 4 grafik kecil berdampingan (Suhu tanah T10 vs T30 + termokopel, CO, θ, FHI dengan garis 0,3 dan 0,6). Sumbu x waktu simulasi sejak awal skenario, minimal 6 jam lalu melebar mengikuti waktu berjalan sampai seluruh durasi skenario. Garis T10 dan T30 beda warna dan beda tebal, masing-masing diberi label di ujung garis, supaya terbaca walau buta warna (tanpa garis putus-putus, sesuai aturan visual proyek). Garis ambang dan batas zona FHI berupa garis tipis solid.
  - **Alur node**: diagram state machine horizontal (kotak-kotak tersambung panah), langkah aktif menyala, counter siklus, indikator MOSFET ON/OFF, baseline beku.
  - **Jaringan LoRa**: peta mini ilustratif (saluran drainase sebagai garis biru berkelok, 5 node, gateway kantor desa), paket bergerak, feed notifikasi di kanan.
  - **Daya**: arus rata-rata per status, sisa baterai, estimasi hari, indikator panel surya.
  - **Rumus**: rumus (1) sampai (5) dengan nilai substitusi live dan daftar nilai asumsi.

## Label wajib (tidak boleh dihapus)

- Di header, keterangan yang selalu terlihat tepat di samping logo: **"Simulasi"** (teks dengan ikon info, bukan badge oval). Hover/fokus/klik: "Simulator ini memakai data sintetis. Semua angka dibangkitkan dari model fisika sederhana untuk menunjukkan cara kerja SILVAPYRO, bukan hasil uji lapangan atau uji kotak gambut."
- Di panel kinerja model: "Diukur pada data sintetis simulator".
- Di panel rumus: "Bobot dan ambang adalah nilai awal, akan dikalibrasi dari data kotak uji."

## Interaksi klik komponen

1. User klik "DS18B20 (kedalaman 30 cm)" di panel kiri atau klik probe di 3D.
2. Item di panel kiri aktif (latar `--accent-tint`, teks `--accent`).
3. Kamera tween ke probe 30 cm dari depan cutaway, komponen lain meredup, probe diberi outline `--accent` dan label melayang "DS18B20 · 30 cm".
4. Kartu detail muncul (fade + slide 8 px) berisi data JSON dan nilai live.
5. Esc atau tombol "Lihat utuh" mengembalikan kamera.

## Status visual di 3D

- Aman: LED node hijau redup berkedip pelan sekali per siklus kirim.
- Siaga: LED kuning, ikon kecil "baseline beku" di atas enklosur.
- Darurat: LED merah berkedip, cincin gelombang (ripple) di sekitar antena tiap paket terkirim, bara di tanah berpendar lebih terang.
- Paket LoRa terkirim: gelombang tipis keluar dari antena (warna `--water`).

## Mode presentasi (tombol `P`)

- Sembunyikan panel kiri (bisa dimunculkan lagi dengan `C`), perbesar font, tab bawah tetap menampilkan grafik.
- Karena huruf lebih besar, kolom kanan menyembunyikan tombol pilihan skenario (ganti dengan tombol 1 sampai 6, catatan panggung menyebut skenario aktif) dan tabel kinerja model.
- Label "Simulasi" di header tetap ada.
- Cocok direkam pada 1920 x 1080.

## Aksesibilitas dan keterbacaan

- Kontras teks minimal 4,5:1 di atas `--paper`.
- Angka live tidak boleh "berkedip" terlalu cepat: perbarui tampilan maksimal 10 kali per detik.
- Semua tombol bisa diakses keyboard, fokus terlihat.

## Yang dilarang

- Meniru tata letak, nama menu, atau warna dari `reference/inspirasi-fungsi-saja.jpg`.
- Logo atau nama merek pihak lain (termasuk logo Telegram, logo Dryad).
- Em dash di teks UI.
- Gambar foto dari internet. Semua visual dibuat procedural atau SVG sendiri.

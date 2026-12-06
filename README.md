# SILVAPYRO: Simulator Interaktif

Simulator berbasis browser untuk SILVAPYRO, node sensor IoT murah pendeteksi bara gambut bawah permukaan. Node mengukur suhu tanah di 10 cm dan 30 cm, kelembapan gambut, CO, serta suhu dan kelembapan udara. Datanya diolah Random Forest (TinyML) di ESP32, lalu dikirim lewat LoRa ke gateway.

**Buka simulator:** https://bahim05.github.io/SILVAPYRO/

> Semua angka di simulator ini adalah data sintetis, bukan hasil uji lapangan. Akurasi model bukan akurasi dunia nyata.

## Kelompok 18, Kelas D, Informatika Universitas Diponegoro

1. Axel Anggian Hamonangan Purba (24060124140127)
2. Ibrahim Naufaltsaqif Handoko (24060125120042)
3. Rifki Amirul Majid (24060125140157)

Mata kuliah Internet of Things.

## Cara pakai

- Saat dibuka, simulator tampil ringkas: model 3D, skenario, dan status node. Klik **Tampilan lengkap** di kanan atas untuk melihat daftar komponen, analisis AI, perbandingan dengan threshold, dan grafik.
- Klik komponen di model 3D untuk melihat penjelasannya.
- Pilih skenario di kanan, lalu klik penanda momen di garis waktu untuk melompat ke kejadian penting.

| Tombol     | Fungsi          |
| ---------- | --------------- |
| Spasi      | jalan / jeda    |
| 1 sampai 6 | pilih skenario  |
| ↑ ↓        | pindah komponen |
| P          | mode presentasi |
| T          | tur otomatis    |

## Menjalankan di komputer sendiri

Butuh Node.js 18 ke atas.

```powershell
npm install
```

```powershell
npm run dev
```

Model Random Forest dilatih ulang dengan `python tools/train_rf.py` (butuh Python 3, scikit-learn, pandas, numpy).

Dibangun dengan Vite, JavaScript, dan Three.js.

# 05. AI: Random Forest di Simulator

## Prinsip

- Di laporan, Random Forest dilatih dari data kotak uji bara terkendali, lalu diubah ke kode C (emlearn atau micromlgen) dan dijalankan di ESP32. Data kotak uji belum ada.
- Di simulator, kita meniru alur itu dengan **data sintetis**: dataset dibangkitkan dari model fisika yang sama dengan simulator, model dilatih dengan scikit-learn, lalu pohon-pohonnya diekspor ke JSON dan dievaluasi di browser. Jadi yang berjalan di simulator adalah Random Forest sungguhan, tetapi datanya buatan.
- Ini harus tertulis jelas di UI dan di file metrik.

## Fitur input (sama dengan laporan, urutan tetap)

1. `dT10`: ΔT10 (°C)
2. `dT30`: ΔT30 (°C)
3. `rateT10`: laju perubahan T10 (°C/menit)
4. `rateT30`: laju perubahan T30 (°C/menit)
5. `T30minusT10`: selisih T30 − T10 (°C)
6. `CO`: konsentrasi CO (ppm)
7. `rateCO`: laju kenaikan CO (ppm/menit)
8. `theta`: kadar air gambut (m³/m³)
9. `VPD`: kPa
10. `PDI`: 0 sampai 1

(Laporan menyebut "laju perubahan suhu tanah per menit"; di sini dipecah jadi dua fitur per kedalaman. Semua laju dihitung terhadap bacaan sekitar 15 menit sebelumnya, **ASUMSI** yang sama di simulator dan generator, lihat `04` bagian 8.)

## Output

- 4 kelas: `aman`, `kering_rawan`, `gangguan_non_bara`, `bara`.
- Peluang tiap kelas = rata-rata peluang daun dari semua pohon. `P_bara` = peluang kelas `bara`, dipakai di rumus FHI.

## `tools/generate_dataset.py`

- Implementasikan ulang physics dari `04-model-simulasi.md` (konstanta sama persis, baca `data/scenarios.json`). Kembaran Python untuk physics dan logika node ada di `tools/sim_physics.py`, konstanta di `tools/config.py`.
- Buat banyak "sesi" (misalnya 400). Setiap sesi = satu skenario dengan parameter diacak di sekitar nilai JSON (misalnya ±20% amplitudo, posisi awal bara, kecepatan bara 1 sampai 5 cm/jam, waktu dan tinggi pulsa CO, kadar air awal), seed berbeda.
- Sampling seperti node: interval 3 menit (lebih rapat dari node aman supaya data cukup), lengkap dengan noise, EMA, dan baseline 24 jam dengan aturan pembekuan yang sama dengan simulator (`04` bagian 7, rumus 3): beku jika status Siaga atau Darurat atau `ΔT_maks ≥ 1,5 °C`, dengan status dihitung memakai `P_bara = 0`.
- **Aturan label** (ground truth sintetis, ditentukan dari kondisi fisik, bukan dari fitur):
  - `bara`: bara aktif dan `T_ember(0,30) ≥ 1,0 °C`.
  - `gangguan_non_bara`: pulsa CO non-bara sedang aktif (amplitudo saat itu ≥ 5 ppm) dan tidak ada bara.
  - `kering_rawan`: `θ < 0,40` dan tidak ada bara atau gangguan.
  - `aman`: selain itu.
- Simpan `data/dataset.csv` dengan kolom `session_id, scenario, t, <10 fitur>, label, ember_start, threshold_alarm`. Dua kolom terakhir hanya untuk evaluasi (waktu deteksi dan pembanding threshold), tidak dipakai sebagai fitur. File ini tidak di-commit karena bisa dibangkitkan ulang dengan seed tetap.

## `tools/train_rf.py`

- `RandomForestClassifier(n_estimators=25, max_depth=6, min_samples_leaf=5, class_weight="balanced", random_state=42)`. Pohon kecil supaya realistis untuk ESP32 dan ringan di browser.
- **Split per sesi**, bukan acak per sampel: `GroupShuffleSplit` dengan `groups=session_id` (laporan menekankan ini untuk mencegah data leakage). 80% train, 20% test.
- Metrik di test set (simpan ke `data/rf_metrics.json`):
  - recall kelas bara, precision bara
  - tingkat alarm palsu (sampel non-bara yang diprediksi bara)
  - confusion matrix 4 kelas
  - waktu deteksi rata-rata sejak bara mulai (menit) per sesi bara
  - metrik yang sama untuk aturan threshold di `04` bagian 10 (perlakukan "alarm threshold" sebagai prediksi bara)
  - feature importance
  - field `"data": "sintetis, dibangkitkan dari model fisika simulator"` dan `"bukan_hasil_uji_lapangan": true`
- Ekspor `data/rf_model.json`:

```json
{
  "features": ["dT10", "dT30", "rateT10", "rateT30", "T30minusT10", "CO", "rateCO", "theta", "VPD", "PDI"],
  "classes": ["aman", "kering_rawan", "gangguan_non_bara", "bara"],
  "trees": [
    { "feature": [..], "threshold": [..], "left": [..], "right": [..], "value": [[p0,p1,p2,p3], ..] }
  ]
}
```

  `feature[i] = -2` menandai daun (ikuti konvensi `tree_.feature` scikit-learn). `value` dinormalisasi jadi peluang per daun.
- Cetak ringkasan metrik ke terminal.
- Jika Python atau scikit-learn tidak tersedia di laptop user, beri tahu user cara install (`pip install scikit-learn pandas numpy`). Jangan diam-diam mengganti RF dengan aturan if-else buatan tangan. Kalau benar-benar terpaksa, buat fallback yang jelas berlabel "model sementara (aturan), bukan Random Forest" dan beri tahu user.

## `src/core/node/rf.js`

- Muat `rf_model.json`, fungsi `predict(featuresObj) → { probs: {aman, kering_rawan, gangguan_non_bara, bara}, cls }`.
- Traversal iteratif per pohon, rata-rata peluang.
- Unit test kecil: hasil prediksi untuk 3 contoh fitur sama dengan prediksi scikit-learn (simpan contoh dan jawaban sklearn di `data/rf_testcases.json` saat training).

## Tampilan AI di UI

- Kartu "Hasil AI": kelas prediksi besar, bar peluang 4 kelas, P_bara.
- (P1) "Kenapa?": tampilkan 3 fitur terpenting global dari feature importance, plus nilai fitur itu saat ini. Jangan mengklaim ini penjelasan per prediksi kalau bukan.
- Panel "Kinerja model (data sintetis)": recall bara, alarm palsu, waktu deteksi, dibandingkan dengan threshold. Kecil saja, jangan jadi fokus utama.
- Panel AI vs threshold live (F-08).

# 09. Arsitektur Kode dan Aturan Revisi

Tujuan: setiap revisi cukup menyentuh bagian yang relevan. Mengubah tampilan tidak boleh menyentuh simulasi, mengubah rumus tidak boleh menyentuh UI, mengubah data komponen tidak boleh menyentuh kode. Tidak ada "rewrite dari nol".

## Lapisan (layer) dan arah ketergantungan

```
data/ (JSON)      config (angka & asumsi)
      │                 │
      ▼                 ▼
   core/  ──────────────────────  logika murni: rumus, physics, node, RF, jaringan, daya
      │   (tidak tahu DOM, Three.js, CSS)
      ▼
   store/ ─────────────────────── state tunggal + action + event (pub/sub)
      │
      ├──────────────┐
      ▼              ▼
   scene/          ui/            tampilan: 3D dan panel HTML
 (Three.js)      (DOM, CSS)       hanya MEMBACA state dan MENGIRIM action
      │              │
      └──────┬───────┘
             ▼
          app/ (main.js: merakit semuanya, satu-satunya tempat "lem")
```

Aturan arah: lapisan atas boleh mengimpor lapisan di bawahnya, **tidak pernah sebaliknya**.

- `core/` tidak boleh mengimpor apa pun dari `store/`, `scene/`, `ui/`, atau `three`. Tidak boleh menyentuh `document` atau `window`. Semua fungsi menerima input dan mengembalikan output (atau objek state baru). Bisa dites di Node tanpa browser.
- `scene/` dan `ui/` tidak boleh saling mengimpor. Mereka berkomunikasi hanya lewat `store/` (misalnya `selectComponent(id)` dari panel kiri, lalu `scene/` bereaksi pada perubahan `state.selectedComponentId`).
- `ui/` dan `scene/` tidak boleh menghitung rumus sendiri. Semua angka turunan (VPD, PDI, FHI, status) diambil dari state yang sudah dihitung `core/`.
- Teks tampilan yang panjang (deskripsi komponen, skenario) hanya ada di `data/*.json`. Label UI pendek ada di `src/ui/strings.js` (satu tempat untuk semua teks UI Bahasa Indonesia).
- Semua angka konstanta dan asumsi hanya ada di `src/core/config.js` (dan disalin sama persis ke `tools/` untuk Python). Tidak ada "angka ajaib" di file lain.
- Semua warna, ukuran, jarak, font hanya ada di `src/ui/styles/tokens.css`. Material 3D mengambil warna dari `src/scene/palette.js` yang membaca nilai token yang sama (satu sumber).

## Struktur folder final (menggantikan versi di CLAUDE.md jika berbeda)

```
src/
  app/
    main.js              merakit core + store + scene + ui, loop animasi
    loop.js              requestAnimationFrame, menjalankan tick simulasi
  core/                  LOGIKA MURNI
    config.js            semua konstanta & asumsi (bertanda ASUMSI)
    formulas.js          es, VPD, ΔT, PDI, FHI, arus rata-rata
    rng.js               PRNG ber-seed
    clock.js             waktu simulasi
    physics/
      air.js             suhu & RH udara
      soilTemp.js        gelombang harian + bara
      moisture.js        kadar air θ
      gas.js             CO (bara + gangguan)
      sensors.js         noise, resolusi, saturasi, respons sensor
      index.js           sampleWorld(t, scenario) → nilai fisik
    node/
      ema.js
      baseline.js        baseline 24 jam + pembekuan
      features.js        menyusun 10 fitur RF
      rf.js              evaluasi rf_model.json
      threshold.js       aturan pembanding
      status.js          FHI → status + hysteresis + interval tidur
      stateMachine.js    siklus SLEEP → … → SEND
    network/
      lora.js            paket, jangkauan, relay 2 hop, slot sinkron
      gateway.js         feed notifikasi
    power.js             baterai & panel surya
    simulation.js        orkestrator: step(simState, dtSim) → simState baru
  store/
    store.js             createStore, getState, dispatch, subscribe(selector, cb)
    actions.js           semua action (selectComponent, setScenario, play, pause, setSpeed, …)
    selectors.js         turunan siap tampil untuk scene/ (nilai live, kamera, efek)
    liveSelectors.js     turunan siap tampil untuk panel UI (FHI, AI, AI vs threshold, grafik, rumus), di-memo per siklus node
  scene/                 3D (Three.js)
    scene.js             pintu masuk: merakit node, tanah, efek; frame() per animasi
    palette.js
    labels.css           gaya label HTML di atas 3D (hanya var() dari tokens.css)
    setup.js             renderer, kamera, cahaya, kontrol
    parts/               satu file per kelompok mesh
      pole.js  enclosure.js  solarPanel.js  antenna.js  radiationShield.js
      coInlet.js  stake.js  soilMoisture.js  deco.js (rumput, kabel)
    soil/
      geometry.js (bentuk blok dan lubang profil)  cutaway.js  heatmap.js
      waterTable.js  ember.js  depthRuler.js
    focus/
      cameraPresets.js   preset kamera per meshId (data, mudah disetel)
      cameraFocus.js     tween + highlight + dim
      picking.js         hover dan klik pada mesh
    effects/
      led.js  loraWave.js  smoke.js  statusMarkers.js
    bindings.js          menghubungkan state → perubahan visual 3D (satu-satunya file scene yang subscribe store)
  ui/
    strings.js           semua teks UI pendek (Bahasa Indonesia)
    styles/
      tokens.css  base.css  layout.css  controls.css (tombol, segmen, slider, bar, flag)
      components/        satu CSS per komponen UI, plus panel.css (kerangka panel bersama)
    components/          satu folder/file per panel, masing-masing render(state) + attach(dispatch)
      header/  componentList/  inspector/  stageTools/  scenarioPanel/ (+ scenarioNote.js, catatan di panggung)  fhiGauge/
      aiCard/  aiVsThreshold/  bottomTabs/  charts/  nodeFlow/
      networkMap/ (+ packetCard.js, feed.js)  powerPanel/  formulaPanel/
      presentationMode/ (+ tour.js, tur otomatis)  aboutOverlay/ (teks di data/about.json)
    widgets/             elemen kecil reusable: format (angka id-ID), throttle, icons, cyclePhase (animasi fase siklus), bar, lineChart (Canvas 2D), pinDiagram (header ESP32 dari components.json)
    bindings.js          mount semua komponen UI, hubungkan ke store
tools/
  generate_dataset.py  train_rf.py  config.py (salinan konstanta)  sim_physics.py (kembaran physics + node)
tests/
  core/                tes untuk formulas, physics, node, rf, status
```

## Kontrak antar-lapisan

- `core/simulation.js` mengekspor `createSimState(scenario, seed)` dan `step(simState, dtSim)`. Ini satu-satunya pintu masuk simulasi.
- `store` memegang `{ sim, ui }`:
  - `sim`: hasil `core` (waktu, nilai sensor, fitur, prediksi, FHI, status, paket, baterai).
  - `ui`: pilihan user (komponen terpilih, tab aktif, mode presentasi, slider enklosur, kecepatan).
- Komponen UI: `export function mount(rootEl, { store, dispatch })` yang subscribe ke selector yang dibutuhkan saja dan hanya memperbarui DOM miliknya.
- Bagian 3D: `export function create(sceneCtx)` mengembalikan `{ object3D, update(view) }`. `scene/bindings.js` yang memanggil `update` dengan data dari selector.

## Peta revisi (kalau mau ubah X, edit Y saja)

| Mau mengubah | Edit hanya |
|---|---|
| Warna, font, jarak, radius | `ui/styles/tokens.css` (dan otomatis `scene/palette.js`) |
| Tata letak panel | `ui/styles/layout.css`, `ui/bindings.js` |
| Tampilan satu panel | `ui/components/<panel>/` |
| Teks label UI | `ui/strings.js` |
| Deskripsi, spesifikasi, harga komponen | `data/components.json` |
| Isi atau parameter skenario | `data/scenarios.json` |
| Bobot FHI, ambang, asumsi | `core/config.js` (+ `tools/config.py`, lalu latih ulang RF) |
| Rumus | `core/formulas.js` + tesnya |
| Perilaku bara atau CO | `core/physics/soilTemp.js` atau `gas.js` (+ `tools/` setara) |
| Bentuk satu bagian 3D | `scene/parts/<bagian>.js` |
| Sudut kamera saat zoom | `scene/focus/cameraPresets.js` |
| Aturan status / interval tidur | `core/node/status.js` |
| Model RF | jalankan `tools/train_rf.py`, tidak ada kode yang berubah |

Tulis tabel ini juga di `README.md` proyek akhir.

## Aturan kerja saat revisi

1. **Edit, jangan tulis ulang.** Perbaiki file yang relevan dengan perubahan sekecil mungkin. Dilarang menulis ulang file besar atau seluruh modul kecuali user memintanya secara eksplisit.
2. Sebelum mengedit, sebutkan file mana yang akan diubah dan alasannya (satu sampai tiga baris). Kalau perubahan terpaksa menyentuh lebih dari satu lapisan, jelaskan kenapa.
3. Jangan memindahkan, mengganti nama, atau merombak struktur folder tanpa izin user.
4. Ukuran file: usahakan di bawah sekitar 250 baris. Kalau mendekati 400 baris, pecah menurut tanggung jawab, bukan sekadar dipotong.
5. Satu file, satu tanggung jawab. Nama file menjelaskan isinya.
6. Setelah revisi di `core/`, jalankan `npm test`. Setelah revisi tampilan, cek visual di browser.
7. Jangan menduplikasi logika. Kalau dua tempat butuh hal yang sama, pindahkan ke `core/` (logika) atau `ui/widgets/` (tampilan).
8. Lint dan format: pasang ESLint + Prettier sejak Fase 0. Tambahkan aturan ESLint `no-restricted-imports` untuk menegakkan arah lapisan (misalnya `src/core/**` dilarang mengimpor `three`, `src/store`, `src/scene`, `src/ui`; `src/ui/**` dilarang mengimpor `src/scene/**` dan sebaliknya).
9. Commit git per fase dan per revisi dengan pesan singkat. Jangan menambahkan baris atribusi Claude atau Co-Authored-By di pesan commit.

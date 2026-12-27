# Dashboard Visualisasi Konsumsi Energi Listrik Regional PJM

Dashboard interaktif berbasis web untuk menganalisis konsumsi energi listrik per jam pada jaringan **PJM Interconnection** (wilayah **PJME**, **AEP**, dan **DOM**), dibangun menggunakan HTML, CSS, JavaScript, dan library **Chart.js**.

---

## 1. Judul dan Tujuan Dashboard

- **Judul Dashboard:** Dashboard Konsumsi Energi Listrik Regional PJM (`PJME`, `AEP`, dan `DOM`)
- **Tujuan Dashboard:**
  1. Menyajikan perbandingan rata-rata beban serta beban puncak konsumsi listrik antar wilayah utilitas secara jelas dan informatif.
  2. Memantau tren perubahan konsumsi energi listrik dari tahun ke tahun maupun pola musiman dan harian.
  3. Menggambarkan proporsi kontribusi energi masing-masing wilayah utilitas serta komposisi konsumsi berdasarkan periode waktu harian.
  4. Menyediakan antarmuka dashboard yang responsif agar mudah diakses baik melalui browser desktop maupun smartphone.

---

## 2. Sumber dan Deskripsi Singkat Dataset

- **Sumber Dataset:** [Kaggle — Hourly Energy Consumption (PJM Interconnection LLC / Rob Mulla)](https://www.kaggle.com/datasets/robikscube/hourly-energy-consumption)
- **File Sumber yang Digunakan:**
  - `PJME_hourly.csv` — PJM East Region (145.366 rekaman, `2002-01-01` s.d. `2018-08-03`)
  - `AEP_hourly.csv` — American Electric Power (121.273 rekaman, `2004-10-01` s.d. `2018-08-03`)
  - `DOM_hourly.csv` — Dominion Virginia Power (116.189 rekaman, `2005-05-01` s.d. `2018-08-03`)
- **Total Rekaman:** **382.828 baris** data konsumsi energi listrik per jam dalam satuan **Megawatt (MW)**.
- **Periode Perbandingan Setara:** Untuk perbandingan yang adil antar ketiga wilayah, tampilan default berfokus pada periode irisan penuh **2006–2017** (12 tahun kalender penuh) serta menyediakan filter tahun individual hingga **2018 (Jan–Agu)**.
- **Pra-pemrosesan Data:** Skrip [`scripts/build_data.py`](./scripts/build_data.py) melakukan agregasi dari ketiga file CSV mentah menjadi ringkasan JSON/JS yang ringan (`data/pjm_energy_summary.json` dan `data/energy-data.js`) agar aplikasi web dapat dimuat secara instan pada desktop maupun perangkat mobile.

---

## 3. Penjelasan Masing-Masing Visualisasi

Dashboard menampilkan **3 jenis visualisasi utama** menggunakan Chart.js (disertai mode tampilan tambahan pada masing-masing kartu serta filter **Periode Analisis** dan **Fokus Wilayah**):

### A. Line Chart — Tren Konsumsi Energi Listrik
- **Tujuan:** Menampilkan tren dan perubahan rata-rata beban listrik (MW) seiring waktu.
- **Mode Tampilan:**
  - **Tren Waktu (Default):** Menampilkan tren rata-rata beban tahunan (`2006–2017`) atau tren bulanan (`Jan–Des`) ketika tahun tertentu dipilih pada filter. Terlihat bahwa **PJME** mendominasi di kisaran 30.651–33.614 MW, **AEP** menunjukkan penurunan bertahap sejak 2007 (16.646 MW ke 14.484 MW pada 2017), sedangkan **DOM** cenderung meningkat hingga 11.710 MW pada 2018.
  - **Profil 24 Jam:** Memperlihatkan kurva beban per jam (`00:00–23:00`) yang menurun pada dini hari dan memuncak pada sore hingga malam hari.
  - **Pola Musiman:** Memperlihatkan rata-rata bulanan (`Jan–Des`) dengan dua puncak musiman pada musim panas (`Jul–Agu`) dan musim dingin (`Jan`).

### B. Bar Chart — Perbandingan Beban Antar Wilayah & Hari
- **Tujuan:** Membandingkan nilai kuantitatif konsumsi listrik antar kategori secara langsung.
- **Mode Tampilan:**
  - **Antar Wilayah (Default):** Membandingkan **Rata-Rata Beban (MW)** dan **Beban Puncak Maksimum (MW)** antara `PJME`, `AEP`, dan `DOM` pada periode terpilih. Pada 2006–2017, beban puncak tertinggi tercatat di `PJME` sebesar **62.009 MW**, diikuti `AEP` (**25.695 MW**) dan `DOM` (**21.651 MW**).
  - **Hari Kerja vs Akhir Pekan:** Membandingkan rata-rata konsumsi listrik dari **Senin hingga Minggu** yang memperlihatkan penurunan beban pada hari Sabtu dan Minggu.

### C. Pie Chart — Proporsi & Komposisi Konsumsi Energi
- **Tujuan:** Menunjukkan proporsi atau komposisi kontribusi energi terhadap total konsumsi keseluruhan.
- **Mode Tampilan:**
  - **Per Wilayah (Default):** Menampilkan pangsa total konsumsi energi dalam **Terawatt-hour (TWh)** dan persentase pada periode 2006–2017: **PJME sebesar 54,8% (3.370,97 TWh)**, **AEP sebesar 26,5% (1.628,91 TWh)**, dan **DOM sebesar 18,7% (1.148,35 TWh)**.
  - **Per Periode Waktu:** Menampilkan komposisi konsumsi energi menurut empat rentang waktu harian (`Dini Hari 00–05`, `Pagi 06–11`, `Siang–Sore 12–17`, dan `Malam 18–23`).

---

## 4. Struktur Proyek

```text
pjm-energy-dashboard/
├── index.html                 # Halaman utama dashboard
├── styles.css                 # Styling responsif (desktop, tablet, smartphone)
├── app.js                     # Logika filter, KPI, dan konfigurasi Chart.js
├── data/
│   ├── energy-data.js         # Data agregasi siap-pakai untuk browser
│   └── pjm_energy_summary.json# Ringkasan data terstruktur (JSON)
├── vendor/
│   └── chart.umd.js           # Library Chart.js v4.4.7 (lokal, tanpa CDN)
├── scripts/
│   └── build_data.py          # Skrip Python agregasi dataset CSV
├── run.py                     # Peluncur lokal singkat (auto-port & buka browser)
├── start.bat                  # Shortcut klik-ganda Windows
├── .gitignore
└── README.md
```

---

## 5. Cara Menjalankan Secara Lokal

Karena dashboard ini menggunakan HTML, CSS, JavaScript statis, Anda dapat membukanya langsung atau menjalankannya melalui server lokal:

```bash
python run.py
```

Atau klik dua kali `start.bat` di Windows Explorer. Perintah ini otomatis mencari port tersedia (mulai `8080`), mencetak link `http://127.0.0.1:<port>`, dan langsung membuka dashboard di browser.

---

## 6. Link Repository & Deployment Aplikasi

- **Repository GitHub:** `<Lengkapi setelah push ke GitHub — mis. https://github.com/Loi160/pjm-energy-dashboard>`
- **Link Deployment Vercel:** `<Lengkapi setelah deploy di Vercel — mis. https://pjm-energy-dashboard.vercel.app>`

---

## 7. Daftar Pengujian Responsivitas

- [x] Desktop (`1280x800` / `1440x900`) — Tata letak grid 4 KPI, Line Chart lebar penuh, Bar Chart & Pie Chart berdampingan.
- [x] Smartphone (`390x844`) — Seluruh kartu KPI, kontrol filter, dan ketiga grafik tersusun vertikal tanpa horizontal overflow.

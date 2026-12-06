# Product Requirements Document (PRD) — JatinangorAman (Paper v5)

## 1. Ringkasan Produk
**JatinangorAman** adalah aplikasi web peta interaktif (*Web-GIS*) yang memvisualisasikan hasil penelitian pada paper **"Pemetaan Literatur dan Perancangan Model Konseptual Decision Support System untuk Smart Living and Safety di Kawasan Jatinangor (v5)"** (Program Studi Teknik Informatika, Universitas Padjadjaran).

Aplikasi ini menyajikan peta interaktif kawasan kos di Jatinangor beserta **3 perspektif evaluasi kategori**:
1. **Daerah Paling Aman Berdasarkan Kategori Keamanan (`C4`)** — `Aman`, `Kurang Aman`, `Tidak Aman`.
2. **Daerah Layak / Tidak Layak Berdasarkan Kategori Kelayakan Hunian (`C1, C2, C3, C5`)** — `Layak`, `Cukup Layak`, `Tidak Layak`.
3. **Overall: Aman dan Layak (`AHP–TOPSIS V_i`)** — Evaluasi gabungan seluruh 5 kriteria dari paper v5.

---

## 2. Model DSS & Dataset Paper v5 (Survei 30 Responden Penghuni Kos)

### A. Kriteria & Bobot AHP (`CR = 0,042 <= 0,10`)
| Kode | Kriteria | Satuan | Tipe | Bobot AHP (`w_j`) |
| :--- | :--- | :--- | :--- | :--- |
| **C1** | Harga sewa tahunan | Rupiah (Rp juta) | Cost | `0,28` (28%) |
| **C2** | Jarak ke gerbang kampus | Kilometer (km) | Cost | `0,22` (22%) |
| **C3** | Fasilitas penunjang (air/WiFi) | Skala Likert (1–5) | Benefit | `0,18` (18%) |
| **C4** | Sistem keamanan (CCTV/portal) | Skala Likert (1–5) | Benefit | `0,22` (22%) |
| **C5** | Tingkat kebisingan lingkungan | Skala Likert (1–5) | Cost | `0,10` (10%) |

### B. Matriks Keputusan & Evaluasi 3 Kategori (Tabel IV & V Paper v5)

| Kode | Kawasan | C1 (Rp jt) | C2 (km) | C3 | C4 (Aman) | C5 (Bising) | 1. Kategori Keamanan | 2. Kategori Kelayakan (`L_i`) | 3. Overall AHP-TOPSIS (`V_i`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- | :--- |
| **A5** | **Hegarmanah** | 11,60 | 1,68 | 3,6 | 3,4 | 2,2 | **Aman** (#3) | **Layak** (#1, `0,7107`) | **#1 Rekomendasi Utama** (`0,6701`) |
| **A6** | **Caringin** | 12,40 | 1,83 | 3,6 | 3,8 | 2,2 | **Aman** (#2) | **Layak** (#3, `0,6436`) | **#2 Aman & Layak** (`0,6529`) |
| **A4** | **Cikuda** | 9,00 | 2,23 | 2,8 | 2,4 | 1,6 | **Tidak Aman** (#5) | **Layak** (#2, `0,6480`) | **#3 Layak (Tidak Aman)** (`0,5691`) |
| **A3** | **Sayang** | 12,60 | 1,90 | 3,4 | 3,4 | 3,6 | **Aman** (#4) | **Cukup Layak** (#4, `0,5502`) | **#4 Dipertimbangkan** (`0,5420`) |
| **A1** | **Ciseke** | 13,60 | 1,39 | 3,6 | 2,4 | 4,4 | **Tidak Aman** (#6) | **Cukup Layak** (#5, `0,5386`) | **#5 Kurang Optimal** (`0,4653`) |
| **A2** | **GKPN** | 20,00 | 1,90 | 4,6 | 4,4 | 1,8 | **Aman** (#1) | **Tidak Layak** (#6, `0,3643`) | **#6 Aman (Biaya Tinggi)** (`0,4441`) |

---

## 3. Fitur Utama
1. **Peta Interaktif Jatinangor (OpenStreetMap):** Poligon 6 kawasan (`A1`–`A6`) dan 4 kampus (`UNPAD`, `ITB`, `IKOPIN`, `IPDN`) pada koordinat jalan asli Jatinangor.
2. **Switcher 3 Mode Peta & Filter:**
   - **Mode 1 — Paling Aman (`C4`):** `GKPN` -> `Caringin` -> `Hegarmanah` -> `Sayang` -> `Cikuda` -> `Ciseke`.
   - **Mode 2 — Layak / Tidak Layak (`L_i`):** Kelayakan huni non-keamanan (`C1, C2, C3, C5`).
   - **Mode 3 — Overall: Aman & Layak (`V_i`):** Hasil akhir AHP–TOPSIS Tabel V Paper v5.
3. **Tabel Komparasi 3 Kolom (`CategoryBoardModal`):** Menampilkan 3 kolom berdampingan (**1. Daerah Paling Aman**, **2. Kelayakan Hunian Layak/Tidak**, **3. Overall Aman & Layak**) yang interaktif saat diklik.
4. **Detail Kawasan (`ZoneDetailDrawer`):** Menampilkan badge ke-3 kategori sekaligus, grid KPI 2×2, bar 5 kriteria berbobot, grafik perbandingan `V_i`, dan ringkasan profil paper v5.

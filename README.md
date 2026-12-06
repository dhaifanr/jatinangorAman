# JatinangorAman

Web peta interaktif (*Web-GIS*) berbasis **Next.js** untuk memvisualisasikan **keamanan dan kelayakan daerah kos/hunian di kawasan Jatinangor** bagi mahasiswa dan warga, berdasarkan paper:

> **"Pemetaan Literatur dan Perancangan Model Konseptual Decision Support System untuk Smart Living and Safety di Kawasan Jatinangor (v5)"**  
> *Program Studi Teknik Informatika, Universitas Padjadjaran*  
> Penulis: Muhammad Andri Firmansyah, Dhaifan Ramadhani Juliawan, Muhammad Haidar Arkan, Muhammad Arkan Bintang Pratama.

---

## Evaluasi 3 Kategori (Paper v5 — Survei 30 Responden Penghuni Kos)

Model mengevaluasi **5 kriteria** (`C1` Harga Sewa [28%], `C2` Jarak Kampus [22%], `C3` Fasilitas [18%], `C4` Sistem Keamanan [22%], `C5` Kebisingan [10%], dengan `CR = 0,042 <= 0,10`) pada **6 kawasan kos** di Jatinangor berdasarkan data survei **30 responden penghuni kos** (5 per kawasan):

| Kawasan | C1 (Rp jt/thn) | C2 (km) | C3 | C4 (Aman) | C5 (Bising) | 1. Kategori Keamanan | 2. Kategori Kelayakan (`L_i`) | 3. Overall: Aman & Layak (`V_i`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- | :--- |
| **A5 — Hegarmanah** | 11,60 | 1,68 | 3,6 | 3,4 | 2,2 | **Aman** (#3) | **Layak** (#1, `0,7107`) | **#1 Rekomendasi Utama** (`0,6701`) |
| **A6 — Caringin** | 12,40 | 1,83 | 3,6 | 3,8 | 2,2 | **Aman** (#2) | **Layak** (#3, `0,6436`) | **#2 Aman & Layak** (`0,6529`) |
| **A4 — Cikuda** | 9,00 | 2,23 | 2,8 | 2,4 | 1,6 | **Tidak Aman** (#5) | **Layak** (#2, `0,6480`) | **#3 Layak (Tidak Aman)** (`0,5691`) |
| **A3 — Sayang** | 12,60 | 1,90 | 3,4 | 3,4 | 3,6 | **Aman** (#4) | **Cukup Layak** (#4, `0,5502`) | **#4 Dipertimbangkan** (`0,5420`) |
| **A1 — Ciseke** | 13,60 | 1,39 | 3,6 | 2,4 | 4,4 | **Tidak Aman** (#6) | **Cukup Layak** (#5, `0,5386`) | **#5 Kurang Optimal** (`0,4653`) |
| **A2 — GKPN** | 20,00 | 1,90 | 4,6 | 4,4 | 1,8 | **Aman** (#1) | **Tidak Layak** (#6, `0,3643`) | **#6 Aman (Biaya Tinggi)** (`0,4441`) |

---

## Fitur Utama
1. **Peta Interaktif 3 Mode:** Beralih antara **1. Paling Aman (`C4`)**, **2. Layak / Tidak Layak (`L_i`)**, dan **3. Overall: Aman & Layak (`V_i`)**.
2. **Matriks Komparasi 3 Kolom:** Tombol **"Tabel 3 Kolom"** menyajikan perbandingan 3 kolom berdampingan secara langsung.
3. **Input Survei Dinamis & Integrasi Supabase:** Tombol **"Input Survei"** memungkinkan pengguna mengirim data responden baru ke Supabase dan menghitung ulang rata-rata matriks X, `L_i`, `V_i`, serta peringkat secara otomatis (*real-time*).
4. **Drawer Detail Kawasan:** Menampilkan status ke-3 kategori, KPI 2×2, bar 5 kriteria berbobot, grafik perbandingan `V_i`, dan ringkasan agregasi responden.

---

## Setup Supabase (Untuk Data Dinamis)
1. Buat proyek baru di [Supabase](https://supabase.com/).
2. Buka **SQL Editor**, lalu jalankan isi file [supabase/schema.sql](supabase/schema.sql) untuk membuat tabel `survey_responses`, kebijakan RLS, dan *seed* 30 responden awal.
3. Salin `.env.example` menjadi `.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL` serta `NEXT_PUBLIC_SUPABASE_ANON_KEY` dari **Project Settings -> API**.
*(Jika `.env.local` belum diisi, aplikasi otomatis berjalan dalam mode fallback lokal membaca `data/responden_simulasi.csv`.)*

---

## Menjalankan Proyek Secara Lokal
```bash
npm install
npm run dev
```
Buka `http://localhost:3000` di browser.

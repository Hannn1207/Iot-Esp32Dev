# 🖥️ Sistem Monitoring Suhu & Kebisingan Ruang Server Berbasis IoT

Aplikasi web monitoring IoT profesional berbasis Next.js 15 App Router untuk memonitoring suhu (°C) dan kebisingan (dB) ruang server secara real-time. Sistem ini menggunakan arsitektur telemetry pipeline terintegrasi: **ESP32 -> MQTT Broker -> MQTT Background Worker -> PostgreSQL DB -> Next.js Real-time Dashboard**.

---

## 🛠️ Tech Stack & Arsitektur
1. **Frontend**: Next.js 15 (TypeScript), Tailwind CSS, Shadcn UI, Recharts, MQTT.js (WebSocket client).
2. **Backend/Ingestion**: Next.js API Routes, Prisma ORM, TSX (Node.js Background Daemon).
3. **Database**: PostgreSQL (Prisma).
4. **IoT/Broker**: MQTT Broker (Eclipse Mosquitto).

```text
[ESP32 Simulator / Device] 
         │ (MQTT TCP / port 1883)
         ▼
[MQTT Broker (Mosquitto)] ◄─── (MQTT WebSocket / port 9001) ───► [Next.js Dashboard UI]
         │ (MQTT TCP / port 1883)
         ▼
[MQTT Background Worker (Node.js/TSX)]
         │ (Prisma Client)
         ▼
[PostgreSQL Database]
```

---

## 📋 Prasyarat Sistem
Pastikan perangkat Anda sudah terinstal:
- **Node.js v18** atau versi terbaru.
- **Docker & Docker Compose** (untuk menjalankan PostgreSQL dan Eclipse Mosquitto dengan mudah).
- **Git** (opsional).

---

## 🚀 Panduan Menjalankan Aplikasi

Ikuti langkah-langkah di bawah ini secara berurutan untuk menjalankan sistem secara lokal:

### 1. Kloning & Persiapan Workspace
Masuk ke direktori project:
```bash
# Pastikan dependensi terinstal
npm install
```

### 2. Jalankan Database & MQTT Broker (Docker Compose)
Sistem telah dilengkapi dengan file `docker-compose.yml` untuk mempermudah setup PostgreSQL dan Mosquitto:
```bash
docker-compose up -d
```
*Perintah ini akan menjalankan:*
- **PostgreSQL** pada port `5432` dengan database `iot_monitoring`.
- **Mosquitto MQTT Broker** pada port `1883` (TCP) dan port `9001` (WebSocket dengan protokol WebSocket yang diizinkan anonim).

### 3. Setup Database (Prisma ORM)
Sinkronisasikan skema database Prisma ke PostgreSQL:
```bash
npm run db:push
```
*Perintah ini akan membuat tabel-tabel database yang diperlukan (`Monitoring` dan `User`) secara otomatis di database.*

### 4. Jalankan Background Service (MQTT Worker)
MQTT Worker bertugas melakukan subscribe ke topik `monitoring/data`, mendengarkan data telemetry dari ESP32, mengevaluasi level alert (`Normal`, `Warning`, `Danger`), lalu menyimpannya ke PostgreSQL.

Jalankan di tab/window terminal baru:
```bash
npm run mqtt-worker
```
*Biarkan terminal ini tetap berjalan di latar belakang.*

### 5. Jalankan Aplikasi Next.js (Dashboard Frontend & API)
Jalankan Next.js development server di tab/window terminal baru:
```bash
npm run dev
```
Buka browser Anda di **[http://localhost:3000](http://localhost:3000)**.

### 6. Jalankan Simulator ESP32
Untuk mensimulasikan pengiriman data sensor dari perangkat keras ESP32 secara real-time tanpa perangkat fisik, jalankan simulator di tab/window terminal baru:
```bash
npm run simulate-esp32
```
*Simulator ini akan mengirimkan data sensor acak yang bergerak dinamis (suhu & kebisingan) setiap 5 detik ke MQTT Broker.*

### 7. Konfigurasi Hardware & Flash ESP32 (Opsional)
Jika Anda ingin menggunakan perangkat keras ESP32 fisik asli:
1. Buka file [esp32.ino](file:///d:/Kuliah/Materi%20Kuliah%20(Semester%206)/5.%20Internet%20of%20Things/UAS/arduino/esp32/esp32.ino) di Arduino IDE.
2. Instal library yang dibutuhkan via Library Manager:
   - `PubSubClient` oleh Nick O'Leary
   - `ArduinoJson` oleh Benoit Blanchon
   - `DHT sensor library` oleh Adafruit
3. Sesuaikan kredensial Wi-Fi (`ssid` dan `password`) serta IP `mqtt_server` (IP host/komputer Anda yang menjalankan Docker) pada baris 7-11.
4. Hubungkan sensor sesuai konfigurasi pin:
   - **DHT11**: Data Pin ke GPIO 4.
   - **KY-037 Sound Sensor**: Pin AO (Analog Output) ke GPIO 34.
5. Unggah/flash program ke modul ESP32 Anda.

---

## 🔑 Kredensial Login default

Saat Anda mengakses halaman Login untuk pertama kali, sistem akan secara otomatis mendeteksi database yang kosong dan melakukan seed untuk Akun Administrator pertama:

- **Email**: `admin@server.local`
- **Password**: `adminpassword123`

> [!NOTE]
> Anda dapat mengubah kredensial default ini, port MQTT, nama topik, maupun koneksi database melalui file konfigurasi `.env`.

---

## 📊 Deskripsi Fitur Aplikasi
- **Real-Time Live Feed**: Dashboard menerima data telemetry secara langsung dari MQTT Broker via WebSocket tanpa perlu melakukan refresh halaman.
- **Visualisasi Chart**: Menggunakan Recharts untuk menampilkan fluktuasi suhu dan kebisingan.
- **Log Riwayat Sensor**: Fitur pencarian, pagination, filter berdasarkan tingkat status (`Normal`, `Warning`, `Danger`), serta kemampuan ekspor log data ke file CSV.
- **System Health Status**: Indikator status koneksi MQTT Broker dan status online/offline ESP32 secara real-time.
- **Export Data**: Ekspor seluruh log monitoring ke file CSV.

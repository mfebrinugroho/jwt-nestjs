# NestJS + JWT Auth Boilerplate

Boilerplate API berbasis NestJS untuk memulai aplikasi dengan autentikasi JWT, refresh token, session, PostgreSQL, dan Prisma ORM 7. Project ini menyediakan fondasi agar fitur autentikasi dan konfigurasi dasarnya tidak perlu dirangkai ulang dari awal.

## Fitur

- NestJS dengan prefix API `/api`.
- Registrasi dan login dengan password yang di-hash menggunakan bcrypt.
- Access token JWT berdurasi 15 menit, dikirim melalui respons login.
- Refresh token JWT berdurasi 7 hari, disimpan sebagai cookie `httpOnly` dan dicatat sebagai hash di tabel session.
- Logout yang mencabut session refresh token dan memasukkan access token ke blacklist cache hingga masa berlakunya habis.
- Guard autentikasi JWT terpasang global. Endpoint harus menyertakan `Authorization: Bearer <accessToken>`, kecuali ditandai `@Public()` atau `@GuestOnly()`.
- Validasi request menggunakan Zod.
- PostgreSQL melalui Prisma ORM 7 dan driver adapter `@prisma/adapter-pg`.
- Contoh modul resource `posts` yang memerlukan autentikasi.

## Prasyarat

- Node.js yang mendukung versi dependency project.
- npm.
- PostgreSQL yang bisa diakses aplikasi.

## Menjalankan project

1. Pasang dependency:

   ```bash
   npm install
   ```

2. Buat file `.env` berdasarkan `.env.example`, kemudian isi konfigurasi. Contoh:

   ```dotenv
   DATABASE_URL="postgresql://postgres:password@localhost:5432/jwt_nestjs?schema=public"
   APP_URL="http://localhost:3000"
   APP_ENV="development"
   PORT=3000
   JWT_ACCESS_SECRET="ganti-dengan-secret-random-yang-panjang"
   JWT_REFRESH_SECRET="gunakan-secret-berbeda-dan-random"
   ```

   `DATABASE_URL` harus menunjuk ke database PostgreSQL yang sudah tersedia. Buat secret JWT yang kuat dan berbeda untuk tiap environment. Jangan commit `.env` atau secret ke repository.

3. Buat/generasikan Prisma Client dan terapkan migration:

   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

4. Jalankan server dalam mode development:

   ```bash
   npm run start:dev
   ```

API berjalan di `http://localhost:3000` dengan global prefix `/api`.

## Endpoint autentikasi

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Guest | Membuat akun baru |
| `POST` | `/api/auth/login` | Guest | Login, menerima access token dan cookie refresh token |
| `POST` | `/api/auth/refresh` | Public | Memperbarui access token dari cookie refresh token |
| `POST` | `/api/auth/logout` | Login | Mencabut session dan access token |
| `GET` | `/api/auth/me` | Login | Mengambil profil user dari access token |

### Registrasi

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Contoh User",
  "email": "user@example.com",
  "password": "password-kuat"
}
```

### Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password-kuat"
}
```

Respons berisi `data.accessToken` dan cookie `refresh_token`. Simpan access token di sisi client sesuai model keamanan aplikasi, lalu kirim sebagai Bearer token untuk endpoint terproteksi. Browser perlu mengizinkan cookie lintas origin jika frontend dan API memakai origin berbeda.

Contoh request terproteksi:

```http
GET /api/auth/me
Authorization: Bearer <accessToken>
```

### Memperbarui access token

Kirim request dengan cookie `refresh_token`. Untuk browser, gunakan `credentials: 'include'` (atau opsi credentials ekuivalen pada HTTP client) agar cookie ikut dikirim:

```http
POST /api/auth/refresh
Cookie: refresh_token=<refreshToken>
```

Jika menggunakan frontend browser dari origin lain, sesuaikan `origin` CORS di `src/main.ts` dengan alamat frontend. `credentials: true` sudah diaktifkan. Pengaturan cookie `secure` aktif ketika `APP_ENV=production`.

### Logout

```http
POST /api/auth/logout
Authorization: Bearer <accessToken>
Cookie: refresh_token=<refreshToken>
```

## Contoh endpoint resource

Modul `posts` menunjukkan pola resource yang berada di balik global guard:

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| `GET` | `/api/posts` | Daftar post |
| `GET` | `/api/posts/:id` | Detail post |
| `POST` | `/api/posts` | Membuat post atas nama user login |
| `PUT` | `/api/posts/:id` | Memperbarui post |
| `DELETE` | `/api/posts/:id` | Menghapus post |

Semua endpoint di atas memerlukan Bearer access token karena `JwtAuthGuard` didaftarkan sebagai `APP_GUARD` pada `AppModule`.

## Cara kerja autentikasi

1. Registrasi memvalidasi input dengan Zod dan menyimpan password yang di-hash menggunakan bcrypt.
2. Login membandingkan password, lalu membuat access token dan refresh token dengan ID unik (`jti`). Refresh token mentah diberikan sebagai cookie HTTP-only; hash token dan metadata expiry disimpan di tabel `sessions`.
3. Guard memverifikasi access token, mengecek blacklist, mengambil user, lalu mengisi `request.user` dan `request.jwtPayload`.
4. Refresh memverifikasi token, hash, session, serta expiry sebelum mengeluarkan access token baru.
5. Logout mencabut session refresh token dan memasukkan `jti` access token ke cache blacklist sampai token kedaluwarsa.

## Struktur penting

```text
src/
├── auth/       # Controller, service, DTO schema, guard, dan decorator auth
├── cache/      # Konfigurasi cache untuk blacklist access token
├── common/     # Token service, decorator CurrentUser, pipe Zod, tipe dan utilitas
├── jwt/        # Provider token access, refresh, dan blacklist
├── post/       # Contoh modul resource terlindungi
├── prisma/     # PrismaService dan PrismaModule
├── session/    # Penyimpanan dan pencabutan session refresh token
└── user/       # Pembuatan user

prisma/
├── schema.prisma
└── migrations/
```

## Membuat ulang boilerplate dari project NestJS baru

Bagian ini menjelaskan urutan menyusun fondasi yang digunakan repository ini.

1. Buat aplikasi NestJS dan pasang dependency yang diperlukan:

   ```bash
   nest new nama-aplikasi
   cd nama-aplikasi
   npm install @nestjs/config @nestjs/jwt @nestjs/passport passport passport-jwt bcrypt cookie-parser zod @nestjs/cache-manager cache-manager
   npm install @prisma/client @prisma/adapter-pg pg
   npm install -D prisma dotenv @types/bcrypt @types/cookie-parser @types/pg
   ```

2. Inisialisasi Prisma 7 dengan PostgreSQL dan output client di source:

   ```bash
   npx prisma init --datasource-provider postgresql --output ../src/generated/prisma
   ```

   Konfigurasikan URL database di `prisma.config.ts` (di repository ini bernama `prisma7.config.ts`) dengan `dotenv/config`, `defineConfig`, dan `process.env.DATABASE_URL`. Tambahkan model `User`, `Session`, dan model domain aplikasi ke `prisma/schema.prisma`.

3. Implementasikan `PrismaService` dengan `PrismaPg` adapter dan daftarkan melalui `PrismaModule`. Jalankan `npx prisma generate` lalu `npx prisma migrate dev` untuk membuat client dan tabel.

4. Pisahkan fitur ke modul: `auth`, `user`, `session`, `jwt`, dan `cache`. Buat skema input Zod, `ZodValidationPipe`, utilitas hash token, dan tipe payload JWT.

5. Buat service access/refresh token dengan secret dari `ConfigService`, waktu kedaluwarsa, `jti`, issuer, serta klaim tipe token. Simpan hash refresh token pada session; jangan menyimpan token mentah di database.

6. Buat `JwtAuthGuard`, metadata decorator `@Public()` dan `@GuestOnly()`, lalu daftarkan guard global melalui provider `APP_GUARD`. Tambahkan decorator `@CurrentUser()` untuk mengakses user yang sudah diverifikasi.

7. Tambahkan cookie parser, prefix API, dan CORS yang mengizinkan credentials di `main.ts`. Implementasikan endpoint register, login, refresh, logout, dan profil.

8. Buat `.env.example` yang hanya berisi nama variable tanpa secret, dokumentasikan endpoint, lalu sesuaikan origin frontend dan kebijakan cookie dengan deployment.

Untuk modul dan nama file konkret, gunakan direktori `src/` repository ini sebagai contoh implementasi.

## Perintah yang tersedia

```bash
npm run start:dev   # Jalankan dengan watch mode
npm run build       # Build aplikasi
npm run start:prod  # Jalankan hasil build
npm run lint        # Lint source dan test
npm test            # Unit test
npm run test:e2e    # End-to-end test
npx prisma studio   # Buka Prisma Studio
```

## Catatan konfigurasi

- Cache blacklist menggunakan cache-manager dalam konfigurasi default aplikasi. Cache memory akan hilang saat proses restart; untuk beberapa instance atau kebutuhan pencabutan token lintas restart, ganti dengan cache bersama seperti Redis.
- Sesuaikan origin CORS di `src/main.ts` untuk alamat frontend yang digunakan.
- `src/user/user.controller.ts` saat ini belum memiliki endpoint, sedangkan autentikasi dan profil disediakan oleh `AuthController`.
- Tinjau kebijakan penyimpanan access token, HTTPS, cookie `SameSite`, CORS, rate limiting, serta validasi input tambahan sebelum memakai boilerplate di production.

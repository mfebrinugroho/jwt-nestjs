# NestJS JWT Auth Boilerplate

Boilerplate REST API menggunakan NestJS, PostgreSQL, Prisma ORM 7, dan JWT. Repository ini menyediakan autentikasi access dan refresh token, pencatatan session, validasi input dengan Zod, serta contoh resource `posts`.

## Fitur

- Prefix API global `/api`.
- Registrasi dan login dengan password yang di-hash menggunakan Argon2id.
- Access token dan refresh token JWT dikelola oleh service terpisah.
- Refresh token dikirim melalui cookie `httpOnly`; hash token dan metadata session disimpan di PostgreSQL.
- Guard JWT dipasang secara global. Route dapat dikecualikan dengan decorator `@Public()` atau dibatasi untuk tamu dengan `@GuestOnly()`.
- Logout mencabut session refresh token dan memasukkan access token ke cache blacklist sampai token kedaluwarsa.
- Validasi payload menggunakan Zod.
- Prisma ORM 7 dengan PostgreSQL melalui `@prisma/adapter-pg`.
- Modul contoh `posts`, endpoint health check, dan pagination.

## Persyaratan

- Node.js dan npm.
- PostgreSQL.
- Variabel lingkungan yang diisi sesuai kebutuhan aplikasi.

## Menjalankan aplikasi

1. Pasang dependency:

   ```bash
   npm install
   ```

2. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi:

   ```dotenv
   PORT=3000
   APP_ENV=development
   APP_URL=http://localhost:3000
   DATABASE_URL="postgresql://postgres:password@localhost:5432/jwt_nestjs?schema=public"
   JWT_ACCESS_SECRET="ganti-dengan-secret-random-yang-kuat"
   JWT_REFRESH_SECRET="gunakan-secret-berbeda-dan-kuat"
   JWT_EXPIRES_IN="15m"
   SESSION_SAME_SITE=lax
   ```

   Pastikan PostgreSQL dan database pada `DATABASE_URL` tersedia. Gunakan secret berbeda untuk access dan refresh token. Jangan commit file `.env`.

3. Generate Prisma Client dan terapkan migration yang ada:

   ```bash
   npx prisma generate --config prisma7.config.ts
   npx prisma migrate deploy --config prisma7.config.ts
   ```

   Untuk membuat migration saat mengubah schema di lingkungan development, gunakan:

   ```bash
   npx prisma migrate dev --config prisma7.config.ts
   ```

4. Jalankan mode development:

   ```bash
   npm run start:dev
   ```

Server secara default berjalan di `http://localhost:3000`. Port dapat diubah melalui `PORT`.

## Endpoint

Semua path di bawah menggunakan prefix `/api`. Guard autentikasi berlaku secara global; route yang memerlukan login memakai header `Authorization: Bearer <accessToken>`.

### Autentikasi

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Guest | Membuat akun |
| `POST` | `/api/auth/login` | Guest | Login; mengembalikan access token dan cookie refresh token |
| `POST` | `/api/auth/refresh` | Public | Mengeluarkan access token baru dari cookie refresh token |
| `POST` | `/api/auth/logout` | Login | Mencabut session dan access token |
| `GET` | `/api/auth/me` | Login | Mengembalikan user dari access token |

Request register:

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Contoh User",
  "email": "user@example.com",
  "password": "password-kuat"
}
```

Request login:

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password-kuat"
}
```

Respons login memuat `data.accessToken`; refresh token disetel sebagai cookie `refresh_token`. Sertakan cookie pada request refresh dan logout. Untuk browser, gunakan `credentials: 'include'`. Cookie berlaku pada path `/api/auth`, memakai `httpOnly`, dan `secure` aktif ketika `APP_ENV=production`. Nilai `SESSION_SAME_SITE` dapat diatur ke `lax`, `strict`, atau `none` (default `lax`).

CORS di `src/main.ts` saat ini mengizinkan origin `http://localhost:3000` dan credentials. Sesuaikan origin tersebut dengan alamat frontend.

### Posts

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `GET` | `/api/posts` | Login | Mengambil daftar post |
| `GET` | `/api/posts/pagination` | Login | Mengambil daftar post dengan pagination |
| `GET` | `/api/posts/:id` | Login | Mengambil post berdasarkan ID |
| `POST` | `/api/posts` | Login | Membuat post untuk user aktif |
| `PUT` | `/api/posts/:id` | Login | Memperbarui post |
| `DELETE` | `/api/posts/:id` | Login | Menghapus post |

Payload untuk membuat atau memperbarui post:

```json
{
  "title": "Judul post",
  "content": "Isi post"
}
```

Endpoint pagination menerima query `page`, `limit`, `search`, `sortBy`, dan `sortOrder`. Nilai bawaan adalah page 1, limit 10, dan urutan `desc`; limit maksimum 100. Pencarian mencocokkan title dan content. Pengurutan yang didukung adalah `title` atau `content`, dengan post terbaru sebagai urutan lanjutan.

### Health check

`GET /api/health` bersifat public dan memeriksa koneksi database. Respons menyertakan status API dan database.

## Struktur project

```text
src/
├── auth/       # Register, login, refresh, logout, guard, decorator, schema
├── cache/      # Registrasi cache global untuk blacklist token
├── common/     # Config, decorator, DTO, pipe, service token, tipe dan utilitas
├── health/     # Health check API dan database
├── jwt/        # Module JWT
├── post/       # Resource contoh posts
├── prisma/     # PrismaService dan PrismaModule
├── session/    # Pembuatan dan pencabutan session
└── user/       # Service dan module user

prisma/
├── migrations/ # Riwayat migration database
└── schema.prisma
```

Prisma Client dihasilkan ke `src/generated/prisma` dan folder tersebut diabaikan Git. Jalankan `npx prisma generate --config prisma7.config.ts` setelah checkout atau perubahan schema.

Model database yang didefinisikan saat ini adalah `User`, `Session`, dan `Post`.

## Perintah

| Perintah | Kegunaan |
| --- | --- |
| `npm run start:dev` | Menjalankan server dengan watch mode |
| `npm run build` | Build aplikasi |
| `npm run start:prod` | Menjalankan hasil build |
| `npm run lint` | Lint source dan test |
| `npm test` | Menjalankan unit test |
| `npm run test:e2e` | Menjalankan end-to-end test |
| `npx prisma studio --config prisma7.config.ts` | Membuka Prisma Studio |

## Catatan

Cache blacklist saat ini menggunakan cache memory bawaan. Entri blacklist dapat hilang saat aplikasi restart dan tidak dibagikan antar beberapa instance. Untuk deployment multi-instance atau pencabutan token yang tetap berlaku setelah restart, gunakan cache bersama seperti Redis.

Sebelum deployment, sesuaikan CORS dan konfigurasi cookie untuk domain frontend/API. Repository ini menyediakan fondasi dan contoh resource; evaluasi kebijakan keamanan dan konfigurasi deployment sesuai kebutuhan aplikasi.


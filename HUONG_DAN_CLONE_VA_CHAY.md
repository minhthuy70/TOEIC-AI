# Hướng Dẫn Clone Và Chạy Dự Án TOEIC-AI (BELLA AI)

Tài liệu này giúp bạn tải lại toàn bộ mã nguồn, tài nguyên media và dữ liệu PostgreSQL từ GitHub để chạy đầy đủ mọi tính năng giống hệt phiên bản hiện tại.

---

## 1. Yêu cầu môi trường
- **Git**
- **Node.js** `>= 20` (khuyến nghị Node 20–24 LTS) và `npm`
- **PostgreSQL** `14 – 17` (đang chạy local hoặc Docker; có sẵn công cụ dòng lệnh `psql`)

---

## 2. Clone dự án từ GitHub

```bash
git clone https://github.com/minhthuy70/TOEIC-AI.git toeic-ai
cd toeic-ai
```

---

## 3. Cấu hình biến môi trường (`.env`)

### Backend (`apps/api/.env`)
Sao chép file mẫu và điền thông tin kết nối PostgreSQL của máy bạn:

```powershell
Copy-Item apps\api\.env.example apps\api\.env
```
*(Trên macOS/Linux dùng `cp apps/api/.env.example apps/api/.env`)*

Mở `apps/api/.env` và chỉnh `DATABASE_URL` cho đúng user, mật khẩu và port PostgreSQL của bạn (mặc định thường là `5432` hoặc `5433`):
```env
DATABASE_URL="postgresql://postgres:MAT_KHAU_CUA_BAN@localhost:5432/toeic_ai?schema=public"
FRONTEND_URL="http://localhost:3000"
```
> **Tùy chọn AI ngoài**: Nếu muốn BELLA & Mochi dùng Google Gemini hoặc OpenAI, điền `GEMINI_API_KEY` hoặc `OPENAI_API_KEY` vào `apps/api/.env`. Nếu để trống, trợ lý AI vẫn chạy ổn định nhờ engine `bella-smart-ai` tích hợp sẵn.

### Frontend (`apps/web/.env.local`)
```powershell
Copy-Item apps\web\.env.example apps\web\.env.local
```

---

## 4. Cài đặt thư viện (Dependencies)

```bash
npm install --prefix apps/api
npm install --prefix apps/web
```

---

## 5. Khôi phục toàn bộ dữ liệu PostgreSQL (938+ từ vựng, 103 đề thi, 20.200+ câu hỏi...)

Toàn bộ schema và dữ liệu đã được đóng gói sẵn tại `database/toeic_ai_full.sql`.

Chạy lệnh sau tại thư mục gốc `toeic-ai`:

```bash
npm run restore-db
```

Lệnh trên sẽ tự động tạo database `toeic_ai` (nếu chưa có) và nạp toàn bộ 54 bảng dữ liệu.

Sau đó sinh lại Prisma Client:

```bash
cd apps/api
./node_modules/.bin/prisma generate
cd ../..
```

*(Nếu dùng Windows PowerShell: `.\apps\api\node_modules\.bin\prisma generate`)*

---

## 6. Chạy dự án (Development hoặc Production)

### Chế độ Development (2 terminal)
- **Terminal 1 — Backend API (`http://localhost:3001`)**:
  ```bash
  npm run dev:api
  ```
- **Terminal 2 — Frontend Web (`http://localhost:3000`)**:
  ```bash
  npm run dev:web
  ```

### Hoặc Build & Chạy Production
```bash
npm run build:api
npm run build:web

# Terminal 1:
npm run start:api
# Terminal 2:
npm run start:web
```

Mở trình duyệt truy cập **`http://localhost:3000`**.

---

## 7. Tài nguyên & thành phần đã đóng gói sẵn trong Git
- `apps/api/` — NestJS API + Prisma ORM + AiModule (`POST /ai/chat`, `GET /ai/mascot-tips`)
- `apps/web/` — Next.js 16 Frontend + cặp linh vật hoạt hình **BELLA & Mochi AI** ở góc phải dưới
- `database/toeic_ai_full.sql` — Toàn bộ schema & dữ liệu PostgreSQL (đã lọc bỏ `user_sessions` tạm)
- `toeic-generated-data/`, `output/`, `uploads/` — Hình ảnh & audio đề thi TOEIC Part 1–7, placement test
- `scripts/restore-db.js` — Script khôi phục database tự động

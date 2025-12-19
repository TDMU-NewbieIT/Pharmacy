# GitHub OAuth Setup Guide

## Vấn Đề
GitHub OAuth không hoạt động vì thiếu credentials trong `.env.local`

## Giải Pháp

### Bước 1: Tạo GitHub OAuth App

1. Truy cập GitHub Developer Settings:
   ```
   https://github.com/settings/developers
   ```

2. Click **"New OAuth App"**

3. Điền thông tin:
   - **Application name:** Pharmacy App (hoặc tên bạn muốn)
   - **Homepage URL:** `http://localhost:3000`
   - **Application description:** (tùy chọn)
   - **Authorization callback URL:** `http://localhost:3000/api/auth/callback/github`

4. Click **"Register application"**

### Bước 2: Lấy Credentials

1. Sau khi tạo app, bạn sẽ thấy **Client ID** - copy nó

2. Click **"Generate a new client secret"**

3. Copy **Client Secret** ngay lập tức (nó chỉ hiện 1 lần!)

### Bước 3: Cập Nhật Environment Variables

Mở file `frontend/.env.local` và thêm:

```bash
# GitHub OAuth
GITHUB_CLIENT_ID=your_github_client_id_here
GITHUB_CLIENT_SECRET=your_github_client_secret_here
```

**Lưu ý:** Thay `your_github_client_id_here` và `your_github_client_secret_here` bằng giá trị thực tế bạn vừa copy.

### Bước 4: Restart Frontend Server

```bash
# Stop server (Ctrl+C)
# Then restart
npm run dev
```

### Bước 5: Test GitHub Login

1. Mở http://localhost:3000
2. Click "Đăng nhập bằng GitHub"
3. Authorize app trên GitHub
4. Bạn sẽ được redirect về và đăng nhập thành công!

## Kiểm Tra Nhanh

Chạy lệnh này để kiểm tra environment variables:

```bash
# In frontend directory
Get-Content .env.local | Select-String "GITHUB"
```

Bạn nên thấy:
```
GITHUB_CLIENT_ID=ghp_...
GITHUB_CLIENT_SECRET=...
```

## Troubleshooting

### Lỗi: "Missing GITHUB_CLIENT_ID"
- Kiểm tra file `.env.local` có tồn tại không
- Đảm bảo tên biến đúng chính xác (không có khoảng trắng)
- Restart server sau khi thêm biến

### Lỗi: "Redirect URI mismatch"
- Kiểm tra callback URL trong GitHub app settings
- Phải là: `http://localhost:3000/api/auth/callback/github`
- Không có dấu `/` ở cuối

### Lỗi: "Invalid client"
- Client Secret có thể đã hết hạn
- Tạo lại Client Secret mới
- Cập nhật lại trong `.env.local`

## Production Setup

Khi deploy lên production, bạn cần:

1. Tạo OAuth App mới cho production
2. Callback URL: `https://yourdomain.com/api/auth/callback/github`
3. Thêm credentials vào production environment variables

## Bảo Mật

⚠️ **QUAN TRỌNG:**
- KHÔNG commit file `.env.local` vào git
- KHÔNG share Client Secret với ai
- Sử dụng credentials khác nhau cho dev và production

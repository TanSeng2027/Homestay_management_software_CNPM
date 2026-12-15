# Homestay Góc Nhỏ

Hệ thống đặt phòng và vận hành homestay. Khách tìm và đặt phòng trực tuyến. Nhân viên lo phần còn lại: xác nhận đơn, nhận phòng, ghi dịch vụ, trả phòng và xuất hóa đơn, dọn phòng, quản lý vật tư, giao ca, phê duyệt, đối soát và báo cáo.

- **Backend:** Node.js, Express, MySQL 8 (mysql2 và Sequelize), JWT, Joi
- **Frontend:** React 18, Vite 5, React Router 6, Axios

## Thành viên

| Thành viên | Phụ trách |
| --- | --- |
| Lữ Chiến Tấn Sang (nhóm trưởng) | Nền backend, tài khoản, phân quyền, tham số, nhật ký, kiểm duyệt homestay và đánh giá |
| Nguyễn Đức Trọng | Nền frontend, trang khách hàng, tìm kiếm, đánh giá, biểu đồ |
| Đặng Yên Chí Tài | Homestay, phòng, đặt phòng, khách hàng |
| Nguyễn Trần Thiện Nhân | Lưu trú, dịch vụ, buồng phòng, thanh toán, hóa đơn |
| Văn Thành Nam | Phê duyệt, tài chính, báo cáo, nhân sự, vật tư, giao ca |

Quy ước code và cách làm việc nhóm: xem [CONVENTIONS.md](CONVENTIONS.md).

## Cài đặt và chạy

### 1. Phần mềm cần có

- **Node.js 20 LTS trở lên.** Kiểm tra bằng `node -v` và `npm -v`.
- **MySQL 8.0**, cài bằng MySQL Installer for Windows. Ghi lại mật khẩu `root` khi cài.

> Không dùng MySQL đi kèm XAMPP. XAMPP chạy MariaDB, mà MariaDB lưu cột `JSON` thành chuỗi, nên một số trang (loại phòng, tiện nghi, dọn phòng…) sẽ lỗi.
> Nếu máy đã có XAMPP, tắt MySQL của XAMPP trước để không tranh cổng 3306.

### 2. Tạo file môi trường

```bash
# Windows PowerShell: dùng copy thay cho cp
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Mở `server/.env` và sửa:

| Biến | Giá trị |
| --- | --- |
| `DB_PASSWORD` | mật khẩu `root` của MySQL trên máy bạn |
| `DB_PORT` | để `3306`, trừ khi MySQL chạy ở cổng khác |
| `JWT_SECRET` | một chuỗi ngẫu nhiên dài bất kỳ |

Không commit file `.env`; file này đã có trong `.gitignore`.

Trang thử component `/dev/components` mặc định bị ẩn. Muốn mở khi phát triển thì thêm `VITE_SHOW_DEV_PAGES=true` vào `client/.env` rồi chạy lại client.

### 3. Cài thư viện và tạo database

```bash
cd server
npm install
npm run db:init
```

`db:init` tạo database `homestay_goc_nho` (39 bảng) rồi nạp dữ liệu mẫu. Chạy xong sẽ thấy dòng `[db:init] Xong`.

> **Cảnh báo:** `db:init` xóa toàn bộ dữ liệu hiện có rồi nạp lại dữ liệu mẫu. Nên chạy lại trước mỗi buổi demo để có dữ liệu sạch.

Đừng chạy `npm audit fix --force`. Lệnh này hạ Sequelize xuống bản 3 và làm hỏng toàn bộ phần model.

### 4. Chạy

Mở hai terminal:

```bash
# Terminal 1 – API, http://localhost:5000/api
cd server
npm run dev
```

```bash
# Terminal 2 – giao diện, http://localhost:5173
cd client
npm install
npm run dev
```

Mở trình duyệt tại http://localhost:5173.

## Tài khoản mẫu

Mật khẩu chung: **`Matkhau@123`**

Hệ thống có 4 vai trò:

| Vai trò | Email | Trang mở đầu | Làm gì |
| --- | --- | --- | --- |
| Quản trị viên (chủ homestay) | `admin@gocnho.local`, `tanseng@gocnho.local` | Tổng quan kinh doanh | Tài khoản, phân quyền, tham số, nhật ký; homestay, phòng, dịch vụ, nhân sự; phê duyệt; kiểm duyệt, đánh giá. Đặt phòng, lưu trú, thu tiền, giao dịch **chỉ xem và xuất** |
| Lễ tân (kiêm kế toán) | `letan@`, `letan2@`, `letan3@`, `letan4@gocnho.local` | Sơ đồ phòng hôm nay | Đặt phòng tại quầy, xác nhận đơn, nhận/trả phòng, thu tiền, hóa đơn, đối soát, hoàn tiền, chốt báo cáo thuế |
| Nhân viên | `nhanvien@gocnho.local`, `nhanvien2@gocnho.local` | Phòng cần dọn | Ghi nhận dịch vụ cho khách, dọn và kiểm tra phòng, vật tư |
| Khách hàng | `khach@gocnho.local` | Trang chủ | Tìm, đặt phòng, thanh toán, đánh giá |

Muốn đổi quyền chi tiết thì vào **Phân quyền** bằng tài khoản quản trị viên.

Hai quản trị viên không sửa, khóa, mở khóa được tài khoản của nhau (mỗi người vẫn sửa được hồ sơ của mình). Trên hệ thống cũng không tạo hay nâng tài khoản lên quản trị viên; muốn thêm quản trị viên thì thêm trực tiếp trong cơ sở dữ liệu (`seed.sql`). Lỡ một tài khoản quản trị bị lộ, kẻ gian cũng không khóa, chiếm hay tự tạo thêm tài khoản quản trị.

## Kịch bản demo

Dữ liệu mẫu tính ngày theo **ngày chạy `db:init`**, nên lúc nào chạy cũng có sẵn các tình huống sau:

| Đơn | Trạng thái | Dùng để thử |
| --- | --- | --- |
| `DP000013` | Chờ xác nhận, nhận phòng sau 3 ngày | Lễ tân xác nhận đơn (MH13) |
| `DP000012` | Đã xác nhận, nhận phòng hôm nay ở P104 | Nhận phòng (MH16) |
| `DP000011` | Đang ở P203, hồ sơ lưu trú `HS000010`, trả phòng ngày mai | Ghi dịch vụ (MH18), trả phòng và hóa đơn (MH17) |
| `DP000001` | Hoàn tất (đã trả phòng) | Khách viết đánh giá (MH27) |

Ngoài ra dữ liệu mẫu còn có sẵn: một yêu cầu bổ sung vật tư chờ duyệt (MH22), phân ca nhân viên từ 3 ngày trước đến 6 ngày sau (MH14, MH42), một phòng đang chờ dọn (MH19).

Cho báo cáo (MH25, MH26, MH44), dữ liệu mẫu sinh thêm khoảng 400 đơn đã hoàn tất trong 9 tuần qua, đủ hồ sơ lưu trú, hóa đơn và thanh toán. Công suất tháng trước khoảng 50%. Tháng hiện tại thấp hơn vì báo cáo chia cho cả số ngày trong tháng, kể cả những ngày chưa tới. Các đơn này kết thúc trước hôm nay 3 ngày, không trùng lịch với các đơn ở bảng trên.

Hệ thống mô phỏng **một chủ vận hành nhiều cơ sở**: 9 homestay ở Đà Lạt cùng do quản trị viên quản lý. Màn kiểm duyệt homestay (MH28) là bước chủ rà soát thông tin một cơ sở trước khi cho hiện trên trang khách.

Luồng demo gợi ý:

1. **Khách** tìm homestay, đặt phòng, xem đơn trong "Đơn của tôi".
2. **Lễ tân** xác nhận đơn, rồi nhận phòng cho `DP000012`.
3. **Nhân viên** ghi dịch vụ cho phòng đang có khách.
4. **Lễ tân** trả phòng `HS000010`: mở hồ sơ, bấm **"Gửi yêu cầu kiểm tra cho nhân viên"**.
5. **Nhân viên** vào **Phòng cần dọn**, ở cột "Cần kiểm tra trả phòng" bấm **"Nhận việc"**, ghi kết quả (minibar, hư hỏng nếu có) rồi bấm **"Hoàn tất"**. Chưa xong bước này thì Lễ tân không lập được bảng kê (báo "Chờ kết quả kiểm tra phòng").
6. **Lễ tân** quay lại hồ sơ: xem bảng kê, thanh toán, in hóa đơn PDF.
7. **Nhân viên** dọn phòng vừa trả.
8. **Lễ tân** đối soát giao dịch; **quản trị viên** duyệt yêu cầu, xem tổng quan và báo cáo.

Nên mở mỗi vai trò ở một phiên trình duyệt riêng (ví dụ Chrome, Chrome ẩn danh, Edge, Edge InPrivate). Hai tab cùng một trình duyệt dùng chung phiên đăng nhập, đăng nhập vai trò này sẽ đẩy vai trò kia ra.

## Kiểm tra code

```bash
cd server && npm run lint && npm test   # jest – test các service nghiệp vụ
cd client && npm run lint && npm test   # vitest
```

## API

- Mọi đường dẫn bắt đầu bằng `/api`. Kiểm tra server còn chạy: `GET /api/health`.
- Thành công trả `{ data, meta }`, lỗi trả `{ error: { code, message, details } }`.
- Gửi token đăng nhập qua header `Authorization: Bearer <token>`.
- Quyền được kiểm tra theo cặp (chức năng `CN01`–`CN23`, hành động `xem`/`them`/`sua`/`xoa`/`duyet`/`xuat`). Ma trận quyền nằm trong bảng `PhanQuyen`; quản trị viên sửa được trên trang "Phân quyền".

## Cấu trúc thư mục

```text
Homestay_Goc_Nho/
├─ README.md
├─ CONVENTIONS.md                 # quy ước code, đặt tên, git
├─ server/
│  ├─ .env.example
│  ├─ database/
│  │  ├─ schema.sql               # 39 bảng
│  │  └─ seed.sql                 # vai trò, chức năng, phân quyền, tham số, dữ liệu mẫu
│  ├─ scripts/initDb.js           # npm run db:init
│  ├─ uploads/                    # ảnh tải lên (không commit)
│  ├─ src/
│  │  ├─ app.js                   # khởi tạo Express, gắn middleware và route
│  │  ├─ config/                  # env.js, db.js (pool mysql2 + Sequelize, dùng chung transaction)
│  │  ├─ routes/                  # <module>.routes.js, gom ở routes/index.js
│  │  ├─ middlewares/             # auth.js, can.js (phân quyền), validate.js, errorHandler.js
│  │  ├─ validators/              # <module>.schema.js (Joi)
│  │  ├─ controllers/             # <module>.controller.js
│  │  ├─ services/                # <module>.service.js – quy tắc nghiệp vụ
│  │  ├─ models/                  # model Sequelize, nạp ở models/index.js
│  │  ├─ constants/               # permissions.js, status.js, errorCodes.js
│  │  └─ utils/                   # AppError, codeGenerator, money, date, upload
│  └─ tests/                      # <module>.service.test.js
└─ client/
   ├─ .env.example                # VITE_API_URL
   ├─ public/images/
   └─ src/
      ├─ main.jsx, App.jsx
      ├─ routes/                  # AppRoutes.jsx, ProtectedRoute.jsx
      ├─ layouts/                 # CustomerLayout, StaffLayout
      ├─ pages/                   # customer, reception, housekeeping, service,
      │                           # manager, accountant, admin, common
      ├─ components/              # Button, Input, Table, Modal, Toast, biểu đồ…
      ├─ services/                # api.js (axios) và <module>Api.js
      ├─ context/                 # AuthContext.jsx
      ├─ hooks/                   # useAuth, useFetch
      ├─ constants/               # paths.js, menu.js, permissions.js, status.js
      ├─ utils/                   # formatMoney, formatDate, getErrorMessage…
      └─ styles/
```

Tên trang theo mã màn hình trong tài liệu thiết kế, ví dụ `MH16CheckInPage.jsx` là màn hình MH16. Đường dẫn của từng trang khai báo trong `client/src/constants/paths.js`.

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| `npm` is not recognized | Chưa cài Node.js, hoặc cài rồi nhưng chưa mở lại VS Code hay terminal |
| `[db:init] Lỗi: Access denied for user 'root'` | Sai `DB_PASSWORD` trong `server/.env` |
| `ECONNREFUSED 127.0.0.1:3306` | MySQL chưa chạy: mở Services, bật `MySQL80` |
| Trang báo "Lỗi máy chủ", log có `caching_sha2_password … RSA public key` | MySQL ở máy khác `localhost`: thêm `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` vào `server/.env` (với `localhost` đã tự bật) |
| Giao diện báo lỗi mạng hoặc không đăng nhập được | Server chưa chạy ở Terminal 1, hoặc `VITE_API_URL` trong `client/.env` sai |
| Trang tiện nghi hay loại phòng lỗi khi dùng XAMPP | Chuyển sang MySQL 8 (xem mục 1) |
| Trang trắng, hoặc báo "Trang gặp lỗi khi hiển thị … Failed to fetch dynamically imported module" ngay sau `git pull` | Trình duyệt còn giữ code cũ trong lúc client dựng lại. Bấm Ctrl+F5; nếu vẫn lỗi, tắt client ở Terminal 2 rồi chạy lại `npm run dev` |

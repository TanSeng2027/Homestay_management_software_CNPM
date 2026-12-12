# Phần của Tài – Đặt phòng, phòng, homestay, khách hàng

Đọc cùng `docs/PHAN_CONG.md`. File này ghi những gì đã làm và những gì code đang chờ ở phần của người khác để ráp lại.

## 1. Đã làm

| UC | API | Màn hình |
| --- | --- | --- |
| UC11 Thông tin homestay | `GET /homestays/owner/me`, `GET /homestays/:id/manage`, `POST/PUT /homestays`, `POST /homestays/:id/images`, `POST /homestays/:id/submit` | `manager/MH11HomestayInfoPage.jsx` |
| UC12 Phòng, loại phòng, lịch | `/room-types` (CRUD), `GET/POST/PUT /rooms`, `PATCH /rooms/:id/status`, `GET /rooms/calendar` | `manager/MH12RoomPage.jsx`, `manager/MH41RoomTypePage.jsx` |
| UC07 Phòng trống | `GET /rooms/availability` (công khai) | dùng trong MH07, MH08, MH13, MH38 |
| UC08 Đặt phòng | `POST /bookings`, `GET /bookings/mine`, `GET /bookings/:id` | `customer/MH08BookingPage.jsx`, `customer/MH34BookingDetailPage.jsx`, `reception/MH38WalkInBookingPage.jsx` |
| UC13 Xác nhận | `GET /bookings`, `GET /bookings/:id/availability-check`, `POST /bookings/:id/confirm\|reject`, `PUT /bookings/:id/room`, `PUT /bookings/:id/note` | `reception/MH13ConfirmBookingPage.jsx`, `reception/MH37BookingListPage.jsx` |
| UC10 Hủy đơn | `GET /bookings/cancel-reasons`, `GET /bookings/:id/cancel-preview`, `POST /bookings/:id/cancel` | `customer/MH10MyBookingsPage.jsx`, `customer/CancelBookingDialog.jsx` |
| Khách hàng | `GET /customers`, `GET/PUT /customers/:id` | `reception/MH39CustomerPage.jsx` |

Hàm cung cấp cho người khác (đúng chữ ký trong PHAN_CONG):

- `roomService.isRoomAvailable(maPhong, ngayNhan, ngayTra, excludeMaDP, t)`
- `roomService.changeStatus(maPhong, trangThaiMoi, t)`
- `bookingService.changeStatus(maDP, trangThaiMoi, t)`
- Thêm: `bookingService.changeRoom(maDP, maPhongMoi, user, t)` – Nhân gọi khi nhận phòng vào phòng khác.

Quy tắc nghiệp vụ đã chốt trong code:

- Khoảng ở là `[ngày nhận, ngày trả)`: khách mới nhận đúng ngày khách cũ trả thì không trùng.
- Đơn Chờ xác nhận, Đã xác nhận, Đang lưu trú đều giữ phòng. Tạo đơn khóa dòng `Phong` trong transaction nên hai người đặt cùng lúc không trùng được.
- Cọc tối thiểu = `TS_DP01`% tổng tiền phòng, làm tròn lên 1.000 đ. Đặt tại quầy phải thu đủ cọc và đơn được xác nhận ngay.
- Hủy trước giờ nhận phòng ít nhất `TS_DP02` giờ thì hoàn 100% cọc, trễ hơn không hoàn. Khoản hoàn gửi `approvalService.create({ loai: 'HOAN_TIEN', maThamChieu: MaDP, ... })`.
- Từ chối đơn: đơn chuyển Đã hủy, cọc đã nộp đề xuất hoàn 100%.
- Đổi phòng giữ nguyên giá đã đặt.
- Khách chỉ đặt được homestay đã duyệt; lễ tân đặt tại quầy không bị chặn.

## 2. Code đang giả định gì ở phần người khác

Nếu bản thật khác, sửa ở phía mình hoặc báo Tài.

**Sang (server)**

| Thứ | Giả định |
| --- | --- |
| `config/db.js` | `module.exports = { sequelize, transaction(fn) }` – `transaction` là `sequelize.transaction(fn)` |
| `utils/AppError.js` | `new AppError(code, message, status = 400, details)` |
| `middlewares/errorHandler.js` | trả `{ error: { code, message, details } }` |
| `middlewares/auth.js` | export mặc định là middleware; gán `req.user = { maND, vaiTro, hoTen }`, `vaiTro` dùng mã `KHACH_HANG`, `CHU_HOMESTAY`… |
| `middlewares/can.js` | `can(maCN, hanhDong)`, hành động: `XEM`, `THEM`, `SUA`, `XOA`, `DUYET`, `XUAT` |
| `middlewares/validate.js` | `validate(joiSchema, nguon = 'body')`, nguồn `'body'` hoặc `'query'`; ghi lại giá trị đã chuyển kiểu |
| `utils/codeGenerator.js` | `generate(Model, cot, tienTo, t)` → `'DP000001'` (dùng cho `KH`, `DP`) |
| `services/param.service.js` | `get('TS_DP01')` trả Promise giá trị |
| `services/auditLog.service.js` | `log(maND, hanhDong, bang, maBanGhi, truoc, sau)` |
| `constants/permissions.js` | cần các khóa: `QUAN_LY_HOMESTAY`, `QUAN_LY_PHONG`, `DAT_PHONG`, `XAC_NHAN_DAT_PHONG`, `QUAN_LY_KHACH_HANG` (Sang gán mã `CNxx`) |

Khách hàng cần quyền `DAT_PHONG` (XEM, THEM, SUA). Lễ tân cần `DAT_PHONG`, `XAC_NHAN_DAT_PHONG`, `QUAN_LY_KHACH_HANG`, `QUAN_LY_PHONG` (XEM).

**Nam:** `approvalService.create(...)` trả về object có `maYC`.

**Trọng (model `DanhGia`):** MH39 đọc `models.DanhGia` theo cột `MaDP`, hiện số sao từ `SoSao` hoặc `MucHaiLong`, ý kiến từ `YKien` hoặc `NoiDung`. Đổi tên cột thì sửa ở `MH39CustomerPage.jsx`.

**Client (Sang, Trọng)**

| Thứ | Giả định |
| --- | --- |
| `services/api.js` | export mặc định instance axios, trả nguyên response (trang đọc `res.data.data`) |
| `hooks/useAuth.js` | export mặc định, trả `{ user }` có `hoTen`, `soDienThoai`, `email` |
| `utils/formatMoney.js`, `utils/formatDate.js` | export mặc định; `formatDate('2026-10-08')` → `08/10/2026` |
| `components/Toast` | export `toast.success / error / warning` |
| `components/StatusBadge` | `<StatusBadge type status />`, các `type`: `room`, `booking`, `invoice`, `homestay`, `stay`, `task` |
| `components/Modal` | `open, title, onClose, footer, width`; `variant="drawer"` để hiện dạng drawer bên phải |

Props các component khác đang dùng:

| Component | Props |
| --- | --- |
| Button | `variant` (`primary`, `secondary`, `danger`, `ghost`), `size` (`sm`, `lg`), `disabled`, `onClick`, `type` |
| Input | `label, value, onChange(event), error, hint, required, type, placeholder, multiline, rows, min, max` |
| Select | `label, value, onChange(event), options [{ value, label }], placeholder, error, required` |
| DatePicker | `label, value ('YYYY-MM-DD'), onChange(value), min, error, required` |
| NumberStepper | `label, value, min, max, onChange(value), required` |
| Table | `columns [{ key, title, render(row), align }], data, rowKey, loading, emptyText, onRowClick` |
| Pagination | `page, pageSize, total, onChange(page)` |
| ConfirmDialog | `open, title, message, confirmText, cancelText, danger, loading, onConfirm, onCancel` |
| Stepper | `steps` (mảng chữ), `current` (chỉ số bước đang làm, bắt đầu 0) |
| Timeline | `items [{ time, title, description }]` |
| Card | `title, extra, className, style` |
| StatCard | `label, value, unit, compare, tone` (`default`, `success`, `warning`, `danger`) |
| EmptyState | `title, description, action` |
| Skeleton | `rows` |

Quy ước dữ liệu: body gửi lên dùng camelCase (`ngayNhan`), dữ liệu trả về giữ tên cột (`NgayNhan`), danh sách trả `{ data, meta: { page, pageSize, total } }`.

## 3. Dòng cần thêm vào file dùng chung khi các file đó có

`server/src/routes/index.js`

```js
router.use('/homestays', require('./homestay.routes'));
router.use('/', require('./room.routes')); // module room dùng cả /rooms và /room-types
router.use('/bookings', require('./booking.routes'));
router.use('/customers', require('./customer.routes'));
```

`server/src/app.js` (ảnh tải lên): `app.use('/uploads', express.static(require('./utils/upload').UPLOAD_ROOT));`

`client/src/routes/AppRoutes.jsx`: đường dẫn lấy từ `constants/paths.js` (`PATHS.BOOKING`, `PATHS.MY_BOOKINGS`, `PATHS.MY_BOOKING_DETAIL`, `PATHS.HOMESTAY_INFO`, `PATHS.ROOMS`, `PATHS.ROOM_TYPES`, `PATHS.CONFIRM_BOOKING`, `PATHS.BOOKING_LIST`, `PATHS.WALK_IN_BOOKING`, `PATHS.CUSTOMERS`).

`menu.js`: Homestay, phòng & nhân sự → Thông tin Homestay, Phòng, Loại phòng; Đặt phòng & thanh toán → Xác nhận đặt phòng, Danh sách đơn, Đặt phòng tại quầy, Khách hàng.

Thư viện cần có trong `package.json`: server `sequelize`, `mysql2`, `joi`, `multer`; client `react-router-dom`, `axios`; dev `jest`.

Tham số: `TS_DP01 = 50`, `TS_DP02 = 24`.

## 4. Cơ sở dữ liệu

`docs/sql/tai_schema.sql` (8 bảng) và `docs/sql/tai_seed.sql` (trạng thái, lý do hủy, homestay, 4 loại phòng, 15 phòng P101–P305). Sinh từ model nên khớp đúng tên cột code đang dùng; đã chạy thử trên MariaDB 10.11. Sang ghép vào `schema.sql`, `seed.sql`.

Mã lỗi (`error.code`) để Trọng thêm câu tiếng Việt nếu cần (server đã gửi kèm câu báo lỗi): `BOOKING_INVALID_STATUS, BOOKING_NOT_CANCELLABLE, BOOKING_NOT_FOUND, BOOKING_NO_ADULT, BOOKING_OVER_CAPACITY, BOOKING_CONFLICT, CANCEL_REASON_REQUIRED, CUSTOMER_ID_REQUIRED, CUSTOMER_NOT_FOUND, CUSTOMER_PHONE_EXISTS, DEPOSIT_TOO_HIGH, DEPOSIT_TOO_LOW, FORBIDDEN, HOMESTAY_INCOMPLETE, HOMESTAY_INVALID_STATUS, HOMESTAY_NOT_APPROVED, HOMESTAY_NOT_FOUND, INVALID_DATE, INVALID_DATE_RANGE, NO_IMAGE, ROOM_CODE_EXISTS, ROOM_INVALID_TRANSITION, ROOM_MAINTENANCE, ROOM_NOT_AVAILABLE, ROOM_NOT_FOUND, ROOM_OCCUPIED, ROOM_TYPE_IN_USE, ROOM_TYPE_NOT_FOUND`.

## 5. Kiểm thử

```bash
cd server
npx jest tests/room.service.test.js tests/booking.service.test.js
```

Hai file test giả lập model và các module của người khác nên chạy được ngay cả khi chưa có CSDL.

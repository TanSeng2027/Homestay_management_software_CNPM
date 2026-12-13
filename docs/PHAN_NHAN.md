# Phần của Nhân – Lưu trú, dịch vụ, buồng phòng, thanh toán, hóa đơn

Các giả định chung về phần của Sang và Trọng (db, auth, can, validate, AppError, api.js, props component…) giống `docs/PHAN_TAI.md` mục 2. File này chỉ ghi phần riêng.

## 1. Đã làm

| UC | API | Màn hình |
| --- | --- | --- |
| UC15 Nhận phòng | `GET /stays/today`, `GET /stays/room-suggestions`, `POST /stays`, `GET /stays/:id` | `reception/MH15RoomBoardPage.jsx`, `reception/MH16CheckInPage.jsx` |
| UC17 Dịch vụ | `GET/POST/PUT /services`, `POST /services/:id/image`; `GET /stays/active`, `POST /stays/:id/services`, `GET/PUT/DELETE /stays/service-usages` | `service/MH18ServiceRecordPage.jsx`, `manager/MH40ServiceCatalogPage.jsx` |
| UC18 Dọn & kiểm tra phòng | `POST /stays/:id/inspection-request`, `GET /housekeeping/tasks`, `POST /housekeeping/:maPhong/start\|finish` | `housekeeping/MH19CleaningPage.jsx` |
| UC16 Trả phòng | `GET /stays/:id/bill-preview`, `POST /stays/:id/invoice`, `POST /stays/:id/checkout`, `GET /stays/:id/checkout-summary`, `PUT /stays/:id/nights`, `POST /stays/:id/late-checkout`, `POST /stays/:id/cancel-checkout` | `reception/checkout/MH17A…MH17F` |
| UC09 Thanh toán, hóa đơn | `POST /payments` (`THU_COC` hoặc `THANH_TOAN`), `GET /payments`, `GET /payments/deposit/:maDP`; `GET /invoices`, `GET /invoices/:id`, `GET /invoices/:id/pdf` | `customer/MH09PaymentPage.jsx`, `reception/MH24InvoicePage.jsx` |

Hàm cung cấp cho người khác:

- `paymentService.recordTransaction({ maHD, maDP, loai, maPT, soTien, noiDung, nguoiThu }, t)` – mã giao dịch `TXN-YYYYMMDD-NNN`
- `paymentService.getPaidDeposit(maDP, t)`, `paymentService.getPaidForInvoice(maHD, t)`
- `billingService.calculateBill(maHoSo)` – Nam đối chiếu báo cáo

Quy tắc đã chốt trong code:

- Nhận phòng chỉ cho đơn Đã xác nhận, đúng ngày, đã đối chiếu CCCD, đủ cọc (thu thêm được tại quầy), phòng thực tế đang Sẵn sàng. Mọi bước chạy trong một transaction, lỗi giữa chừng thì không ghi gì.
- Dịch vụ chốt đơn giá lúc ghi; đổi giá danh mục không ảnh hưởng dòng cũ. Hồ sơ đã trả phòng hoặc hóa đơn đã thanh toán thì không ghi thêm.
- Kiểm tra phòng khi trả: minibar khách dùng ghi thành dịch vụ; có hư hỏng kèm phí thì tạo yêu cầu `DEN_BU`. Đền bù chỉ cộng vào hóa đơn khi đã duyệt.
- Giảm giá quá `TS_TC01`% tạm tính phải chờ Quản lý duyệt (`GIAM_GIA`), chưa duyệt thì chưa trừ.
- Còn khoản đền bù hoặc giảm giá chờ duyệt thì chưa thu tiền được.
- Thu thiếu chỉ lưu khi lễ tân chọn "Lưu hóa đơn trạng thái Chờ thanh toán". Cọc lớn hơn tổng thì ghi giao dịch `HOAN_TIEN` cho phần chênh.
- Trả phòng xong: hồ sơ Đã trả phòng, phòng Chờ dọn, đơn Hoàn tất.

## 2. Hợp đồng với Nam (phê duyệt, báo cáo, đối soát)

| `loai` | `maThamChieu` | Khi được duyệt |
| --- | --- | --- |
| `DEN_BU` | `MaLS` (dòng `LichSuDonPhong`) | đánh dấu đền bù đã duyệt, hóa đơn tạm tính lại khi lập/thu |
| `GIAM_GIA` | `MaHD` | áp số giảm và tính lại hóa đơn tạm |
| `GIA_HAN` | `MaHoSo` | chỉ ghi nhận, chưa có xử lý tự động |

- Nhân đăng ký `approvalService.onApproved('DEN_BU' / 'GIAM_GIA', handler)`; handler nhận `(yeuCau, t)` với `yeuCau.maThamChieu`.
- Đề xuất Nam thêm `onRejected(loai, handler)` cùng kiểu. Code đã kiểm tra: có hàm này thì đăng ký để khoản bị từ chối hiện gạch ngang (MH17F) và không chặn thu tiền nữa.
- Báo cáo thuế: `ChiTietHoaDon.MaHangMuc` là `TIEN_PHONG`, `DEN_BU` hoặc mã hạng mục của dịch vụ (`AN_UONG`, `THUE_XE`, `GIAT_UI`, `TOUR`, `KHAC`). Bảng `HangMucDoanhThu` nên dùng đúng các mã này.
- Đối soát: cột `GiaoDichThanhToan.TrangThaiDoiSoat` (`CHO_DOI_SOAT`, `DA_KHOP`, `SAI_LECH`) và `GhiChuDoiSoat` để Nam cập nhật.

## 3. Dòng cần thêm vào file dùng chung

`server/src/routes/index.js`

```js
router.use('/services', require('./service.routes'));
router.use('/payments', require('./payment.routes'));
router.use('/stays', require('./stay.routes'));
router.use('/stays', require('./checkout.routes'));
router.use('/housekeeping', require('./housekeeping.routes'));
router.use('/invoices', require('./invoice.routes'));
```

`constants/permissions.js` cần thêm khóa: `NHAN_PHONG`, `TRA_PHONG`, `GHI_NHAN_DICH_VU`, `DANH_MUC_DICH_VU`, `DON_PHONG`, `THANH_TOAN`, `HOA_DON`. Khách hàng cần `THANH_TOAN` (XEM, THEM) và `HOA_DON` (XEM, XUAT) để nộp cọc và xem hóa đơn của mình; Phục vụ F&B cần `DANH_MUC_DICH_VU` (XEM).

`AppRoutes.jsx`: các đường dẫn `PATHS.PAYMENT`, `ROOM_BOARD`, `CHECK_IN`, `CHECK_OUT_LIST`, `CHECK_OUT_STAY`, `CHECK_OUT_BILL`, `CHECK_OUT_PAY`, `CHECK_OUT_DONE`, `INVOICES`, `SERVICE_RECORD`, `SERVICE_CATALOG`, `CLEANING` trong `constants/paths.js`. MH19 có link sang `/buong-phong/vat-tu` (MH20 của Nam), MH17E và MH34 dẫn tới `/danh-gia/:maDP` (MH27 của Trọng); đặt khác thì sửa hai chỗ này.

Thư viện: server `pdfkit@0.15` (bản 0.16 trở lên là ESM, Node 18/20 và Jest không `require` được); font có dấu lấy theo thứ tự `INVOICE_FONT` trong `.env`, gói `dejavu-fonts-ttf`, Arial của Windows. Client không thêm gì.

Biến môi trường client cho mã QR chuyển khoản: `VITE_BANK_ID`, `VITE_BANK_NAME`, `VITE_BANK_ACCOUNT`, `VITE_BANK_ACCOUNT_NAME`.

Tham số: `TS_TC01 = 10`.

## 4. Cơ sở dữ liệu

`docs/sql/nhan_schema.sql` (9 bảng, chạy sau file của Tài) và `docs/sql/nhan_seed.sql` (phương thức, loại giao dịch, 9 dịch vụ). Đã chạy thử trên MariaDB 10.11.

## 5. Chưa làm / giới hạn

- "Gửi hóa đơn qua email" mở trình gửi thư của máy (mailto), chưa đính kèm PDF; gửi thật cần cấu hình SMTP phía server.
- Chưa có nút "Nhắc Quản lý" vì chưa có API thông báo; màn MH17C có nút "Làm mới trạng thái".
- Thanh toán chuyển khoản/ví là lễ tân xác nhận tay, không nối cổng thanh toán. Ảnh QR lấy từ img.vietqr.io nên cần mạng.

## 6. Kiểm thử

```bash
cd server
npx jest tests/billing.service.test.js
```

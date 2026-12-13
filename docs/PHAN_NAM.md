# Phần của Nam – Phê duyệt, tài chính, báo cáo, nhân sự, vật tư, giao ca

Các giả định chung về phần của Sang và Trọng (db, auth, can, validate, AppError, codeGenerator, api.js, props component…) giống `docs/PHAN_TAI.md` mục 2. File này chỉ ghi phần riêng.

## 1. Đã làm

| UC | API | Màn hình |
| --- | --- | --- |
| UC21 Phê duyệt | `GET /approvals`, `GET /approvals/:id`, `POST /approvals`, `POST /approvals/:id/approve\|reject\|return` | `manager/MH22ApprovalPage.jsx` |
| UC22 Giao dịch & đối soát | `GET /transactions`, `POST /transactions/reconcile`, `GET /refunds`, `POST /refunds` | `accountant/MH23TransactionPage.jsx` |
| UC14 Nhân viên & phân ca | `GET/POST/PUT /staff`, `GET /shifts`, `GET/POST /shift-assignments`, `DELETE /shift-assignments/:id`, `POST /shift-assignments/copy-week`, `POST /attendance/check-in\|check-out`, `GET /attendance/me`, `GET /attendance`, `POST /attendance/shift-change` | `manager/MH14StaffShiftPage.jsx`, `common/MH42MyShiftPage.jsx` |
| UC19 Vật tư | `GET /supply-types`, `GET/POST/PUT /supplies`, `GET /supplies/top-exports`, `GET /supply-transactions`, `POST /supply-transactions/import\|export`, `GET/POST /supply-requests`, `POST /supply-requests/:id/approve\|reject` | `housekeeping/MH20SupplyPage.jsx`, `manager/MH43SupplyApprovalPage.jsx` |
| UC23 Báo cáo | `GET /reports/revenue`, `GET /reports/tax`, `POST /reports/tax` (chốt kỳ), `GET /reports/occupancy`, `GET /dashboard` | `accountant/MH25RevenueReportPage.jsx`, `manager/MH26DashboardPage.jsx`, `manager/MH44OccupancyReportPage.jsx` |
| UC20 Giao nhận ca | `GET /handovers/summary`, `GET /handovers`, `GET /handovers/pending`, `POST /handovers`, `POST /handovers/:id/accept\|report` | `common/MH21HandoverPage.jsx` |

Hàm cung cấp cho người khác (đúng chữ ký PHAN_CONG, Tài và Nhân đang gọi):

- `approvalService.create({ loai, maThamChieu, soTien, lyDo, nguoiDeXuat, duLieu }, t)` → trả object có `maYC`
- `approvalService.onApproved(loai, handler)` và thêm `approvalService.onRejected(loai, handler)`; `handler(yeuCau, t)` chạy trong cùng transaction duyệt, `yeuCau` có `maYC, loai, maThamChieu, soTien, lyDo, duLieu, yKien, nguoiDuyet`

Việc đăng ký sau khi duyệt:

| Loại | Ai đăng ký | Việc làm |
| --- | --- | --- |
| `HOAN_TIEN` | Nam (transaction.service) | thành việc "chờ hoàn" của kế toán ở `GET /refunds` |
| `DEN_BU` | Nhân | duyệt/từ chối đổi trạng thái đền bù trên hóa đơn tạm |
| `GIAM_GIA` | Nhân | áp hoặc bỏ giảm giá, tính lại hóa đơn tạm |
| `VAT_TU` | Nam (supply.service) | nhập kho đúng số lượng đề xuất |
| `GIA_HAN`, `DOI_CA`, `DOI_CHINH_SACH_GIA` | — | chỉ ghi nhận quyết định |

Quy tắc đã chốt trong code:

- Một tham chiếu chỉ có một yêu cầu đang chờ cùng loại; gọi `create` lại thì cập nhật số tiền, lý do.
- Từ chối và Trả về bắt buộc ý kiến. Không tự duyệt yêu cầu do mình đề xuất. Mọi bước ghi vào `LichSu`.
- Doanh thu tính theo hóa đơn **đã thanh toán**, ghi nhận theo ngày thanh toán, nhóm theo `ChiTietHoaDon.MaHangMuc`. Giảm giá trên hóa đơn chia cho các hạng mục theo tỷ lệ.
- Thuế GTGT, TNCN = doanh thu × thuế suất của hạng mục (bảng `HangMucDoanhThu`), làm tròn tới đồng.
- Công suất = số đêm có khách (đơn Đang lưu trú/Hoàn tất) / (số phòng × số ngày). Giá bình quân = doanh thu tiền phòng / số đêm bán; RevPAR = doanh thu tiền phòng / (số phòng × số ngày).
- Phân ca: không trùng ca, tối đa `TS_NS01` ca/người/ngày. Ca đêm 22:00–06:00 kết thúc sáng hôm sau. Chấm công vào sớm tối đa 60 phút, trễ quá 5 phút là Đi trễ.
- Xuất kho không vượt tồn (khóa dòng tồn kho trong transaction).
- Giao ca: tiền mặt hệ thống = thu tiền mặt (cọc + thanh toán) − hoàn tiền mặt trong khung giờ ca; chênh lệch khác 0 bắt buộc giải trình; chỉ người nhận được xác nhận hoặc báo sai lệch.

## 2. Giả định thêm ở phần người khác

- `constants/permissions.js` cần các khóa: `PHE_DUYET`, `GIAO_DICH`, `BAO_CAO`, `NHAN_SU`, `CHAM_CONG`, `VAT_TU`, `GIAO_CA`. Mọi nhân viên cần `CHAM_CONG` (XEM, THEM) và `GIAO_CA`; Buồng phòng cần `VAT_TU` (XEM, THEM) và `QUAN_LY_PHONG` (XEM) để chọn phòng khi xuất kho; Quản lý cần thêm `VAT_TU` (DUYET).
- Tài khoản đăng nhập nối với nhân viên qua `NhanVien.MaND`. Chấm công, giao ca, tên người đề xuất đều tra theo cột này.
- Biểu đồ dùng `components/charts/LineChart` và `components/charts/BarChart` của Trọng với props `data` (mảng `{ nhan, giaTri }`), `height`, `valueFormatter(v)`, `horizontal` (chỉ BarChart). Đúng định dạng đã chốt trong PHAN_CONG.
- `StatusBadge` cần thêm các `type`: `approval` (`CHO_DUYET, DA_DUYET, TU_CHOI, TRA_VE`), `reconcile` (`CHO_DOI_SOAT, DA_KHOP, SAI_LECH`), `attendance` (`DUNG_GIO, DI_TRE, VANG`), `supply` (`DUOI_NGUONG, DU`), `supplyMove` (`NHAP, XUAT`), `handover` (`CHO_XAC_NHAN, DA_NHAN, SAI_LECH`).
- Điểm đánh giá trên dashboard đọc `models.DanhGia` của Trọng nếu có, lấy cột sao đầu tiên tìm thấy trong `SoSao`, `MucHaiLong`, `DiemTong`. Không có thì hiện "—".

## 3. Dòng cần thêm vào file dùng chung

`server/src/routes/index.js`

```js
router.use('/approvals', require('./approval.routes'));
router.use('/', require('./transaction.routes')); // /transactions, /refunds
router.use('/', require('./staff.routes'));       // /staff, /shifts, /shift-assignments, /attendance
router.use('/', require('./supply.routes'));      // /supplies, /supply-types, /supply-transactions, /supply-requests
router.use('/', require('./report.routes'));      // /reports, /dashboard
router.use('/handovers', require('./handover.routes'));
```

`AppRoutes.jsx`: `PATHS.STAFF_SHIFTS`, `MY_SHIFTS`, `SUPPLIES`, `SUPPLY_APPROVAL`, `APPROVALS`, `TRANSACTIONS`, `REVENUE_REPORT`, `DASHBOARD`, `OCCUPANCY_REPORT`, `HANDOVER` trong `constants/paths.js`. `SUPPLIES` là `/buong-phong/vat-tu`, đúng đường dẫn MH19 của Nhân đang trỏ tới.

`menu.js`: Homestay, phòng & nhân sự → Nhân viên & phân ca; Vận hành lưu trú → Vật tư & đồ vải, Kho vật tư, Giao nhận ca; Tài chính & báo cáo → Tổng quan, Phê duyệt, Giao dịch & đối soát, Doanh thu & thuế, Công suất & dịch vụ; mục cá nhân → Lịch ca của tôi.

Tham số: `TS_NS01 = 2`. Không cần thêm thư viện.

## 4. Cơ sở dữ liệu

`docs/sql/nam_schema.sql` (12 bảng, chạy sau file của Tài và Nhân) và `docs/sql/nam_seed.sql` (3 ca trực, 5 nhân viên, 4 loại và 8 vật tư kèm tồn kho, 7 hạng mục doanh thu kèm thuế suất). Đã chạy thử cả 6 file SQL của ba người trên MariaDB 10.11: tạo đủ 29 bảng.

Thuế suất trong seed là số tham khảo cho hộ kinh doanh nộp thuế theo tỷ lệ trên doanh thu; nhóm cần đối chiếu lại quy định hiện hành.

## 5. Chưa làm / giới hạn

- "Xuất Excel" xuất file CSV (Excel mở được, giữ tiếng Việt); "Xuất PDF" dùng lệnh in của trình duyệt.
- Lịch ca lưu ngay khi kéo thả từng ô nên không có nút "Lưu lịch ca" riêng.
- Yêu cầu đổi ca được duyệt chỉ ghi nhận quyết định, chưa tự đổi lịch; Quản lý sửa ở MH14.
- Số ngày bảo trì của phòng chưa lưu lịch sử trạng thái, MH44 hiện "Số lần bảo trì" (số lần dọn phòng có hư hỏng trong tháng).

## 6. Kiểm thử

```bash
cd server
npx jest tests/approval.service.test.js tests/report.service.test.js tests/staff.service.test.js
```

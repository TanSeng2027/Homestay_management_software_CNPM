-- Người phụ trách: Lữ Chiến Tấn Sang (Tài hỗ trợ phần homestay, loại phòng, phòng)
-- =====================================================================
-- Dữ liệu mẫu Homestay Góc Nhỏ. Chạy sau schema.sql.
--
-- Mọi tài khoản mẫu dùng chung mật khẩu: Matkhau@123
--   admin@gocnho.local       Quản trị viên
--   chu@gocnho.local         Chủ Homestay
--   quanly@gocnho.local      Quản lý
--   letan@gocnho.local       Lễ tân
--   buongphong@gocnho.local  Buồng phòng
--   phucvu@gocnho.local      Phục vụ F&B
--   ketoan@gocnho.local      Kế toán
--   khach@gocnho.local       Khách hàng (Nguyễn Văn A)
--
-- Mỗi người thêm dữ liệu mẫu cho module của mình vào đúng khu vực, không sửa khu vực khác.
-- =====================================================================

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- 1. Vai trò
-- ---------------------------------------------------------------------
INSERT INTO VaiTro (MaVT, TenVT, MoTa, LaNhanVien) VALUES
('KH',  'Khách hàng',     'Tìm kiếm, đặt phòng, thanh toán, đánh giá', 0),
('LT',  'Lễ tân',         'Xác nhận đơn, nhận phòng, trả phòng, thu tiền', 1),
('BP',  'Buồng phòng',    'Dọn phòng, kiểm tra phòng, vật tư', 1),
('FB',  'Phục vụ F&B',    'Ghi nhận dịch vụ ăn uống và dịch vụ khác', 1),
('KT',  'Kế toán',        'Giao dịch, đối soát, báo cáo doanh thu và thuế', 1),
('QL',  'Quản lý',        'Vận hành homestay, phê duyệt, nhân sự', 1),
('CH',  'Chủ Homestay',   'Thông tin homestay, phòng, xem báo cáo', 1),
('QTV', 'Quản trị viên',  'Tài khoản, phân quyền, tham số, kiểm duyệt', 1);

-- ---------------------------------------------------------------------
-- 2. Chức năng (khớp server/src/constants/permissions.js)
-- ---------------------------------------------------------------------
INSERT INTO ChucNang (MaCN, TenCN, Nhom, ThuTu) VALUES
('CN01', 'Quản lý tài khoản',           'Hệ thống', 1),
('CN02', 'Phân quyền',                  'Hệ thống', 2),
('CN03', 'Cấu hình tham số',            'Hệ thống', 3),
('CN04', 'Nhật ký hệ thống',            'Hệ thống', 4),
('CN05', 'Thông tin homestay',          'Homestay & phòng', 5),
('CN06', 'Loại phòng, phòng & lịch phòng', 'Homestay & phòng', 6),
('CN07', 'Danh mục dịch vụ',            'Homestay & phòng', 7),
('CN08', 'Nhân viên & phân ca',         'Homestay & phòng', 8),
('CN09', 'Đơn đặt phòng',               'Đặt phòng & lưu trú', 9),
('CN10', 'Khách hàng',                  'Đặt phòng & lưu trú', 10),
('CN11', 'Nhận phòng & trả phòng',      'Đặt phòng & lưu trú', 11),
('CN12', 'Thanh toán & hóa đơn',        'Đặt phòng & lưu trú', 12),
('CN13', 'Ghi nhận dịch vụ',            'Vận hành', 13),
('CN14', 'Dọn & kiểm tra phòng',        'Vận hành', 14),
('CN15', 'Vật tư & kho',                'Vận hành', 15),
('CN16', 'Giao nhận ca',                'Vận hành', 16),
('CN17', 'Phê duyệt yêu cầu',           'Tài chính', 17),
('CN18', 'Giao dịch & đối soát',        'Tài chính', 18),
('CN19', 'Báo cáo & tổng quan',         'Báo cáo & đánh giá', 19),
('CN20', 'Kiểm duyệt homestay',         'Báo cáo & đánh giá', 20),
('CN21', 'Quản lý đánh giá',            'Báo cáo & đánh giá', 21);

-- ---------------------------------------------------------------------
-- 3. Phân quyền (Xem, Them, Sua, Xoa, Duyet, Xuat)
-- ---------------------------------------------------------------------
-- Quản trị viên: toàn quyền mọi chức năng
INSERT INTO PhanQuyen (MaVT, MaCN, Xem, Them, Sua, Xoa, Duyet, Xuat)
SELECT 'QTV', MaCN, 1, 1, 1, 1, 1, 1 FROM ChucNang;

INSERT INTO PhanQuyen (MaVT, MaCN, Xem, Them, Sua, Xoa, Duyet, Xuat) VALUES
-- Chủ Homestay
('CH', 'CN05', 1, 1, 1, 0, 0, 0),
('CH', 'CN06', 1, 1, 1, 1, 0, 0),
('CH', 'CN07', 1, 1, 1, 1, 0, 0),
('CH', 'CN08', 1, 1, 1, 1, 0, 0),
('CH', 'CN09', 1, 0, 0, 0, 0, 1),
('CH', 'CN10', 1, 0, 0, 0, 0, 1),
('CH', 'CN11', 1, 0, 0, 0, 0, 0),
('CH', 'CN12', 1, 0, 0, 0, 0, 1),
('CH', 'CN15', 1, 0, 0, 0, 0, 0),
('CH', 'CN17', 1, 0, 0, 0, 1, 0),
('CH', 'CN18', 1, 0, 0, 0, 0, 1),
('CH', 'CN19', 1, 0, 0, 0, 0, 1),
('CH', 'CN21', 1, 0, 0, 0, 0, 0),
-- Quản lý
('QL', 'CN05', 1, 1, 1, 0, 0, 0),
('QL', 'CN06', 1, 1, 1, 1, 0, 0),
('QL', 'CN07', 1, 1, 1, 1, 0, 0),
('QL', 'CN08', 1, 1, 1, 1, 0, 0),
('QL', 'CN09', 1, 1, 1, 1, 1, 1),
('QL', 'CN10', 1, 1, 1, 0, 0, 1),
('QL', 'CN11', 1, 1, 1, 0, 0, 0),
('QL', 'CN12', 1, 0, 0, 0, 0, 1),
('QL', 'CN13', 1, 0, 0, 0, 0, 0),
('QL', 'CN14', 1, 0, 0, 0, 1, 0),
('QL', 'CN15', 1, 1, 1, 0, 1, 1),
('QL', 'CN16', 1, 1, 0, 0, 0, 0),
('QL', 'CN17', 1, 0, 0, 0, 1, 0),
('QL', 'CN18', 1, 0, 0, 0, 0, 1),
('QL', 'CN19', 1, 0, 0, 0, 0, 1),
-- Lễ tân
('LT', 'CN06', 1, 0, 0, 0, 0, 0),
('LT', 'CN09', 1, 1, 1, 0, 1, 0),
('LT', 'CN10', 1, 1, 1, 0, 0, 0),
('LT', 'CN11', 1, 1, 1, 0, 0, 0),
('LT', 'CN12', 1, 1, 0, 0, 0, 1),
('LT', 'CN13', 1, 1, 0, 0, 0, 0),
('LT', 'CN16', 1, 1, 0, 0, 0, 0),
-- Buồng phòng
('BP', 'CN14', 1, 1, 1, 0, 0, 0),
('BP', 'CN15', 1, 1, 0, 0, 0, 0),
('BP', 'CN16', 1, 1, 0, 0, 0, 0),
-- Phục vụ F&B
('FB', 'CN07', 1, 0, 0, 0, 0, 0),
('FB', 'CN13', 1, 1, 1, 0, 0, 0),
('FB', 'CN16', 1, 1, 0, 0, 0, 0),
-- Kế toán
('KT', 'CN12', 1, 0, 0, 0, 0, 1),
('KT', 'CN17', 1, 0, 0, 0, 0, 0),
('KT', 'CN18', 1, 1, 1, 0, 0, 1),
('KT', 'CN19', 1, 0, 0, 0, 0, 1);
-- Khách hàng (KH) không có quyền chức năng nội bộ; API của khách chỉ cần đăng nhập.

-- ---------------------------------------------------------------------
-- 4. Tài khoản mẫu (mật khẩu: Matkhau@123)
-- ---------------------------------------------------------------------
INSERT INTO NguoiDung (MaND, HoTen, Email, SoDienThoai, MatKhau, MaVT, LanDangNhapCuoi) VALUES
('ND000001', 'Lữ Chiến Tấn Sang', 'admin@gocnho.local',      '0909000001', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'QTV', NULL),
('ND000002', 'Đỗ Minh Quân',      'chu@gocnho.local',        '0909000002', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'CH',  NULL),
('ND000003', 'Ngô Thanh Hà',      'quanly@gocnho.local',     '0909000003', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'QL',  NULL),
('ND000004', 'Trần Thị Mai',      'letan@gocnho.local',      '0909000004', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'LT',  NULL),
('ND000005', 'Lê Văn C',          'buongphong@gocnho.local', '0909000005', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'BP',  NULL),
('ND000006', 'Phạm Thị D',        'phucvu@gocnho.local',     '0909000006', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'FB',  NULL),
('ND000007', 'Võ Thị Lan',        'ketoan@gocnho.local',     '0909000007', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'KT',  NULL),
('ND000008', 'Nguyễn Văn A',      'khach@gocnho.local',      '0901234567', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'KH',  NULL),
('ND000009', 'Trần Thị B',        'letan2@gocnho.local',     '0909000009', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'LT',  NULL),
('ND000010', 'Hoàng Gia Huy',     'chu2@gocnho.local',       '0909000010', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'CH',  NULL);

-- ---------------------------------------------------------------------
-- 5. Tham số hệ thống
-- ---------------------------------------------------------------------
INSERT INTO ThamSo (MaTS, Nhom, MoTa, GiaTri, DonVi, KieuDuLieu, GiaTriMin, GiaTriMax, GhiChu) VALUES
('TS_TK01', 'Tài khoản', 'Độ dài mật khẩu tối thiểu',            '8',     'ký tự', 'SO_NGUYEN', 6, 32,   NULL),
('TS_TK02', 'Tài khoản', 'Số lần nhập sai mật khẩu tối đa',      '5',     'lần',   'SO_NGUYEN', 3, 10,   'Vượt quá thì khóa tạm'),
('TS_TK03', 'Tài khoản', 'Thời gian khóa tạm khi nhập sai',      '15',    'phút',  'SO_NGUYEN', 1, 1440, NULL),
('TS_TK04', 'Tài khoản', 'Thời hạn mã xác nhận quên mật khẩu',   '10',    'phút',  'SO_NGUYEN', 1, 60,   NULL),
('TS_TK05', 'Tài khoản', 'Thời gian chờ gửi lại mã xác nhận',    '45',    'giây',  'SO_NGUYEN', 15, 600, NULL),
('TS_NS01', 'Nhân sự',   'Số ca tối đa mỗi nhân viên trong ngày', '2',    'ca',    'SO_NGUYEN', 1, 3,    NULL),
('TS_NS02', 'Nhân sự',   'Số phút đi trễ cho phép',               '5',    'phút',  'SO_NGUYEN', 0, 60,   NULL),
('TS_PH01', 'Phòng',     'Giờ nhận phòng mặc định',               '14:00', NULL,   'CHUOI',     NULL, NULL, NULL),
('TS_PH02', 'Phòng',     'Giờ trả phòng mặc định',                '12:00', NULL,   'CHUOI',     NULL, NULL, NULL),
('TS_VT01', 'Vật tư',    'Ngưỡng tồn kho tối thiểu mặc định',     '10',   'đơn vị','SO_NGUYEN', 0, 1000, 'Dùng khi vật tư chưa đặt ngưỡng riêng'),
('TS_DP01', 'Đặt phòng', 'Tỷ lệ đặt cọc tối thiểu',               '50',   '%',     'SO_NGUYEN', 0, 100,  NULL),
('TS_DP02', 'Đặt phòng', 'Hủy trước giờ nhận phòng để được hoàn cọc', '24', 'giờ', 'SO_NGUYEN', 0, 720, NULL),
('TS_DP03', 'Đặt phòng', 'Tỷ lệ hoàn cọc khi hủy đúng hạn',       '100',  '%',     'SO_NGUYEN', 0, 100,  NULL),
('TS_DP04', 'Đặt phòng', 'Số đêm tối đa cho một đơn',             '30',   'đêm',   'SO_NGUYEN', 1, 365,  NULL),
('TS_TC01', 'Thu chi',   'Mức giảm giá cần Quản lý phê duyệt',    '10',   '%',     'SO_NGUYEN', 0, 100,  'Giảm trên mức này phải gửi duyệt'),
('TS_DG01', 'Đánh giá',  'Độ dài ý kiến tối đa',                  '1000', 'ký tự', 'SO_NGUYEN', 100, 5000, NULL),
('TS_DG02', 'Đánh giá',  'Số lượt báo cáo để tự ẩn đánh giá',     '3',    'lượt',  'SO_NGUYEN', 1, 100,  NULL),
('TS_DG03', 'Đánh giá',  'Hạn gửi đánh giá sau ngày trả phòng',   '14',   'ngày',  'SO_NGUYEN', 1, 90,   NULL);

-- ---------------------------------------------------------------------
-- 6. Danh mục trạng thái (mã khớp server/src/constants/status.js của Tài)
-- ---------------------------------------------------------------------
INSERT INTO TrangThaiPhong (MaTTPhong, TenTrangThai, MauHienThi) VALUES
('SAN_SANG',      'Sẵn sàng',      'green'),
('DA_DAT',        'Đã đặt',        'blue'),
('DANG_CO_KHACH', 'Đang có khách', 'purple'),
('CHO_DON',       'Chờ dọn',       'yellow'),
('DANG_DON',      'Đang dọn',      'orange'),
('BAO_TRI',       'Bảo trì',       'red');

INSERT INTO TrangThaiDP (MaTTDP, TenTrangThai, MauHienThi) VALUES
('CHO_XAC_NHAN', 'Chờ xác nhận', 'yellow'),
('DA_XAC_NHAN',  'Đã xác nhận',  'blue'),
('DANG_O',       'Đang lưu trú', 'purple'),
('HOAN_TAT',     'Hoàn tất',     'green'),
('DA_HUY',       'Đã hủy',       'gray'),
('TU_CHOI',      'Bị từ chối',   'red');

-- ---------------------------------------------------------------------
-- 7. Homestay, loại phòng, 15 phòng (Tài hỗ trợ)
-- ---------------------------------------------------------------------
INSERT INTO Homestay (MaHomestay, TenHomestay, DiaChi, KhuVuc, MoTa, TienNghi, GioNhanPhong, GioTraPhong,
                      Hotline, Email, MaChuSoHuu, TrangThaiDuyet, NgayGuiDuyet, NgayDuyet, NguoiDuyet) VALUES
('HM000001', 'Homestay Góc Nhỏ', '12 Đường Hoa Hồng, Phường 4, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Phong cách mộc mạc, view thung lũng đồi thông, có sân vườn tổ chức tiệc nướng.',
 JSON_ARRAY('Wifi', 'Bếp ăn', 'Thuê xe máy', 'Sân BBQ', 'Chỗ để xe'), '14:00:00', '12:00:00',
 '0263 3 888 999', 'lienhe@gocnho.local', 'ND000002', 'DA_DUYET', '2026-09-20 09:00:00', '2026-09-21 10:15:00', 'ND000001'),
('HM000002', 'Mây Ngàn Homestay', '45 Đường Trần Hưng Đạo, Phường 10, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Nhà gỗ trên đồi, ngắm mây buổi sáng, phù hợp nhóm bạn.',
 JSON_ARRAY('Wifi', 'Bếp ăn', 'Sân BBQ'), '14:00:00', '12:00:00',
 '0263 3 777 111', 'mayngan@gocnho.local', 'ND000010', 'CHO_DUYET', '2026-10-05 15:30:00', NULL, NULL),
('HM000003', 'Đồi Thông Xanh', '8 Đường Khe Sanh, Phường 10, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Bungalow giữa rừng thông, yên tĩnh, có khu cắm trại.',
 JSON_ARRAY('Wifi', 'Chỗ để xe', 'Thuê xe máy'), '14:00:00', '11:00:00',
 '0263 3 777 222', 'doithong@gocnho.local', 'ND000010', 'CHO_DUYET', '2026-10-07 08:45:00', NULL, NULL);

INSERT INTO AnhHomestay (MaHomestay, DuongDan, LaAnhBia, ThuTu) VALUES
('HM000001', '/uploads/homestay/HM000001-1.jpg', 1, 1),
('HM000001', '/uploads/homestay/HM000001-2.jpg', 0, 2),
('HM000001', '/uploads/homestay/HM000001-3.jpg', 0, 3),
('HM000002', '/uploads/homestay/HM000002-1.jpg', 1, 1),
('HM000003', '/uploads/homestay/HM000003-1.jpg', 1, 1);

INSERT INTO LoaiPhong (MaLoaiPhong, MaHomestay, TenLoaiPhong, SucChua, GiaCoBan, DienTich, LoaiGiuong, TienNghi) VALUES
('LP01', 'HM000001', 'Phòng đơn',            1,  400000, 16.0, '1 giường đơn',        JSON_ARRAY('Wifi', 'Máy sưởi')),
('LP02', 'HM000001', 'Phòng đôi',            2,  600000, 22.0, '1 giường đôi',        JSON_ARRAY('Wifi', 'Máy sưởi', 'Ban công')),
('LP03', 'HM000001', 'Phòng đôi view đồi',   2,  750000, 25.0, '1 giường đôi',        JSON_ARRAY('Wifi', 'Máy sưởi', 'Ban công view đồi')),
('LP04', 'HM000001', 'Phòng gia đình',       6, 1200000, 40.0, '2 giường đôi + 1 đơn', JSON_ARRAY('Wifi', 'Máy sưởi', 'Bếp nhỏ')),
('LP05', 'HM000001', 'Bungalow vườn',        4,  950000, 35.0, '2 giường đôi',        JSON_ARRAY('Wifi', 'Sân vườn riêng')),
('LP06', 'HM000002', 'Phòng gỗ đôi',         2,  650000, 20.0, '1 giường đôi',        JSON_ARRAY('Wifi')),
('LP07', 'HM000003', 'Bungalow rừng thông',  3,  850000, 28.0, '1 đôi + 1 đơn',       JSON_ARRAY('Wifi', 'Chỗ để xe'));

INSERT INTO Phong (MaPhong, MaHomestay, MaLoaiPhong, SoPhong, Tang, SucChua, GiaMoiDem, MaTTPhong) VALUES
('P101', 'HM000001', 'LP02', 'P101', 1, 2,  600000, 'SAN_SANG'),
('P102', 'HM000001', 'LP02', 'P102', 1, 2,  600000, 'SAN_SANG'),
('P103', 'HM000001', 'LP01', 'P103', 1, 1,  400000, 'SAN_SANG'),
('P104', 'HM000001', 'LP01', 'P104', 1, 1,  400000, 'SAN_SANG'),
('P105', 'HM000001', 'LP05', 'P105', 1, 4,  950000, 'SAN_SANG'),
('P201', 'HM000001', 'LP04', 'P201', 2, 6, 1200000, 'SAN_SANG'),
('P202', 'HM000001', 'LP02', 'P202', 2, 2,  600000, 'SAN_SANG'),
('P203', 'HM000001', 'LP03', 'P203', 2, 2,  750000, 'SAN_SANG'),
('P204', 'HM000001', 'LP03', 'P204', 2, 2,  750000, 'SAN_SANG'),
('P205', 'HM000001', 'LP04', 'P205', 2, 6, 1200000, 'SAN_SANG'),
('P301', 'HM000001', 'LP02', 'P301', 3, 2,  600000, 'SAN_SANG'),
('P302', 'HM000001', 'LP03', 'P302', 3, 2,  750000, 'SAN_SANG'),
('P303', 'HM000001', 'LP01', 'P303', 3, 1,  400000, 'SAN_SANG'),
('P304', 'HM000001', 'LP05', 'P304', 3, 4,  950000, 'SAN_SANG'),
('P305', 'HM000001', 'LP01', 'P305', 3, 1,  400000, 'BAO_TRI'),
('MN101', 'HM000002', 'LP06', 'P101', 1, 2, 650000, 'SAN_SANG'),
('DT101', 'HM000003', 'LP07', 'B01',  1, 3, 850000, 'SAN_SANG');

-- ---------------------------------------------------------------------
-- 8. Khách hàng gắn với tài khoản mẫu (Tài bổ sung thêm khách vãng lai)
-- ---------------------------------------------------------------------
INSERT INTO KhachHang (MaKH, MaND, HoTen, SoDienThoai, Email, CCCD, GhiChu) VALUES
('KH000001', 'ND000008', 'Nguyễn Văn A', '0901234567', 'khach@gocnho.local', '079012345123', 'Thích phòng tầng 1');

INSERT INTO LyDoHuy (MaLyDo, TenLyDo) VALUES
('LD01', 'Thay đổi kế hoạch'),
('LD02', 'Đặt nhầm ngày'),
('LD03', 'Tìm được chỗ ở khác'),
('LD04', 'Lý do sức khỏe'),
('LD05', 'Lý do khác');

-- ---------------------------------------------------------------------
-- 9. Danh mục thanh toán, dịch vụ (Nhân bổ sung)
-- ---------------------------------------------------------------------
INSERT INTO PhuongThucThanhToan (MaPT, TenPT) VALUES
('TIEN_MAT',     'Tiền mặt'),
('CHUYEN_KHOAN', 'Chuyển khoản'),
('VI_DIEN_TU',   'Ví điện tử');

INSERT INTO LoaiGiaoDich (MaLoaiGD, TenLoai) VALUES
('THU_COC',    'Thu cọc'),
('THANH_TOAN', 'Thanh toán'),
('HOAN_TIEN',  'Hoàn tiền');

-- Hạng mục doanh thu (Nam) – thuế suất hộ kinh doanh, Nam chỉnh theo báo cáo
INSERT INTO HangMucDoanhThu (MaHangMuc, TenHangMuc, ThueSuatGTGT, ThueSuatTNCN) VALUES
('DT01', 'Tiền phòng',       5.00, 2.00),
('DT02', 'Dịch vụ ăn uống',  3.00, 1.50),
('DT03', 'Thuê xe',          5.00, 2.00),
('DT04', 'Giặt ủi',          5.00, 2.00),
('DT05', 'Đền bù',           0.00, 0.00),
('DT06', 'Dịch vụ khác',     5.00, 2.00);

INSERT INTO DichVu (MaDV, TenDV, Nhom, DonViTinh, DonGia, MaHangMuc) VALUES
('DV01', 'Ăn sáng',          'AN_UONG',   'suất',  80000,  'DT02'),
('DV02', 'Cà phê',           'AN_UONG',   'ly',    35000,  'DT02'),
('DV03', 'Nước suối',        'AN_UONG',   'chai',  15000,  'DT02'),
('DV04', 'Set BBQ',          'AN_UONG',   'set',   350000, 'DT02'),
('DV05', 'Thuê xe máy',      'DI_CHUYEN', 'ngày',  150000, 'DT03'),
('DV06', 'Đưa đón sân bay',  'DI_CHUYEN', 'lượt',  300000, 'DT03'),
('DV07', 'Giặt ủi',          'GIAT_UI',   'lần',   50000,  'DT04'),
('DV08', 'Lẩu gà lá é',      'AN_UONG',   'nồi',   450000, 'DT02');

-- ---------------------------------------------------------------------
-- 10. Nhân sự, ca trực, vật tư (Nam bổ sung)
-- ---------------------------------------------------------------------
INSERT INTO NhanVien (MaNV, MaND, MaHomestay, HoTen, SoDienThoai, ChucVu, NgayVaoLam) VALUES
('NV000001', 'ND000003', 'HM000001', 'Ngô Thanh Hà',  '0909000003', 'Quản lý',     '2025-01-02'),
('NV000002', 'ND000004', 'HM000001', 'Trần Thị Mai',  '0909000004', 'Lễ tân',      '2025-03-01'),
('NV000003', 'ND000005', 'HM000001', 'Lê Văn C',      '0909000005', 'Buồng phòng', '2025-03-01'),
('NV000004', 'ND000006', 'HM000001', 'Phạm Thị D',    '0909000006', 'Phục vụ F&B', '2025-04-15'),
('NV000005', 'ND000007', 'HM000001', 'Võ Thị Lan',    '0909000007', 'Kế toán',     '2025-02-10'),
('NV000006', 'ND000009', 'HM000001', 'Trần Thị B',    '0909000009', 'Lễ tân',      '2025-06-01');

INSERT INTO CaTruc (MaCa, TenCa, GioBatDau, GioKetThuc) VALUES
('SANG',  'Ca sáng',  '06:00:00', '14:00:00'),
('CHIEU', 'Ca chiều', '14:00:00', '22:00:00'),
('DEM',   'Ca đêm',   '22:00:00', '06:00:00');

INSERT INTO LoaiVatTu (MaLoaiVT, TenLoai) VALUES
('DV',  'Đồ vải'),
('PT',  'Đồ dùng phòng tắm'),
('MB',  'Minibar'),
('TH',  'Tiêu hao');

-- ---------------------------------------------------------------------
-- 11. Tiêu chí và mức độ đánh giá (Trọng bổ sung)
-- ---------------------------------------------------------------------
INSERT INTO TieuChiDanhGia (MaTieuChi, TenTieuChi, ThuTu) VALUES
('TC01', 'Vệ sinh',         1),
('TC02', 'Thái độ phục vụ', 2),
('TC03', 'Trang thiết bị',  3),
('TC04', 'Vị trí',          4);

INSERT INTO MucDoHaiLong (MaMucDo, TenMucDo, DiemQuyDoi) VALUES
('HAI_LONG',       'Hài lòng',       3),
('BINH_THUONG',    'Bình thường',    2),
('KHONG_HAI_LONG', 'Không hài lòng', 1);

-- ---------------------------------------------------------------------
-- 11b. Dữ liệu mẫu cho tìm kiếm (UC05, UC06) và đánh giá (UC24) (Trọng bổ sung)
--      6 homestay đã duyệt để MH33 có đủ kết quả; vài đơn đã hoàn tất để thử MH27.
--      Ngày của đơn tính theo CURDATE() để demo ngày nào cũng đúng trạng thái.
-- ---------------------------------------------------------------------
INSERT INTO Homestay (MaHomestay, TenHomestay, DiaChi, KhuVuc, MoTa, TienNghi, GioNhanPhong, GioTraPhong,
                      Hotline, Email, MaChuSoHuu, TrangThaiDuyet, NgayGuiDuyet, NgayDuyet, NguoiDuyet) VALUES
('HM000004', 'Sương Sớm Villa', '21 Đường Hoàng Hoa Thám, Phường 10, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Biệt thự kiểu Pháp có hồ bơi nước ấm, sân vườn rộng, hợp gia đình và nhóm đông.',
 JSON_ARRAY('Wifi', 'Hồ bơi', 'Bếp ăn', 'Sân BBQ', 'Chỗ để xe'), '14:00:00', '12:00:00',
 '0263 3 777 333', 'suongsom@gocnho.local', 'ND000010', 'DA_DUYET', '2026-09-10 09:00:00', '2026-09-11 10:00:00', 'ND000001'),
('HM000005', 'Nhà Gỗ Thung Lũng', '5 Đường Mai Anh Đào, Phường 8, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Nhà gỗ nhìn ra thung lũng hoa, buổi tối đốt lửa trại, có xe máy cho thuê.',
 JSON_ARRAY('Wifi', 'Thuê xe máy', 'Sân BBQ'), '14:00:00', '12:00:00',
 '0263 3 777 444', 'nhago@gocnho.local', 'ND000010', 'DA_DUYET', '2026-09-12 09:00:00', '2026-09-13 09:30:00', 'ND000001'),
('HM000006', 'Cối Xay Gió Homestay', '88 Đường Phù Đổng Thiên Vương, Phường 8, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Phòng nhỏ xinh giá mềm, gần chợ đêm, phù hợp khách đi một mình hoặc cặp đôi.',
 JSON_ARRAY('Wifi', 'Bếp ăn'), '14:00:00', '12:00:00',
 '0263 3 777 555', 'coixaygio@gocnho.local', 'ND000010', 'DA_DUYET', '2026-09-15 09:00:00', '2026-09-16 15:00:00', 'ND000001'),
('HM000007', 'Hoa Cỏ May Garden', '32 Đường Yersin, Phường 10, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Khu vườn hoa cỏ may, phòng có ban công, phục vụ bữa sáng tại vườn.',
 JSON_ARRAY('Wifi', 'Bếp ăn', 'Thuê xe máy', 'Chỗ để xe'), '13:00:00', '11:00:00',
 '0263 3 777 666', 'hoacomay@gocnho.local', 'ND000010', 'DA_DUYET', '2026-09-18 09:00:00', '2026-09-19 08:45:00', 'ND000001'),
('HM000008', 'Đồi Chè Cầu Đất Lodge', '120 Quốc lộ 20, Xã Xuân Trường, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Nằm giữa đồi chè Cầu Đất, săn mây buổi sáng, có hồ bơi vô cực.',
 JSON_ARRAY('Wifi', 'Hồ bơi', 'Sân BBQ', 'Chỗ để xe'), '14:00:00', '12:00:00',
 '0263 3 777 777', 'doiche@gocnho.local', 'ND000010', 'DA_DUYET', '2026-09-20 09:00:00', '2026-09-22 10:00:00', 'ND000001'),
('HM000009', 'Bảo Lộc Tea House', '15 Đường Lê Thị Pha, Phường 1, Bảo Lộc, Lâm Đồng', 'Bảo Lộc',
 'Nhà trà giữa đồi, yên tĩnh, có bếp chung và sân nướng BBQ.',
 JSON_ARRAY('Wifi', 'Bếp ăn', 'Sân BBQ', 'Thuê xe máy'), '14:00:00', '12:00:00',
 '0263 3 777 888', 'baoloc@gocnho.local', 'ND000010', 'DA_DUYET', '2026-09-25 09:00:00', '2026-09-26 10:00:00', 'ND000001');

INSERT INTO AnhHomestay (MaHomestay, DuongDan, LaAnhBia, ThuTu) VALUES
('HM000004', '/uploads/homestay/HM000004-1.jpg', 1, 1),
('HM000005', '/uploads/homestay/HM000005-1.jpg', 1, 1),
('HM000006', '/uploads/homestay/HM000006-1.jpg', 1, 1),
('HM000007', '/uploads/homestay/HM000007-1.jpg', 1, 1),
('HM000008', '/uploads/homestay/HM000008-1.jpg', 1, 1),
('HM000009', '/uploads/homestay/HM000009-1.jpg', 1, 1);

INSERT INTO LoaiPhong (MaLoaiPhong, MaHomestay, TenLoaiPhong, SucChua, GiaCoBan, DienTich, LoaiGiuong, TienNghi) VALUES
('LP08', 'HM000004', 'Phòng đôi hướng hồ bơi', 2, 1100000, 28.0, '1 giường đôi',        JSON_ARRAY('Wifi', 'Bồn tắm')),
('LP09', 'HM000004', 'Villa nguyên căn',       8, 3500000, 120.0, '4 giường đôi',       JSON_ARRAY('Wifi', 'Bếp riêng', 'Hồ bơi')),
('LP10', 'HM000005', 'Nhà gỗ đôi',             2,  700000, 20.0, '1 giường đôi',        JSON_ARRAY('Wifi', 'Máy sưởi')),
('LP11', 'HM000005', 'Nhà gỗ gia đình',        4, 1000000, 32.0, '2 giường đôi',        JSON_ARRAY('Wifi', 'Máy sưởi')),
('LP12', 'HM000006', 'Phòng đơn mini',         1,  300000, 12.0, '1 giường đơn',        JSON_ARRAY('Wifi')),
('LP13', 'HM000006', 'Phòng đôi tiêu chuẩn',   2,  450000, 16.0, '1 giường đôi',        JSON_ARRAY('Wifi')),
('LP14', 'HM000007', 'Phòng đôi ban công',     2,  650000, 22.0, '1 giường đôi',        JSON_ARRAY('Wifi', 'Ban công')),
('LP15', 'HM000007', 'Phòng 3 người',          3,  850000, 26.0, '1 đôi + 1 đơn',       JSON_ARRAY('Wifi', 'Ban công')),
('LP16', 'HM000008', 'Bungalow đồi chè',       2, 1300000, 30.0, '1 giường đôi',        JSON_ARRAY('Wifi', 'View đồi chè')),
('LP17', 'HM000008', 'Bungalow gia đình',      5, 1900000, 45.0, '2 giường đôi + 1 đơn', JSON_ARRAY('Wifi', 'View đồi chè')),
('LP18', 'HM000009', 'Phòng đôi nhà trà',      2,  550000, 20.0, '1 giường đôi',        JSON_ARRAY('Wifi')),
('LP19', 'HM000009', 'Phòng gia đình nhà trà', 4,  900000, 34.0, '2 giường đôi',        JSON_ARRAY('Wifi'));

INSERT INTO Phong (MaPhong, MaHomestay, MaLoaiPhong, SoPhong, Tang, SucChua, GiaMoiDem, MaTTPhong) VALUES
('SS101', 'HM000004', 'LP08', 'P101', 1, 2, 1100000, 'SAN_SANG'),
('SS102', 'HM000004', 'LP08', 'P102', 1, 2, 1100000, 'SAN_SANG'),
('SS201', 'HM000004', 'LP09', 'V01',  1, 8, 3500000, 'SAN_SANG'),
('NG101', 'HM000005', 'LP10', 'G01',  1, 2,  700000, 'SAN_SANG'),
('NG102', 'HM000005', 'LP10', 'G02',  1, 2,  700000, 'SAN_SANG'),
('NG103', 'HM000005', 'LP11', 'G03',  1, 4, 1000000, 'SAN_SANG'),
('CX101', 'HM000006', 'LP12', 'P101', 1, 1,  300000, 'SAN_SANG'),
('CX102', 'HM000006', 'LP13', 'P102', 1, 2,  450000, 'SAN_SANG'),
('CX103', 'HM000006', 'LP13', 'P103', 1, 2,  450000, 'SAN_SANG'),
('HC101', 'HM000007', 'LP14', 'P101', 1, 2,  650000, 'SAN_SANG'),
('HC102', 'HM000007', 'LP15', 'P102', 1, 3,  850000, 'SAN_SANG'),
('DC101', 'HM000008', 'LP16', 'B01',  1, 2, 1300000, 'SAN_SANG'),
('DC102', 'HM000008', 'LP17', 'B02',  1, 5, 1900000, 'SAN_SANG'),
('BL101', 'HM000009', 'LP18', 'P101', 1, 2,  550000, 'SAN_SANG'),
('BL102', 'HM000009', 'LP19', 'P102', 1, 4,  900000, 'SAN_SANG');

-- Khách vãng lai để có đánh giá của nhiều người
INSERT INTO KhachHang (MaKH, MaND, HoTen, SoDienThoai, Email, CCCD, GhiChu) VALUES
('KH000002', NULL, 'Lê Thu Hà',     '0912000002', 'thuha@example.com',   NULL, NULL),
('KH000003', NULL, 'Phạm Quốc Bảo', '0912000003', 'quocbao@example.com', NULL, NULL),
('KH000004', NULL, 'Trần Minh Khoa', '0912000004', 'minhkhoa@example.com', NULL, NULL);

-- Đơn mẫu. KH000001 (khach@gocnho.local):
--   DP000001 hoàn tất 4 ngày trước  -> ĐƯỢC đánh giá (thử MH27)
--   DP000002 hoàn tất 32 ngày trước -> quá hạn 14 ngày
--   DP000003 hoàn tất, đã đánh giá
--   DP000004 sắp tới, đã xác nhận   -> chưa được đánh giá; phòng P102 bận trong các ngày đó
INSERT INTO DatPhong (MaDP, MaKH, MaHomestay, MaPhong, NgayNhan, NgayTra, SoNguoiLon, SoTreEm,
                      GiaMoiDem, TongTienPhong, TienCoc, TienCocDaThu, NguonDat, MaTTDP) VALUES
('DP000001', 'KH000001', 'HM000001', 'P101', DATE_SUB(CURDATE(), INTERVAL 6 DAY),  DATE_SUB(CURDATE(), INTERVAL 4 DAY),  2, 0,  600000, 1200000,  600000,  600000, 'WEBSITE', 'HOAN_TAT'),
('DP000002', 'KH000001', 'HM000001', 'P203', DATE_SUB(CURDATE(), INTERVAL 34 DAY), DATE_SUB(CURDATE(), INTERVAL 32 DAY), 2, 0,  750000, 1500000,  750000,  750000, 'WEBSITE', 'HOAN_TAT'),
('DP000003', 'KH000001', 'HM000001', 'P201', DATE_SUB(CURDATE(), INTERVAL 66 DAY), DATE_SUB(CURDATE(), INTERVAL 64 DAY), 4, 1, 1200000, 2400000, 1200000, 1200000, 'WEBSITE', 'HOAN_TAT'),
('DP000004', 'KH000001', 'HM000001', 'P102', DATE_ADD(CURDATE(), INTERVAL 7 DAY),  DATE_ADD(CURDATE(), INTERVAL 9 DAY),  2, 0,  600000, 1200000,  600000,  600000, 'WEBSITE', 'DA_XAC_NHAN'),
('DP000005', 'KH000002', 'HM000001', 'P202', DATE_SUB(CURDATE(), INTERVAL 50 DAY), DATE_SUB(CURDATE(), INTERVAL 48 DAY), 2, 0,  600000, 1200000,  600000,  600000, 'TAI_QUAY', 'HOAN_TAT'),
('DP000006', 'KH000003', 'HM000001', 'P105', DATE_SUB(CURDATE(), INTERVAL 40 DAY), DATE_SUB(CURDATE(), INTERVAL 37 DAY), 3, 1,  950000, 2850000, 1425000, 1425000, 'WEBSITE', 'HOAN_TAT'),
('DP000007', 'KH000004', 'HM000004', 'SS101', DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 28 DAY), 2, 0, 1100000, 2200000, 1100000, 1100000, 'WEBSITE', 'HOAN_TAT'),
('DP000008', 'KH000002', 'HM000005', 'NG101', DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_SUB(CURDATE(), INTERVAL 23 DAY), 2, 0,  700000, 1400000,  700000,  700000, 'WEBSITE', 'HOAN_TAT'),
('DP000009', 'KH000003', 'HM000008', 'DC101', DATE_SUB(CURDATE(), INTERVAL 20 DAY), DATE_SUB(CURDATE(), INTERVAL 18 DAY), 2, 0, 1300000, 2600000, 1300000, 1300000, 'WEBSITE', 'HOAN_TAT'),
('DP000010', 'KH000004', 'HM000007', 'HC101', DATE_SUB(CURDATE(), INTERVAL 15 DAY), DATE_SUB(CURDATE(), INTERVAL 13 DAY), 2, 0,  650000, 1300000,  650000,  650000, 'WEBSITE', 'HOAN_TAT');

INSERT INTO DanhGia (MaDG, MaDP, MaKH, MaHomestay, SoSao, YKien, NgayGui, TrangThai) VALUES
('DG000001', 'DP000003', 'KH000001', 'HM000001', 5, 'Phòng sạch, view đồi thông rất đẹp, chủ nhà nhiệt tình chỉ đường đi chơi.', DATE_SUB(NOW(), INTERVAL 63 DAY), 'HIEN_THI'),
('DG000002', 'DP000005', 'KH000002', 'HM000001', 5, 'Buổi tối nướng BBQ ở sân vườn rất vui, sẽ quay lại.',                     DATE_SUB(NOW(), INTERVAL 47 DAY), 'HIEN_THI'),
('DG000003', 'DP000006', 'KH000003', 'HM000001', 4, 'Bungalow rộng, hơi xa trung tâm nhưng có thuê xe máy nên tiện.',            DATE_SUB(NOW(), INTERVAL 36 DAY), 'HIEN_THI'),
('DG000004', 'DP000007', 'KH000004', 'HM000004', 5, 'Hồ bơi nước ấm tuyệt vời, phù hợp đi cùng gia đình.',                       DATE_SUB(NOW(), INTERVAL 27 DAY), 'HIEN_THI'),
('DG000005', 'DP000008', 'KH000002', 'HM000005', 4, 'Nhà gỗ ấm cúng, đêm hơi lạnh nhưng có máy sưởi.',                           DATE_SUB(NOW(), INTERVAL 22 DAY), 'HIEN_THI'),
('DG000006', 'DP000009', 'KH000003', 'HM000008', 5, 'Sáng dậy săn mây trên đồi chè, cảnh rất đẹp.',                              DATE_SUB(NOW(), INTERVAL 17 DAY), 'HIEN_THI'),
('DG000007', 'DP000010', 'KH000004', 'HM000007', 3, 'Vườn đẹp, phòng hơi nhỏ so với hình.',                                       DATE_SUB(NOW(), INTERVAL 12 DAY), 'HIEN_THI');

INSERT INTO ChiTietDanhGia (MaDG, MaTieuChi, MaMucDo) VALUES
('DG000001', 'TC01', 'HAI_LONG'), ('DG000001', 'TC02', 'HAI_LONG'), ('DG000001', 'TC03', 'HAI_LONG'),    ('DG000001', 'TC04', 'HAI_LONG'),
('DG000002', 'TC01', 'HAI_LONG'), ('DG000002', 'TC02', 'HAI_LONG'), ('DG000002', 'TC03', 'BINH_THUONG'), ('DG000002', 'TC04', 'HAI_LONG'),
('DG000003', 'TC01', 'HAI_LONG'), ('DG000003', 'TC02', 'HAI_LONG'), ('DG000003', 'TC03', 'HAI_LONG'),    ('DG000003', 'TC04', 'BINH_THUONG'),
('DG000004', 'TC01', 'HAI_LONG'), ('DG000004', 'TC02', 'HAI_LONG'), ('DG000004', 'TC03', 'HAI_LONG'),    ('DG000004', 'TC04', 'HAI_LONG'),
('DG000005', 'TC01', 'HAI_LONG'), ('DG000005', 'TC02', 'HAI_LONG'), ('DG000005', 'TC03', 'BINH_THUONG'), ('DG000005', 'TC04', 'HAI_LONG'),
('DG000006', 'TC01', 'HAI_LONG'), ('DG000006', 'TC02', 'HAI_LONG'), ('DG000006', 'TC03', 'HAI_LONG'),    ('DG000006', 'TC04', 'HAI_LONG'),
('DG000007', 'TC01', 'BINH_THUONG'), ('DG000007', 'TC02', 'HAI_LONG'), ('DG000007', 'TC03', 'KHONG_HAI_LONG'), ('DG000007', 'TC04', 'HAI_LONG');

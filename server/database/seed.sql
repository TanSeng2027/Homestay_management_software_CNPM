-- Người phụ trách: Lữ Chiến Tấn Sang (Tài hỗ trợ phần homestay, loại phòng, phòng)
-- =====================================================================
-- Dữ liệu mẫu Homestay Góc Nhỏ. Chạy sau schema.sql.
--
-- Mọi tài khoản mẫu dùng chung mật khẩu: Matkhau@123
--   admin@gocnho.local                 Quản trị viên (chủ homestay, Lữ Chiến Tấn Sang)
--   tanseng@gocnho.local               Quản trị viên thứ hai (TanSeng)
--   Quản trị viên không sửa, khóa, mở khóa được tài khoản của nhau.
--   letan@ … letan4@gocnho.local       Lễ tân (kiêm thu ngân, kế toán)
--   nhanvien@, nhanvien2@gocnho.local  Nhân viên (phục vụ, buồng phòng)
--   khach@gocnho.local                 Khách hàng (Nguyễn Văn A)
--
-- Mỗi người thêm dữ liệu mẫu cho module của mình vào đúng khu vực, không sửa khu vực khác.
-- =====================================================================

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- 1. Vai trò
-- ---------------------------------------------------------------------
INSERT INTO VaiTro (MaVT, TenVT, MoTa, LaNhanVien) VALUES
('KH',  'Khách hàng',     'Tìm kiếm, đặt phòng, thanh toán, đánh giá', 0),
('LT',  'Lễ tân',         'Tiếp nhận khách, đặt phòng, nhận/trả phòng, thu tiền, đối soát, báo cáo thuế', 1),
('NV',  'Nhân viên',      'Phục vụ khách, ghi nhận dịch vụ, dọn phòng, vật tư', 1),
('QTV', 'Quản trị viên',  'Chủ homestay: hệ thống, homestay, phòng, nhân sự, phê duyệt; nghiệp vụ quầy chỉ xem', 1);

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
('CN21', 'Quản lý đánh giá',            'Báo cáo & đánh giá', 21),
('CN22', 'Đặt phòng trực tuyến',        'Đặt phòng & lưu trú', 22),
('CN23', 'Ca của tôi & chấm công',      'Vận hành', 23);

-- ---------------------------------------------------------------------
-- 3. Phân quyền (Xem, Them, Sua, Xoa, Duyet, Xuat)
-- ---------------------------------------------------------------------
-- Quản trị viên (chủ homestay): toàn quyền phần hệ thống và tài sản; nghiệp vụ của lễ tân,
-- nhân viên (đặt phòng, lưu trú, thu tiền, giao dịch) chỉ được xem và xuất, không tự thao tác.
INSERT INTO PhanQuyen (MaVT, MaCN, Xem, Them, Sua, Xoa, Duyet, Xuat) VALUES
('QTV', 'CN01', 1, 1, 1, 1, 1, 1),
('QTV', 'CN02', 1, 1, 1, 1, 1, 1),
('QTV', 'CN03', 1, 1, 1, 1, 1, 1),
('QTV', 'CN04', 1, 0, 0, 0, 0, 1),
('QTV', 'CN05', 1, 1, 1, 0, 0, 0),
('QTV', 'CN06', 1, 1, 1, 1, 0, 0),
('QTV', 'CN07', 1, 1, 1, 1, 0, 0),
('QTV', 'CN08', 1, 1, 1, 1, 0, 0),
('QTV', 'CN09', 1, 0, 0, 0, 0, 1),
('QTV', 'CN10', 1, 0, 0, 0, 0, 1),
('QTV', 'CN11', 1, 0, 0, 0, 0, 0),
('QTV', 'CN12', 1, 0, 0, 0, 0, 1),
('QTV', 'CN15', 1, 1, 1, 0, 1, 1),
('QTV', 'CN17', 1, 0, 0, 0, 1, 0),
('QTV', 'CN18', 1, 0, 0, 0, 0, 1),
('QTV', 'CN19', 1, 0, 0, 0, 0, 1),
('QTV', 'CN20', 1, 1, 1, 1, 1, 1),
('QTV', 'CN21', 1, 1, 1, 1, 1, 1),
('QTV', 'CN22', 1, 0, 0, 0, 0, 0),
-- Lễ tân: tiếp nhận khách và kế toán (thu tiền, đối soát, hoàn tiền, chốt báo cáo thuế)
('LT', 'CN06', 1, 0, 0, 0, 0, 0),
('LT', 'CN09', 1, 1, 1, 0, 1, 1),
('LT', 'CN10', 1, 1, 1, 0, 0, 1),
('LT', 'CN11', 1, 1, 1, 0, 0, 0),
('LT', 'CN12', 1, 1, 0, 0, 0, 1),
('LT', 'CN13', 1, 1, 1, 1, 0, 0),
('LT', 'CN16', 1, 1, 1, 0, 0, 0),
('LT', 'CN17', 1, 1, 0, 0, 0, 0),
('LT', 'CN18', 1, 1, 1, 0, 0, 1),
('LT', 'CN19', 1, 1, 0, 0, 0, 1),
('LT', 'CN22', 1, 1, 1, 0, 0, 0),
('LT', 'CN23', 1, 1, 0, 0, 0, 0),
-- Nhân viên: phục vụ khách (ghi nhận dịch vụ) và buồng phòng (dọn phòng, vật tư)
('NV', 'CN06', 1, 0, 0, 0, 0, 0),
('NV', 'CN07', 1, 0, 0, 0, 0, 0),
('NV', 'CN13', 1, 1, 1, 0, 0, 0),
('NV', 'CN14', 1, 1, 1, 0, 0, 0),
('NV', 'CN15', 1, 1, 0, 0, 0, 0),
('NV', 'CN16', 1, 1, 1, 0, 0, 0),
('NV', 'CN23', 1, 1, 0, 0, 0, 0),
-- Khách hàng: chỉ các chức năng tự phục vụ. Service của Tài/Nhân tự lọc đúng đơn, hóa đơn của khách.
('KH', 'CN12', 1, 1, 0, 0, 0, 1),
('KH', 'CN22', 1, 1, 1, 0, 0, 0);
-- Tên quyền trong route của Tài, Nhân, Nam (P.DAT_PHONG, P.HOA_DON…) quy về các mã CN ở trên,
-- xem khối P trong server/src/constants/permissions.js.

-- ---------------------------------------------------------------------
-- 4. Tài khoản mẫu (mật khẩu: Matkhau@123)
-- ---------------------------------------------------------------------
INSERT INTO NguoiDung (MaND, HoTen, Email, SoDienThoai, MatKhau, MaVT, LanDangNhapCuoi) VALUES
('ND000001', 'Lữ Chiến Tấn Sang', 'admin@gocnho.local',     '0909000001', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'QTV', NULL),
('ND000002', 'TanSeng',           'tanseng@gocnho.local',   '0909000002', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'QTV', NULL),
('ND000003', 'Ngô Thanh Hà',      'letan3@gocnho.local',    '0909000003', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'LT',  NULL),
('ND000004', 'Trần Thị Mai',      'letan@gocnho.local',     '0909000004', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'LT',  NULL),
('ND000005', 'Lê Văn C',          'nhanvien@gocnho.local',  '0909000005', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'NV',  NULL),
('ND000006', 'Phạm Thị D',        'nhanvien2@gocnho.local', '0909000006', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'NV',  NULL),
('ND000007', 'Võ Thị Lan',        'letan4@gocnho.local',    '0909000007', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'LT',  NULL),
('ND000008', 'Nguyễn Văn A',      'khach@gocnho.local',     '0901234567', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'KH',  NULL),
('ND000009', 'Trần Thị B',        'letan2@gocnho.local',    '0909000009', '$2a$10$rNIaSmJqrngeglkl4EqZe.n87Xk.t.QFzEgxyzJksQRL3jJt8Gpx6', 'LT',  NULL);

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
('TS_TC01', 'Thu chi',   'Mức giảm giá cần chủ homestay phê duyệt',    '10',   '%',     'SO_NGUYEN', 0, 100,  'Giảm trên mức này phải gửi duyệt'),
('TS_DG01', 'Đánh giá',  'Độ dài ý kiến tối đa',                  '1000', 'ký tự', 'SO_NGUYEN', 100, 5000, NULL),
('TS_DG02', 'Đánh giá',  'Số lượt báo cáo để tự ẩn đánh giá',     '3',    'lượt',  'SO_NGUYEN', 1, 100,  NULL),
('TS_DG03', 'Đánh giá',  'Hạn gửi đánh giá sau ngày trả phòng',   '14',   'ngày',  'SO_NGUYEN', 1, 90,   NULL);

-- ---------------------------------------------------------------------
-- 6. Danh mục trạng thái (mã khớp server/src/constants/status.js của Tài)
-- ---------------------------------------------------------------------
INSERT INTO TrangThaiPhong (MaTT, TenTT) VALUES
('SAN_SANG',      'Sẵn sàng'),
('DA_DAT',        'Đã đặt'),
('DANG_CO_KHACH', 'Đang có khách'),
('CHO_DON',       'Chờ dọn'),
('DANG_DON',      'Đang dọn'),
('BAO_TRI',       'Bảo trì');

-- Đơn bị lễ tân từ chối cũng về DA_HUY (lý do lưu ở DatPhong.LyDoTuChoi)
INSERT INTO TrangThaiDP (MaTT, TenTT) VALUES
('CHO_XAC_NHAN', 'Chờ xác nhận'),
('DA_XAC_NHAN',  'Đã xác nhận'),
('DANG_O',       'Đang lưu trú'),
('HOAN_TAT',     'Hoàn tất'),
('DA_HUY',       'Đã hủy');

-- ---------------------------------------------------------------------
-- 7. Homestay, loại phòng, phòng (Tài). Khóa số tự tăng; ảnh nằm trong cột HinhAnh.
-- ---------------------------------------------------------------------
INSERT INTO Homestay (MaHomestay, TenHomestay, DiaChi, KhuVuc, MoTa, TienNghi, HinhAnh, GioNhanPhong, GioTraPhong,
                      Hotline, Email, MaChuSoHuu, TrangThaiDuyet, NgayGuiDuyet, NgayDuyet, NguoiDuyet) VALUES
(1, 'Homestay Góc Nhỏ', '12 Đường Hoa Hồng, Phường 4, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Phong cách mộc mạc, view thung lũng đồi thông, có sân vườn tổ chức tiệc nướng.',
 JSON_ARRAY('Wifi', 'Bếp ăn', 'Thuê xe máy', 'Sân BBQ', 'Chỗ để xe'),
 JSON_ARRAY(JSON_OBJECT('duongDan', '/uploads/homestay/HM000001-1.jpg', 'laAnhBia', TRUE), JSON_OBJECT('duongDan', '/uploads/homestay/HM000001-2.jpg', 'laAnhBia', FALSE), JSON_OBJECT('duongDan', '/uploads/homestay/HM000001-3.jpg', 'laAnhBia', FALSE)),
 '14:00', '12:00',
 '0263 3 888 999', 'lienhe@gocnho.local', 'ND000001', 'DA_DUYET', '2026-09-20 09:00:00', '2026-09-21 10:15:00', 'ND000001'),
(2, 'Mây Ngàn Homestay', '45 Đường Trần Hưng Đạo, Phường 10, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Nhà gỗ trên đồi, ngắm mây buổi sáng, phù hợp nhóm bạn.',
 JSON_ARRAY('Wifi', 'Bếp ăn', 'Sân BBQ'),
 JSON_ARRAY(JSON_OBJECT('duongDan', '/uploads/homestay/HM000002-1.jpg', 'laAnhBia', TRUE)),
 '14:00', '12:00',
 '0263 3 777 111', 'mayngan@gocnho.local', 'ND000001', 'CHO_DUYET', '2026-10-05 15:30:00', NULL, NULL),
(3, 'Đồi Thông Xanh', '8 Đường Khe Sanh, Phường 10, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Bungalow giữa rừng thông, yên tĩnh, có khu cắm trại.',
 JSON_ARRAY('Wifi', 'Chỗ để xe', 'Thuê xe máy'),
 JSON_ARRAY(JSON_OBJECT('duongDan', '/uploads/homestay/HM000003-1.jpg', 'laAnhBia', TRUE)),
 '14:00', '11:00',
 '0263 3 777 222', 'doithong@gocnho.local', 'ND000001', 'CHO_DUYET', '2026-10-07 08:45:00', NULL, NULL);

INSERT INTO LoaiPhong (MaLoaiPhong, MaHomestay, TenLoaiPhong, SucChua, GiaCoBan, DienTich, LoaiGiuong, TienNghi) VALUES
(1, 1, 'Phòng đơn',            1,  400000, 16.0, '1 giường đơn',        JSON_ARRAY('Wifi', 'Máy sưởi')),
(2, 1, 'Phòng đôi',            2,  600000, 22.0, '1 giường đôi',        JSON_ARRAY('Wifi', 'Máy sưởi', 'Ban công')),
(3, 1, 'Phòng đôi view đồi',   2,  750000, 25.0, '1 giường đôi',        JSON_ARRAY('Wifi', 'Máy sưởi', 'Ban công view đồi')),
(4, 1, 'Phòng gia đình',       6, 1200000, 40.0, '2 giường đôi + 1 đơn', JSON_ARRAY('Wifi', 'Máy sưởi', 'Bếp nhỏ')),
(5, 1, 'Bungalow vườn',        4,  950000, 35.0, '2 giường đôi',        JSON_ARRAY('Wifi', 'Sân vườn riêng')),
(6, 2, 'Phòng gỗ đôi',         2,  650000, 20.0, '1 giường đôi',        JSON_ARRAY('Wifi')),
(7, 3, 'Bungalow rừng thông',  3,  850000, 28.0, '1 đôi + 1 đơn',       JSON_ARRAY('Wifi', 'Chỗ để xe'));

INSERT INTO Phong (MaPhong, SoPhong, MaHomestay, MaLoaiPhong, Tang, SucChua, GiaPhong, MaTT) VALUES
(1, 'P101', 1, 2, 1, 2,  600000, 'SAN_SANG'),
(2, 'P102', 1, 2, 1, 2,  600000, 'SAN_SANG'),
(3, 'P103', 1, 1, 1, 1,  400000, 'SAN_SANG'),
(4, 'P104', 1, 1, 1, 1,  400000, 'SAN_SANG'),
(5, 'P105', 1, 5, 1, 4,  950000, 'SAN_SANG'),
(6, 'P201', 1, 4, 2, 6, 1200000, 'SAN_SANG'),
(7, 'P202', 1, 2, 2, 2,  600000, 'SAN_SANG'),
(8, 'P203', 1, 3, 2, 2,  750000, 'SAN_SANG'),
(9, 'P204', 1, 3, 2, 2,  750000, 'SAN_SANG'),
(10, 'P205', 1, 4, 2, 6, 1200000, 'SAN_SANG'),
(11, 'P301', 1, 2, 3, 2,  600000, 'SAN_SANG'),
(12, 'P302', 1, 3, 3, 2,  750000, 'SAN_SANG'),
(13, 'P303', 1, 1, 3, 1,  400000, 'SAN_SANG'),
(14, 'P304', 1, 5, 3, 4,  950000, 'SAN_SANG'),
(15, 'P305', 1, 1, 3, 1,  400000, 'BAO_TRI'),
(16, 'P101', 2, 6, 1, 2,  650000, 'SAN_SANG'),
(17, 'B01', 3, 7, 1, 3,  850000, 'SAN_SANG');

-- ---------------------------------------------------------------------
-- 8. Khách hàng gắn với tài khoản mẫu (Tài bổ sung thêm khách vãng lai)
-- ---------------------------------------------------------------------
INSERT INTO KhachHang (MaKH, MaND, HoTen, SoDienThoai, Email, CCCD, GhiChu) VALUES
('KH000001', 'ND000008', 'Nguyễn Văn A', '0901234567', 'khach@gocnho.local', '079012345123', 'Thích phòng tầng 1');

INSERT INTO LyDoHuy (MaLyDo, TenLyDo) VALUES
(1, 'Thay đổi kế hoạch'),
(2, 'Đặt nhầm ngày'),
(3, 'Tìm được chỗ ở khác'),
(4, 'Lý do sức khỏe'),
(5, 'Lý do khác');

-- ---------------------------------------------------------------------
-- 9. Danh mục thanh toán, dịch vụ (Nhân bổ sung)
-- ---------------------------------------------------------------------
INSERT INTO PhuongThucThanhToan (MaPT, TenPT) VALUES
('TIEN_MAT',     'Tiền mặt'),
('CHUYEN_KHOAN', 'Chuyển khoản'),
('VI_DIEN_TU',   'Ví điện tử');

INSERT INTO LoaiGiaoDich (MaLoaiGD, TenLoaiGD) VALUES
('THU_COC',    'Thu cọc'),
('THANH_TOAN', 'Thanh toán'),
('HOAN_TIEN',  'Hoàn tiền');

-- Hạng mục doanh thu (Nam) – thuế suất tham khảo cho hộ kinh doanh nộp thuế theo tỷ lệ trên doanh thu.
-- Nhóm cần đối chiếu lại với quy định hiện hành trước khi dùng thật.
INSERT INTO HangMucDoanhThu (MaHangMuc, TenHangMuc, ThueSuatGTGT, ThueSuatTNCN, ThuTu) VALUES
('TIEN_PHONG', 'Tiền phòng',         5.00, 2.00, 1),
('AN_UONG',    'Dịch vụ ăn uống',    3.00, 1.50, 2),
('THUE_XE',    'Thuê xe',            5.00, 5.00, 3),
('GIAT_UI',    'Giặt ủi',            5.00, 2.00, 4),
('TOUR',       'Tour & trải nghiệm', 5.00, 2.00, 5),
('DEN_BU',     'Đền bù',             0.00, 0.00, 6),
('KHAC',       'Khác',               5.00, 2.00, 7);

INSERT INTO DichVu (MaDV, TenDV, NhomDV, DonViTinh, DonGia, MaHangMuc, DangCungCap) VALUES
(1, 'Ăn sáng',          'AN_UONG',   'suất',   80000, 'AN_UONG', 1),
(2, 'Cà phê',           'AN_UONG',   'ly',     35000, 'AN_UONG', 1),
(3, 'Nước suối',        'AN_UONG',   'chai',   15000, 'AN_UONG', 1),
(4, 'Set BBQ',          'AN_UONG',   'set',   350000, 'AN_UONG', 1),
(5, 'Lẩu gà lá é',      'AN_UONG',   'nồi',   450000, 'AN_UONG', 1),
(6, 'Thuê xe máy',      'DI_CHUYEN', 'ngày',  150000, 'THUE_XE', 1),
(7, 'Đưa đón sân bay',  'DI_CHUYEN', 'lượt',  300000, 'THUE_XE', 1),
(8, 'Giặt ủi',          'GIAT_UI',   'lần',    50000, 'GIAT_UI', 1),
(9, 'Tour săn mây',     'TOUR',      'người', 250000, 'TOUR',    1);

-- ---------------------------------------------------------------------
-- 10. Nhân sự, ca trực, vật tư (Nam bổ sung)
-- ---------------------------------------------------------------------
INSERT INTO NhanVien (MaNV, MaND, HoTen, ChucVu, SoDienThoai, Email, NgayVaoLam) VALUES
('NV000001', 'ND000003', 'Ngô Thanh Hà', 'LE_TAN',      '0909000003', 'letan3@gocnho.local',     '2025-01-02'),
('NV000002', 'ND000004', 'Trần Thị Mai', 'LE_TAN',      '0909000004', 'letan@gocnho.local',      '2025-03-01'),
('NV000003', 'ND000005', 'Lê Văn C',     'NHAN_VIEN',   '0909000005', 'nhanvien@gocnho.local',   '2025-03-01'),
('NV000004', 'ND000006', 'Phạm Thị D',   'NHAN_VIEN',   '0909000006', 'nhanvien2@gocnho.local',  '2025-04-15'),
('NV000005', 'ND000007', 'Võ Thị Lan',   'LE_TAN',      '0909000007', 'letan4@gocnho.local',     '2025-02-10'),
('NV000006', 'ND000009', 'Trần Thị B',   'LE_TAN',      '0909000009', 'letan2@gocnho.local',     '2025-06-01');

INSERT INTO CaTruc (MaCa, TenCa, GioBatDau, GioKetThuc) VALUES
('SANG',  'Ca sáng',  '06:00', '14:00'),
('CHIEU', 'Ca chiều', '14:00', '22:00'),
('DEM',   'Ca đêm',   '22:00', '06:00');

INSERT INTO LoaiVatTu (MaLoaiVT, TenLoaiVT) VALUES
('DO_VAI',    'Đồ vải'),
('PHONG_TAM', 'Đồ dùng phòng tắm'),
('MINIBAR',   'Minibar'),
('TIEU_HAO',  'Tiêu hao');

INSERT INTO VatTu (MaVT, TenVT, MaLoaiVT, DonViTinh, NguongToiThieu, DonGia) VALUES
('VT01', 'Khăn tắm',           'DO_VAI',    'cái',  20,  60000),
('VT02', 'Ga giường',          'DO_VAI',    'bộ',   15, 250000),
('VT03', 'Vỏ gối',             'DO_VAI',    'cái',  30,  40000),
('VT04', 'Bàn chải đánh răng', 'PHONG_TAM', 'cái',  50,   5000),
('VT05', 'Dầu gội',            'PHONG_TAM', 'chai', 30,  25000),
('VT06', 'Sữa tắm',            'PHONG_TAM', 'chai', 30,  25000),
('VT07', 'Giấy vệ sinh',       'TIEU_HAO',  'cuộn', 40,   6000),
('VT08', 'Nước suối',          'MINIBAR',   'chai', 48,   5000);

-- VT05 dưới ngưỡng để thử cảnh báo tồn kho thấp
INSERT INTO TonKhoVatTu (MaVT, SoLuongTon) VALUES
('VT01', 18), ('VT02', 32), ('VT03', 45), ('VT04', 80), ('VT05', 6), ('VT06', 12), ('VT07', 60), ('VT08', 120);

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
INSERT INTO Homestay (MaHomestay, TenHomestay, DiaChi, KhuVuc, MoTa, TienNghi, HinhAnh, GioNhanPhong, GioTraPhong,
                      Hotline, Email, MaChuSoHuu, TrangThaiDuyet, NgayGuiDuyet, NgayDuyet, NguoiDuyet) VALUES
(4, 'Sương Sớm Villa', '21 Đường Hoàng Hoa Thám, Phường 10, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Biệt thự kiểu Pháp có hồ bơi nước ấm, sân vườn rộng, hợp gia đình và nhóm đông.',
 JSON_ARRAY('Wifi', 'Hồ bơi', 'Bếp ăn', 'Sân BBQ', 'Chỗ để xe'),
 JSON_ARRAY(JSON_OBJECT('duongDan', '/uploads/homestay/HM000004-1.jpg', 'laAnhBia', TRUE)),
 '14:00', '12:00',
 '0263 3 777 333', 'suongsom@gocnho.local', 'ND000001', 'DA_DUYET', '2026-09-10 09:00:00', '2026-09-11 10:00:00', 'ND000001'),
(5, 'Nhà Gỗ Thung Lũng', '5 Đường Mai Anh Đào, Phường 8, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Nhà gỗ nhìn ra thung lũng hoa, buổi tối đốt lửa trại, có xe máy cho thuê.',
 JSON_ARRAY('Wifi', 'Thuê xe máy', 'Sân BBQ'),
 JSON_ARRAY(JSON_OBJECT('duongDan', '/uploads/homestay/HM000005-1.jpg', 'laAnhBia', TRUE)),
 '14:00', '12:00',
 '0263 3 777 444', 'nhago@gocnho.local', 'ND000001', 'DA_DUYET', '2026-09-12 09:00:00', '2026-09-13 09:30:00', 'ND000001'),
(6, 'Cối Xay Gió Homestay', '88 Đường Phù Đổng Thiên Vương, Phường 8, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Phòng nhỏ xinh giá mềm, gần chợ đêm, phù hợp khách đi một mình hoặc cặp đôi.',
 JSON_ARRAY('Wifi', 'Bếp ăn'),
 JSON_ARRAY(JSON_OBJECT('duongDan', '/uploads/homestay/HM000006-1.jpg', 'laAnhBia', TRUE)),
 '14:00', '12:00',
 '0263 3 777 555', 'coixaygio@gocnho.local', 'ND000001', 'DA_DUYET', '2026-09-15 09:00:00', '2026-09-16 15:00:00', 'ND000001'),
(7, 'Hoa Cỏ May Garden', '32 Đường Yersin, Phường 10, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Khu vườn hoa cỏ may, phòng có ban công, phục vụ bữa sáng tại vườn.',
 JSON_ARRAY('Wifi', 'Bếp ăn', 'Thuê xe máy', 'Chỗ để xe'),
 JSON_ARRAY(JSON_OBJECT('duongDan', '/uploads/homestay/HM000007-1.jpg', 'laAnhBia', TRUE)),
 '13:00', '11:00',
 '0263 3 777 666', 'hoacomay@gocnho.local', 'ND000001', 'DA_DUYET', '2026-09-18 09:00:00', '2026-09-19 08:45:00', 'ND000001'),
(8, 'Đồi Chè Cầu Đất Lodge', '120 Quốc lộ 20, Xã Xuân Trường, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Nằm giữa đồi chè Cầu Đất, săn mây buổi sáng, có hồ bơi vô cực.',
 JSON_ARRAY('Wifi', 'Hồ bơi', 'Sân BBQ', 'Chỗ để xe'),
 JSON_ARRAY(JSON_OBJECT('duongDan', '/uploads/homestay/HM000008-1.jpg', 'laAnhBia', TRUE)),
 '14:00', '12:00',
 '0263 3 777 777', 'doiche@gocnho.local', 'ND000001', 'DA_DUYET', '2026-09-20 09:00:00', '2026-09-22 10:00:00', 'ND000001'),
(9, 'Trại Mát Tea House', '15 Đường Trại Mát, Phường 11, Đà Lạt, Lâm Đồng', 'Đà Lạt',
 'Nhà trà giữa đồi, yên tĩnh, có bếp chung và sân nướng BBQ.',
 JSON_ARRAY('Wifi', 'Bếp ăn', 'Sân BBQ', 'Thuê xe máy'),
 JSON_ARRAY(JSON_OBJECT('duongDan', '/uploads/homestay/HM000009-1.jpg', 'laAnhBia', TRUE)),
 '14:00', '12:00',
 '0263 3 777 888', 'traimat@gocnho.local', 'ND000001', 'DA_DUYET', '2026-09-25 09:00:00', '2026-09-26 10:00:00', 'ND000001');

INSERT INTO LoaiPhong (MaLoaiPhong, MaHomestay, TenLoaiPhong, SucChua, GiaCoBan, DienTich, LoaiGiuong, TienNghi) VALUES
(8, 4, 'Phòng đôi hướng hồ bơi', 2, 1100000, 28.0, '1 giường đôi',        JSON_ARRAY('Wifi', 'Bồn tắm')),
(9, 4, 'Villa nguyên căn',       8, 3500000, 120.0, '4 giường đôi',       JSON_ARRAY('Wifi', 'Bếp riêng', 'Hồ bơi')),
(10, 5, 'Nhà gỗ đôi',             2,  700000, 20.0, '1 giường đôi',        JSON_ARRAY('Wifi', 'Máy sưởi')),
(11, 5, 'Nhà gỗ gia đình',        4, 1000000, 32.0, '2 giường đôi',        JSON_ARRAY('Wifi', 'Máy sưởi')),
(12, 6, 'Phòng đơn mini',         1,  300000, 12.0, '1 giường đơn',        JSON_ARRAY('Wifi')),
(13, 6, 'Phòng đôi tiêu chuẩn',   2,  450000, 16.0, '1 giường đôi',        JSON_ARRAY('Wifi')),
(14, 7, 'Phòng đôi ban công',     2,  650000, 22.0, '1 giường đôi',        JSON_ARRAY('Wifi', 'Ban công')),
(15, 7, 'Phòng 3 người',          3,  850000, 26.0, '1 đôi + 1 đơn',       JSON_ARRAY('Wifi', 'Ban công')),
(16, 8, 'Bungalow đồi chè',       2, 1300000, 30.0, '1 giường đôi',        JSON_ARRAY('Wifi', 'View đồi chè')),
(17, 8, 'Bungalow gia đình',      5, 1900000, 45.0, '2 giường đôi + 1 đơn', JSON_ARRAY('Wifi', 'View đồi chè')),
(18, 9, 'Phòng đôi nhà trà',      2,  550000, 20.0, '1 giường đôi',        JSON_ARRAY('Wifi')),
(19, 9, 'Phòng gia đình nhà trà', 4,  900000, 34.0, '2 giường đôi',        JSON_ARRAY('Wifi'));

INSERT INTO Phong (MaPhong, SoPhong, MaHomestay, MaLoaiPhong, Tang, SucChua, GiaPhong, MaTT) VALUES
(18, 'P101', 4, 8, 1, 2, 1100000, 'SAN_SANG'),
(19, 'P102', 4, 8, 1, 2, 1100000, 'SAN_SANG'),
(20, 'V01', 4, 9, 1, 8, 3500000, 'SAN_SANG'),
(21, 'G01', 5, 10, 1, 2,  700000, 'SAN_SANG'),
(22, 'G02', 5, 10, 1, 2,  700000, 'SAN_SANG'),
(23, 'G03', 5, 11, 1, 4, 1000000, 'SAN_SANG'),
(24, 'P101', 6, 12, 1, 1,  300000, 'SAN_SANG'),
(25, 'P102', 6, 13, 1, 2,  450000, 'SAN_SANG'),
(26, 'P103', 6, 13, 1, 2,  450000, 'SAN_SANG'),
(27, 'P101', 7, 14, 1, 2,  650000, 'SAN_SANG'),
(28, 'P102', 7, 15, 1, 3,  850000, 'SAN_SANG'),
(29, 'B01', 8, 16, 1, 2, 1300000, 'SAN_SANG'),
(30, 'B02', 8, 17, 1, 5, 1900000, 'SAN_SANG'),
(31, 'P101', 9, 18, 1, 2,  550000, 'SAN_SANG'),
(32, 'P102', 9, 19, 1, 4,  900000, 'SAN_SANG');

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
INSERT INTO DatPhong (MaDP, MaKH, MaPhong, NgayNhan, NgayTra, SoDem, SoNguoiLon, SoTreEm,
                      DonGia, TongTienPhong, TienCoc, NguonDat, MaTT) VALUES
('DP000001', 'KH000001',  1, DATE_SUB(CURDATE(), INTERVAL 6 DAY), DATE_SUB(CURDATE(), INTERVAL 4 DAY), 2, 2, 0,  600000, 1200000,  600000, 'WEBSITE', 'HOAN_TAT'),
('DP000002', 'KH000001',  8, DATE_SUB(CURDATE(), INTERVAL 34 DAY), DATE_SUB(CURDATE(), INTERVAL 32 DAY), 2, 2, 0,  750000, 1500000,  750000, 'WEBSITE', 'HOAN_TAT'),
('DP000003', 'KH000001',  6, DATE_SUB(CURDATE(), INTERVAL 66 DAY), DATE_SUB(CURDATE(), INTERVAL 64 DAY), 2, 4, 1, 1200000, 2400000, 1200000, 'WEBSITE', 'HOAN_TAT'),
('DP000004', 'KH000001',  2, DATE_ADD(CURDATE(), INTERVAL 7 DAY), DATE_ADD(CURDATE(), INTERVAL 9 DAY), 2, 2, 0,  600000, 1200000,  600000, 'WEBSITE', 'DA_XAC_NHAN'),
('DP000005', 'KH000002',  7, DATE_SUB(CURDATE(), INTERVAL 50 DAY), DATE_SUB(CURDATE(), INTERVAL 48 DAY), 2, 2, 0,  600000, 1200000,  600000, 'TAI_QUAY', 'HOAN_TAT'),
('DP000006', 'KH000003',  5, DATE_SUB(CURDATE(), INTERVAL 40 DAY), DATE_SUB(CURDATE(), INTERVAL 37 DAY), 3, 3, 1,  950000, 2850000, 1425000, 'WEBSITE', 'HOAN_TAT'),
('DP000007', 'KH000004', 18, DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 28 DAY), 2, 2, 0, 1100000, 2200000, 1100000, 'WEBSITE', 'HOAN_TAT'),
('DP000008', 'KH000002', 21, DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_SUB(CURDATE(), INTERVAL 23 DAY), 2, 2, 0,  700000, 1400000,  700000, 'WEBSITE', 'HOAN_TAT'),
('DP000009', 'KH000003', 29, DATE_SUB(CURDATE(), INTERVAL 20 DAY), DATE_SUB(CURDATE(), INTERVAL 18 DAY), 2, 2, 0, 1300000, 2600000, 1300000, 'WEBSITE', 'HOAN_TAT'),
('DP000010', 'KH000004', 27, DATE_SUB(CURDATE(), INTERVAL 15 DAY), DATE_SUB(CURDATE(), INTERVAL 13 DAY), 2, 2, 0,  650000, 1300000,  650000, 'WEBSITE', 'HOAN_TAT');

-- Tiền cọc đã thu của các đơn trên (bảng của Nhân)
INSERT INTO GiaoDichThanhToan (MaGD, MaHD, MaDP, MaLoaiGD, MaPT, SoTien, ThoiGian, NoiDung, NguoiThu, TrangThaiDoiSoat) VALUES
('TXN-MAU-001', NULL, 'DP000001', 'THU_COC', 'CHUYEN_KHOAN',  600000, DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 6 DAY), INTERVAL 7 DAY), 'Thu cọc đơn DP000001', 'ND000004', 'DA_KHOP'),
('TXN-MAU-002', NULL, 'DP000002', 'THU_COC', 'CHUYEN_KHOAN',  750000, DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 34 DAY), INTERVAL 7 DAY), 'Thu cọc đơn DP000002', 'ND000004', 'DA_KHOP'),
('TXN-MAU-003', NULL, 'DP000003', 'THU_COC', 'CHUYEN_KHOAN', 1200000, DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 66 DAY), INTERVAL 7 DAY), 'Thu cọc đơn DP000003', 'ND000004', 'DA_KHOP'),
('TXN-MAU-004', NULL, 'DP000004', 'THU_COC', 'CHUYEN_KHOAN',  600000, DATE_SUB(DATE_ADD(CURDATE(), INTERVAL 7 DAY), INTERVAL 7 DAY), 'Thu cọc đơn DP000004', 'ND000004', 'DA_KHOP'),
('TXN-MAU-005', NULL, 'DP000005', 'THU_COC', 'CHUYEN_KHOAN',  600000, DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 50 DAY), INTERVAL 7 DAY), 'Thu cọc đơn DP000005', 'ND000004', 'DA_KHOP'),
('TXN-MAU-006', NULL, 'DP000006', 'THU_COC', 'CHUYEN_KHOAN', 1425000, DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 40 DAY), INTERVAL 7 DAY), 'Thu cọc đơn DP000006', 'ND000004', 'DA_KHOP'),
('TXN-MAU-007', NULL, 'DP000007', 'THU_COC', 'CHUYEN_KHOAN', 1100000, DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 30 DAY), INTERVAL 7 DAY), 'Thu cọc đơn DP000007', 'ND000004', 'DA_KHOP'),
('TXN-MAU-008', NULL, 'DP000008', 'THU_COC', 'CHUYEN_KHOAN',  700000, DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 25 DAY), INTERVAL 7 DAY), 'Thu cọc đơn DP000008', 'ND000004', 'DA_KHOP'),
('TXN-MAU-009', NULL, 'DP000009', 'THU_COC', 'CHUYEN_KHOAN', 1300000, DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 20 DAY), INTERVAL 7 DAY), 'Thu cọc đơn DP000009', 'ND000004', 'DA_KHOP'),
('TXN-MAU-010', NULL, 'DP000010', 'THU_COC', 'CHUYEN_KHOAN',  650000, DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 15 DAY), INTERVAL 7 DAY), 'Thu cọc đơn DP000010', 'ND000004', 'DA_KHOP');

INSERT INTO DanhGia (MaDG, MaDP, MaKH, MaHomestay, SoSao, YKien, NgayGui, TrangThai) VALUES
('DG000001', 'DP000003', 'KH000001', 1, 5, 'Phòng sạch, view đồi thông rất đẹp, chủ nhà nhiệt tình chỉ đường đi chơi.', DATE_SUB(NOW(), INTERVAL 63 DAY), 'HIEN_THI'),
('DG000002', 'DP000005', 'KH000002', 1, 5, 'Buổi tối nướng BBQ ở sân vườn rất vui, sẽ quay lại.',                     DATE_SUB(NOW(), INTERVAL 47 DAY), 'HIEN_THI'),
('DG000003', 'DP000006', 'KH000003', 1, 4, 'Bungalow rộng, hơi xa trung tâm nhưng có thuê xe máy nên tiện.',            DATE_SUB(NOW(), INTERVAL 36 DAY), 'HIEN_THI'),
('DG000004', 'DP000007', 'KH000004', 4, 5, 'Hồ bơi nước ấm tuyệt vời, phù hợp đi cùng gia đình.',                       DATE_SUB(NOW(), INTERVAL 27 DAY), 'HIEN_THI'),
('DG000005', 'DP000008', 'KH000002', 5, 4, 'Nhà gỗ ấm cúng, đêm hơi lạnh nhưng có máy sưởi.',                           DATE_SUB(NOW(), INTERVAL 22 DAY), 'HIEN_THI'),
('DG000006', 'DP000009', 'KH000003', 8, 5, 'Sáng dậy săn mây trên đồi chè, cảnh rất đẹp.',                              DATE_SUB(NOW(), INTERVAL 17 DAY), 'HIEN_THI'),
('DG000007', 'DP000010', 'KH000004', 7, 3, 'Vườn đẹp, phòng hơi nhỏ so với hình.',                                       DATE_SUB(NOW(), INTERVAL 12 DAY), 'HIEN_THI');

INSERT INTO ChiTietDanhGia (MaDG, MaTieuChi, MaMucDo) VALUES
('DG000001', 'TC01', 'HAI_LONG'), ('DG000001', 'TC02', 'HAI_LONG'), ('DG000001', 'TC03', 'HAI_LONG'),    ('DG000001', 'TC04', 'HAI_LONG'),
('DG000002', 'TC01', 'HAI_LONG'), ('DG000002', 'TC02', 'HAI_LONG'), ('DG000002', 'TC03', 'BINH_THUONG'), ('DG000002', 'TC04', 'HAI_LONG'),
('DG000003', 'TC01', 'HAI_LONG'), ('DG000003', 'TC02', 'HAI_LONG'), ('DG000003', 'TC03', 'HAI_LONG'),    ('DG000003', 'TC04', 'BINH_THUONG'),
('DG000004', 'TC01', 'HAI_LONG'), ('DG000004', 'TC02', 'HAI_LONG'), ('DG000004', 'TC03', 'HAI_LONG'),    ('DG000004', 'TC04', 'HAI_LONG'),
('DG000005', 'TC01', 'HAI_LONG'), ('DG000005', 'TC02', 'HAI_LONG'), ('DG000005', 'TC03', 'BINH_THUONG'), ('DG000005', 'TC04', 'HAI_LONG'),
('DG000006', 'TC01', 'HAI_LONG'), ('DG000006', 'TC02', 'HAI_LONG'), ('DG000006', 'TC03', 'HAI_LONG'),    ('DG000006', 'TC04', 'HAI_LONG'),
('DG000007', 'TC01', 'BINH_THUONG'), ('DG000007', 'TC02', 'HAI_LONG'), ('DG000007', 'TC03', 'KHONG_HAI_LONG'), ('DG000007', 'TC04', 'HAI_LONG');

-- ---------------------------------------------------------------------
-- 12. Dữ liệu vận hành mẫu (Sang bổ sung khi ráp nối) – để MH15, MH16, MH13, MH22, MH23, MH25, MH26,
--     MH42, MH43 có dữ liệu khi demo. Ngày tính theo CURDATE() nên ngày nào chạy db:init cũng đúng.
--     Số tiền tính đúng quy tắc của billing.service: TamTinh = tiền phòng + dịch vụ + đền bù,
--     ThucThu = TamTinh − GiamGia − TienCocTru.
-- ---------------------------------------------------------------------
-- 12a. Hồ sơ lưu trú, dịch vụ, hóa đơn, thanh toán của các đơn đã hoàn tất ở trên
INSERT INTO HoSoLuuTru (MaHoSo, MaDP, MaPhong, MaKH, GioNhanThucTe, GioTraThucTe, CCCDDoiChieu, SoDemTinhTien,
                        NguoiNhanPhong, NguoiTraPhong, TrangThai) VALUES
('HS000001', 'DP000001',  1, 'KH000001', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 6 DAY), '14:20:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '11:05:00'), '079012345123', 2, 'ND000004', 'ND000004', 'DA_TRA_PHONG'),
('HS000002', 'DP000002',  8, 'KH000001', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 34 DAY), '14:20:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 32 DAY), '11:05:00'), '079012345123', 2, 'ND000004', 'ND000004', 'DA_TRA_PHONG'),
('HS000003', 'DP000003',  6, 'KH000001', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 66 DAY), '14:20:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 64 DAY), '11:05:00'), '079012345123', 2, 'ND000004', 'ND000004', 'DA_TRA_PHONG'),
('HS000004', 'DP000005',  7, 'KH000002', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 50 DAY), '14:20:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 48 DAY), '11:05:00'), '079188800002', 2, 'ND000004', 'ND000004', 'DA_TRA_PHONG'),
('HS000005', 'DP000006',  5, 'KH000003', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 40 DAY), '14:20:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 37 DAY), '11:05:00'), '079188800003', 3, 'ND000004', 'ND000004', 'DA_TRA_PHONG'),
('HS000006', 'DP000007', 18, 'KH000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 30 DAY), '14:20:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 28 DAY), '11:05:00'), '079188800004', 2, 'ND000004', 'ND000004', 'DA_TRA_PHONG'),
('HS000007', 'DP000008', 21, 'KH000002', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 25 DAY), '14:20:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 23 DAY), '11:05:00'), '079188800002', 2, 'ND000004', 'ND000004', 'DA_TRA_PHONG'),
('HS000008', 'DP000009', 29, 'KH000003', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 20 DAY), '14:20:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 18 DAY), '11:05:00'), '079188800003', 2, 'ND000004', 'ND000004', 'DA_TRA_PHONG'),
('HS000009', 'DP000010', 27, 'KH000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 15 DAY), '14:20:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 13 DAY), '11:05:00'), '079188800004', 2, 'ND000004', 'ND000004', 'DA_TRA_PHONG');

INSERT INTO SuDungDichVu (MaHoSo, MaDV, SoLuong, DonGia, ThanhTien, ThoiGian, NguoiGhi) VALUES
('HS000001', 1, 2, 80000, 160000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '08:00:00'), 'ND000006'),
('HS000003', 1, 4, 80000, 320000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 65 DAY), '08:00:00'), 'ND000006'),
('HS000004', 1, 2, 80000, 160000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 49 DAY), '08:00:00'), 'ND000006'),
('HS000004', 2, 2, 35000, 70000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 49 DAY), '08:00:00'), 'ND000006'),
('HS000005', 6, 2, 150000, 300000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 39 DAY), '08:00:00'), 'ND000006'),
('HS000008', 1, 2, 80000, 160000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 19 DAY), '08:00:00'), 'ND000006');

INSERT INTO HoaDon (MaHD, MaHoSo, MaDP, TienPhong, TienDichVu, TienDenBu, TamTinh, GiamGia, TrangThaiGiamGia,
                    TienCocTru, ThucThu, MaTT, NguoiLap, NgayThanhToan, NgayLap) VALUES
('HD000001', 'HS000001', 'DP000001', 1200000, 160000, 0, 1360000, 0, 'KHONG', 600000, 760000, 'DA_THANH_TOAN', 'ND000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '11:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '10:50:00')),
('HD000002', 'HS000002', 'DP000002', 1500000, 0, 0, 1500000, 0, 'KHONG', 750000, 750000, 'DA_THANH_TOAN', 'ND000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 32 DAY), '11:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 32 DAY), '10:50:00')),
('HD000003', 'HS000003', 'DP000003', 2400000, 320000, 0, 2720000, 0, 'KHONG', 1200000, 1520000, 'DA_THANH_TOAN', 'ND000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 64 DAY), '11:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 64 DAY), '10:50:00')),
('HD000004', 'HS000004', 'DP000005', 1200000, 230000, 0, 1430000, 0, 'KHONG', 600000, 830000, 'DA_THANH_TOAN', 'ND000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 48 DAY), '11:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 48 DAY), '10:50:00')),
('HD000005', 'HS000005', 'DP000006', 2850000, 300000, 0, 3150000, 0, 'KHONG', 1425000, 1725000, 'DA_THANH_TOAN', 'ND000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 37 DAY), '11:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 37 DAY), '10:50:00')),
('HD000006', 'HS000006', 'DP000007', 2200000, 0, 0, 2200000, 0, 'KHONG', 1100000, 1100000, 'DA_THANH_TOAN', 'ND000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 28 DAY), '11:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 28 DAY), '10:50:00')),
('HD000007', 'HS000007', 'DP000008', 1400000, 0, 0, 1400000, 0, 'KHONG', 700000, 700000, 'DA_THANH_TOAN', 'ND000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 23 DAY), '11:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 23 DAY), '10:50:00')),
('HD000008', 'HS000008', 'DP000009', 2600000, 160000, 0, 2760000, 0, 'KHONG', 1300000, 1460000, 'DA_THANH_TOAN', 'ND000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 18 DAY), '11:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 18 DAY), '10:50:00')),
('HD000009', 'HS000009', 'DP000010', 1300000, 0, 0, 1300000, 0, 'KHONG', 650000, 650000, 'DA_THANH_TOAN', 'ND000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 13 DAY), '11:00:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 13 DAY), '10:50:00'));

INSERT INTO ChiTietHoaDon (MaHD, STT, LoaiKhoan, TenKhoan, DonVi, SoLuong, DonGia, ThanhTien, MaHangMuc) VALUES
('HD000001', 1, 'TIEN_PHONG', 'Tiền phòng P101', 'đêm', 2, 600000, 1200000, 'TIEN_PHONG'),
('HD000001', 2, 'DICH_VU', 'Ăn sáng', 'suất', 2, 80000, 160000, 'AN_UONG'),
('HD000002', 1, 'TIEN_PHONG', 'Tiền phòng P203', 'đêm', 2, 750000, 1500000, 'TIEN_PHONG'),
('HD000003', 1, 'TIEN_PHONG', 'Tiền phòng P201', 'đêm', 2, 1200000, 2400000, 'TIEN_PHONG'),
('HD000003', 2, 'DICH_VU', 'Ăn sáng', 'suất', 4, 80000, 320000, 'AN_UONG'),
('HD000004', 1, 'TIEN_PHONG', 'Tiền phòng P202', 'đêm', 2, 600000, 1200000, 'TIEN_PHONG'),
('HD000004', 2, 'DICH_VU', 'Ăn sáng', 'suất', 2, 80000, 160000, 'AN_UONG'),
('HD000004', 3, 'DICH_VU', 'Cà phê', 'ly', 2, 35000, 70000, 'AN_UONG'),
('HD000005', 1, 'TIEN_PHONG', 'Tiền phòng P105', 'đêm', 3, 950000, 2850000, 'TIEN_PHONG'),
('HD000005', 2, 'DICH_VU', 'Thuê xe máy', 'ngày', 2, 150000, 300000, 'THUE_XE'),
('HD000006', 1, 'TIEN_PHONG', 'Tiền phòng P101', 'đêm', 2, 1100000, 2200000, 'TIEN_PHONG'),
('HD000007', 1, 'TIEN_PHONG', 'Tiền phòng G01', 'đêm', 2, 700000, 1400000, 'TIEN_PHONG'),
('HD000008', 1, 'TIEN_PHONG', 'Tiền phòng B01', 'đêm', 2, 1300000, 2600000, 'TIEN_PHONG'),
('HD000008', 2, 'DICH_VU', 'Ăn sáng', 'suất', 2, 80000, 160000, 'AN_UONG'),
('HD000009', 1, 'TIEN_PHONG', 'Tiền phòng P101', 'đêm', 2, 650000, 1300000, 'TIEN_PHONG');

INSERT INTO GiaoDichThanhToan (MaGD, MaHD, MaDP, MaLoaiGD, MaPT, SoTien, ThoiGian, NoiDung, NguoiThu, TrangThaiDoiSoat) VALUES
('TXN-MAU-101', 'HD000001', 'DP000001', 'THANH_TOAN', 'TIEN_MAT', 760000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '11:00:00'), 'Thanh toán hóa đơn HD000001', 'ND000004', 'CHO_DOI_SOAT'),
('TXN-MAU-102', 'HD000002', 'DP000002', 'THANH_TOAN', 'TIEN_MAT', 750000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 32 DAY), '11:00:00'), 'Thanh toán hóa đơn HD000002', 'ND000004', 'DA_KHOP'),
('TXN-MAU-103', 'HD000003', 'DP000003', 'THANH_TOAN', 'TIEN_MAT', 1520000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 64 DAY), '11:00:00'), 'Thanh toán hóa đơn HD000003', 'ND000004', 'DA_KHOP'),
('TXN-MAU-104', 'HD000004', 'DP000005', 'THANH_TOAN', 'TIEN_MAT', 830000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 48 DAY), '11:00:00'), 'Thanh toán hóa đơn HD000004', 'ND000004', 'DA_KHOP'),
('TXN-MAU-105', 'HD000005', 'DP000006', 'THANH_TOAN', 'TIEN_MAT', 1725000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 37 DAY), '11:00:00'), 'Thanh toán hóa đơn HD000005', 'ND000004', 'DA_KHOP'),
('TXN-MAU-106', 'HD000006', 'DP000007', 'THANH_TOAN', 'TIEN_MAT', 1100000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 28 DAY), '11:00:00'), 'Thanh toán hóa đơn HD000006', 'ND000004', 'DA_KHOP'),
('TXN-MAU-107', 'HD000007', 'DP000008', 'THANH_TOAN', 'TIEN_MAT', 700000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 23 DAY), '11:00:00'), 'Thanh toán hóa đơn HD000007', 'ND000004', 'DA_KHOP'),
('TXN-MAU-108', 'HD000008', 'DP000009', 'THANH_TOAN', 'TIEN_MAT', 1460000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 18 DAY), '11:00:00'), 'Thanh toán hóa đơn HD000008', 'ND000004', 'DA_KHOP'),
('TXN-MAU-109', 'HD000009', 'DP000010', 'THANH_TOAN', 'TIEN_MAT', 650000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 13 DAY), '11:00:00'), 'Thanh toán hóa đơn HD000009', 'ND000004', 'DA_KHOP');

-- 12b. Đơn đang diễn ra: DP000011 đang ở (P203), DP000012 đến hôm nay (thử MH16), DP000013 chờ xác nhận (thử MH13)
INSERT INTO DatPhong (MaDP, MaKH, MaPhong, NgayNhan, NgayTra, SoDem, SoNguoiLon, SoTreEm,
                      DonGia, TongTienPhong, TienCoc, NguonDat, MaTT, NguoiXacNhan, NgayXacNhan) VALUES
('DP000011', 'KH000002', 8, DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_ADD(CURDATE(), INTERVAL 1 DAY), 2, 2, 0, 750000, 1500000, 750000, 'WEBSITE', 'DANG_O', 'ND000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '09:00:00')),
('DP000012', 'KH000003', 4, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 2 DAY), 2, 1, 0, 400000,  800000, 400000, 'WEBSITE', 'DA_XAC_NHAN', 'ND000004', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '10:00:00')),
('DP000013', 'KH000004', 7, DATE_ADD(CURDATE(), INTERVAL 3 DAY), DATE_ADD(CURDATE(), INTERVAL 5 DAY), 2, 2, 0, 600000, 1200000, 600000, 'DIEN_THOAI', 'CHO_XAC_NHAN', NULL, NULL);

INSERT INTO GiaoDichThanhToan (MaGD, MaHD, MaDP, MaLoaiGD, MaPT, SoTien, ThoiGian, NoiDung, NguoiThu, TrangThaiDoiSoat) VALUES
('TXN-MAU-011', NULL, 'DP000011', 'THU_COC', 'CHUYEN_KHOAN', 750000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '09:00:00'), 'Thu cọc đơn DP000011', 'ND000008', 'CHO_DOI_SOAT'),
('TXN-MAU-012', NULL, 'DP000012', 'THU_COC', 'VI_DIEN_TU',   400000, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '10:00:00'), 'Thu cọc đơn DP000012', 'ND000008', 'CHO_DOI_SOAT'),
('TXN-MAU-013', NULL, 'DP000013', 'THU_COC', 'TIEN_MAT',     600000, TIMESTAMP(CURDATE(), '08:30:00'), 'Thu cọc đơn DP000013', 'ND000004', 'CHO_DOI_SOAT');

INSERT INTO HoSoLuuTru (MaHoSo, MaDP, MaPhong, MaKH, GioNhanThucTe, CCCDDoiChieu, NguoiNhanPhong, TrangThai) VALUES
('HS000010', 'DP000011', 8, 'KH000002', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '14:30:00'), '079188800002', 'ND000004', 'DANG_LUU_TRU');

INSERT INTO SuDungDichVu (MaHoSo, MaDV, SoLuong, DonGia, ThanhTien, ThoiGian, NguoiGhi) VALUES
('HS000010', 2, 2, 35000, 70000, TIMESTAMP(CURDATE(), '08:15:00'), 'ND000006');

UPDATE Phong SET MaTT = 'DANG_CO_KHACH' WHERE MaPhong = 8;
UPDATE Phong SET MaTT = 'CHO_DON' WHERE MaPhong = 3; -- P103 chờ dọn (thử MH19)

-- 12e. Đơn đã hoàn tất trong 9 tuần qua (sinh tự động) – để Tổng quan và báo cáo công suất, doanh thu có số liệu thật.
--      Mỗi phòng (trừ phòng bảo trì) mỗi tuần có tối đa 2 lượt khách, khoảng 3/4 số lượt có khách:
--      công suất tháng trước khoảng 45–50%, tháng này thấp hơn vì mới qua nửa tháng.
--      Mọi đơn đều kết thúc trước hôm nay 3 ngày và không trùng lịch với các đơn mẫu ở trên,
--      nên không ảnh hưởng sơ đồ phòng hôm nay hay các đơn để demo. Không dùng KH000001 (khach@) để "Đơn của tôi" gọn.
INSERT INTO KhachHang (MaKH, MaND, HoTen, SoDienThoai, Email, CCCD, GhiChu) VALUES
('KH000005', NULL, 'Võ Thị Mai',       '0912000005', 'vothimai@example.com',    NULL, NULL),
('KH000006', NULL, 'Đỗ Hoàng Nam',     '0912000006', 'hoangnam@example.com',    NULL, NULL),
('KH000007', NULL, 'Bùi Ngọc Anh',     '0912000007', 'ngocanh@example.com',     NULL, NULL),
('KH000008', NULL, 'Hoàng Gia Huy',    '0912000008', 'giahuy@example.com',      NULL, NULL),
('KH000009', NULL, 'Phan Thanh Tâm',   '0912000009', 'thanhtam@example.com',    NULL, NULL),
('KH000010', NULL, 'Ngô Bảo Châu',     '0912000010', 'baochau@example.com',     NULL, NULL),
('KH000011', NULL, 'Dương Minh Thư',   '0912000011', 'minhthu@example.com',     NULL, NULL),
('KH000012', NULL, 'Lý Quốc Việt',     '0912000012', 'quocviet@example.com',    NULL, NULL),
('KH000013', NULL, 'Trịnh Khánh Linh', '0912000013', 'khanhlinh@example.com',   NULL, NULL),
('KH000014', NULL, 'Mai Đức Phúc',     '0912000014', 'ducphuc@example.com',     NULL, NULL);

CREATE TEMPORARY TABLE SinhDon (
  stt INT PRIMARY KEY, MaPhong INT, SoPhong VARCHAR(10), GiaPhong INT, SucChua INT,
  NgayNhan DATE, NgayTra DATE, SoDem INT, MaKH VARCHAR(10), CoAnSang TINYINT
);

INSERT INTO SinhDon (stt, MaPhong, SoPhong, GiaPhong, SucChua, NgayNhan, NgayTra, SoDem, MaKH, CoAnSang)
WITH RECURSIVE tuan (w) AS (SELECT 1 UNION ALL SELECT w + 1 FROM tuan WHERE w < 9),
luot (s) AS (SELECT 0 UNION ALL SELECT 1),
ung AS (
  SELECT p.MaPhong, p.SoPhong, p.GiaPhong, p.SucChua, t.w, l.s,
         DATE_ADD(DATE_SUB(CURDATE(), INTERVAL (7 * t.w + 2) DAY), INTERVAL (3 * l.s) DAY) AS NgayNhan,
         2 + l.s * MOD(p.MaPhong + t.w, 2) AS SoDem
    FROM Phong p CROSS JOIN tuan t CROSS JOIN luot l
   WHERE p.MaTT <> 'BAO_TRI' AND MOD(p.MaPhong * 7 + t.w * 3 + l.s * 5, 4) < 3
)
SELECT ROW_NUMBER() OVER (ORDER BY u.NgayNhan, u.MaPhong) AS stt,
       u.MaPhong, u.SoPhong, u.GiaPhong, u.SucChua, u.NgayNhan, DATE_ADD(u.NgayNhan, INTERVAL u.SoDem DAY), u.SoDem,
       CONCAT('KH', LPAD(2 + MOD(u.MaPhong * 3 + u.w * 5 + u.s, 13), 6, '0')),
       MOD(u.MaPhong + u.w + u.s, 3) = 0
  FROM ung u
 WHERE NOT EXISTS (SELECT 1 FROM DatPhong d
                    WHERE d.MaPhong = u.MaPhong
                      AND d.NgayNhan < DATE_ADD(u.NgayNhan, INTERVAL u.SoDem DAY)
                      AND d.NgayTra > u.NgayNhan);

-- Mã nối tiếp các mã mẫu ở trên: DP000014…, HS000011…, HD000010…
INSERT INTO DatPhong (MaDP, MaKH, MaPhong, NgayNhan, NgayTra, SoDem, SoNguoiLon, SoTreEm, DonGia, TongTienPhong, TienCoc,
                      NguonDat, MaTT, NguoiXacNhan, NgayXacNhan)
SELECT CONCAT('DP', LPAD(13 + stt, 6, '0')), MaKH, MaPhong, NgayNhan, NgayTra, SoDem, LEAST(2, SucChua), 0,
       GiaPhong, GiaPhong * SoDem, ROUND(GiaPhong * SoDem / 2),
       ELT(1 + MOD(stt, 3), 'WEBSITE', 'TAI_QUAY', 'DIEN_THOAI'), 'HOAN_TAT',
       'ND000004', TIMESTAMP(DATE_SUB(NgayNhan, INTERVAL 7 DAY), '09:00:00')
  FROM SinhDon;

INSERT INTO GiaoDichThanhToan (MaGD, MaHD, MaDP, MaLoaiGD, MaPT, SoTien, ThoiGian, NoiDung, NguoiThu, TrangThaiDoiSoat)
SELECT CONCAT('TXN-SINH-COC-', LPAD(stt, 4, '0')), NULL, CONCAT('DP', LPAD(13 + stt, 6, '0')), 'THU_COC',
       IF(MOD(stt, 2) = 0, 'CHUYEN_KHOAN', 'VI_DIEN_TU'), ROUND(GiaPhong * SoDem / 2),
       TIMESTAMP(DATE_SUB(NgayNhan, INTERVAL 7 DAY), '09:00:00'),
       CONCAT('Thu cọc đơn DP', LPAD(13 + stt, 6, '0')), 'ND000004', 'DA_KHOP'
  FROM SinhDon;

INSERT INTO HoSoLuuTru (MaHoSo, MaDP, MaPhong, MaKH, GioNhanThucTe, GioTraThucTe, CCCDDoiChieu, SoDemTinhTien,
                        NguoiNhanPhong, NguoiTraPhong, TrangThai)
SELECT CONCAT('HS', LPAD(10 + stt, 6, '0')), CONCAT('DP', LPAD(13 + stt, 6, '0')), MaPhong, MaKH,
       TIMESTAMP(NgayNhan, '14:20:00'), TIMESTAMP(NgayTra, '11:05:00'), CONCAT('0791888', LPAD(stt, 5, '0')), SoDem,
       'ND000004', 'ND000004', 'DA_TRA_PHONG'
  FROM SinhDon;

INSERT INTO SuDungDichVu (MaHoSo, MaDV, SoLuong, DonGia, ThanhTien, ThoiGian, NguoiGhi)
SELECT CONCAT('HS', LPAD(10 + stt, 6, '0')), 1, 2, 80000, 160000, TIMESTAMP(DATE_ADD(NgayNhan, INTERVAL 1 DAY), '08:00:00'), 'ND000006'
  FROM SinhDon WHERE CoAnSang = 1;

INSERT INTO HoaDon (MaHD, MaHoSo, MaDP, TienPhong, TienDichVu, TienDenBu, TamTinh, GiamGia, TrangThaiGiamGia,
                    TienCocTru, ThucThu, MaTT, NguoiLap, NgayThanhToan, NgayLap)
SELECT CONCAT('HD', LPAD(9 + stt, 6, '0')), CONCAT('HS', LPAD(10 + stt, 6, '0')), CONCAT('DP', LPAD(13 + stt, 6, '0')),
       GiaPhong * SoDem, 160000 * CoAnSang, 0, GiaPhong * SoDem + 160000 * CoAnSang, 0, 'KHONG',
       ROUND(GiaPhong * SoDem / 2), GiaPhong * SoDem + 160000 * CoAnSang - ROUND(GiaPhong * SoDem / 2),
       'DA_THANH_TOAN', 'ND000004', TIMESTAMP(NgayTra, '11:00:00'), TIMESTAMP(NgayTra, '10:50:00')
  FROM SinhDon;

INSERT INTO ChiTietHoaDon (MaHD, STT, LoaiKhoan, TenKhoan, DonVi, SoLuong, DonGia, ThanhTien, MaHangMuc)
SELECT CONCAT('HD', LPAD(9 + stt, 6, '0')), 1, 'TIEN_PHONG', CONCAT('Tiền phòng ', SoPhong), 'đêm', SoDem, GiaPhong, GiaPhong * SoDem, 'TIEN_PHONG'
  FROM SinhDon;
INSERT INTO ChiTietHoaDon (MaHD, STT, LoaiKhoan, TenKhoan, DonVi, SoLuong, DonGia, ThanhTien, MaHangMuc)
SELECT CONCAT('HD', LPAD(9 + stt, 6, '0')), 2, 'DICH_VU', 'Ăn sáng', 'suất', 2, 80000, 160000, 'AN_UONG'
  FROM SinhDon WHERE CoAnSang = 1;

INSERT INTO GiaoDichThanhToan (MaGD, MaHD, MaDP, MaLoaiGD, MaPT, SoTien, ThoiGian, NoiDung, NguoiThu, TrangThaiDoiSoat)
SELECT CONCAT('TXN-SINH-TT-', LPAD(stt, 4, '0')), CONCAT('HD', LPAD(9 + stt, 6, '0')), CONCAT('DP', LPAD(13 + stt, 6, '0')), 'THANH_TOAN',
       IF(MOD(stt, 2) = 0, 'TIEN_MAT', 'CHUYEN_KHOAN'), GiaPhong * SoDem + 160000 * CoAnSang - ROUND(GiaPhong * SoDem / 2),
       TIMESTAMP(NgayTra, '11:00:00'), CONCAT('Thanh toán hóa đơn HD', LPAD(9 + stt, 6, '0')), 'ND000004', 'DA_KHOP'
  FROM SinhDon;

DROP TEMPORARY TABLE SinhDon;

-- Ngày tạo đơn: trước ngày nhận 8 ngày (trước cả lúc thu cọc), thay vì lúc chạy db:init
UPDATE DatPhong SET NgayTao = TIMESTAMP(DATE_SUB(NgayNhan, INTERVAL 8 DAY), '20:15:00');

-- 12c. Một đề xuất vật tư đang chờ chủ homestay duyệt (MH22, MH43)
INSERT INTO YeuCauPheDuyet (Loai, MaThamChieu, SoTien, LyDo, DuLieu, NguoiDeXuat, TrangThai, LichSu) VALUES
('VAT_TU', 'VT05', 750000, 'Bổ sung 30 chai Dầu gội: tồn kho dưới ngưỡng',
 JSON_OBJECT('soLuong', 30, 'lyDoGoc', 'tồn kho dưới ngưỡng'), 'ND000005', 'CHO_DUYET',
 JSON_ARRAY(JSON_OBJECT('nguoi', 'ND000005', 'hanhDong', 'DE_XUAT', 'ghiChu', 'Bổ sung 30 chai Dầu gội: tồn kho dưới ngưỡng',
                        'thoiGian', DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%s.000Z'))));

-- 12d. Lịch phân ca: 3 ngày trước (đã chấm công, có 1 lần đi trễ) và 7 ngày tới
INSERT INTO PhanCa (MaNV, MaCa, Ngay, GioVao, GioRa, TrangThaiChamCong, NguoiPhan) VALUES
('NV000001', 'SANG', DATE_SUB(CURDATE(), INTERVAL 3 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000002', 'SANG', DATE_SUB(CURDATE(), INTERVAL 3 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000006', 'CHIEU', DATE_SUB(CURDATE(), INTERVAL 3 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '13:52:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '22:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000003', 'SANG', DATE_SUB(CURDATE(), INTERVAL 3 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000004', 'SANG', DATE_SUB(CURDATE(), INTERVAL 3 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000005', 'SANG', DATE_SUB(CURDATE(), INTERVAL 3 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000001', 'SANG', DATE_SUB(CURDATE(), INTERVAL 2 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000002', 'SANG', DATE_SUB(CURDATE(), INTERVAL 2 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000006', 'CHIEU', DATE_SUB(CURDATE(), INTERVAL 2 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '13:52:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '22:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000003', 'SANG', DATE_SUB(CURDATE(), INTERVAL 2 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000004', 'SANG', DATE_SUB(CURDATE(), INTERVAL 2 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '06:12:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '14:00:00'), 'DI_TRE', 'ND000001'),
('NV000005', 'SANG', DATE_SUB(CURDATE(), INTERVAL 2 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000001', 'SANG', DATE_SUB(CURDATE(), INTERVAL 1 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000002', 'SANG', DATE_SUB(CURDATE(), INTERVAL 1 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000006', 'CHIEU', DATE_SUB(CURDATE(), INTERVAL 1 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '13:52:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '22:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000003', 'SANG', DATE_SUB(CURDATE(), INTERVAL 1 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000004', 'SANG', DATE_SUB(CURDATE(), INTERVAL 1 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000005', 'SANG', DATE_SUB(CURDATE(), INTERVAL 1 DAY), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '05:55:00'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '14:00:00'), 'DUNG_GIO', 'ND000001'),
('NV000001', 'SANG', CURDATE(), NULL, NULL, NULL, 'ND000001'),
('NV000002', 'SANG', CURDATE(), NULL, NULL, NULL, 'ND000001'),
('NV000006', 'CHIEU', CURDATE(), NULL, NULL, NULL, 'ND000001'),
('NV000003', 'SANG', CURDATE(), NULL, NULL, NULL, 'ND000001'),
('NV000004', 'SANG', CURDATE(), NULL, NULL, NULL, 'ND000001'),
('NV000005', 'SANG', CURDATE(), NULL, NULL, NULL, 'ND000001'),
('NV000001', 'SANG', DATE_ADD(CURDATE(), INTERVAL 1 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000002', 'SANG', DATE_ADD(CURDATE(), INTERVAL 1 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000006', 'CHIEU', DATE_ADD(CURDATE(), INTERVAL 1 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000003', 'SANG', DATE_ADD(CURDATE(), INTERVAL 1 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000004', 'SANG', DATE_ADD(CURDATE(), INTERVAL 1 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000005', 'SANG', DATE_ADD(CURDATE(), INTERVAL 1 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000001', 'SANG', DATE_ADD(CURDATE(), INTERVAL 2 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000002', 'SANG', DATE_ADD(CURDATE(), INTERVAL 2 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000006', 'CHIEU', DATE_ADD(CURDATE(), INTERVAL 2 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000003', 'SANG', DATE_ADD(CURDATE(), INTERVAL 2 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000004', 'SANG', DATE_ADD(CURDATE(), INTERVAL 2 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000005', 'SANG', DATE_ADD(CURDATE(), INTERVAL 2 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000001', 'SANG', DATE_ADD(CURDATE(), INTERVAL 3 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000002', 'SANG', DATE_ADD(CURDATE(), INTERVAL 3 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000006', 'CHIEU', DATE_ADD(CURDATE(), INTERVAL 3 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000003', 'SANG', DATE_ADD(CURDATE(), INTERVAL 3 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000004', 'SANG', DATE_ADD(CURDATE(), INTERVAL 3 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000005', 'SANG', DATE_ADD(CURDATE(), INTERVAL 3 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000001', 'SANG', DATE_ADD(CURDATE(), INTERVAL 4 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000002', 'SANG', DATE_ADD(CURDATE(), INTERVAL 4 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000006', 'CHIEU', DATE_ADD(CURDATE(), INTERVAL 4 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000003', 'SANG', DATE_ADD(CURDATE(), INTERVAL 4 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000004', 'SANG', DATE_ADD(CURDATE(), INTERVAL 4 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000005', 'SANG', DATE_ADD(CURDATE(), INTERVAL 4 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000001', 'SANG', DATE_ADD(CURDATE(), INTERVAL 5 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000002', 'SANG', DATE_ADD(CURDATE(), INTERVAL 5 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000006', 'CHIEU', DATE_ADD(CURDATE(), INTERVAL 5 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000003', 'SANG', DATE_ADD(CURDATE(), INTERVAL 5 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000004', 'SANG', DATE_ADD(CURDATE(), INTERVAL 5 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000005', 'SANG', DATE_ADD(CURDATE(), INTERVAL 5 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000001', 'SANG', DATE_ADD(CURDATE(), INTERVAL 6 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000002', 'SANG', DATE_ADD(CURDATE(), INTERVAL 6 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000006', 'CHIEU', DATE_ADD(CURDATE(), INTERVAL 6 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000003', 'SANG', DATE_ADD(CURDATE(), INTERVAL 6 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000004', 'SANG', DATE_ADD(CURDATE(), INTERVAL 6 DAY), NULL, NULL, NULL, 'ND000001'),
('NV000005', 'SANG', DATE_ADD(CURDATE(), INTERVAL 6 DAY), NULL, NULL, NULL, 'ND000001');

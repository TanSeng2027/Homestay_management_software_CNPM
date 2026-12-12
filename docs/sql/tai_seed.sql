-- Dữ liệu mẫu phần Tài – ĐỀ XUẤT ghép vào server/database/seed.sql (chạy sau tai_schema.sql)
SET NAMES utf8mb4;

INSERT INTO TrangThaiPhong (MaTT, TenTT) VALUES
  ('SAN_SANG', 'Sẵn sàng'), ('DA_DAT', 'Đã đặt'), ('DANG_CO_KHACH', 'Đang có khách'),
  ('CHO_DON', 'Chờ dọn'), ('DANG_DON', 'Đang dọn'), ('BAO_TRI', 'Bảo trì');

INSERT INTO TrangThaiDP (MaTT, TenTT) VALUES
  ('CHO_XAC_NHAN', 'Chờ xác nhận'), ('DA_XAC_NHAN', 'Đã xác nhận'), ('DANG_O', 'Đang lưu trú'),
  ('HOAN_TAT', 'Hoàn tất'), ('DA_HUY', 'Đã hủy');

INSERT INTO LyDoHuy (TenLyDo) VALUES
  ('Thay đổi kế hoạch'), ('Đặt nhầm ngày'), ('Tìm được chỗ khác'), ('Lý do sức khỏe'), ('Lý do khác');

-- MaChuSoHuu = 2: MaND của tài khoản Chủ Homestay trong seed của Sang (sửa nếu khác)
INSERT INTO Homestay (MaHomestay, TenHomestay, DiaChi, KhuVuc, MoTa, GioNhanPhong, GioTraPhong, Hotline, TienNghi, HinhAnh, MaChuSoHuu, TrangThaiDuyet)
VALUES (1, 'Homestay Góc Nhỏ', 'Phường 4, Đà Lạt', 'Đà Lạt',
  'Phong cách mộc mạc, view thung lũng đồi thông, có sân vườn tổ chức tiệc nướng.',
  '14:00', '12:00', '02633888999', JSON_ARRAY('WIFI', 'BEP_AN', 'THUE_XE_MAY', 'SAN_BBQ', 'CHO_DE_XE'), JSON_ARRAY(), 2, 'DA_DUYET');

INSERT INTO LoaiPhong (MaLoaiPhong, MaHomestay, TenLoaiPhong, SucChua, GiaCoBan, DienTich, LoaiGiuong, TienNghi) VALUES
  (1, 1, 'Phòng đơn', 1, 400000, 15, '1 giường đơn 1m2', JSON_ARRAY('WIFI')),
  (2, 1, 'Phòng đôi', 2, 600000, 20, '1 giường đôi 1m6', JSON_ARRAY('WIFI', 'MAY_LANH')),
  (3, 1, 'Phòng đôi view đồi', 2, 750000, 22, '1 giường đôi 1m8', JSON_ARRAY('WIFI', 'VIEW_DOI')),
  (4, 1, 'Phòng gia đình', 6, 1200000, 40, '2 giường đôi + 1 sofa giường', JSON_ARRAY('WIFI', 'BEP_AN'));

-- 15 phòng P101–P305
INSERT INTO Phong (SoPhong, MaHomestay, MaLoaiPhong, Tang, SucChua, GiaPhong, MaTT) VALUES
  ('P101', 1, 2, 1, 2, 600000, 'SAN_SANG'), ('P102', 1, 2, 1, 2, 600000, 'SAN_SANG'), ('P103', 1, 2, 1, 2, 600000, 'SAN_SANG'),
  ('P104', 1, 1, 1, 1, 400000, 'SAN_SANG'), ('P105', 1, 1, 1, 1, 400000, 'SAN_SANG'),
  ('P201', 1, 4, 2, 6, 1200000, 'SAN_SANG'), ('P202', 1, 2, 2, 2, 600000, 'SAN_SANG'), ('P203', 1, 2, 2, 2, 600000, 'SAN_SANG'),
  ('P204', 1, 3, 2, 2, 750000, 'SAN_SANG'), ('P205', 1, 3, 2, 2, 750000, 'SAN_SANG'),
  ('P301', 1, 1, 3, 1, 400000, 'SAN_SANG'), ('P302', 1, 2, 3, 2, 600000, 'SAN_SANG'), ('P303', 1, 2, 3, 2, 600000, 'SAN_SANG'),
  ('P304', 1, 4, 3, 6, 1200000, 'SAN_SANG'), ('P305', 1, 1, 3, 1, 400000, 'SAN_SANG');

-- Tham số Tài dùng (bảng ThamSo của Sang; đổi tên cột cho khớp)
-- TS_DP01  Tỷ lệ đặt cọc tối thiểu               50 (%)
-- TS_DP02  Hủy trước bao nhiêu giờ được hoàn cọc  24 (giờ)

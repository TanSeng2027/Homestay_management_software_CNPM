-- Dữ liệu mẫu phần Nam – ĐỀ XUẤT ghép vào server/database/seed.sql (chạy sau nam_schema.sql)
SET NAMES utf8mb4;

INSERT INTO CaTruc (MaCa, TenCa, GioBatDau, GioKetThuc) VALUES
  ('SANG', 'Ca sáng', '06:00', '14:00'), ('CHIEU', 'Ca chiều', '14:00', '22:00'), ('DEM', 'Ca đêm', '22:00', '06:00');

-- MaND: mã tài khoản trong seed của Sang (sửa cho khớp)
INSERT INTO NhanVien (MaNV, MaND, HoTen, ChucVu, SoDienThoai, NgayVaoLam) VALUES
  ('NV000001', 3, 'Trần Thị B', 'LE_TAN', '0905111222', '2025-03-01'),
  ('NV000002', 4, 'Lê Văn C', 'BUONG_PHONG', '0905333444', '2025-03-01'),
  ('NV000003', 5, 'Phạm Thị D', 'PHUC_VU', '0905555666', '2025-06-15'),
  ('NV000004', 6, 'Mai Thu Hằng', 'KE_TOAN', '0905777888', '2025-03-01'),
  ('NV000005', 2, 'Ngô Minh Quân', 'QUAN_LY', '0905999000', '2025-01-10');

INSERT INTO LoaiVatTu (MaLoaiVT, TenLoaiVT) VALUES
  ('DO_VAI', 'Đồ vải'), ('PHONG_TAM', 'Đồ dùng phòng tắm'), ('MINIBAR', 'Minibar'), ('TIEU_HAO', 'Tiêu hao');

INSERT INTO VatTu (MaVT, TenVT, MaLoaiVT, DonViTinh, NguongToiThieu, DonGia) VALUES
  ('VT01', 'Khăn tắm', 'DO_VAI', 'cái', 20, 60000),
  ('VT02', 'Ga giường', 'DO_VAI', 'bộ', 15, 250000),
  ('VT03', 'Vỏ gối', 'DO_VAI', 'cái', 30, 40000),
  ('VT04', 'Bàn chải đánh răng', 'PHONG_TAM', 'cái', 50, 5000),
  ('VT05', 'Dầu gội', 'PHONG_TAM', 'chai', 30, 25000),
  ('VT06', 'Sữa tắm', 'PHONG_TAM', 'chai', 30, 25000),
  ('VT07', 'Giấy vệ sinh', 'TIEU_HAO', 'cuộn', 40, 6000),
  ('VT08', 'Nước suối', 'MINIBAR', 'chai', 48, 5000);

INSERT INTO TonKhoVatTu (MaVT, SoLuongTon) VALUES
  ('VT01', 18), ('VT02', 32), ('VT03', 45), ('VT04', 80), ('VT05', 6), ('VT06', 12), ('VT07', 60), ('VT08', 120);

-- Thuế suất tham khảo cho hộ kinh doanh nộp thuế theo tỷ lệ trên doanh thu.
-- Nhóm cần đối chiếu lại với quy định hiện hành trước khi dùng thật.
INSERT INTO HangMucDoanhThu (MaHangMuc, TenHangMuc, ThueSuatGTGT, ThueSuatTNCN, ThuTu) VALUES
  ('TIEN_PHONG', 'Tiền phòng', 5.00, 2.00, 1),
  ('AN_UONG', 'Dịch vụ ăn uống', 3.00, 1.50, 2),
  ('THUE_XE', 'Thuê xe', 5.00, 5.00, 3),
  ('GIAT_UI', 'Giặt ủi', 5.00, 2.00, 4),
  ('TOUR', 'Tour & trải nghiệm', 5.00, 2.00, 5),
  ('DEN_BU', 'Đền bù', 0.00, 0.00, 6),
  ('KHAC', 'Khác', 5.00, 2.00, 7);

-- Tham số Nam dùng (bảng ThamSo của Sang)
-- TS_NS01  Số ca tối đa của một nhân viên trong một ngày  2

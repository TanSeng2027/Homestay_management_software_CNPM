-- Dữ liệu mẫu phần Nhân – ĐỀ XUẤT ghép vào server/database/seed.sql (chạy sau nhan_schema.sql)
SET NAMES utf8mb4;

INSERT INTO PhuongThucThanhToan (MaPT, TenPT) VALUES
  ('TIEN_MAT', 'Tiền mặt'), ('CHUYEN_KHOAN', 'Chuyển khoản'), ('VI_DIEN_TU', 'Ví điện tử');

INSERT INTO LoaiGiaoDich (MaLoaiGD, TenLoaiGD) VALUES
  ('THU_COC', 'Thu cọc'), ('THANH_TOAN', 'Thanh toán'), ('HOAN_TIEN', 'Hoàn tiền');

-- MaHangMuc khớp mã trong bảng HangMucDoanhThu của Nam
INSERT INTO DichVu (TenDV, NhomDV, DonViTinh, DonGia, MaHangMuc, DangCungCap) VALUES
  ('Ăn sáng', 'AN_UONG', 'suất', 80000, 'AN_UONG', 1),
  ('Cà phê', 'AN_UONG', 'ly', 35000, 'AN_UONG', 1),
  ('Nước suối', 'AN_UONG', 'chai', 15000, 'AN_UONG', 1),
  ('Set BBQ', 'AN_UONG', 'set', 350000, 'AN_UONG', 1),
  ('Lẩu gà lá é', 'AN_UONG', 'nồi', 450000, 'AN_UONG', 1),
  ('Thuê xe máy', 'DI_CHUYEN', 'ngày', 150000, 'THUE_XE', 1),
  ('Đưa đón sân bay', 'DI_CHUYEN', 'lượt', 300000, 'THUE_XE', 1),
  ('Giặt ủi', 'GIAT_UI', 'lần', 50000, 'GIAT_UI', 1),
  ('Tour săn mây', 'TOUR', 'người', 250000, 'TOUR', 1);

-- Tham số Nhân dùng (bảng ThamSo của Sang)
-- TS_TC01  Giảm giá tối đa không cần Quản lý duyệt  10 (% trên tạm tính)

-- Người phụ trách: Lữ Chiến Tấn Sang
-- =====================================================================
-- Homestay Góc Nhỏ – Lược đồ CSDL (MySQL 8, utf8mb4) – 39 bảng
--
-- Chạy: npm run db:init (trong thư mục server) – script tự tạo database theo DB_NAME
-- rồi chạy file này và seed.sql. Nếu chạy tay trong MySQL Workbench thì tạo database và
-- USE trước khi chạy.
--
-- Quy ước:
--   - Tên bảng, tên cột PascalCase tiếng Việt không dấu (MaND, HoTen). Model trả về camelCase.
--   - Khóa nghiệp vụ dạng <tiền tố><6 số> (ND000001, KH000001, DP000001, HD000001) sinh bằng
--     utils/codeGenerator.js. Danh mục do người dùng thêm (Homestay, LoaiPhong, Phong, DichVu, LyDoHuy,
--     YeuCauPheDuyet, GiaoCa…) dùng khóa số tự tăng (INT AUTO_INCREMENT) như model Sequelize.
--   - Cột trỏ tới người dùng (MaND, NguoiTao, NguoiDuyet, NguoiLap…) là VARCHAR(10) = NguoiDung.MaND.
--   - Tiền VND lưu INT (đồng). Thời gian lưu DATETIME theo giờ Việt Nam (+07:00).
--   - Mã trạng thái viết hoa không dấu (CHO_XAC_NHAN, SAN_SANG).
--
-- Bảng được chia theo người phụ trách module. Người khác chỉ THÊM cột/bảng cho module
-- của mình, cần đổi cột của bảng người khác thì báo chủ bảng và Sang trước.
--
-- Nhóm 2–4 khớp đúng model Sequelize trong server/src/models (Tài, Nhân, Nam): đổi cột ở model
-- thì đổi luôn ở đây. Nhóm 1 (Sang) và nhóm 5 (Trọng) đọc/ghi bằng SQL qua config/db.js.
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS ChiTietDanhGia, DanhGia, MucDoHaiLong, TieuChiDanhGia,
  ChiTietThueDoanhThu, ThueDoanhThu, YeuCauPheDuyet, GiaoCa, GiaoDichVatTu, TonKhoVatTu,
  VatTu, LoaiVatTu, PhanCa, CaTruc, NhanVien,
  GiaoDichThanhToan, ChiTietHoaDon, HoaDon, LoaiGiaoDich, PhuongThucThanhToan,
  LichSuDonPhong, SuDungDichVu, DichVu, HangMucDoanhThu, HoSoLuuTru,
  DatPhong, LyDoHuy, TrangThaiDP, KhachHang, Phong, TrangThaiPhong, LoaiPhong, AnhHomestay, Homestay,
  NhatKyHeThong, ThamSo, PhanQuyen, ChucNang, NguoiDung, VaiTro;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================================
-- NHÓM 1 – HỆ THỐNG, TÀI KHOẢN, PHÂN QUYỀN (Sang) – 6 bảng
-- =====================================================================

-- 1. Vai trò
CREATE TABLE VaiTro (
  MaVT        VARCHAR(5)   NOT NULL,
  TenVT       VARCHAR(50)  NOT NULL,
  MoTa        VARCHAR(255) NULL,
  LaNhanVien  TINYINT(1)   NOT NULL DEFAULT 0,
  CONSTRAINT PK_VaiTro PRIMARY KEY (MaVT)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Người dùng (tài khoản đăng nhập của khách hàng và nhân viên)
CREATE TABLE NguoiDung (
  MaND            VARCHAR(10)  NOT NULL,
  HoTen           VARCHAR(100) NOT NULL,
  Email           VARCHAR(100) NOT NULL,
  SoDienThoai     VARCHAR(11)  NULL,
  MatKhau         VARCHAR(255) NOT NULL,              -- bcrypt hash
  MaVT            VARCHAR(5)   NOT NULL,
  TrangThai       ENUM('HOAT_DONG','DA_KHOA') NOT NULL DEFAULT 'HOAT_DONG',
  LyDoKhoa        VARCHAR(255) NULL,
  SoLanSai        INT          NOT NULL DEFAULT 0,    -- số lần nhập sai mật khẩu liên tiếp
  KhoaDen         DATETIME     NULL,                  -- khóa tạm tới thời điểm này
  MaDatLai        VARCHAR(255) NULL,                  -- hash mã xác nhận quên mật khẩu
  HanMaDatLai     DATETIME     NULL,
  LanGuiMaCuoi    DATETIME     NULL,
  SoLanNhapMaSai  INT          NOT NULL DEFAULT 0,
  LanDangNhapCuoi DATETIME     NULL,
  NgayTao         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayCapNhat     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT PK_NguoiDung PRIMARY KEY (MaND),
  CONSTRAINT UQ_NguoiDung_Email UNIQUE (Email),
  CONSTRAINT UQ_NguoiDung_SDT UNIQUE (SoDienThoai),
  CONSTRAINT FK_NguoiDung_VaiTro FOREIGN KEY (MaVT) REFERENCES VaiTro(MaVT)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Chức năng (đơn vị phân quyền, mã CN01…)
CREATE TABLE ChucNang (
  MaCN   VARCHAR(5)   NOT NULL,
  TenCN  VARCHAR(100) NOT NULL,
  Nhom   VARCHAR(50)  NOT NULL,
  ThuTu  INT          NOT NULL DEFAULT 0,
  CONSTRAINT PK_ChucNang PRIMARY KEY (MaCN)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Phân quyền (vai trò × chức năng × hành động)
CREATE TABLE PhanQuyen (
  MaVT   VARCHAR(5) NOT NULL,
  MaCN   VARCHAR(5) NOT NULL,
  Xem    TINYINT(1) NOT NULL DEFAULT 0,
  Them   TINYINT(1) NOT NULL DEFAULT 0,
  Sua    TINYINT(1) NOT NULL DEFAULT 0,
  Xoa    TINYINT(1) NOT NULL DEFAULT 0,
  Duyet  TINYINT(1) NOT NULL DEFAULT 0,
  Xuat   TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT PK_PhanQuyen PRIMARY KEY (MaVT, MaCN),
  CONSTRAINT FK_PhanQuyen_VaiTro FOREIGN KEY (MaVT) REFERENCES VaiTro(MaVT) ON DELETE CASCADE,
  CONSTRAINT FK_PhanQuyen_ChucNang FOREIGN KEY (MaCN) REFERENCES ChucNang(MaCN) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tham số hệ thống (TS_DP01…)
CREATE TABLE ThamSo (
  MaTS          VARCHAR(10)   NOT NULL,
  Nhom          VARCHAR(30)   NOT NULL,
  MoTa          VARCHAR(255)  NOT NULL,
  GiaTri        VARCHAR(100)  NOT NULL,
  DonVi         VARCHAR(20)   NULL,
  KieuDuLieu    ENUM('SO_NGUYEN','SO_THUC','CHUOI') NOT NULL DEFAULT 'SO_NGUYEN',
  GiaTriMin     DECIMAL(15,2) NULL,
  GiaTriMax     DECIMAL(15,2) NULL,
  GhiChu        VARCHAR(255)  NULL,
  NguoiCapNhat  VARCHAR(10)   NULL,
  NgayCapNhat   DATETIME      NULL,
  CONSTRAINT PK_ThamSo PRIMARY KEY (MaTS),
  CONSTRAINT FK_ThamSo_NguoiDung FOREIGN KEY (NguoiCapNhat) REFERENCES NguoiDung(MaND)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Nhật ký hệ thống (chỉ thêm, không sửa, không xóa)
CREATE TABLE NhatKyHeThong (
  MaNK         BIGINT       NOT NULL AUTO_INCREMENT,
  ThoiGian     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MaND         VARCHAR(10)  NULL,
  MaCN         VARCHAR(5)   NULL,
  HanhDong     VARCHAR(20)  NOT NULL,                 -- DANG_NHAP, THEM, SUA, XOA, DUYET, TU_CHOI…
  Bang         VARCHAR(50)  NULL,
  MaBanGhi     VARCHAR(255) NULL,                  -- một mã hoặc nhiều mã cách nhau bằng dấu phẩy
  GiaTriTruoc  JSON         NULL,
  GiaTriSau    JSON         NULL,
  DiaChiIP     VARCHAR(45)  NULL,
  CONSTRAINT PK_NhatKyHeThong PRIMARY KEY (MaNK),
  CONSTRAINT FK_NhatKy_NguoiDung FOREIGN KEY (MaND) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_NhatKy_ChucNang FOREIGN KEY (MaCN) REFERENCES ChucNang(MaCN),
  INDEX IX_NhatKy_ThoiGian (ThoiGian),
  INDEX IX_NhatKy_MaND (MaND),
  INDEX IX_NhatKy_BanGhi (Bang, MaBanGhi)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- NHÓM 2 – HOMESTAY, PHÒNG, ĐẶT PHÒNG, KHÁCH HÀNG (Tài) – 8 bảng
-- Cột khớp model Sequelize trong server/src/models (Homestay.js, Phong.js…).
-- =====================================================================

-- 7. Homestay (BM02). Ảnh lưu trong cột HinhAnh: [{ "duongDan": "/uploads/...", "laAnhBia": true }]
CREATE TABLE Homestay (
  MaHomestay      INT          NOT NULL AUTO_INCREMENT,
  TenHomestay     VARCHAR(150) NOT NULL,
  DiaChi          VARCHAR(255) NOT NULL,
  KhuVuc          VARCHAR(100) NULL,                  -- dùng cho tìm kiếm theo địa điểm
  MoTa            TEXT         NULL,
  GioNhanPhong    VARCHAR(5)   NOT NULL DEFAULT '14:00',
  GioTraPhong     VARCHAR(5)   NOT NULL DEFAULT '12:00',
  Hotline         VARCHAR(20)  NULL,
  Email           VARCHAR(100) NULL,
  TienNghi        JSON         NOT NULL,              -- ["Wifi","Bếp ăn",…]
  HinhAnh         JSON         NOT NULL,
  MaChuSoHuu      VARCHAR(10)  NULL,
  TrangThaiDuyet  VARCHAR(20)  NOT NULL DEFAULT 'NHAP', -- NHAP, CHO_DUYET, DA_DUYET, TU_CHOI
  LyDoTuChoi      VARCHAR(500) NULL,
  KetQuaKiemTra   JSON         NULL,                  -- checklist kiểm duyệt (UC25 – Sang)
  NgayGuiDuyet    DATETIME     NULL,
  NgayDuyet       DATETIME     NULL,
  NguoiDuyet      VARCHAR(10)  NULL,
  NgayTao         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayCapNhat     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT PK_Homestay PRIMARY KEY (MaHomestay),
  CONSTRAINT FK_Homestay_ChuSoHuu FOREIGN KEY (MaChuSoHuu) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_Homestay_NguoiDuyet FOREIGN KEY (NguoiDuyet) REFERENCES NguoiDung(MaND),
  INDEX IX_Homestay_TrangThai (TrangThaiDuyet)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Loại phòng
CREATE TABLE LoaiPhong (
  MaLoaiPhong   INT           NOT NULL AUTO_INCREMENT,
  MaHomestay    INT           NOT NULL,
  TenLoaiPhong  VARCHAR(100)  NOT NULL,
  SucChua       INT           NOT NULL,
  GiaCoBan      INT           NOT NULL,               -- đồng/đêm
  DienTich      DECIMAL(6,1)  NULL,
  LoaiGiuong    VARCHAR(100)  NULL,
  TienNghi      JSON          NOT NULL,
  HinhAnh       VARCHAR(255)  NULL,                   -- ảnh đại diện
  MoTa          TEXT          NULL,
  CONSTRAINT PK_LoaiPhong PRIMARY KEY (MaLoaiPhong),
  CONSTRAINT FK_LoaiPhong_Homestay FOREIGN KEY (MaHomestay) REFERENCES Homestay(MaHomestay) ON DELETE CASCADE,
  CONSTRAINT CK_LoaiPhong_SucChua CHECK (SucChua > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Trạng thái phòng (danh mục – mã khớp constants/status.js)
CREATE TABLE TrangThaiPhong (
  MaTT   VARCHAR(20) NOT NULL,
  TenTT  VARCHAR(50) NOT NULL,
  CONSTRAINT PK_TrangThaiPhong PRIMARY KEY (MaTT)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Phòng
CREATE TABLE Phong (
  MaPhong      INT           NOT NULL AUTO_INCREMENT,
  SoPhong      VARCHAR(10)   NOT NULL,                -- tên hiển thị, vd P101
  MaHomestay   INT           NOT NULL,
  MaLoaiPhong  INT           NOT NULL,
  Tang         INT           NOT NULL DEFAULT 1,
  SucChua      INT           NOT NULL,
  GiaPhong     INT           NOT NULL,                -- đồng/đêm
  MoTa         VARCHAR(500)  NULL,
  MaTT         VARCHAR(20)   NOT NULL DEFAULT 'SAN_SANG',
  CONSTRAINT PK_Phong PRIMARY KEY (MaPhong),
  CONSTRAINT UQ_Phong_SoPhong UNIQUE (MaHomestay, SoPhong),
  CONSTRAINT FK_Phong_Homestay FOREIGN KEY (MaHomestay) REFERENCES Homestay(MaHomestay) ON DELETE CASCADE,
  CONSTRAINT FK_Phong_LoaiPhong FOREIGN KEY (MaLoaiPhong) REFERENCES LoaiPhong(MaLoaiPhong),
  CONSTRAINT FK_Phong_TrangThai FOREIGN KEY (MaTT) REFERENCES TrangThaiPhong(MaTT),
  CONSTRAINT CK_Phong_SucChua CHECK (SucChua > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Khách hàng (có thể có hoặc không có tài khoản)
CREATE TABLE KhachHang (
  MaKH         VARCHAR(10)  NOT NULL,
  MaND         VARCHAR(10)  NULL,                     -- NULL với khách vãng lai
  HoTen        VARCHAR(100) NOT NULL,
  SoDienThoai  VARCHAR(15)  NOT NULL,
  Email        VARCHAR(150) NULL,
  CCCD         VARCHAR(20)  NULL,
  QuocTich     VARCHAR(50)  NULL DEFAULT 'Việt Nam',
  GhiChu       VARCHAR(500) NULL,
  NgayTao      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayCapNhat  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT PK_KhachHang PRIMARY KEY (MaKH),
  CONSTRAINT UQ_KhachHang_MaND UNIQUE (MaND),
  CONSTRAINT FK_KhachHang_NguoiDung FOREIGN KEY (MaND) REFERENCES NguoiDung(MaND),
  INDEX IX_KhachHang_SDT (SoDienThoai)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Trạng thái đơn đặt phòng (danh mục)
CREATE TABLE TrangThaiDP (
  MaTT   VARCHAR(20) NOT NULL,
  TenTT  VARCHAR(50) NOT NULL,
  CONSTRAINT PK_TrangThaiDP PRIMARY KEY (MaTT)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Lý do hủy (danh mục)
CREATE TABLE LyDoHuy (
  MaLyDo   INT          NOT NULL AUTO_INCREMENT,
  TenLyDo  VARCHAR(200) NOT NULL,
  CONSTRAINT PK_LyDoHuy PRIMARY KEY (MaLyDo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Đặt phòng (BM03). Homestay của đơn lấy qua Phong.MaHomestay.
CREATE TABLE DatPhong (
  MaDP            VARCHAR(10)   NOT NULL,
  MaKH            VARCHAR(10)   NOT NULL,
  MaPhong         INT           NOT NULL,
  NgayNhan        DATE          NOT NULL,
  NgayTra         DATE          NOT NULL,
  SoDem           INT           NOT NULL,
  SoNguoiLon      INT           NOT NULL DEFAULT 1,
  SoTreEm         INT           NOT NULL DEFAULT 0,
  DonGia          INT           NOT NULL,             -- giá/đêm chốt lúc đặt
  TongTienPhong   INT           NOT NULL,
  TienCoc         INT           NOT NULL,
  MaTT            VARCHAR(20)   NOT NULL DEFAULT 'CHO_XAC_NHAN',
  NguonDat        VARCHAR(20)   NOT NULL DEFAULT 'WEBSITE', -- WEBSITE, TAI_QUAY, DIEN_THOAI
  GhiChu          VARCHAR(500)  NULL,
  GhiChuNoiBo     TEXT          NULL,
  NguoiTao        VARCHAR(10)   NULL,
  NguoiXacNhan    VARCHAR(10)   NULL,
  NgayXacNhan     DATETIME      NULL,
  LyDoTuChoi      VARCHAR(500)  NULL,
  MaLyDoHuy       INT           NULL,
  GhiChuHuy       VARCHAR(500)  NULL,
  NgayHuy         DATETIME      NULL,
  TienHoanDuKien  INT           NOT NULL DEFAULT 0,
  NgayTao         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayCapNhat     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT PK_DatPhong PRIMARY KEY (MaDP),
  CONSTRAINT FK_DatPhong_KhachHang FOREIGN KEY (MaKH) REFERENCES KhachHang(MaKH),
  CONSTRAINT FK_DatPhong_Phong FOREIGN KEY (MaPhong) REFERENCES Phong(MaPhong),
  CONSTRAINT FK_DatPhong_TrangThai FOREIGN KEY (MaTT) REFERENCES TrangThaiDP(MaTT),
  CONSTRAINT FK_DatPhong_LyDoHuy FOREIGN KEY (MaLyDoHuy) REFERENCES LyDoHuy(MaLyDo),
  CONSTRAINT FK_DatPhong_NguoiTao FOREIGN KEY (NguoiTao) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_DatPhong_NguoiXacNhan FOREIGN KEY (NguoiXacNhan) REFERENCES NguoiDung(MaND),
  CONSTRAINT CK_DatPhong_Ngay CHECK (NgayTra > NgayNhan),
  INDEX IX_DatPhong_Phong_Ngay (MaPhong, NgayNhan, NgayTra),
  INDEX IX_DatPhong_TrangThai (MaTT)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- NHÓM 3 – LƯU TRÚ, DỊCH VỤ, BUỒNG PHÒNG, THANH TOÁN, HÓA ĐƠN (Nhân) – 9 bảng
-- + HangMucDoanhThu của Nam (đặt ở đây vì DichVu tham chiếu tới)
-- =====================================================================

-- 15. Hồ sơ lưu trú
CREATE TABLE HoSoLuuTru (
  MaHoSo          VARCHAR(10)  NOT NULL,
  MaDP            VARCHAR(10)  NOT NULL,
  MaPhong         INT          NOT NULL,
  MaKH            VARCHAR(10)  NOT NULL,
  GioNhanThucTe   DATETIME     NOT NULL,
  GioTraThucTe    DATETIME     NULL,
  CCCDDoiChieu    VARCHAR(20)  NOT NULL,
  SoDemTinhTien   INT          NULL,
  GhiChu          TEXT         NULL,
  NguoiNhanPhong  VARCHAR(10)  NULL,
  NguoiTraPhong   VARCHAR(10)  NULL,
  TrangThai       VARCHAR(30)  NOT NULL DEFAULT 'DANG_LUU_TRU',
  NgayTao         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayCapNhat     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT PK_HoSoLuuTru PRIMARY KEY (MaHoSo),
  CONSTRAINT UQ_HoSo_MaDP UNIQUE (MaDP),
  CONSTRAINT FK_HoSo_DatPhong FOREIGN KEY (MaDP) REFERENCES DatPhong(MaDP),
  CONSTRAINT FK_HoSo_Phong FOREIGN KEY (MaPhong) REFERENCES Phong(MaPhong),
  CONSTRAINT FK_HoSo_KhachHang FOREIGN KEY (MaKH) REFERENCES KhachHang(MaKH),
  CONSTRAINT FK_HoSo_NguoiNhan FOREIGN KEY (NguoiNhanPhong) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_HoSo_NguoiTra FOREIGN KEY (NguoiTraPhong) REFERENCES NguoiDung(MaND)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Hạng mục doanh thu (Nam – dùng cho báo cáo thuế). Thuế suất là %, vd 5.00 = 5%.
CREATE TABLE HangMucDoanhThu (
  MaHangMuc     VARCHAR(20)  NOT NULL,                -- TIEN_PHONG, AN_UONG, THUE_XE, GIAT_UI, TOUR, DEN_BU, KHAC
  TenHangMuc    VARCHAR(100) NOT NULL,
  ThueSuatGTGT  DECIMAL(5,2) NOT NULL DEFAULT 0,
  ThueSuatTNCN  DECIMAL(5,2) NOT NULL DEFAULT 0,
  ThuTu         INT          NOT NULL DEFAULT 0,
  CONSTRAINT PK_HangMucDoanhThu PRIMARY KEY (MaHangMuc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Dịch vụ (danh mục, bảng giá)
CREATE TABLE DichVu (
  MaDV         INT           NOT NULL AUTO_INCREMENT,
  TenDV        VARCHAR(150)  NOT NULL,
  NhomDV       VARCHAR(20)   NOT NULL,                -- AN_UONG, DI_CHUYEN, GIAT_UI, TOUR…
  DonViTinh    VARCHAR(30)   NOT NULL,
  DonGia       INT           NOT NULL,
  MaHangMuc    VARCHAR(20)   NOT NULL,
  MoTa         VARCHAR(500)  NULL,
  HinhAnh      VARCHAR(255)  NULL,
  DangCungCap  TINYINT(1)    NOT NULL DEFAULT 1,
  CONSTRAINT PK_DichVu PRIMARY KEY (MaDV),
  CONSTRAINT FK_DichVu_HangMuc FOREIGN KEY (MaHangMuc) REFERENCES HangMucDoanhThu(MaHangMuc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. Sử dụng dịch vụ (giá chốt tại thời điểm ghi nhận)
CREATE TABLE SuDungDichVu (
  MaSD       INT           NOT NULL AUTO_INCREMENT,
  MaHoSo     VARCHAR(10)   NOT NULL,
  MaDV       INT           NOT NULL,
  SoLuong    INT           NOT NULL,
  DonGia     INT           NOT NULL,
  ThanhTien  INT           NOT NULL,
  GhiChu     VARCHAR(255)  NULL,
  ThoiGian   DATETIME      NOT NULL,
  NguoiGhi   VARCHAR(10)   NULL,
  DaHuy      TINYINT(1)    NOT NULL DEFAULT 0,
  CONSTRAINT PK_SuDungDichVu PRIMARY KEY (MaSD),
  CONSTRAINT FK_SDDV_HoSo FOREIGN KEY (MaHoSo) REFERENCES HoSoLuuTru(MaHoSo) ON DELETE CASCADE,
  CONSTRAINT FK_SDDV_DichVu FOREIGN KEY (MaDV) REFERENCES DichVu(MaDV),
  CONSTRAINT FK_SDDV_NguoiGhi FOREIGN KEY (NguoiGhi) REFERENCES NguoiDung(MaND),
  INDEX IX_SDDV_HoSo (MaHoSo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. Lịch sử dọn phòng và kiểm tra phòng khi trả
CREATE TABLE LichSuDonPhong (
  MaLS             INT           NOT NULL AUTO_INCREMENT,
  MaPhong          INT           NOT NULL,
  MaHoSo           VARCHAR(10)   NULL,
  LoaiCongViec     VARCHAR(30)   NOT NULL,
  TrangThai        VARCHAR(20)   NOT NULL DEFAULT 'CHO_NHAN',
  NguoiYeuCau      VARCHAR(10)   NULL,
  ThoiGianYeuCau   DATETIME      NOT NULL,
  NguoiThucHien    VARCHAR(10)   NULL,
  ThoiGianBatDau   DATETIME      NULL,
  ThoiGianKetThuc  DATETIME      NULL,
  KetQua           VARCHAR(20)   NULL,
  Checklist        JSON          NOT NULL,
  MoTaHuHong       TEXT          NULL,
  HinhAnh          JSON          NOT NULL,
  PhiDenBu         INT           NOT NULL DEFAULT 0,
  TrangThaiDenBu   VARCHAR(20)   NOT NULL DEFAULT 'KHONG',
  MaYeuCauDuyet    INT           NULL,                -- YeuCauPheDuyet.MaYC khi phí đền bù cần duyệt
  GhiChuDuyet      VARCHAR(500)  NULL,
  CONSTRAINT PK_LichSuDonPhong PRIMARY KEY (MaLS),
  CONSTRAINT FK_LSDP_Phong FOREIGN KEY (MaPhong) REFERENCES Phong(MaPhong),
  CONSTRAINT FK_LSDP_HoSo FOREIGN KEY (MaHoSo) REFERENCES HoSoLuuTru(MaHoSo) ON DELETE CASCADE,
  CONSTRAINT FK_LSDP_NguoiYeuCau FOREIGN KEY (NguoiYeuCau) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_LSDP_NguoiThucHien FOREIGN KEY (NguoiThucHien) REFERENCES NguoiDung(MaND),
  INDEX IX_LSDP_Phong_TrangThai (MaPhong, TrangThai)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. Phương thức thanh toán (danh mục)
CREATE TABLE PhuongThucThanhToan (
  MaPT   VARCHAR(20) NOT NULL,
  TenPT  VARCHAR(50) NOT NULL,
  CONSTRAINT PK_PhuongThucThanhToan PRIMARY KEY (MaPT)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. Loại giao dịch (danh mục)
CREATE TABLE LoaiGiaoDich (
  MaLoaiGD   VARCHAR(20) NOT NULL,
  TenLoaiGD  VARCHAR(50) NOT NULL,
  CONSTRAINT PK_LoaiGiaoDich PRIMARY KEY (MaLoaiGD)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 22. Hóa đơn (BM04)
CREATE TABLE HoaDon (
  MaHD              VARCHAR(10)   NOT NULL,
  MaHoSo            VARCHAR(10)   NOT NULL,
  MaDP              VARCHAR(10)   NOT NULL,
  TienPhong         INT           NOT NULL DEFAULT 0,
  TienDichVu        INT           NOT NULL DEFAULT 0,
  TienDenBu         INT           NOT NULL DEFAULT 0,
  TamTinh           INT           NOT NULL DEFAULT 0,
  GiamGiaDeXuat     INT           NOT NULL DEFAULT 0,
  GiamGia           INT           NOT NULL DEFAULT 0,
  LyDoGiamGia       VARCHAR(255)  NULL,
  TrangThaiGiamGia  VARCHAR(20)   NOT NULL DEFAULT 'KHONG',
  TienCocTru        INT           NOT NULL DEFAULT 0,
  ThucThu           INT           NOT NULL DEFAULT 0,
  MaTT              VARCHAR(20)   NOT NULL DEFAULT 'CHO_THANH_TOAN',
  GhiChu            VARCHAR(500)  NULL,
  TenCongTy         VARCHAR(200)  NULL,
  MaSoThue          VARCHAR(20)   NULL,
  DiaChiXuatHD      VARCHAR(255)  NULL,
  NguoiLap          VARCHAR(10)   NULL,
  NgayThanhToan     DATETIME      NULL,
  NgayLap           DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayCapNhat       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT PK_HoaDon PRIMARY KEY (MaHD),
  CONSTRAINT FK_HoaDon_HoSo FOREIGN KEY (MaHoSo) REFERENCES HoSoLuuTru(MaHoSo) ON DELETE CASCADE,
  CONSTRAINT FK_HoaDon_DatPhong FOREIGN KEY (MaDP) REFERENCES DatPhong(MaDP),
  CONSTRAINT FK_HoaDon_NguoiLap FOREIGN KEY (NguoiLap) REFERENCES NguoiDung(MaND)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 23. Chi tiết hóa đơn
CREATE TABLE ChiTietHoaDon (
  MaCTHD     INT           NOT NULL AUTO_INCREMENT,
  MaHD       VARCHAR(10)   NOT NULL,
  STT        INT           NOT NULL,
  LoaiKhoan  VARCHAR(20)   NOT NULL,
  TenKhoan   VARCHAR(200)  NOT NULL,
  DonVi      VARCHAR(30)   NULL,
  SoLuong    INT           NOT NULL DEFAULT 1,
  DonGia     INT           NOT NULL,
  ThanhTien  INT           NOT NULL,
  MaHangMuc  VARCHAR(20)   NULL,
  GhiChu     VARCHAR(255)  NULL,
  CONSTRAINT PK_ChiTietHoaDon PRIMARY KEY (MaCTHD),
  CONSTRAINT FK_CTHD_HoaDon FOREIGN KEY (MaHD) REFERENCES HoaDon(MaHD),
  CONSTRAINT FK_CTHD_HangMuc FOREIGN KEY (MaHangMuc) REFERENCES HangMucDoanhThu(MaHangMuc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 24. Giao dịch thanh toán (thu cọc, thanh toán, hoàn tiền)
CREATE TABLE GiaoDichThanhToan (
  MaGD              VARCHAR(30)   NOT NULL,
  MaHD              VARCHAR(10)   NULL,
  MaDP              VARCHAR(10)   NULL,
  MaLoaiGD          VARCHAR(20)   NOT NULL,
  MaPT              VARCHAR(20)   NOT NULL,
  SoTien            INT           NOT NULL,
  ThoiGian          DATETIME      NOT NULL,
  NoiDung           VARCHAR(255)  NULL,
  NguoiThu          VARCHAR(10)   NULL,
  TrangThaiDoiSoat  VARCHAR(20)   NOT NULL DEFAULT 'CHO_DOI_SOAT', -- CHO_DOI_SOAT, DA_KHOP, SAI_LECH
  GhiChuDoiSoat     VARCHAR(500)  NULL,
  CONSTRAINT PK_GiaoDichThanhToan PRIMARY KEY (MaGD),
  CONSTRAINT FK_GD_HoaDon FOREIGN KEY (MaHD) REFERENCES HoaDon(MaHD),
  CONSTRAINT FK_GD_DatPhong FOREIGN KEY (MaDP) REFERENCES DatPhong(MaDP),
  CONSTRAINT FK_GD_Loai FOREIGN KEY (MaLoaiGD) REFERENCES LoaiGiaoDich(MaLoaiGD),
  CONSTRAINT FK_GD_PhuongThuc FOREIGN KEY (MaPT) REFERENCES PhuongThucThanhToan(MaPT),
  CONSTRAINT FK_GD_NguoiThu FOREIGN KEY (NguoiThu) REFERENCES NguoiDung(MaND),
  INDEX IX_GD_MaDP (MaDP),
  INDEX IX_GD_MaHD (MaHD),
  INDEX IX_GD_ThoiGian (ThoiGian)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- NHÓM 4 – NHÂN SỰ, VẬT TƯ, GIAO CA, PHÊ DUYỆT, BÁO CÁO THUẾ (Nam) – 11 bảng
-- =====================================================================

-- 25. Nhân viên (gắn tài khoản đăng nhập NguoiDung.MaND)
CREATE TABLE NhanVien (
  MaNV         VARCHAR(10)   NOT NULL,
  MaND         VARCHAR(10)   NULL,
  HoTen        VARCHAR(100)  NOT NULL,
  ChucVu       VARCHAR(30)   NOT NULL,                -- LE_TAN, BUONG_PHONG, PHUC_VU, KE_TOAN, QUAN_LY
  SoDienThoai  VARCHAR(15)   NULL,
  Email        VARCHAR(150)  NULL,
  NgayVaoLam   DATE          NULL,
  DangLamViec  TINYINT(1)    NOT NULL DEFAULT 1,
  NgayTao      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayCapNhat  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT PK_NhanVien PRIMARY KEY (MaNV),
  CONSTRAINT UQ_NhanVien_MaND UNIQUE (MaND),
  CONSTRAINT FK_NhanVien_NguoiDung FOREIGN KEY (MaND) REFERENCES NguoiDung(MaND)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 26. Ca trực
CREATE TABLE CaTruc (
  MaCa        VARCHAR(10)  NOT NULL,
  TenCa       VARCHAR(50)  NOT NULL,
  GioBatDau   VARCHAR(5)   NOT NULL,                  -- 'HH:mm'
  GioKetThuc  VARCHAR(5)   NOT NULL,
  CONSTRAINT PK_CaTruc PRIMARY KEY (MaCa)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 27. Phân ca + chấm công
CREATE TABLE PhanCa (
  MaPC               INT          NOT NULL AUTO_INCREMENT,
  MaNV               VARCHAR(10)  NOT NULL,
  MaCa               VARCHAR(10)  NOT NULL,
  Ngay               DATE         NOT NULL,
  GioVao             DATETIME     NULL,
  GioRa              DATETIME     NULL,
  TrangThaiChamCong  VARCHAR(20)  NULL,
  NguoiPhan          VARCHAR(10)  NULL,
  CONSTRAINT PK_PhanCa PRIMARY KEY (MaPC),
  CONSTRAINT UQ_PhanCa UNIQUE (MaNV, MaCa, Ngay),
  CONSTRAINT FK_PhanCa_NhanVien FOREIGN KEY (MaNV) REFERENCES NhanVien(MaNV) ON DELETE CASCADE,
  CONSTRAINT FK_PhanCa_CaTruc FOREIGN KEY (MaCa) REFERENCES CaTruc(MaCa),
  CONSTRAINT FK_PhanCa_NguoiPhan FOREIGN KEY (NguoiPhan) REFERENCES NguoiDung(MaND),
  INDEX IX_PhanCa_Ngay (Ngay)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 28. Loại vật tư
CREATE TABLE LoaiVatTu (
  MaLoaiVT   VARCHAR(20)  NOT NULL,
  TenLoaiVT  VARCHAR(100) NOT NULL,
  CONSTRAINT PK_LoaiVatTu PRIMARY KEY (MaLoaiVT)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 29. Vật tư
CREATE TABLE VatTu (
  MaVT            VARCHAR(10)   NOT NULL,
  TenVT           VARCHAR(150)  NOT NULL,
  MaLoaiVT        VARCHAR(20)   NOT NULL,
  DonViTinh       VARCHAR(30)   NOT NULL,
  NguongToiThieu  INT           NOT NULL DEFAULT 0,
  DonGia          INT           NOT NULL DEFAULT 0,
  DangDung        TINYINT(1)    NOT NULL DEFAULT 1,
  CONSTRAINT PK_VatTu PRIMARY KEY (MaVT),
  CONSTRAINT FK_VatTu_Loai FOREIGN KEY (MaLoaiVT) REFERENCES LoaiVatTu(MaLoaiVT)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 30. Tồn kho vật tư
CREATE TABLE TonKhoVatTu (
  MaVT         VARCHAR(10)  NOT NULL,
  SoLuongTon   INT          NOT NULL DEFAULT 0,
  NgayCapNhat  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT PK_TonKhoVatTu PRIMARY KEY (MaVT),
  CONSTRAINT FK_TonKho_VatTu FOREIGN KEY (MaVT) REFERENCES VatTu(MaVT)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 31. Giao dịch vật tư (mỗi dòng là một vật tư của phiếu nhập PN… / phiếu xuất PX…)
CREATE TABLE GiaoDichVatTu (
  MaGDVT         INT           NOT NULL AUTO_INCREMENT,
  MaPhieu        VARCHAR(20)   NOT NULL,
  Loai           VARCHAR(10)   NOT NULL,              -- NHAP, XUAT
  MaVT           VARCHAR(10)   NOT NULL,
  SoLuong        INT           NOT NULL,
  DonGia         INT           NOT NULL DEFAULT 0,
  MaPhong        INT           NULL,
  NhaCungCap     VARCHAR(150)  NULL,
  GhiChu         VARCHAR(255)  NULL,
  NguoiThucHien  VARCHAR(10)   NULL,
  ThoiGian       DATETIME      NOT NULL,
  CONSTRAINT PK_GiaoDichVatTu PRIMARY KEY (MaGDVT),
  CONSTRAINT FK_GDVT_VatTu FOREIGN KEY (MaVT) REFERENCES VatTu(MaVT),
  CONSTRAINT FK_GDVT_Phong FOREIGN KEY (MaPhong) REFERENCES Phong(MaPhong),
  CONSTRAINT FK_GDVT_NguoiThucHien FOREIGN KEY (NguoiThucHien) REFERENCES NguoiDung(MaND),
  INDEX IX_GDVT_MaPhieu (MaPhieu),
  INDEX IX_GDVT_MaVT (MaVT),
  INDEX IX_GDVT_ThoiGian (ThoiGian)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 32. Giao ca (người bàn giao / người nhận là MaNV)
CREATE TABLE GiaoCa (
  MaGC             INT           NOT NULL AUTO_INCREMENT,
  MaCa             VARCHAR(10)   NOT NULL,
  Ngay             DATE          NOT NULL,
  NguoiBanGiao     VARCHAR(10)   NOT NULL,
  NguoiNhan        VARCHAR(10)   NOT NULL,
  TienMatHeThong   INT           NOT NULL,
  TienMatThucDem   INT           NOT NULL,
  ChenhLech        INT           NOT NULL,
  NoiDung          TEXT          NOT NULL,
  GiaiTrinh        TEXT          NULL,
  TomTat           JSON          NOT NULL,
  TrangThai        VARCHAR(20)   NOT NULL DEFAULT 'CHO_XAC_NHAN',
  ThoiGianNhan     DATETIME      NULL,
  GhiChuNguoiNhan  VARCHAR(500)  NULL,
  ThoiGianGui      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayCapNhat      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT PK_GiaoCa PRIMARY KEY (MaGC),
  CONSTRAINT FK_GiaoCa_CaTruc FOREIGN KEY (MaCa) REFERENCES CaTruc(MaCa),
  CONSTRAINT FK_GiaoCa_NguoiBanGiao FOREIGN KEY (NguoiBanGiao) REFERENCES NhanVien(MaNV),
  CONSTRAINT FK_GiaoCa_NguoiNhan FOREIGN KEY (NguoiNhan) REFERENCES NhanVien(MaNV)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 33. Yêu cầu phê duyệt (giảm giá, đền bù, hoàn tiền, vật tư…)
CREATE TABLE YeuCauPheDuyet (
  MaYC           INT           NOT NULL AUTO_INCREMENT,
  Loai           VARCHAR(20)   NOT NULL,
  MaThamChieu    VARCHAR(20)   NOT NULL,
  SoTien         INT           NOT NULL DEFAULT 0,
  LyDo           VARCHAR(500)  NOT NULL,
  DuLieu         JSON          NULL,
  NguoiDeXuat    VARCHAR(10)   NULL,
  TrangThai      VARCHAR(20)   NOT NULL DEFAULT 'CHO_DUYET',
  NguoiDuyet     VARCHAR(10)   NULL,
  YKien          VARCHAR(500)  NULL,
  ThoiGianDuyet  DATETIME      NULL,
  TrangThaiXuLy  VARCHAR(20)   NULL,
  LichSu         JSON          NOT NULL,
  NgayTao        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayCapNhat    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT PK_YeuCauPheDuyet PRIMARY KEY (MaYC),
  CONSTRAINT FK_YCPD_NguoiDeXuat FOREIGN KEY (NguoiDeXuat) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_YCPD_NguoiDuyet FOREIGN KEY (NguoiDuyet) REFERENCES NguoiDung(MaND),
  INDEX IX_YCPD_TrangThai_Loai (TrangThai, Loai),
  INDEX IX_YCPD_Loai_ThamChieu (Loai, MaThamChieu)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 34. Báo cáo thuế doanh thu theo kỳ (LoaiKy: THANG/QUY, Ky: '2026-10' / '2026-Q4')
CREATE TABLE ThueDoanhThu (
  MaBC          INT          NOT NULL AUTO_INCREMENT,
  LoaiKy        VARCHAR(10)  NOT NULL,
  Ky            VARCHAR(7)   NOT NULL,
  TongDoanhThu  INT          NOT NULL,
  TongThueGTGT  INT          NOT NULL,
  TongThueTNCN  INT          NOT NULL,
  NguoiLap      VARCHAR(10)  NULL,
  NgayLap       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT PK_ThueDoanhThu PRIMARY KEY (MaBC),
  CONSTRAINT FK_Thue_NguoiLap FOREIGN KEY (NguoiLap) REFERENCES NguoiDung(MaND),
  INDEX IX_Thue_Ky (LoaiKy, Ky)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 35. Chi tiết thuế theo hạng mục
CREATE TABLE ChiTietThueDoanhThu (
  MaCT          INT           NOT NULL AUTO_INCREMENT,
  MaBC          INT           NOT NULL,
  MaHangMuc     VARCHAR(20)   NOT NULL,
  DoanhThu      INT           NOT NULL,
  ThueSuatGTGT  DECIMAL(5,2)  NOT NULL,
  ThueGTGT      INT           NOT NULL,
  ThueSuatTNCN  DECIMAL(5,2)  NOT NULL,
  ThueTNCN      INT           NOT NULL,
  CONSTRAINT PK_ChiTietThueDoanhThu PRIMARY KEY (MaCT),
  CONSTRAINT FK_CTThue_BaoCao FOREIGN KEY (MaBC) REFERENCES ThueDoanhThu(MaBC),
  CONSTRAINT FK_CTThue_HangMuc FOREIGN KEY (MaHangMuc) REFERENCES HangMucDoanhThu(MaHangMuc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- NHÓM 5 – ĐÁNH GIÁ (Trọng) – 4 bảng
-- =====================================================================

-- 36. Tiêu chí đánh giá (Vệ sinh, Thái độ phục vụ…)
CREATE TABLE TieuChiDanhGia (
  MaTieuChi   VARCHAR(5)   NOT NULL,
  TenTieuChi  VARCHAR(100) NOT NULL,
  ThuTu       INT          NOT NULL DEFAULT 0,
  CONSTRAINT PK_TieuChiDanhGia PRIMARY KEY (MaTieuChi)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 37. Mức độ hài lòng
CREATE TABLE MucDoHaiLong (
  MaMucDo    VARCHAR(20) NOT NULL,
  TenMucDo   VARCHAR(50) NOT NULL,
  DiemQuyDoi INT         NOT NULL,
  CONSTRAINT PK_MucDoHaiLong PRIMARY KEY (MaMucDo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 38. Đánh giá (BM05) – mỗi đơn đặt phòng tối đa 1 đánh giá
CREATE TABLE DanhGia (
  MaDG         VARCHAR(10)   NOT NULL,
  MaDP         VARCHAR(10)   NOT NULL,
  MaKH         VARCHAR(10)   NOT NULL,
  MaHomestay   INT           NOT NULL,
  SoSao        TINYINT       NOT NULL,
  YKien        VARCHAR(1000) NULL,
  NgayGui      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  TrangThai    ENUM('HIEN_THI','DA_AN','DA_XOA') NOT NULL DEFAULT 'HIEN_THI',
  BiBaoCao     TINYINT(1)    NOT NULL DEFAULT 0,
  LyDoBaoCao   VARCHAR(255)  NULL,
  LyDoXuLy     VARCHAR(255)  NULL,                    -- lý do ẩn/xóa (UC26)
  NguoiXuLy    VARCHAR(10)   NULL,
  NgayXuLy     DATETIME      NULL,
  CONSTRAINT PK_DanhGia PRIMARY KEY (MaDG),
  CONSTRAINT UQ_DanhGia_MaDP UNIQUE (MaDP),
  CONSTRAINT FK_DanhGia_DatPhong FOREIGN KEY (MaDP) REFERENCES DatPhong(MaDP),
  CONSTRAINT FK_DanhGia_KhachHang FOREIGN KEY (MaKH) REFERENCES KhachHang(MaKH),
  CONSTRAINT FK_DanhGia_Homestay FOREIGN KEY (MaHomestay) REFERENCES Homestay(MaHomestay),
  CONSTRAINT FK_DanhGia_NguoiXuLy FOREIGN KEY (NguoiXuLy) REFERENCES NguoiDung(MaND),
  CONSTRAINT CK_DanhGia_SoSao CHECK (SoSao BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 39. Chi tiết đánh giá theo tiêu chí
CREATE TABLE ChiTietDanhGia (
  MaDG       VARCHAR(10) NOT NULL,
  MaTieuChi  VARCHAR(5)  NOT NULL,
  MaMucDo    VARCHAR(20) NOT NULL,
  CONSTRAINT PK_ChiTietDanhGia PRIMARY KEY (MaDG, MaTieuChi),
  CONSTRAINT FK_CTDG_DanhGia FOREIGN KEY (MaDG) REFERENCES DanhGia(MaDG) ON DELETE CASCADE,
  CONSTRAINT FK_CTDG_TieuChi FOREIGN KEY (MaTieuChi) REFERENCES TieuChiDanhGia(MaTieuChi),
  CONSTRAINT FK_CTDG_MucDo FOREIGN KEY (MaMucDo) REFERENCES MucDoHaiLong(MaMucDo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

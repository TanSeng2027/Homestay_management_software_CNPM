-- Người phụ trách: Lữ Chiến Tấn Sang
-- =====================================================================
-- Homestay Góc Nhỏ – Lược đồ CSDL (MySQL 8, utf8mb4) – 40 bảng
--
-- Chạy: npm run db:init (trong thư mục server) – script tự tạo database theo DB_NAME
-- rồi chạy file này và seed.sql. Nếu chạy tay trong MySQL Workbench thì tạo database và
-- USE trước khi chạy.
--
-- Quy ước:
--   - Tên bảng, tên cột PascalCase tiếng Việt không dấu (MaND, HoTen). Model trả về camelCase.
--   - Khóa nghiệp vụ dạng <tiền tố><6 số> (KH000001, DP000001) sinh bằng utils/codeGenerator.js.
--   - Tiền VND lưu DECIMAL(15,0). Thời gian lưu DATETIME theo giờ Việt Nam (+07:00).
--   - Mã trạng thái viết hoa không dấu (CHO_XAC_NHAN, SAN_SANG).
--
-- Bảng được chia theo người phụ trách module. Người khác chỉ THÊM cột/bảng cho module
-- của mình, cần đổi cột của bảng người khác thì báo chủ bảng và Sang trước.
--
-- Lưu ý: file dựng theo danh sách model trong docs/PHAN_CONG.md. Khi có PDM chính thức
-- trong báo cáo, đối chiếu lại tên cột và kiểu dữ liệu.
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
  MaBanGhi     VARCHAR(30)  NULL,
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
-- NHÓM 2 – HOMESTAY, PHÒNG, ĐẶT PHÒNG, KHÁCH HÀNG (Tài) – 9 bảng
-- =====================================================================

-- 7. Homestay (BM02)
CREATE TABLE Homestay (
  MaHomestay      VARCHAR(10)  NOT NULL,
  TenHomestay     VARCHAR(150) NOT NULL,
  DiaChi          VARCHAR(255) NOT NULL,
  KhuVuc          VARCHAR(100) NULL,                  -- dùng cho tìm kiếm theo địa điểm
  MoTa            TEXT         NULL,
  TienNghi        JSON         NULL,                  -- ["Wifi","Bếp ăn",…]
  GioNhanPhong    TIME         NOT NULL DEFAULT '14:00:00',
  GioTraPhong     TIME         NOT NULL DEFAULT '12:00:00',
  Hotline         VARCHAR(20)  NULL,
  Email           VARCHAR(100) NULL,
  MaChuSoHuu      VARCHAR(10)  NOT NULL,
  TrangThaiDuyet  ENUM('NHAP','CHO_DUYET','DA_DUYET','TU_CHOI') NOT NULL DEFAULT 'NHAP',
  LyDoTuChoi      VARCHAR(500) NULL,
  KetQuaKiemTra   JSON         NULL,                  -- checklist kiểm duyệt (UC25)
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

-- 8. Ảnh homestay
CREATE TABLE AnhHomestay (
  MaAnh       INT          NOT NULL AUTO_INCREMENT,
  MaHomestay  VARCHAR(10)  NOT NULL,
  DuongDan    VARCHAR(255) NOT NULL,
  LaAnhBia    TINYINT(1)   NOT NULL DEFAULT 0,
  ThuTu       INT          NOT NULL DEFAULT 0,
  CONSTRAINT PK_AnhHomestay PRIMARY KEY (MaAnh),
  CONSTRAINT FK_AnhHomestay_Homestay FOREIGN KEY (MaHomestay) REFERENCES Homestay(MaHomestay) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Loại phòng
CREATE TABLE LoaiPhong (
  MaLoaiPhong   VARCHAR(10)   NOT NULL,
  MaHomestay    VARCHAR(10)   NOT NULL,
  TenLoaiPhong  VARCHAR(100)  NOT NULL,
  SucChua       INT           NOT NULL,
  GiaCoBan      DECIMAL(15,0) NOT NULL,
  DienTich      DECIMAL(6,1)  NULL,
  LoaiGiuong    VARCHAR(50)   NULL,
  TienNghi      JSON          NULL,
  AnhDaiDien    VARCHAR(255)  NULL,
  MoTa          VARCHAR(500)  NULL,
  CONSTRAINT PK_LoaiPhong PRIMARY KEY (MaLoaiPhong),
  CONSTRAINT FK_LoaiPhong_Homestay FOREIGN KEY (MaHomestay) REFERENCES Homestay(MaHomestay),
  CONSTRAINT CK_LoaiPhong_SucChua CHECK (SucChua > 0),
  CONSTRAINT CK_LoaiPhong_Gia CHECK (GiaCoBan > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Trạng thái phòng (danh mục)
CREATE TABLE TrangThaiPhong (
  MaTTPhong     VARCHAR(20) NOT NULL,
  TenTrangThai  VARCHAR(50) NOT NULL,
  MauHienThi    VARCHAR(20) NULL,
  CONSTRAINT PK_TrangThaiPhong PRIMARY KEY (MaTTPhong)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Phòng
CREATE TABLE Phong (
  MaPhong      VARCHAR(10)   NOT NULL,
  MaHomestay   VARCHAR(10)   NOT NULL,
  MaLoaiPhong  VARCHAR(10)   NOT NULL,
  SoPhong      VARCHAR(10)   NOT NULL,                -- tên hiển thị, vd P101
  Tang         INT           NULL,
  SucChua      INT           NOT NULL,
  GiaMoiDem    DECIMAL(15,0) NOT NULL,
  MaTTPhong    VARCHAR(20)   NOT NULL DEFAULT 'SAN_SANG',
  MoTa         VARCHAR(500)  NULL,
  CONSTRAINT PK_Phong PRIMARY KEY (MaPhong),
  CONSTRAINT UQ_Phong_SoPhong UNIQUE (MaHomestay, SoPhong),
  CONSTRAINT FK_Phong_Homestay FOREIGN KEY (MaHomestay) REFERENCES Homestay(MaHomestay),
  CONSTRAINT FK_Phong_LoaiPhong FOREIGN KEY (MaLoaiPhong) REFERENCES LoaiPhong(MaLoaiPhong),
  CONSTRAINT FK_Phong_TrangThai FOREIGN KEY (MaTTPhong) REFERENCES TrangThaiPhong(MaTTPhong),
  CONSTRAINT CK_Phong_SucChua CHECK (SucChua > 0),
  CONSTRAINT CK_Phong_Gia CHECK (GiaMoiDem > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Khách hàng (có thể có hoặc không có tài khoản)
CREATE TABLE KhachHang (
  MaKH         VARCHAR(10)  NOT NULL,
  MaND         VARCHAR(10)  NULL,
  HoTen        VARCHAR(100) NOT NULL,
  SoDienThoai  VARCHAR(11)  NOT NULL,
  Email        VARCHAR(100) NULL,
  CCCD         VARCHAR(20)  NULL,
  QuocTich     VARCHAR(50)  NOT NULL DEFAULT 'Việt Nam',
  GhiChu       VARCHAR(255) NULL,
  NgayTao      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT PK_KhachHang PRIMARY KEY (MaKH),
  CONSTRAINT UQ_KhachHang_MaND UNIQUE (MaND),
  CONSTRAINT FK_KhachHang_NguoiDung FOREIGN KEY (MaND) REFERENCES NguoiDung(MaND),
  INDEX IX_KhachHang_SDT (SoDienThoai)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Trạng thái đơn đặt phòng (danh mục)
CREATE TABLE TrangThaiDP (
  MaTTDP        VARCHAR(20) NOT NULL,
  TenTrangThai  VARCHAR(50) NOT NULL,
  MauHienThi    VARCHAR(20) NULL,
  CONSTRAINT PK_TrangThaiDP PRIMARY KEY (MaTTDP)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Lý do hủy (danh mục)
CREATE TABLE LyDoHuy (
  MaLyDo   VARCHAR(5)   NOT NULL,
  TenLyDo  VARCHAR(255) NOT NULL,
  CONSTRAINT PK_LyDoHuy PRIMARY KEY (MaLyDo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Đặt phòng (BM03)
CREATE TABLE DatPhong (
  MaDP            VARCHAR(10)   NOT NULL,
  MaKH            VARCHAR(10)   NOT NULL,
  MaHomestay      VARCHAR(10)   NOT NULL,
  MaPhong         VARCHAR(10)   NOT NULL,
  NgayNhan        DATE          NOT NULL,
  NgayTra         DATE          NOT NULL,
  SoNguoiLon      INT           NOT NULL DEFAULT 1,
  SoTreEm         INT           NOT NULL DEFAULT 0,
  GiaMoiDem       DECIMAL(15,0) NOT NULL,
  TongTienPhong   DECIMAL(15,0) NOT NULL,
  TienCoc         DECIMAL(15,0) NOT NULL DEFAULT 0,  -- tiền cọc phải thu
  TienCocDaThu    DECIMAL(15,0) NOT NULL DEFAULT 0,
  NguonDat        ENUM('WEBSITE','TAI_QUAY','DIEN_THOAI') NOT NULL DEFAULT 'WEBSITE',
  MaTTDP          VARCHAR(20)   NOT NULL DEFAULT 'CHO_XAC_NHAN',
  GhiChu          VARCHAR(500)  NULL,
  GhiChuNoiBo     VARCHAR(500)  NULL,
  LyDoTuChoi      VARCHAR(500)  NULL,
  MaLyDoHuy       VARCHAR(5)    NULL,
  GhiChuHuy       VARCHAR(500)  NULL,
  TienHoanDuKien  DECIMAL(15,0) NULL,
  NgayHuy         DATETIME      NULL,
  NguoiTao        VARCHAR(10)   NULL,
  NguoiXacNhan    VARCHAR(10)   NULL,
  NgayXacNhan     DATETIME      NULL,
  NgayTao         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayCapNhat     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT PK_DatPhong PRIMARY KEY (MaDP),
  CONSTRAINT FK_DatPhong_KhachHang FOREIGN KEY (MaKH) REFERENCES KhachHang(MaKH),
  CONSTRAINT FK_DatPhong_Homestay FOREIGN KEY (MaHomestay) REFERENCES Homestay(MaHomestay),
  CONSTRAINT FK_DatPhong_Phong FOREIGN KEY (MaPhong) REFERENCES Phong(MaPhong),
  CONSTRAINT FK_DatPhong_TrangThai FOREIGN KEY (MaTTDP) REFERENCES TrangThaiDP(MaTTDP),
  CONSTRAINT FK_DatPhong_LyDoHuy FOREIGN KEY (MaLyDoHuy) REFERENCES LyDoHuy(MaLyDo),
  CONSTRAINT FK_DatPhong_NguoiTao FOREIGN KEY (NguoiTao) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_DatPhong_NguoiXacNhan FOREIGN KEY (NguoiXacNhan) REFERENCES NguoiDung(MaND),
  CONSTRAINT CK_DatPhong_Ngay CHECK (NgayTra > NgayNhan),
  CONSTRAINT CK_DatPhong_SoKhach CHECK (SoNguoiLon >= 1 AND SoTreEm >= 0),
  INDEX IX_DatPhong_Phong_Ngay (MaPhong, NgayNhan, NgayTra),
  INDEX IX_DatPhong_TrangThai (MaTTDP)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- NHÓM 3 – LƯU TRÚ, DỊCH VỤ, BUỒNG PHÒNG, THANH TOÁN, HÓA ĐƠN (Nhân) – 9 bảng
-- + HangMucDoanhThu của Nam (đặt ở đây vì DichVu tham chiếu tới)
-- =====================================================================

-- 16. Hồ sơ lưu trú
CREATE TABLE HoSoLuuTru (
  MaHoSo            VARCHAR(10)  NOT NULL,
  MaDP              VARCHAR(10)  NOT NULL,
  MaPhong           VARCHAR(10)  NOT NULL,
  MaKH              VARCHAR(10)  NOT NULL,
  CCCDDoiChieu      VARCHAR(20)  NULL,
  DaDoiChieuGiayTo  TINYINT(1)   NOT NULL DEFAULT 0,
  GioNhanThucTe     DATETIME     NOT NULL,
  GioTraDuKien      DATETIME     NOT NULL,
  GioTraThucTe      DATETIME     NULL,
  TrangThai         ENUM('DANG_LUU_TRU','DANG_KIEM_TRA','SAN_SANG_THANH_TOAN','DA_TRA_PHONG')
                    NOT NULL DEFAULT 'DANG_LUU_TRU',
  NguoiNhanPhong    VARCHAR(10)  NULL,
  NguoiTraPhong     VARCHAR(10)  NULL,
  GhiChu            VARCHAR(500) NULL,
  CONSTRAINT PK_HoSoLuuTru PRIMARY KEY (MaHoSo),
  CONSTRAINT FK_HoSo_DatPhong FOREIGN KEY (MaDP) REFERENCES DatPhong(MaDP),
  CONSTRAINT FK_HoSo_Phong FOREIGN KEY (MaPhong) REFERENCES Phong(MaPhong),
  CONSTRAINT FK_HoSo_KhachHang FOREIGN KEY (MaKH) REFERENCES KhachHang(MaKH),
  CONSTRAINT FK_HoSo_NguoiNhan FOREIGN KEY (NguoiNhanPhong) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_HoSo_NguoiTra FOREIGN KEY (NguoiTraPhong) REFERENCES NguoiDung(MaND)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Hạng mục doanh thu (Nam – dùng cho báo cáo thuế)
CREATE TABLE HangMucDoanhThu (
  MaHangMuc     VARCHAR(5)   NOT NULL,
  TenHangMuc    VARCHAR(100) NOT NULL,
  ThueSuatGTGT  DECIMAL(5,2) NOT NULL DEFAULT 0,
  ThueSuatTNCN  DECIMAL(5,2) NOT NULL DEFAULT 0,
  CONSTRAINT PK_HangMucDoanhThu PRIMARY KEY (MaHangMuc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. Dịch vụ (danh mục, bảng giá)
CREATE TABLE DichVu (
  MaDV         VARCHAR(10)   NOT NULL,
  TenDV        VARCHAR(100)  NOT NULL,
  Nhom         ENUM('AN_UONG','DI_CHUYEN','GIAT_UI','TOUR','KHAC') NOT NULL,
  DonViTinh    VARCHAR(20)   NOT NULL,
  DonGia       DECIMAL(15,0) NOT NULL,
  MaHangMuc    VARCHAR(5)    NOT NULL,
  MoTa         VARCHAR(500)  NULL,
  Anh          VARCHAR(255)  NULL,
  DangCungCap  TINYINT(1)    NOT NULL DEFAULT 1,
  CONSTRAINT PK_DichVu PRIMARY KEY (MaDV),
  CONSTRAINT FK_DichVu_HangMuc FOREIGN KEY (MaHangMuc) REFERENCES HangMucDoanhThu(MaHangMuc),
  CONSTRAINT CK_DichVu_Gia CHECK (DonGia > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. Sử dụng dịch vụ (giá chốt tại thời điểm ghi nhận)
CREATE TABLE SuDungDichVu (
  MaSDDV     INT           NOT NULL AUTO_INCREMENT,
  MaHoSo     VARCHAR(10)   NOT NULL,
  MaDV       VARCHAR(10)   NOT NULL,
  SoLuong    INT           NOT NULL,
  DonGia     DECIMAL(15,0) NOT NULL,
  ThanhTien  DECIMAL(15,0) NOT NULL,
  ThoiGian   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  GhiChu     VARCHAR(255)  NULL,
  NguoiGhi   VARCHAR(10)   NULL,
  DaHuy      TINYINT(1)    NOT NULL DEFAULT 0,
  CONSTRAINT PK_SuDungDichVu PRIMARY KEY (MaSDDV),
  CONSTRAINT FK_SDDV_HoSo FOREIGN KEY (MaHoSo) REFERENCES HoSoLuuTru(MaHoSo),
  CONSTRAINT FK_SDDV_DichVu FOREIGN KEY (MaDV) REFERENCES DichVu(MaDV),
  CONSTRAINT FK_SDDV_NguoiGhi FOREIGN KEY (NguoiGhi) REFERENCES NguoiDung(MaND),
  CONSTRAINT CK_SDDV_SoLuong CHECK (SoLuong > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. Lịch sử dọn phòng và kiểm tra phòng khi trả
CREATE TABLE LichSuDonPhong (
  MaLSDP            INT           NOT NULL AUTO_INCREMENT,
  MaPhong           VARCHAR(10)   NOT NULL,
  MaHoSo            VARCHAR(10)   NULL,
  Loai              ENUM('KIEM_TRA_TRA_PHONG','DON_PHONG') NOT NULL,
  TrangThai         ENUM('CHO_XU_LY','DANG_XU_LY','HOAN_TAT') NOT NULL DEFAULT 'CHO_XU_LY',
  NguoiYeuCau       VARCHAR(10)   NULL,
  NhanVienThucHien  VARCHAR(10)   NULL,
  ThoiGianYeuCau    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ThoiGianBatDau    DATETIME      NULL,
  ThoiGianKetThuc   DATETIME      NULL,
  KetQua            ENUM('DAT','CO_HU_HONG') NULL,
  Checklist         JSON          NULL,
  MoTaHuHong        VARCHAR(500)  NULL,
  AnhMinhChung      JSON          NULL,
  PhiDenBuDeXuat    DECIMAL(15,0) NULL,
  CONSTRAINT PK_LichSuDonPhong PRIMARY KEY (MaLSDP),
  CONSTRAINT FK_LSDP_Phong FOREIGN KEY (MaPhong) REFERENCES Phong(MaPhong),
  CONSTRAINT FK_LSDP_HoSo FOREIGN KEY (MaHoSo) REFERENCES HoSoLuuTru(MaHoSo),
  CONSTRAINT FK_LSDP_NguoiYeuCau FOREIGN KEY (NguoiYeuCau) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_LSDP_NhanVien FOREIGN KEY (NhanVienThucHien) REFERENCES NguoiDung(MaND)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. Phương thức thanh toán (danh mục)
CREATE TABLE PhuongThucThanhToan (
  MaPT   VARCHAR(15) NOT NULL,
  TenPT  VARCHAR(50) NOT NULL,
  CONSTRAINT PK_PhuongThucThanhToan PRIMARY KEY (MaPT)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 22. Loại giao dịch (danh mục)
CREATE TABLE LoaiGiaoDich (
  MaLoaiGD  VARCHAR(15) NOT NULL,
  TenLoai   VARCHAR(50) NOT NULL,
  CONSTRAINT PK_LoaiGiaoDich PRIMARY KEY (MaLoaiGD)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 23. Hóa đơn (BM04)
CREATE TABLE HoaDon (
  MaHD           VARCHAR(10)   NOT NULL,
  MaHoSo         VARCHAR(10)   NULL,
  MaDP           VARCHAR(10)   NOT NULL,
  MaKH           VARCHAR(10)   NOT NULL,
  TamTinh        DECIMAL(15,0) NOT NULL DEFAULT 0,
  GiamGia        DECIMAL(15,0) NOT NULL DEFAULT 0,
  LyDoGiamGia    VARCHAR(255)  NULL,
  TienCocTru     DECIMAL(15,0) NOT NULL DEFAULT 0,
  TongThucThu    DECIMAL(15,0) NOT NULL DEFAULT 0,
  TrangThai      ENUM('CHO_THANH_TOAN','DA_THANH_TOAN','DA_HUY') NOT NULL DEFAULT 'CHO_THANH_TOAN',
  GhiChu         VARCHAR(500)  NULL,
  TenCongTy      VARCHAR(255)  NULL,
  MaSoThue       VARCHAR(20)   NULL,
  DiaChiXuatHD   VARCHAR(255)  NULL,
  NguoiLap       VARCHAR(10)   NULL,
  NgayLap        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayThanhToan  DATETIME      NULL,
  CONSTRAINT PK_HoaDon PRIMARY KEY (MaHD),
  CONSTRAINT FK_HoaDon_HoSo FOREIGN KEY (MaHoSo) REFERENCES HoSoLuuTru(MaHoSo),
  CONSTRAINT FK_HoaDon_DatPhong FOREIGN KEY (MaDP) REFERENCES DatPhong(MaDP),
  CONSTRAINT FK_HoaDon_KhachHang FOREIGN KEY (MaKH) REFERENCES KhachHang(MaKH),
  CONSTRAINT FK_HoaDon_NguoiLap FOREIGN KEY (NguoiLap) REFERENCES NguoiDung(MaND)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 24. Chi tiết hóa đơn
CREATE TABLE ChiTietHoaDon (
  MaCTHD       INT           NOT NULL AUTO_INCREMENT,
  MaHD         VARCHAR(10)   NOT NULL,
  LoaiKhoan    ENUM('TIEN_PHONG','DICH_VU','DEN_BU','KHAC') NOT NULL,
  KhoanMuc     VARCHAR(255)  NOT NULL,
  DonViTinh    VARCHAR(20)   NULL,
  SoLuong      DECIMAL(10,2) NOT NULL DEFAULT 1,
  DonGia       DECIMAL(15,0) NOT NULL,
  ThanhTien    DECIMAL(15,0) NOT NULL,
  MaHangMuc    VARCHAR(5)    NOT NULL,
  MaThamChieu  VARCHAR(20)   NULL,                    -- MaSDDV, MaYC…
  GhiChu       VARCHAR(255)  NULL,
  CONSTRAINT PK_ChiTietHoaDon PRIMARY KEY (MaCTHD),
  CONSTRAINT FK_CTHD_HoaDon FOREIGN KEY (MaHD) REFERENCES HoaDon(MaHD) ON DELETE CASCADE,
  CONSTRAINT FK_CTHD_HangMuc FOREIGN KEY (MaHangMuc) REFERENCES HangMucDoanhThu(MaHangMuc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 25. Giao dịch thanh toán (thu cọc, thanh toán, hoàn tiền)
CREATE TABLE GiaoDichThanhToan (
  MaGD                VARCHAR(20)   NOT NULL,          -- vd TXN-20261010-089 hoặc GD000001
  MaHD                VARCHAR(10)   NULL,
  MaDP                VARCHAR(10)   NULL,
  MaLoaiGD            VARCHAR(15)   NOT NULL,
  MaPT                VARCHAR(15)   NOT NULL,
  SoTien              DECIMAL(15,0) NOT NULL,
  ThoiGian            DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MaThamChieuNH       VARCHAR(50)   NULL,              -- mã tham chiếu ngân hàng / ví
  TrangThai           ENUM('THANH_CONG','THAT_BAI') NOT NULL DEFAULT 'THANH_CONG',
  TrangThaiDoiSoat    ENUM('CHUA_DOI_SOAT','KHOP','SAI_LECH') NOT NULL DEFAULT 'CHUA_DOI_SOAT',
  GhiChuDoiSoat       VARCHAR(500)  NULL,
  NguoiDoiSoat        VARCHAR(10)   NULL,
  NgayDoiSoat         DATETIME      NULL,
  NguoiThucHien       VARCHAR(10)   NULL,
  CONSTRAINT PK_GiaoDichThanhToan PRIMARY KEY (MaGD),
  CONSTRAINT FK_GD_HoaDon FOREIGN KEY (MaHD) REFERENCES HoaDon(MaHD),
  CONSTRAINT FK_GD_DatPhong FOREIGN KEY (MaDP) REFERENCES DatPhong(MaDP),
  CONSTRAINT FK_GD_Loai FOREIGN KEY (MaLoaiGD) REFERENCES LoaiGiaoDich(MaLoaiGD),
  CONSTRAINT FK_GD_PhuongThuc FOREIGN KEY (MaPT) REFERENCES PhuongThucThanhToan(MaPT),
  CONSTRAINT FK_GD_NguoiDoiSoat FOREIGN KEY (NguoiDoiSoat) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_GD_NguoiThucHien FOREIGN KEY (NguoiThucHien) REFERENCES NguoiDung(MaND),
  CONSTRAINT CK_GD_SoTien CHECK (SoTien > 0),
  INDEX IX_GD_ThoiGian (ThoiGian)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- NHÓM 4 – NHÂN SỰ, VẬT TƯ, GIAO CA, PHÊ DUYỆT, BÁO CÁO THUẾ (Nam) – 11 bảng còn lại
-- =====================================================================

-- 26. Nhân viên
CREATE TABLE NhanVien (
  MaNV         VARCHAR(10)  NOT NULL,
  MaND         VARCHAR(10)  NULL,
  MaHomestay   VARCHAR(10)  NOT NULL,
  HoTen        VARCHAR(100) NOT NULL,
  SoDienThoai  VARCHAR(11)  NULL,
  ChucVu       VARCHAR(50)  NOT NULL,
  NgayVaoLam   DATE         NULL,
  TrangThai    ENUM('DANG_LAM','NGHI_VIEC') NOT NULL DEFAULT 'DANG_LAM',
  CONSTRAINT PK_NhanVien PRIMARY KEY (MaNV),
  CONSTRAINT UQ_NhanVien_MaND UNIQUE (MaND),
  CONSTRAINT FK_NhanVien_NguoiDung FOREIGN KEY (MaND) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_NhanVien_Homestay FOREIGN KEY (MaHomestay) REFERENCES Homestay(MaHomestay)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 27. Ca trực (danh mục)
CREATE TABLE CaTruc (
  MaCa        VARCHAR(10) NOT NULL,
  TenCa       VARCHAR(50) NOT NULL,
  GioBatDau   TIME        NOT NULL,
  GioKetThuc  TIME        NOT NULL,
  CONSTRAINT PK_CaTruc PRIMARY KEY (MaCa)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 28. Phân ca (kèm chấm công vào/ra)
CREATE TABLE PhanCa (
  MaPhanCa           INT          NOT NULL AUTO_INCREMENT,
  MaNV               VARCHAR(10)  NOT NULL,
  MaCa               VARCHAR(10)  NOT NULL,
  NgayLam            DATE         NOT NULL,
  GioVao             DATETIME     NULL,
  GioRa              DATETIME     NULL,
  TrangThaiChamCong  ENUM('CHUA_VAO','DUNG_GIO','DI_TRE','VANG') NOT NULL DEFAULT 'CHUA_VAO',
  NguoiPhanCa        VARCHAR(10)  NULL,
  CONSTRAINT PK_PhanCa PRIMARY KEY (MaPhanCa),
  CONSTRAINT UQ_PhanCa UNIQUE (MaNV, MaCa, NgayLam),
  CONSTRAINT FK_PhanCa_NhanVien FOREIGN KEY (MaNV) REFERENCES NhanVien(MaNV),
  CONSTRAINT FK_PhanCa_CaTruc FOREIGN KEY (MaCa) REFERENCES CaTruc(MaCa),
  CONSTRAINT FK_PhanCa_NguoiPhanCa FOREIGN KEY (NguoiPhanCa) REFERENCES NguoiDung(MaND)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 29. Loại vật tư
CREATE TABLE LoaiVatTu (
  MaLoaiVT  VARCHAR(5)   NOT NULL,
  TenLoai   VARCHAR(100) NOT NULL,
  CONSTRAINT PK_LoaiVatTu PRIMARY KEY (MaLoaiVT)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 30. Vật tư
CREATE TABLE VatTu (
  MaVatTu         VARCHAR(10)   NOT NULL,
  TenVatTu        VARCHAR(100)  NOT NULL,
  MaLoaiVT        VARCHAR(5)    NOT NULL,
  DonViTinh       VARCHAR(20)   NOT NULL,
  NguongToiThieu  INT           NOT NULL DEFAULT 0,
  DonGia          DECIMAL(15,0) NULL,
  CONSTRAINT PK_VatTu PRIMARY KEY (MaVatTu),
  CONSTRAINT FK_VatTu_Loai FOREIGN KEY (MaLoaiVT) REFERENCES LoaiVatTu(MaLoaiVT)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 31. Tồn kho vật tư (theo homestay)
CREATE TABLE TonKhoVatTu (
  MaVatTu      VARCHAR(10) NOT NULL,
  MaHomestay   VARCHAR(10) NOT NULL,
  SoLuongTon   INT         NOT NULL DEFAULT 0,
  NgayCapNhat  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT PK_TonKhoVatTu PRIMARY KEY (MaVatTu, MaHomestay),
  CONSTRAINT FK_TonKho_VatTu FOREIGN KEY (MaVatTu) REFERENCES VatTu(MaVatTu),
  CONSTRAINT FK_TonKho_Homestay FOREIGN KEY (MaHomestay) REFERENCES Homestay(MaHomestay),
  CONSTRAINT CK_TonKho_SoLuong CHECK (SoLuongTon >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 32. Giao dịch vật tư (nhập kho / xuất cho phòng)
CREATE TABLE GiaoDichVatTu (
  MaGDVT         VARCHAR(10)   NOT NULL,
  MaVatTu        VARCHAR(10)   NOT NULL,
  MaHomestay     VARCHAR(10)   NOT NULL,
  Loai           ENUM('NHAP','XUAT') NOT NULL,
  SoLuong        INT           NOT NULL,
  DonGia         DECIMAL(15,0) NULL,
  MaPhong        VARCHAR(10)   NULL,
  NhaCungCap     VARCHAR(150)  NULL,
  NguoiThucHien  VARCHAR(10)   NULL,
  ThoiGian       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  GhiChu         VARCHAR(255)  NULL,
  CONSTRAINT PK_GiaoDichVatTu PRIMARY KEY (MaGDVT),
  CONSTRAINT FK_GDVT_VatTu FOREIGN KEY (MaVatTu) REFERENCES VatTu(MaVatTu),
  CONSTRAINT FK_GDVT_Homestay FOREIGN KEY (MaHomestay) REFERENCES Homestay(MaHomestay),
  CONSTRAINT FK_GDVT_Phong FOREIGN KEY (MaPhong) REFERENCES Phong(MaPhong),
  CONSTRAINT FK_GDVT_NguoiThucHien FOREIGN KEY (NguoiThucHien) REFERENCES NguoiDung(MaND),
  CONSTRAINT CK_GDVT_SoLuong CHECK (SoLuong > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 33. Giao ca
CREATE TABLE GiaoCa (
  MaGiaoCa         VARCHAR(10)   NOT NULL,
  MaCa             VARCHAR(10)   NOT NULL,
  NgayCa           DATE          NOT NULL,
  NguoiBanGiao     VARCHAR(10)   NOT NULL,
  NguoiNhan        VARCHAR(10)   NOT NULL,
  TienMatHeThong   DECIMAL(15,0) NOT NULL DEFAULT 0,
  TienMatThucDem   DECIMAL(15,0) NOT NULL DEFAULT 0,
  ChenhLech        DECIMAL(15,0) NOT NULL DEFAULT 0,
  NoiDungBanGiao   TEXT          NOT NULL,
  GiaiTrinh        VARCHAR(500)  NULL,
  TomTat           JSON          NULL,
  TrangThai        ENUM('CHO_XAC_NHAN','DA_NHAN','SAI_LECH') NOT NULL DEFAULT 'CHO_XAC_NHAN',
  ThoiGianGiao     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ThoiGianNhan     DATETIME      NULL,
  CONSTRAINT PK_GiaoCa PRIMARY KEY (MaGiaoCa),
  CONSTRAINT FK_GiaoCa_CaTruc FOREIGN KEY (MaCa) REFERENCES CaTruc(MaCa),
  CONSTRAINT FK_GiaoCa_NguoiBanGiao FOREIGN KEY (NguoiBanGiao) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_GiaoCa_NguoiNhan FOREIGN KEY (NguoiNhan) REFERENCES NguoiDung(MaND)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 34. Yêu cầu phê duyệt (hoàn tiền, đền bù, giảm giá, bổ sung vật tư…)
CREATE TABLE YeuCauPheDuyet (
  MaYC             VARCHAR(10)   NOT NULL,
  Loai             ENUM('HOAN_TIEN','DEN_BU','GIAM_GIA','DOI_GIA','BO_SUNG_VAT_TU','GIA_HAN') NOT NULL,
  MaThamChieu      VARCHAR(20)   NULL,                -- MaDP, MaHoSo, MaVatTu…
  SoTien           DECIMAL(15,0) NULL,
  LyDo             VARCHAR(1000) NOT NULL,
  DuLieu           JSON          NULL,                -- dữ liệu thêm theo loại (số lượng vật tư…)
  AnhMinhChung     JSON          NULL,
  NguoiDeXuat      VARCHAR(10)   NOT NULL,
  NgayDeXuat       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  TrangThai        ENUM('CHO_DUYET','DA_DUYET','TU_CHOI','TRA_VE') NOT NULL DEFAULT 'CHO_DUYET',
  NguoiDuyet       VARCHAR(10)   NULL,
  YKienNguoiDuyet  VARCHAR(1000) NULL,
  NgayDuyet        DATETIME      NULL,
  CONSTRAINT PK_YeuCauPheDuyet PRIMARY KEY (MaYC),
  CONSTRAINT FK_YC_NguoiDeXuat FOREIGN KEY (NguoiDeXuat) REFERENCES NguoiDung(MaND),
  CONSTRAINT FK_YC_NguoiDuyet FOREIGN KEY (NguoiDuyet) REFERENCES NguoiDung(MaND),
  INDEX IX_YC_TrangThai (TrangThai, Loai)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 35. Kỳ thuế doanh thu (BM06)
CREATE TABLE ThueDoanhThu (
  MaKyThue      INT           NOT NULL AUTO_INCREMENT,
  MaHomestay    VARCHAR(10)   NOT NULL,
  LoaiKy        ENUM('NGAY','THANG','NAM') NOT NULL,
  TuNgay        DATE          NOT NULL,
  DenNgay       DATE          NOT NULL,
  TongDoanhThu  DECIMAL(15,0) NOT NULL DEFAULT 0,
  TongThue      DECIMAL(15,0) NOT NULL DEFAULT 0,
  NguoiLap      VARCHAR(10)   NULL,
  NgayLap       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT PK_ThueDoanhThu PRIMARY KEY (MaKyThue),
  CONSTRAINT FK_Thue_Homestay FOREIGN KEY (MaHomestay) REFERENCES Homestay(MaHomestay),
  CONSTRAINT FK_Thue_NguoiLap FOREIGN KEY (NguoiLap) REFERENCES NguoiDung(MaND)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 36. Chi tiết thuế theo hạng mục
CREATE TABLE ChiTietThueDoanhThu (
  MaKyThue      INT           NOT NULL,
  MaHangMuc     VARCHAR(5)    NOT NULL,
  DoanhThu      DECIMAL(15,0) NOT NULL DEFAULT 0,
  ThueSuatGTGT  DECIMAL(5,2)  NOT NULL DEFAULT 0,
  ThueGTGT      DECIMAL(15,0) NOT NULL DEFAULT 0,
  ThueSuatTNCN  DECIMAL(5,2)  NOT NULL DEFAULT 0,
  ThueTNCN      DECIMAL(15,0) NOT NULL DEFAULT 0,
  TongThue      DECIMAL(15,0) NOT NULL DEFAULT 0,
  CONSTRAINT PK_ChiTietThue PRIMARY KEY (MaKyThue, MaHangMuc),
  CONSTRAINT FK_CTThue_Ky FOREIGN KEY (MaKyThue) REFERENCES ThueDoanhThu(MaKyThue) ON DELETE CASCADE,
  CONSTRAINT FK_CTThue_HangMuc FOREIGN KEY (MaHangMuc) REFERENCES HangMucDoanhThu(MaHangMuc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- NHÓM 5 – ĐÁNH GIÁ (Trọng) – 4 bảng
-- =====================================================================

-- 37. Tiêu chí đánh giá (Vệ sinh, Thái độ phục vụ…)
CREATE TABLE TieuChiDanhGia (
  MaTieuChi   VARCHAR(5)   NOT NULL,
  TenTieuChi  VARCHAR(100) NOT NULL,
  ThuTu       INT          NOT NULL DEFAULT 0,
  CONSTRAINT PK_TieuChiDanhGia PRIMARY KEY (MaTieuChi)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 38. Mức độ hài lòng
CREATE TABLE MucDoHaiLong (
  MaMucDo    VARCHAR(20) NOT NULL,
  TenMucDo   VARCHAR(50) NOT NULL,
  DiemQuyDoi INT         NOT NULL,
  CONSTRAINT PK_MucDoHaiLong PRIMARY KEY (MaMucDo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 39. Đánh giá (BM05) – mỗi đơn đặt phòng tối đa 1 đánh giá
CREATE TABLE DanhGia (
  MaDG         VARCHAR(10)   NOT NULL,
  MaDP         VARCHAR(10)   NOT NULL,
  MaKH         VARCHAR(10)   NOT NULL,
  MaHomestay   VARCHAR(10)   NOT NULL,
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

-- 40. Chi tiết đánh giá theo tiêu chí
CREATE TABLE ChiTietDanhGia (
  MaDG       VARCHAR(10) NOT NULL,
  MaTieuChi  VARCHAR(5)  NOT NULL,
  MaMucDo    VARCHAR(20) NOT NULL,
  CONSTRAINT PK_ChiTietDanhGia PRIMARY KEY (MaDG, MaTieuChi),
  CONSTRAINT FK_CTDG_DanhGia FOREIGN KEY (MaDG) REFERENCES DanhGia(MaDG) ON DELETE CASCADE,
  CONSTRAINT FK_CTDG_TieuChi FOREIGN KEY (MaTieuChi) REFERENCES TieuChiDanhGia(MaTieuChi),
  CONSTRAINT FK_CTDG_MucDo FOREIGN KEY (MaMucDo) REFERENCES MucDoHaiLong(MaMucDo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

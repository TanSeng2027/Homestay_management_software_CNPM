-- Bảng của phần Tài (homestay, phòng, đặt phòng, khách hàng) – ĐỀ XUẤT để Sang ghép vào server/database/schema.sql.
-- Sinh từ các model trong server/src/models nên khớp đúng tên bảng/cột mà code đang dùng.
-- Tiền lưu INT (đồng). Ngày nhận/trả là DATE; các mốc thời gian là DATETIME.
SET NAMES utf8mb4;

CREATE TABLE `TrangThaiPhong` (
  `MaTT` VARCHAR(20),
  `TenTT` VARCHAR(50) NOT NULL,
  PRIMARY KEY (`MaTT`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `TrangThaiDP` (
  `MaTT` VARCHAR(20),
  `TenTT` VARCHAR(50) NOT NULL,
  PRIMARY KEY (`MaTT`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `LyDoHuy` (
  `MaLyDo` INTEGER auto_increment,
  `TenLyDo` VARCHAR(200) NOT NULL,
  PRIMARY KEY (`MaLyDo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Homestay` (
  `MaHomestay` INTEGER auto_increment,
  `TenHomestay` VARCHAR(150) NOT NULL,
  `DiaChi` VARCHAR(255) NOT NULL,
  `KhuVuc` VARCHAR(100),
  `MoTa` TEXT,
  `GioNhanPhong` VARCHAR(5) NOT NULL DEFAULT '14:00',
  `GioTraPhong` VARCHAR(5) NOT NULL DEFAULT '12:00',
  `Hotline` VARCHAR(20),
  `TienNghi` JSON NOT NULL,
  `HinhAnh` JSON NOT NULL,
  `MaChuSoHuu` INTEGER,
  `TrangThaiDuyet` VARCHAR(20) NOT NULL DEFAULT 'NHAP',
  `LyDoTuChoi` VARCHAR(500),
  `NgayGuiDuyet` DATETIME,
  `NgayTao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `NgayCapNhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`MaHomestay`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `LoaiPhong` (
  `MaLoaiPhong` INTEGER auto_increment,
  `MaHomestay` INTEGER NOT NULL,
  `TenLoaiPhong` VARCHAR(100) NOT NULL,
  `SucChua` INTEGER NOT NULL,
  `GiaCoBan` INTEGER NOT NULL,
  `DienTich` DECIMAL(6,1),
  `LoaiGiuong` VARCHAR(100),
  `TienNghi` JSON NOT NULL,
  `HinhAnh` VARCHAR(255),
  `MoTa` TEXT,
  PRIMARY KEY (`MaLoaiPhong`),
  FOREIGN KEY (`MaHomestay`) REFERENCES `Homestay` (`MaHomestay`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Phong` (
  `MaPhong` INTEGER auto_increment,
  `SoPhong` VARCHAR(10) NOT NULL,
  `MaHomestay` INTEGER NOT NULL,
  `MaLoaiPhong` INTEGER NOT NULL,
  `Tang` INTEGER NOT NULL DEFAULT 1,
  `SucChua` INTEGER NOT NULL,
  `GiaPhong` INTEGER NOT NULL,
  `MoTa` VARCHAR(500),
  `MaTT` VARCHAR(20) NOT NULL DEFAULT 'SAN_SANG',
  PRIMARY KEY (`MaPhong`),
  FOREIGN KEY (`MaHomestay`) REFERENCES `Homestay` (`MaHomestay`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`MaLoaiPhong`) REFERENCES `LoaiPhong` (`MaLoaiPhong`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`MaTT`) REFERENCES `TrangThaiPhong` (`MaTT`) ON DELETE NO ACTION ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `Phong` ADD UNIQUE INDEX `phong__ma_homestay__so_phong` (`MaHomestay`, `SoPhong`);

CREATE TABLE `KhachHang` (
  `MaKH` VARCHAR(10),
  `MaND` INTEGER UNIQUE,
  `HoTen` VARCHAR(100) NOT NULL,
  `SoDienThoai` VARCHAR(15) NOT NULL,
  `Email` VARCHAR(150),
  `CCCD` VARCHAR(20),
  `QuocTich` VARCHAR(50) DEFAULT 'Việt Nam',
  `GhiChu` VARCHAR(500),
  `NgayTao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `NgayCapNhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`MaKH`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `DatPhong` (
  `MaDP` VARCHAR(10),
  `MaKH` VARCHAR(10) NOT NULL,
  `MaPhong` INTEGER NOT NULL,
  `NgayNhan` DATE NOT NULL,
  `NgayTra` DATE NOT NULL,
  `SoDem` INTEGER NOT NULL,
  `SoNguoiLon` INTEGER NOT NULL DEFAULT 1,
  `SoTreEm` INTEGER NOT NULL DEFAULT 0,
  `DonGia` INTEGER NOT NULL,
  `TongTienPhong` INTEGER NOT NULL,
  `TienCoc` INTEGER NOT NULL,
  `MaTT` VARCHAR(20) NOT NULL DEFAULT 'CHO_XAC_NHAN',
  `NguonDat` VARCHAR(20) NOT NULL DEFAULT 'WEBSITE',
  `GhiChu` VARCHAR(500),
  `GhiChuNoiBo` TEXT,
  `NguoiTao` INTEGER,
  `NguoiXacNhan` INTEGER,
  `NgayXacNhan` DATETIME,
  `LyDoTuChoi` VARCHAR(500),
  `MaLyDoHuy` INTEGER,
  `GhiChuHuy` VARCHAR(500),
  `NgayHuy` DATETIME,
  `TienHoanDuKien` INTEGER NOT NULL DEFAULT 0,
  `NgayTao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `NgayCapNhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`MaDP`),
  FOREIGN KEY (`MaKH`) REFERENCES `KhachHang` (`MaKH`) ON DELETE NO ACTION ON UPDATE CASCADE,
  FOREIGN KEY (`MaPhong`) REFERENCES `Phong` (`MaPhong`) ON DELETE NO ACTION ON UPDATE CASCADE,
  FOREIGN KEY (`MaTT`) REFERENCES `TrangThaiDP` (`MaTT`) ON DELETE NO ACTION ON UPDATE CASCADE,
  FOREIGN KEY (`MaLyDoHuy`) REFERENCES `LyDoHuy` (`MaLyDo`) ON DELETE NO ACTION ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `DatPhong` ADD INDEX `dat_phong__ma_phong__ngay_nhan__ngay_tra` (`MaPhong`, `NgayNhan`, `NgayTra`);

ALTER TABLE `DatPhong` ADD INDEX `dat_phong__ma_t_t` (`MaTT`);

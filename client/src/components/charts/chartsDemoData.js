// Người phụ trách: Nguyễn Đức Trọng
// Chứa dữ liệu mẫu dùng để kiểm tra các component biểu đồ.

export const doanhThuNgay = [
  { nhan: '02/10', giaTri: 1800000 },
  { nhan: '03/10', giaTri: 2400000 },
  { nhan: '04/10', giaTri: 3100000 },
  { nhan: '05/10', giaTri: 2650000 },
  { nhan: '06/10', giaTri: 2200000 },
  { nhan: '07/10', giaTri: 2900000 },
  { nhan: '08/10', giaTri: 3200000 },
];

export const doanhThuHangMuc = [
  { nhan: 'Tiền phòng', giaTri: 48200000 },
  { nhan: 'Ăn uống', giaTri: 9600000 },
  { nhan: 'Thuê xe', giaTri: 3150000 },
  { nhan: 'Giặt ủi', giaTri: 850000 },
];

export const congSuatLoaiPhong = [
  { nhan: 'Phòng đơn', giaTri: 62 },
  { nhan: 'Phòng đôi', giaTri: 81 },
  { nhan: 'Phòng đôi view đồi', giaTri: 74 },
  { nhan: 'Bungalow vườn', giaTri: 55 },
  { nhan: 'Phòng gia đình', giaTri: 47 },
];

export const duLieuNhietThang10 = Array.from(
  { length: 31 },
  (_, index) => {
    const day = String(index + 1).padStart(2, '0');

    // Giá trị cố định trong khoảng 30–100.
    const giaTri = 30 + ((index * 17 + 23) % 71);

    return {
      ngay: `2026-10-${day}`,
      giaTri,
    };
  }
);

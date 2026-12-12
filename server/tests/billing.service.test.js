// Kiểm thử billingService.computeBill: có/không dịch vụ, đền bù đã/chưa duyệt, giảm giá, cọc lớn hơn tổng.
jest.mock('../src/utils/AppError', () => class AppError extends Error {}, { virtual: true });
jest.mock('../src/services/param.service', () => ({ get: jest.fn() }), { virtual: true });
jest.mock('../src/services/payment.service', () => ({ getPaidDeposit: jest.fn() }));
jest.mock('../src/models', () => ({}));

const { computeBill, discountNeedsApproval, groupServices } = require('../src/services/billing.service');

// Ví dụ trong thiết kế MH17C: P101 2 đêm × 600.000 đ, cọc 500.000 đ
const ROOM = { soDem: 2, donGia: 600000, tienCoc: 500000 };
const SERVICES = [
  { maDV: 1, ten: 'Thuê xe máy', donVi: 'ngày', donGia: 150000, soLuong: 1, maHangMuc: 'THUE_XE' },
  { maDV: 1, ten: 'Thuê xe máy', donVi: 'ngày', donGia: 150000, soLuong: 1, maHangMuc: 'THUE_XE' },
  { maDV: 2, ten: 'Giặt ủi', donVi: 'lần', donGia: 50000, soLuong: 1, maHangMuc: 'GIAT_UI' },
  { maDV: 3, ten: 'Nước suối minibar', donVi: 'chai', donGia: 15000, soLuong: 2, maHangMuc: 'AN_UONG' },
];
const DAMAGE = (trangThai) => ({ maLS: 7, moTa: 'Vỡ ly thủy tinh', soTien: 100000, trangThai });

describe('computeBill', () => {
  test('không có dịch vụ: chỉ tiền phòng trừ cọc', () => {
    const bill = computeBill(ROOM);
    expect(bill).toMatchObject({ tienPhong: 1200000, tienDichVu: 0, tienDenBu: 0, tamTinh: 1200000, truCoc: 500000, thucThu: 700000, canThu: 700000, hoanLaiKhach: 0 });
    expect(bill.lines).toHaveLength(1);
  });

  test('có dịch vụ: gom cùng dịch vụ cùng giá thành một dòng', () => {
    const bill = computeBill({ ...ROOM, dichVus: SERVICES });
    expect(bill.tienDichVu).toBe(380000);
    expect(bill.lines.filter((l) => l.loai === 'DICH_VU')).toEqual([
      expect.objectContaining({ ten: 'Thuê xe máy', soLuong: 2, thanhTien: 300000 }),
      expect.objectContaining({ ten: 'Giặt ủi', soLuong: 1, thanhTien: 50000 }),
      expect.objectContaining({ ten: 'Nước suối minibar', soLuong: 2, thanhTien: 30000 }),
    ]);
  });

  test('đền bù đã duyệt được cộng: đúng ví dụ MH17C (tổng thực thu 1.180.000 đ)', () => {
    const bill = computeBill({ ...ROOM, dichVus: SERVICES, denBus: [DAMAGE('DA_DUYET')] });
    expect(bill).toMatchObject({ tienDenBu: 100000, tamTinh: 1680000, thucThu: 1180000, coKhoanChoDuyet: false });
  });

  test('đền bù chờ duyệt: hiện dòng nhưng chưa tính vào tổng', () => {
    const bill = computeBill({ ...ROOM, dichVus: SERVICES, denBus: [DAMAGE('CHO_DUYET')] });
    expect(bill).toMatchObject({ tienDenBu: 0, tienDenBuChoDuyet: 100000, tamTinh: 1580000, thucThu: 1080000, coKhoanChoDuyet: true });
    expect(bill.lines.find((l) => l.loai === 'DEN_BU')).toMatchObject({ trangThai: 'CHO_DUYET', duocTinh: false });
  });

  test('đền bù bị từ chối: không tính, không còn khoản chờ', () => {
    const bill = computeBill({ ...ROOM, denBus: [DAMAGE('TU_CHOI')] });
    expect(bill).toMatchObject({ tienDenBu: 0, tienDenBuChoDuyet: 0, thucThu: 700000, coKhoanChoDuyet: false });
  });

  test('giảm giá được tính', () => {
    const bill = computeBill({ ...ROOM, dichVus: SERVICES, giamGia: 80000 });
    expect(bill).toMatchObject({ tamTinh: 1580000, giamGia: 80000, thucThu: 1000000 });
  });

  test('giảm giá đang chờ duyệt: chưa trừ vào tổng', () => {
    const bill = computeBill({ ...ROOM, giamGia: 300000, giamGiaDuocTinh: false });
    expect(bill).toMatchObject({ giamGia: 0, giamGiaChoDuyet: 300000, thucThu: 700000, coKhoanChoDuyet: true });
  });

  test('giảm giá không vượt quá tạm tính', () => {
    expect(computeBill({ ...ROOM, tienCoc: 0, giamGia: 5000000 })).toMatchObject({ giamGia: 1200000, thucThu: 0 });
  });

  test('cọc lớn hơn tổng: phải hoàn lại khách', () => {
    const bill = computeBill({ soDem: 1, donGia: 600000, tienCoc: 750000 });
    expect(bill).toMatchObject({ thucThu: -150000, canThu: 0, hoanLaiKhach: 150000 });
  });

  test('khách trả sớm: tính theo số đêm thực tế', () => {
    expect(computeBill({ ...ROOM, soDem: 1 })).toMatchObject({ tienPhong: 600000, thucThu: 100000 });
  });
});

describe('discountNeedsApproval – ngưỡng 10%', () => {
  test('đúng 10% không cần duyệt, vượt 1 đồng thì cần', () => {
    expect(discountNeedsApproval(168000, 1680000, 10)).toBe(false);
    expect(discountNeedsApproval(168001, 1680000, 10)).toBe(true);
  });

  test('không giảm thì không cần duyệt', () => {
    expect(discountNeedsApproval(0, 1680000)).toBe(false);
  });
});

test('groupServices tách dòng khi đơn giá khác nhau (đổi giá giữa kỳ lưu trú)', () => {
  const rows = groupServices([
    { maDV: 1, ten: 'Cà phê', donGia: 30000, soLuong: 1 },
    { maDV: 1, ten: 'Cà phê', donGia: 35000, soLuong: 2 },
  ]);
  expect(rows.map((r) => r.thanhTien)).toEqual([30000, 70000]);
});

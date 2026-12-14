import { describe, expect, test } from 'vitest';
import { donHoanTatGanDay, taoThongBaoKhach } from './customerNotifications';

const now = new Date(2026, 11, 14, 10, 0);
const homestay = { phong: { homestay: { TenHomestay: 'Sương Sớm Villa', GioNhanPhong: '14:00' } } };

describe('taoThongBaoKhach', () => {
  test('tài khoản mới chưa có đơn thì không có thông báo', () => {
    expect(taoThongBaoKhach({ now })).toEqual([]);
  });

  test('đơn chờ xác nhận chưa đặt cọc: 1 thông báo đặt phòng + 1 nhắc cọc', () => {
    const ds = taoThongBaoKhach({
      now,
      sapToi: [{ ...homestay, MaDP: 'DP000014', MaTT: 'CHO_XAC_NHAN', NgayNhan: '2026-12-20', NgayTao: '2026-12-14T02:00:00Z', TienCoc: 3500000, tienCocDaThu: 0 }],
    });
    expect(ds.map((t) => t.id)).toEqual(['DP000014-CHO_XAC_NHAN', 'DP000014-CHO_COC']);
    expect(ds[1].link).toBe('/thanh-toan/DP000014');
  });

  test('đơn đã xác nhận nhận phòng ngày mai có nhắc lịch', () => {
    const ds = taoThongBaoKhach({
      now,
      sapToi: [{ ...homestay, MaDP: 'DP000004', MaTT: 'DA_XAC_NHAN', NgayNhan: '2026-12-15', NgayTao: '2026-12-01T02:00:00Z', TienCoc: 600000, tienCocDaThu: 600000 }],
    });
    expect(ds.map((t) => t.id)).toEqual(['DP000004-DA_XAC_NHAN', 'DP000004-NHAC_LICH', 'DP000004-DA_COC']);
    expect(ds[1].tieuDe).toContain('ngày mai lúc 14:00');
  });

  test('chỉ mời đánh giá đơn còn được đánh giá; đơn hủy có khoản hoàn', () => {
    const ds = taoThongBaoKhach({
      now,
      hoanTat: [{ MaDP: 'DP000001', NgayTra: '2026-12-10' }, { MaDP: 'DP000002', NgayTra: '2026-11-12' }],
      duocDanhGia: new Set(['DP000001']),
      daHuy: [{ MaDP: 'DP000009', TienHoanDuKien: 750000, NgayHuy: '2026-12-13T02:00:00Z' }],
    });
    expect(ds.map((t) => t.id)).toEqual(['DP000001-MOI_DANH_GIA', 'DP000009-DA_HUY']);
    expect(ds[1].moTa).toContain('750.000');
  });

  test('chỉ hỏi quyền đánh giá với đơn trả phòng trong 14 ngày', () => {
    const ds = donHoanTatGanDay([{ MaDP: 'A', NgayTra: '2026-12-10' }, { MaDP: 'B', NgayTra: '2026-11-12' }], now);
    expect(ds.map((d) => d.MaDP)).toEqual(['A']);
  });
});

// Người phụ trách: Nguyễn Đức Trọng
// Các hàm hỗ trợ phân loại, lọc, sắp xếp và nhóm thông báo.

import {
  CalendarDays,
  CreditCard,
  Settings,
  Star,
} from 'lucide-react';

const THONG_TIN_LOAI = {
  DAT_PHONG: {
    Icon: CalendarDays,
    iconClass: 'noti-item__icon--booking',
  },
  THANH_TOAN: {
    Icon: CreditCard,
    iconClass: 'noti-item__icon--payment',
  },
  HE_THONG: {
    Icon: Settings,
    iconClass: 'noti-item__icon--system',
  },
  DANH_GIA: {
    Icon: Star,
    iconClass: 'noti-item__icon--review',
  },
};

export function layThongTinLoaiThongBao(loai) {
  return THONG_TIN_LOAI[loai] || THONG_TIN_LOAI.HE_THONG;
}

export function sapXepThongBaoMoiNhat(danhSach) {
  return [...danhSach].sort(
    (a, b) =>
      new Date(b.thoiGian).getTime() - new Date(a.thoiGian).getTime()
  );
}

export function locThongBaoTheoTab(danhSach, tabHienTai) {
  switch (tabHienTai) {
    case 'chuaDoc':
      return danhSach.filter((thongBao) => !thongBao.daDoc);

    case 'DAT_PHONG':
      return danhSach.filter(
        (thongBao) => thongBao.loai === 'DAT_PHONG'
      );

    case 'THANH_TOAN':
      return danhSach.filter(
        (thongBao) => thongBao.loai === 'THANH_TOAN'
      );

    default:
      return danhSach;
  }
}

export function taoDanhSachTabThongBao(danhSach) {
  return [
    {
      value: 'tatCa',
      label: 'Tất cả',
      count: danhSach.length,
    },
    {
      value: 'chuaDoc',
      label: 'Chưa đọc',
      count: danhSach.filter((thongBao) => !thongBao.daDoc).length,
    },
    {
      value: 'DAT_PHONG',
      label: 'Đặt phòng',
      count: danhSach.filter(
        (thongBao) => thongBao.loai === 'DAT_PHONG'
      ).length,
    },
    {
      value: 'THANH_TOAN',
      label: 'Thanh toán',
      count: danhSach.filter(
        (thongBao) => thongBao.loai === 'THANH_TOAN'
      ).length,
    },
  ];
}

function layNhomTheoNgay(thoiGian, thoiDiemHienTai) {
  const ngayThongBao = new Date(thoiGian);

  if (Number.isNaN(ngayThongBao.getTime())) {
    return 'Trước đó';
  }

  const dauNgayHienTai = new Date(
    thoiDiemHienTai.getFullYear(),
    thoiDiemHienTai.getMonth(),
    thoiDiemHienTai.getDate()
  );

  const dauNgayThongBao = new Date(
    ngayThongBao.getFullYear(),
    ngayThongBao.getMonth(),
    ngayThongBao.getDate()
  );

  const soNgay = Math.floor(
    (dauNgayHienTai.getTime() - dauNgayThongBao.getTime()) /
      (24 * 60 * 60 * 1000)
  );

  if (soNgay <= 0) {
    return 'Hôm nay';
  }

  if (soNgay === 1) {
    return 'Hôm qua';
  }

  return 'Trước đó';
}

export function taoNhomThongBao(danhSach, thoiDiemHienTai = new Date()) {
  const cacNhom = {
    'Hôm nay': [],
    'Hôm qua': [],
    'Trước đó': [],
  };

  const danhSachDaSapXep = sapXepThongBaoMoiNhat(danhSach);

  danhSachDaSapXep.forEach((thongBao) => {
    const tenNhom = layNhomTheoNgay(
      thongBao.thoiGian,
      thoiDiemHienTai
    );

    cacNhom[tenNhom].push(thongBao);
  });

  return Object.entries(cacNhom)
    .filter(([, items]) => items.length > 0)
    .map(([tieuDe, items]) => ({
      tieuDe,
      items,
    }));
}

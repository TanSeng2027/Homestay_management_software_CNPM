// Người phụ trách: Nguyễn Đức Trọng
// Hook quản lý dữ liệu, trạng thái đã đọc và đồng bộ thông báo.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { THONG_BAO_NHAN_VIEN } from './notificationData';
import { donHoanTatGanDay, taoThongBaoKhach } from './customerNotifications';
import useAuth from '../../hooks/useAuth';
import bookingApi from '../../services/bookingApi';
import reviewApi from '../../services/reviewApi';
import { ROLE } from '../../constants/permissions';

const TEN_SU_KIEN = 'gocnho:noti-changed';
const KHOA_LUU_TRU = 'gocnho:notifications:read';

const taoKhoaLuuTru = (kieu) => `${KHOA_LUU_TRU}:${kieu}`;

/** Lấy đơn của khách đang đăng nhập rồi suy ra thông báo (xem customerNotifications.js). */
async function taiThongBaoKhach() {
  const lay = (tab) => bookingApi.mine(tab).then((r) => r.data?.data || []).catch(() => []);
  const [sapToi, hoanTat, daHuy] = await Promise.all([lay('SAP_TOI'), lay('HOAN_TAT'), lay('DA_HUY')]);
  const now = new Date();
  const ganDay = donHoanTatGanDay(hoanTat, now);
  const ketQua = await Promise.all(
    ganDay.map((don) =>
      reviewApi
        .eligibility(don.MaDP)
        .then((r) => (r.duocDanhGia ? don.MaDP : null))
        .catch(() => null),
    ),
  );
  return taoThongBaoKhach({ sapToi, hoanTat: ganDay, daHuy, duocDanhGia: new Set(ketQua.filter(Boolean)), now });
}

const docDanhSachDaDoc = (kieu) => {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const giaTri = window.localStorage.getItem(taoKhoaLuuTru(kieu));
    const duLieu = giaTri ? JSON.parse(giaTri) : [];

    if (!Array.isArray(duLieu)) {
      return [];
    }

    return duLieu.filter((id) => typeof id === 'string');
  } catch {
    return [];
  }
};

const docDanhSachTuGiaTri = (giaTri) => {
  if (!giaTri) {
    return [];
  }

  try {
    const duLieu = JSON.parse(giaTri);

    if (!Array.isArray(duLieu)) {
      return [];
    }

    return duLieu.filter((id) => typeof id === 'string');
  } catch {
    return [];
  }
};

const luuDanhSachDaDoc = (kieu, danhSachId) => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(
      taoKhoaLuuTru(kieu),
      JSON.stringify(danhSachId)
    );
  } catch {
    // Không làm gián đoạn giao diện nếu trình duyệt không cho phép lưu trữ.
  }
};

const phatSuKienThayDoi = (kieu, danhSachId) => {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(
    new CustomEvent(TEN_SU_KIEN, {
      detail: {
        kieu,
        daDocIds: danhSachId,
      },
    })
  );
};

const capNhatDanhSachDaDoc = (kieu, danhSachId) => {
  luuDanhSachDaDoc(kieu, danhSachId);
  phatSuKienThayDoi(kieu, danhSachId);
};

export function useNotifications(kieuVaiTro = 'khach') {
  const { can, user } = useAuth();
  const { pathname } = useLocation();
  // Khóa lưu "đã đọc" gắn với tài khoản đang đăng nhập
  const kieu = `${kieuVaiTro}:${user?.maND || 'khach-vang-lai'}`;

  // Khách: thông báo suy ra từ đơn của chính tài khoản, tải lại mỗi khi đổi trang
  const [thongBaoKhach, setThongBaoKhach] = useState([]);
  useEffect(() => {
    // Chỉ tài khoản khách mới có "đơn của tôi"; nhân viên gọi API này sẽ bị 403
    if (kieuVaiTro !== 'khach' || !user || user.maVT !== ROLE.KHACH_HANG) {
      setThongBaoKhach([]);
      return undefined;
    }
    let conDung = true;
    taiThongBaoKhach().then((ds) => {
      if (conDung) setThongBaoKhach(ds);
    });
    return () => {
      conDung = false;
    };
  }, [kieuVaiTro, user, pathname]);

  // Thông báo nhân viên (dữ liệu mẫu) chỉ hiện cho người có quyền với chức năng liên quan
  const nguonThongBao = useMemo(
    () =>
      kieuVaiTro === 'nhanVien'
        ? THONG_BAO_NHAN_VIEN.filter((tb) => !tb.quyen || can(tb.quyen[0], tb.quyen[1]))
        : thongBaoKhach,
    [kieuVaiTro, can, thongBaoKhach]
  );

  const [daDocIds, setDaDocIds] = useState(() =>
    docDanhSachDaDoc(kieu)
  );

  useEffect(() => {
    setDaDocIds(docDanhSachDaDoc(kieu));

    const dongBoSuKienNoiBo = (event) => {
      if (event.detail?.kieu !== kieu) {
        return;
      }

      if (Array.isArray(event.detail.daDocIds)) {
        setDaDocIds(event.detail.daDocIds);
      }
    };

    const dongBoSuKienTrinhDuyet = (event) => {
      if (event.key !== taoKhoaLuuTru(kieu)) {
        return;
      }

      setDaDocIds(docDanhSachTuGiaTri(event.newValue));
    };

    window.addEventListener(TEN_SU_KIEN, dongBoSuKienNoiBo);
    window.addEventListener('storage', dongBoSuKienTrinhDuyet);

    return () => {
      window.removeEventListener(TEN_SU_KIEN, dongBoSuKienNoiBo);
      window.removeEventListener('storage', dongBoSuKienTrinhDuyet);
    };
  }, [kieu]);

  const tapDaDoc = useMemo(
    () => new Set(daDocIds),
    [daDocIds]
  );

  const items = useMemo(
    () =>
      nguonThongBao.map((thongBao) => ({
        ...thongBao,
        daDoc: thongBao.daDoc || tapDaDoc.has(thongBao.id),
      })),
    [nguonThongBao, tapDaDoc]
  );

  const unreadCount = useMemo(
    () => items.filter((thongBao) => !thongBao.daDoc).length,
    [items]
  );

  const markRead = useCallback(
    (id) => {
      const thongBao = nguonThongBao.find((item) => item.id === id);

      if (!thongBao || thongBao.daDoc || daDocIds.includes(id)) {
        return;
      }

      const danhSachMoi = [...daDocIds, id];

      setDaDocIds(danhSachMoi);
      capNhatDanhSachDaDoc(kieu, danhSachMoi);
    },
    [nguonThongBao, daDocIds, kieu]
  );

  const markAllRead = useCallback(() => {
    const tapHienTai = new Set(daDocIds);

    const idCanDanhDau = nguonThongBao
      .filter((thongBao) => !thongBao.daDoc)
      .filter((thongBao) => !tapHienTai.has(thongBao.id))
      .map((thongBao) => thongBao.id);

    if (idCanDanhDau.length === 0) {
      return;
    }

    const danhSachMoi = [...daDocIds, ...idCanDanhDau];

    setDaDocIds(danhSachMoi);
    capNhatDanhSachDaDoc(kieu, danhSachMoi);
  }, [nguonThongBao, daDocIds, kieu]);

  return {
    items,
    unreadCount,
    markRead,
    markAllRead,
  };
}

// Người phụ trách: Nguyễn Đức Trọng
// Hook quản lý dữ liệu, trạng thái đã đọc và đồng bộ thông báo.

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  THONG_BAO_KHACH,
  THONG_BAO_NHAN_VIEN,
} from './notificationData';
import useAuth from '../../hooks/useAuth';

const TEN_SU_KIEN = 'gocnho:noti-changed';
const KHOA_LUU_TRU = 'gocnho:notifications:read';

const taoKhoaLuuTru = (kieu) => `${KHOA_LUU_TRU}:${kieu}`;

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

export function useNotifications(kieu = 'khach') {
  const { can } = useAuth();
  // Thông báo nhân viên chỉ hiện cho người có quyền với chức năng liên quan (lễ tân không thấy "phòng cần dọn"…)
  const nguonThongBao = useMemo(
    () =>
      kieu === 'nhanVien'
        ? THONG_BAO_NHAN_VIEN.filter((tb) => !tb.quyen || can(tb.quyen[0], tb.quyen[1]))
        : THONG_BAO_KHACH,
    [kieu, can]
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

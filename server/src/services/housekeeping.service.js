// UC18 – Dọn phòng và kiểm tra phòng khi trả.
// Lễ tân gửi yêu cầu kiểm tra → Nhân viên nhận việc → ghi kết quả (Đạt / Có hư hỏng).
// Phí đền bù gửi chủ homestay duyệt qua approvalService (Nam); khi được duyệt mới tính vào hóa đơn.
const { Op } = require('sequelize');
const db = require('../config/db');
const models = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const approvalService = require('./approval.service');
const roomService = require('./room.service');
const stayService = require('./stay.service');
const { today, addDays, atTime } = require('../utils/date');
const {
  ROOM_STATUS,
  BOOKING_STATUS,
  STAY_STATUS,
  HOUSEKEEPING_TASK,
  TASK_STATUS,
  INSPECTION_RESULT,
  APPROVAL_STATE,
} = require('../constants/status');

const { LichSuDonPhong, HoSoLuuTru, Phong, LoaiPhong, DatPhong, KhachHang, Homestay } = models;

const DEFAULT_CHECKLIST = {
  KIEM_TRA_TRA_PHONG: ['Ga gối', 'Thiết bị điện', 'Minibar', 'Đồ dùng'],
  DON_PHONG: ['Thay ga gối', 'Vệ sinh phòng tắm', 'Lau sàn', 'Bổ sung khăn và đồ dùng', 'Kiểm tra minibar', 'Kiểm tra thiết bị điện'],
};

// ---------- Yêu cầu kiểm tra phòng khi trả (gọi từ MH17B) ----------

async function requestInspection(maHoSo, user) {
  const task = await db.transaction(async (t) => {
    const stay = await stayService.findStay(maHoSo, t, true);
    if (stay.TrangThai === STAY_STATUS.DA_TRA_PHONG) {
      throw new AppError('STAY_NOT_ACTIVE', 'Hồ sơ đã trả phòng', 409);
    }
    const pending = await LichSuDonPhong.findOne({
      where: {
        MaHoSo: maHoSo,
        LoaiCongViec: HOUSEKEEPING_TASK.KIEM_TRA_TRA_PHONG,
        TrangThai: { [Op.in]: [TASK_STATUS.CHO_NHAN, TASK_STATUS.DANG_LAM] },
      },
      transaction: t,
    });
    if (pending) return pending;

    const created = await LichSuDonPhong.create(
      {
        MaPhong: stay.MaPhong,
        MaHoSo: maHoSo,
        LoaiCongViec: HOUSEKEEPING_TASK.KIEM_TRA_TRA_PHONG,
        TrangThai: TASK_STATUS.CHO_NHAN,
        NguoiYeuCau: user.maND,
        ThoiGianYeuCau: new Date(),
        Checklist: DEFAULT_CHECKLIST.KIEM_TRA_TRA_PHONG.map((ten) => ({ ten, dat: null })),
      },
      { transaction: t },
    );
    await stay.update({ TrangThai: STAY_STATUS.DANG_KIEM_TRA }, { transaction: t });
    return created;
  });
  await auditLogService.log(user.maND, 'THEM', 'LichSuDonPhong', task.MaLS, null, task.toJSON());
  return task;
}

// ---------- Bảng việc của nhân viên (MH19) ----------

async function getTasks() {
  const day = today();
  const dayStart = atTime(day, '00:00');
  const dayEnd = atTime(addDays(day, 1), '00:00');
  const roomInclude = { model: Phong, as: 'phong', attributes: ['MaPhong', 'SoPhong', 'MaTT'], include: [{ model: LoaiPhong, as: 'loaiPhong', attributes: ['TenLoaiPhong'] }] };

  const [inspections, rooms, cleaning, doneToday, arrivalsToday] = await Promise.all([
    LichSuDonPhong.findAll({
      where: { LoaiCongViec: HOUSEKEEPING_TASK.KIEM_TRA_TRA_PHONG, TrangThai: { [Op.in]: [TASK_STATUS.CHO_NHAN, TASK_STATUS.DANG_LAM] } },
      include: [roomInclude, { model: HoSoLuuTru, as: 'hoSo', attributes: ['MaHoSo'], include: [{ model: KhachHang, as: 'khachHang', attributes: ['HoTen'] }] }],
      order: [['ThoiGianYeuCau', 'ASC']],
    }),
    Phong.findAll({
      include: [
        { model: LoaiPhong, as: 'loaiPhong', attributes: ['TenLoaiPhong'] },
        { model: Homestay, as: 'homestay', attributes: ['GioNhanPhong'] },
      ],
      order: [['SoPhong', 'ASC']],
    }),
    LichSuDonPhong.findAll({ where: { LoaiCongViec: HOUSEKEEPING_TASK.DON_PHONG, TrangThai: TASK_STATUS.DANG_LAM } }),
    LichSuDonPhong.findAll({
      where: { LoaiCongViec: HOUSEKEEPING_TASK.DON_PHONG, TrangThai: TASK_STATUS.HOAN_TAT, ThoiGianKetThuc: { [Op.gte]: dayStart, [Op.lt]: dayEnd } },
      include: [roomInclude],
      order: [['ThoiGianKetThuc', 'DESC']],
    }),
    DatPhong.findAll({ where: { MaTT: BOOKING_STATUS.DA_XAC_NHAN, NgayNhan: day }, attributes: ['MaPhong'] }),
  ]);

  // Phòng vừa trả hôm nay: giờ trả thực tế để biết thứ tự ưu tiên
  const lastCheckout = await HoSoLuuTru.findAll({
    where: { TrangThai: STAY_STATUS.DA_TRA_PHONG, GioTraThucTe: { [Op.gte]: dayStart, [Op.lt]: dayEnd } },
    attributes: ['MaPhong', 'GioTraThucTe'],
  });
  const arrivingRooms = new Set(arrivalsToday.map((a) => a.MaPhong));

  const roomCard = (room) => ({
    maPhong: room.MaPhong,
    soPhong: room.SoPhong,
    loaiPhong: room.loaiPhong?.TenLoaiPhong,
    trangThai: room.MaTT,
    gioKhachTra: lastCheckout.find((c) => c.MaPhong === room.MaPhong)?.GioTraThucTe || null,
    uuTien: arrivingRooms.has(room.MaPhong) ? `Khách mới nhận ${room.homestay?.GioNhanPhong || '14:00'}` : null,
  });

  const choDon = rooms
    .filter((r) => r.MaTT === ROOM_STATUS.CHO_DON)
    .map(roomCard)
    .sort((a, b) => Number(Boolean(b.uuTien)) - Number(Boolean(a.uuTien)));
  const dangDon = rooms
    .filter((r) => r.MaTT === ROOM_STATUS.DANG_DON)
    .map((r) => ({ ...roomCard(r), batDau: cleaning.find((c) => c.MaPhong === r.MaPhong)?.ThoiGianBatDau || null }));

  return {
    thongKe: {
      choDon: choDon.length,
      dangDon: dangDon.length,
      yeuCauKiemTra: inspections.length,
      baoTri: rooms.filter((r) => r.MaTT === ROOM_STATUS.BAO_TRI).length,
    },
    canKiemTra: inspections.map((i) => ({
      maLS: i.MaLS,
      maPhong: i.MaPhong,
      soPhong: i.phong?.SoPhong,
      loaiPhong: i.phong?.loaiPhong?.TenLoaiPhong,
      maHoSo: i.MaHoSo,
      khach: i.hoSo?.khachHang?.HoTen,
      trangThai: i.TrangThai,
      thoiGianYeuCau: i.ThoiGianYeuCau,
      batDau: i.ThoiGianBatDau,
    })),
    choDon,
    dangDon,
    hoanTatHomNay: doneToday.map((d) => ({
      maLS: d.MaLS,
      soPhong: d.phong?.SoPhong,
      loaiPhong: d.phong?.loaiPhong?.TenLoaiPhong,
      ketQua: d.KetQua,
      ketThuc: d.ThoiGianKetThuc,
    })),
    checklistMacDinh: DEFAULT_CHECKLIST,
  };
}

// ---------- Bắt đầu / hoàn tất việc ----------

async function findOpenTask(maPhong, trangThai, t) {
  return LichSuDonPhong.findOne({
    where: { MaPhong: maPhong, TrangThai: trangThai },
    order: [['ThoiGianYeuCau', 'ASC']],
    transaction: t,
    lock: t.LOCK.UPDATE,
  });
}

/** Ưu tiên yêu cầu kiểm tra trả phòng đang chờ; nếu không có thì bắt đầu dọn phòng Chờ dọn. */
async function start(maPhong, user) {
  const task = await db.transaction(async (t) => {
    const inspection = await findOpenTask(maPhong, TASK_STATUS.CHO_NHAN, t);
    if (inspection) {
      await inspection.update(
        { TrangThai: TASK_STATUS.DANG_LAM, NguoiThucHien: user.maND, ThoiGianBatDau: new Date() },
        { transaction: t },
      );
      return inspection;
    }
    const room = await Phong.findByPk(maPhong, { transaction: t, lock: t.LOCK.UPDATE });
    if (!room) throw new AppError('ROOM_NOT_FOUND', 'Không tìm thấy phòng', 404);
    if (room.MaTT !== ROOM_STATUS.CHO_DON) {
      throw new AppError('HOUSEKEEPING_NO_TASK', `Phòng ${room.SoPhong} không có việc cần làm`, 409);
    }
    await roomService.changeStatus(maPhong, ROOM_STATUS.DANG_DON, t);
    return LichSuDonPhong.create(
      {
        MaPhong: maPhong,
        LoaiCongViec: HOUSEKEEPING_TASK.DON_PHONG,
        TrangThai: TASK_STATUS.DANG_LAM,
        NguoiYeuCau: user.maND,
        ThoiGianYeuCau: new Date(),
        NguoiThucHien: user.maND,
        ThoiGianBatDau: new Date(),
        Checklist: DEFAULT_CHECKLIST.DON_PHONG.map((ten) => ({ ten, dat: null })),
      },
      { transaction: t },
    );
  });
  await auditLogService.log(user.maND, 'SUA', 'LichSuDonPhong', task.MaLS, null, { TrangThai: task.TrangThai });
  return task;
}

/**
 * Ghi kết quả.
 * - Kiểm tra trả phòng: minibar đã dùng ghi thành dịch vụ của hồ sơ; hồ sơ → Sẵn sàng thanh toán.
 * - Dọn phòng: Đạt → phòng Sẵn sàng; Có hư hỏng → phòng Bảo trì.
 * - Có phí đền bù > 0: tạo yêu cầu DEN_BU chờ chủ homestay duyệt.
 */
async function finish(maPhong, payload, user) {
  const { ketQua, checklist = [], moTaHuHong, phiDenBu = 0, minibar = [], hinhAnh = [] } = payload;
  if (ketQua === INSPECTION_RESULT.HU_HONG && !moTaHuHong?.trim()) {
    throw new AppError('DAMAGE_DESCRIPTION_REQUIRED', 'Mô tả hư hỏng là bắt buộc', 400);
  }
  // "Đạt" mà còn mục chưa làm (vd bỏ tích Thay ga gối) thì không cho phòng thành Sẵn sàng
  const chuaXong = (checklist || []).filter((x) => x && x.dat === false).map((x) => x.ten);
  if (ketQua !== INSPECTION_RESULT.HU_HONG && chuaXong.length) {
    throw new AppError('CHECKLIST_INCOMPLETE', `Còn mục chưa xong: ${chuaXong.join(', ')}. Làm xong hoặc chọn "Có hư hỏng"`, 400);
  }

  const task = await db.transaction(async (t) => {
    const current = await findOpenTask(maPhong, TASK_STATUS.DANG_LAM, t);
    if (!current) throw new AppError('HOUSEKEEPING_NO_TASK', 'Phòng chưa được bắt đầu dọn hoặc kiểm tra', 409);

    const patch = {
      TrangThai: TASK_STATUS.HOAN_TAT,
      ThoiGianKetThuc: new Date(),
      KetQua: ketQua,
      Checklist: checklist.length ? checklist : current.Checklist,
      MoTaHuHong: ketQua === INSPECTION_RESULT.HU_HONG ? moTaHuHong.trim() : null,
      HinhAnh: [...(current.HinhAnh || []), ...hinhAnh],
      PhiDenBu: ketQua === INSPECTION_RESULT.HU_HONG ? phiDenBu : 0,
    };

    if (patch.PhiDenBu > 0) {
      const request = await approvalService.create(
        {
          loai: 'DEN_BU',
          maThamChieu: String(current.MaLS),
          soTien: patch.PhiDenBu,
          lyDo: `Đền bù phòng ${maPhong}${current.MaHoSo ? ` – hồ sơ ${current.MaHoSo}` : ''}: ${patch.MoTaHuHong}`,
          nguoiDeXuat: user.maND,
        },
        t,
      );
      patch.TrangThaiDenBu = APPROVAL_STATE.CHO_DUYET;
      patch.MaYeuCauDuyet = request?.maYC ?? null;
    }

    if (current.LoaiCongViec === HOUSEKEEPING_TASK.KIEM_TRA_TRA_PHONG) {
      const stay = await stayService.findStay(current.MaHoSo, t, true);
      const usedItems = minibar.filter((item) => item.soLuong > 0).map((item) => ({ ...item, ghiChu: 'Minibar' }));
      if (usedItems.length) await stayService.addServiceLines(stay, usedItems, user, t);
      await stay.update({ TrangThai: STAY_STATUS.SAN_SANG_THANH_TOAN }, { transaction: t });
    } else {
      const next = ketQua === INSPECTION_RESULT.DAT ? ROOM_STATUS.SAN_SANG : ROOM_STATUS.BAO_TRI;
      await roomService.changeStatus(maPhong, next, t);
    }

    await current.update(patch, { transaction: t });
    return current;
  });

  await auditLogService.log(user.maND, 'SUA', 'LichSuDonPhong', task.MaLS, null, { KetQua: task.KetQua, PhiDenBu: task.PhiDenBu });
  return task;
}

// ---------- Kết quả phê duyệt đền bù (Nam gọi lại) ----------

async function setCompensationState(yeuCau, state, t) {
  const task = await LichSuDonPhong.findByPk(Number(yeuCau.maThamChieu), { transaction: t });
  if (!task) return;
  await task.update({ TrangThaiDenBu: state, GhiChuDuyet: yeuCau.yKien || yeuCau.ghiChu || null }, { transaction: t });
}

approvalService.onApproved('DEN_BU', (yeuCau, t) => setCompensationState(yeuCau, APPROVAL_STATE.DA_DUYET, t));
// onRejected là hàm đề xuất thêm cho Nam; có thì đăng ký để hóa đơn gạch khoản bị từ chối
if (typeof approvalService.onRejected === 'function') {
  approvalService.onRejected('DEN_BU', (yeuCau, t) => setCompensationState(yeuCau, APPROVAL_STATE.TU_CHOI, t));
}

module.exports = { DEFAULT_CHECKLIST, requestInspection, getTasks, start, finish };

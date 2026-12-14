// UC14 – Nhân viên, phân ca, chấm công.
const { Op } = require('sequelize');
const db = require('../config/db');
const models = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const paramService = require('./param.service');
const approvalService = require('./approval.service');
const codeGenerator = require('../utils/codeGenerator');
const { today, addDays, atTime, isDateString } = require('../utils/date');
const { ATTENDANCE_STATUS, APPROVAL_TYPE } = require('../constants/status');

const { NhanVien, CaTruc, PhanCa } = models;

const DEFAULT_MAX_SHIFTS = 2; // TS_NS01
const LATE_GRACE_MINUTES = 5; // trễ quá 5 phút tính Đi trễ
const EARLY_CHECKIN_MINUTES = 60; // chấm công vào sớm tối đa 60 phút trước ca

// ---------- Hàm thuần (có kiểm thử) ----------

/** Mốc bắt đầu/kết thúc thực của một ca; ca qua đêm kết thúc ngày hôm sau. */
function shiftWindow(ngay, gioBatDau, gioKetThuc) {
  const start = atTime(ngay, gioBatDau);
  const endDay = gioKetThuc <= gioBatDau ? addDays(ngay, 1) : ngay;
  return { start, end: atTime(endDay, gioKetThuc) };
}

/** Trạng thái chấm công vào: Đúng giờ hoặc Đi trễ (quá số phút cho phép). */
function attendanceStatus(gioVao, start, grace = LATE_GRACE_MINUTES) {
  return gioVao.getTime() > start.getTime() + grace * 60000 ? ATTENDANCE_STATUS.DI_TRE : ATTENDANCE_STATUS.DUNG_GIO;
}

/** Thứ Hai của tuần chứa ngày d ('YYYY-MM-DD'). */
function mondayOf(d) {
  const dow = new Date(`${d}T00:00:00Z`).getUTCDay(); // 0 = CN
  return addDays(d, dow === 0 ? -6 : 1 - dow);
}

function hoursWorked(gioVao, gioRa) {
  if (!gioVao || !gioRa) return 0;
  return Math.round(((new Date(gioRa) - new Date(gioVao)) / 3600000) * 10) / 10;
}

const ddmm = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

async function maxShiftsPerDay() {
  const v = Number(await paramService.get('TS_NS01'));
  return v > 0 ? v : DEFAULT_MAX_SHIFTS;
}

// ---------- Hồ sơ nhân viên ----------

async function listStaff({ q, chucVu, dangLamViec } = {}) {
  const where = {};
  if (chucVu) where.ChucVu = chucVu;
  if (dangLamViec !== undefined && dangLamViec !== '') where.DangLamViec = String(dangLamViec) === 'true';
  if (q) where[Op.or] = [{ HoTen: { [Op.like]: `%${q}%` } }, { MaNV: { [Op.like]: `%${q}%` } }, { SoDienThoai: { [Op.like]: `%${q}%` } }];
  return NhanVien.findAll({ where, order: [['MaNV', 'ASC']] });
}

const STAFF_FIELDS = { maND: 'MaND', hoTen: 'HoTen', chucVu: 'ChucVu', soDienThoai: 'SoDienThoai', email: 'Email', ngayVaoLam: 'NgayVaoLam', dangLamViec: 'DangLamViec' };
function staffRow(data) {
  const row = {};
  Object.entries(STAFF_FIELDS).forEach(([k, c]) => {
    if (data[k] !== undefined) row[c] = data[k];
  });
  return row;
}

async function createStaff(data, user) {
  const staff = await db.transaction(async (t) => {
    if (data.maND && (await NhanVien.count({ where: { MaND: data.maND }, transaction: t }))) {
      throw new AppError('STAFF_ACCOUNT_LINKED', 'Tài khoản này đã gắn với nhân viên khác', 409);
    }
    return NhanVien.create({ MaNV: await codeGenerator.generate(NhanVien, 'MaNV', 'NV', t), ...staffRow(data) }, { transaction: t });
  });
  await auditLogService.log(user.maND, 'THEM', 'NhanVien', staff.MaNV, null, staff.toJSON());
  return staff;
}

async function updateStaff(maNV, data, user) {
  const staff = await NhanVien.findByPk(maNV);
  if (!staff) throw new AppError('STAFF_NOT_FOUND', 'Không tìm thấy nhân viên', 404);
  // Tài khoản đăng nhập đã gắn thì không đổi (lịch sử chấm công, giao ca gắn theo tài khoản)
  if (data.maND !== undefined && staff.MaND && data.maND !== staff.MaND) {
    throw new AppError('STAFF_ACCOUNT_FIXED', 'Không đổi được tài khoản đăng nhập đã gắn với nhân viên', 409);
  }
  if (data.maND && data.maND !== staff.MaND && (await NhanVien.count({ where: { MaND: data.maND } }))) {
    throw new AppError('STAFF_ACCOUNT_LINKED', 'Tài khoản này đã gắn với nhân viên khác', 409);
  }
  const before = staff.toJSON();
  await staff.update(staffRow(data));
  await auditLogService.log(user.maND, 'SUA', 'NhanVien', maNV, before, staff.toJSON());
  return staff;
}

async function findStaffByUser(user, t = null) {
  const staff = await NhanVien.findOne({ where: { MaND: user.maND }, transaction: t });
  if (!staff) throw new AppError('STAFF_NOT_LINKED', 'Tài khoản chưa gắn với hồ sơ nhân viên', 404);
  return staff;
}

// ---------- Lịch ca ----------

async function listShifts() {
  return CaTruc.findAll({ order: [['GioBatDau', 'ASC']] });
}

/** Lịch một tuần (7 ngày từ Thứ Hai) cùng danh sách nhân viên đang làm. */
async function getSchedule({ tuNgay } = {}) {
  const from = mondayOf(tuNgay && isDateString(tuNgay) ? tuNgay : today());
  const to = addDays(from, 7);
  const [assignments, staff, shifts] = await Promise.all([
    PhanCa.findAll({
      where: { Ngay: { [Op.gte]: from, [Op.lt]: to } },
      include: [{ model: NhanVien, as: 'nhanVien', attributes: ['MaNV', 'HoTen', 'ChucVu'] }],
      order: [['Ngay', 'ASC']],
    }),
    NhanVien.findAll({ where: { DangLamViec: true }, order: [['ChucVu', 'ASC'], ['HoTen', 'ASC']] }),
    listShifts(),
  ]);
  return { tuNgay: from, denNgay: addDays(from, 6), ca: shifts, nhanVien: staff, phanCa: assignments, gioiHanCaNgay: await maxShiftsPerDay() };
}

async function checkAssignable({ maNV, maCa, ngay }, t) {
  const staff = await NhanVien.findByPk(maNV, { transaction: t });
  if (!staff || !staff.DangLamViec) throw new AppError('STAFF_NOT_FOUND', 'Không tìm thấy nhân viên đang làm việc', 404);
  if (!(await CaTruc.findByPk(maCa, { transaction: t }))) throw new AppError('SHIFT_NOT_FOUND', 'Không tìm thấy ca trực', 404);
  if (await PhanCa.count({ where: { MaNV: maNV, MaCa: maCa, Ngay: ngay }, transaction: t })) {
    throw new AppError('SHIFT_DUPLICATE', `${staff.HoTen} đã được phân ca này ngày ${ddmm(ngay)}`, 409);
  }
  const limit = await maxShiftsPerDay();
  const count = await PhanCa.count({ where: { MaNV: maNV, Ngay: ngay }, transaction: t });
  if (count >= limit) {
    throw new AppError('SHIFT_LIMIT', `${staff.HoTen} đã có ${count} ca ngày ${ddmm(ngay)} – vượt giới hạn ${limit} ca/ngày`, 422);
  }
  return staff;
}

async function assign({ maNV, maCa, ngay }, user) {
  const row = await db.transaction(async (t) => {
    await checkAssignable({ maNV, maCa, ngay }, t);
    return PhanCa.create({ MaNV: maNV, MaCa: maCa, Ngay: ngay, NguoiPhan: user.maND }, { transaction: t });
  });
  await auditLogService.log(user.maND, 'THEM', 'PhanCa', row.MaPC, null, row.toJSON());
  return PhanCa.findByPk(row.MaPC, { include: [{ model: NhanVien, as: 'nhanVien', attributes: ['MaNV', 'HoTen', 'ChucVu'] }] });
}

async function unassign(maPC, user) {
  const row = await PhanCa.findByPk(maPC);
  if (!row) throw new AppError('ASSIGNMENT_NOT_FOUND', 'Không tìm thấy phân ca', 404);
  if (row.GioVao) throw new AppError('ASSIGNMENT_STARTED', 'Nhân viên đã chấm công ca này, không gỡ được', 409);
  await row.destroy();
  await auditLogService.log(user.maND, 'XOA', 'PhanCa', maPC, row.toJSON(), null);
}

/** Sao chép phân ca tuần trước sang tuần đang xem; bỏ qua ô trùng hoặc vượt giới hạn. */
async function copyPreviousWeek({ tuNgay }, user) {
  const from = mondayOf(tuNgay);
  const prevFrom = addDays(from, -7);
  const source = await PhanCa.findAll({ where: { Ngay: { [Op.gte]: prevFrom, [Op.lt]: from } } });
  let created = 0;
  const skipped = [];
  await db.transaction(async (t) => {
    for (const s of source) {
      const ngay = addDays(s.Ngay, 7);
      try {
        await checkAssignable({ maNV: s.MaNV, maCa: s.MaCa, ngay }, t);
        await PhanCa.create({ MaNV: s.MaNV, MaCa: s.MaCa, Ngay: ngay, NguoiPhan: user.maND }, { transaction: t });
        created += 1;
      } catch (err) {
        if (!(err instanceof AppError)) throw err;
        skipped.push(err.message);
      }
    }
  });
  await auditLogService.log(user.maND, 'THEM', 'PhanCa', `copy:${from}`, null, { created, skipped: skipped.length });
  return { soCaDaChep: created, boQua: skipped };
}

// ---------- Chấm công ----------

async function loadWindows(where, t) {
  const rows = await PhanCa.findAll({ where, include: [{ model: CaTruc, as: 'ca' }], order: [['Ngay', 'ASC']], transaction: t, lock: t ? t.LOCK.UPDATE : undefined });
  return rows.map((r) => ({ row: r, ...shiftWindow(r.Ngay, r.ca.GioBatDau, r.ca.GioKetThuc) }));
}

/** Chấm công vào ca đang diễn ra (hoặc sắp bắt đầu trong 60 phút) của người đăng nhập. */
async function checkIn(user, now = new Date()) {
  const row = await db.transaction(async (t) => {
    const staff = await findStaffByUser(user, t);
    const d = today(now);
    const windows = await loadWindows({ MaNV: staff.MaNV, Ngay: { [Op.in]: [addDays(d, -1), d] }, GioVao: null }, t);
    const current = windows.find((w) => now >= new Date(w.start.getTime() - EARLY_CHECKIN_MINUTES * 60000) && now < w.end);
    if (!current) throw new AppError('NO_SHIFT_NOW', 'Không có ca nào để chấm công vào lúc này', 409);
    await current.row.update({ GioVao: now, TrangThaiChamCong: attendanceStatus(now, current.start) }, { transaction: t });
    return current.row;
  });
  return row;
}

async function checkOut(user, now = new Date()) {
  return db.transaction(async (t) => {
    const staff = await findStaffByUser(user, t);
    const row = await PhanCa.findOne({
      where: { MaNV: staff.MaNV, GioVao: { [Op.ne]: null }, GioRa: null },
      order: [['GioVao', 'DESC']],
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!row) throw new AppError('NOT_CHECKED_IN', 'Bạn chưa chấm công vào ca', 409);
    await row.update({ GioRa: now }, { transaction: t });
    return row;
  });
}

/** MH42: ca hôm nay, lịch tháng, tổng hợp tháng và 7 ngày gần nhất. */
async function myAttendance(user, { thang } = {}) {
  const staff = await findStaffByUser(user);
  const month = /^\d{4}-\d{2}$/.test(thang || '') ? thang : today().slice(0, 7);
  const first = `${month}-01`;
  const [y, mo] = month.split('-').map(Number);
  const next = mo === 12 ? `${y + 1}-01-01` : `${y}-${String(mo + 1).padStart(2, '0')}-01`;
  const d = today();

  const [monthRows, recent, todayRows] = await Promise.all([
    PhanCa.findAll({ where: { MaNV: staff.MaNV, Ngay: { [Op.gte]: first, [Op.lt]: next } }, include: [{ model: CaTruc, as: 'ca' }], order: [['Ngay', 'ASC']] }),
    PhanCa.findAll({ where: { MaNV: staff.MaNV, Ngay: { [Op.gte]: addDays(d, -6), [Op.lte]: d } }, include: [{ model: CaTruc, as: 'ca' }], order: [['Ngay', 'DESC']] }),
    PhanCa.findAll({ where: { MaNV: staff.MaNV, Ngay: { [Op.in]: [addDays(d, -1), d] } }, include: [{ model: CaTruc, as: 'ca' }], order: [['Ngay', 'ASC']] }),
  ]);

  // Ca "hôm nay": ca đang mở chấm công, hoặc ca đầu tiên trong ngày chưa kết thúc
  const now = new Date();
  const todayShift =
    todayRows.find((r) => r.GioVao && !r.GioRa) ||
    todayRows.find((r) => r.Ngay === d && now < shiftWindow(r.Ngay, r.ca.GioBatDau, r.ca.GioKetThuc).end) ||
    null;

  const done = monthRows.filter((r) => r.GioVao);
  return {
    nhanVien: staff,
    thang: month,
    caHomNay: todayShift,
    lichThang: monthRows,
    tongHop: {
      soCa: done.length,
      diTre: done.filter((r) => r.TrangThaiChamCong === ATTENDANCE_STATUS.DI_TRE).length,
      gioCong: Math.round(done.reduce((s, r) => s + hoursWorked(r.GioVao, r.GioRa), 0) * 10) / 10,
    },
    ganDay: recent,
  };
}

/** Bảng chấm công của mọi nhân viên trong khoảng ngày (tab Chấm công của MH14). */
async function attendanceReport({ tuNgay, denNgay }) {
  const from = tuNgay || addDays(today(), -6);
  const to = denNgay || today();
  return PhanCa.findAll({
    where: { Ngay: { [Op.gte]: from, [Op.lte]: to } },
    include: [{ model: NhanVien, as: 'nhanVien', attributes: ['MaNV', 'HoTen', 'ChucVu'] }, { model: CaTruc, as: 'ca' }],
    order: [['Ngay', 'DESC'], ['MaCa', 'ASC']],
  });
}

async function requestShiftChange({ ngay, maCa, lyDo }, user) {
  const staff = await findStaffByUser(user);
  return db.transaction((t) =>
    approvalService.create(
      { loai: APPROVAL_TYPE.DOI_CA, maThamChieu: staff.MaNV, soTien: 0, lyDo: `${staff.HoTen} xin đổi ca ${maCa} ngày ${ddmm(ngay)}: ${lyDo}`, nguoiDeXuat: user.maND, duLieu: { ngay, maCa } },
      t,
    ),
  );
}

module.exports = {
  shiftWindow,
  attendanceStatus,
  mondayOf,
  hoursWorked,
  listStaff,
  createStaff,
  updateStaff,
  listShifts,
  getSchedule,
  assign,
  unassign,
  copyPreviousWeek,
  checkIn,
  checkOut,
  myAttendance,
  attendanceReport,
  requestShiftChange,
};

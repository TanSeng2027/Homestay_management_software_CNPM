const asyncHandler = require('../utils/asyncHandler');
const staffService = require('../services/staff.service');

const ok = (fn, status = 200) => asyncHandler(async (req, res) => res.status(status).json({ data: await fn(req) }));

exports.listStaff = ok((req) => staffService.listStaff(req.query));
exports.createStaff = ok((req) => staffService.createStaff(req.body, req.user), 201);
exports.updateStaff = ok((req) => staffService.updateStaff(req.params.id, req.body, req.user));
exports.listShifts = ok(() => staffService.listShifts());
exports.schedule = ok((req) => staffService.getSchedule(req.query));
exports.assign = ok((req) => staffService.assign(req.body, req.user), 201);
exports.copyWeek = ok((req) => staffService.copyPreviousWeek(req.body, req.user), 201);
exports.unassign = asyncHandler(async (req, res) => {
  await staffService.unassign(req.params.id, req.user);
  res.status(204).end();
});
exports.checkIn = ok((req) => staffService.checkIn(req.user));
exports.checkOut = ok((req) => staffService.checkOut(req.user));
exports.mine = ok((req) => staffService.myAttendance(req.user, req.query));
exports.report = ok((req) => staffService.attendanceReport(req.query));
exports.shiftChange = ok((req) => staffService.requestShiftChange(req.body, req.user), 201);

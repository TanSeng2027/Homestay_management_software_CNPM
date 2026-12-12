const asyncHandler = require('../utils/asyncHandler');
const bookingService = require('../services/booking.service');

exports.create = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await bookingService.createBooking(req.body, req.user) });
});

exports.mine = asyncHandler(async (req, res) => {
  res.json({ data: await bookingService.getMyBookings(req.user, req.query) });
});

exports.list = asyncHandler(async (req, res) => {
  const { rows, counts, meta } = await bookingService.listBookings(req.query);
  res.json({ data: rows, meta: { ...meta, counts } });
});

exports.detail = asyncHandler(async (req, res) => {
  res.json({ data: await bookingService.getBookingDetail(req.params.id, req.user) });
});

exports.availabilityCheck = asyncHandler(async (req, res) => {
  res.json({ data: await bookingService.checkAvailability(req.params.id) });
});

exports.confirm = asyncHandler(async (req, res) => {
  res.json({ data: await bookingService.confirmBooking(req.params.id, req.user) });
});

exports.reject = asyncHandler(async (req, res) => {
  res.json({ data: await bookingService.rejectBooking(req.params.id, req.body.lyDo, req.user) });
});

exports.changeRoom = asyncHandler(async (req, res) => {
  res.json({ data: await bookingService.changeRoom(req.params.id, req.body.maPhong, req.user) });
});

exports.updateNote = asyncHandler(async (req, res) => {
  res.json({ data: await bookingService.updateInternalNote(req.params.id, req.body.ghiChuNoiBo, req.user) });
});

exports.cancelReasons = asyncHandler(async (req, res) => {
  res.json({ data: await bookingService.listCancelReasons() });
});

exports.cancelPreview = asyncHandler(async (req, res) => {
  res.json({ data: await bookingService.getCancelPreview(req.params.id, req.user) });
});

exports.cancel = asyncHandler(async (req, res) => {
  res.json({ data: await bookingService.cancelBooking(req.params.id, req.body, req.user) });
});

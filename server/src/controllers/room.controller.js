const asyncHandler = require('../utils/asyncHandler');
const roomService = require('../services/room.service');

exports.listRoomTypes = asyncHandler(async (req, res) => {
  res.json({ data: await roomService.listRoomTypes({ maHomestay: req.query.maHomestay }) });
});

exports.createRoomType = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await roomService.createRoomType(req.body, req.user) });
});

exports.updateRoomType = asyncHandler(async (req, res) => {
  res.json({ data: await roomService.updateRoomType(req.params.id, req.body, req.user) });
});

exports.deleteRoomType = asyncHandler(async (req, res) => {
  await roomService.deleteRoomType(req.params.id, req.user);
  res.status(204).end();
});

exports.listRooms = asyncHandler(async (req, res) => {
  res.json({ data: await roomService.listRooms(req.query) });
});

exports.getRoom = asyncHandler(async (req, res) => {
  res.json({ data: await roomService.getRoom(req.params.id) });
});

exports.createRoom = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await roomService.createRoom(req.body, req.user) });
});

exports.updateRoom = asyncHandler(async (req, res) => {
  res.json({ data: await roomService.updateRoom(req.params.id, req.body, req.user) });
});

exports.changeStatus = asyncHandler(async (req, res) => {
  res.json({ data: await roomService.setStatusByManager(req.params.id, req.body.trangThai, req.user) });
});

exports.availability = asyncHandler(async (req, res) => {
  res.json({ data: await roomService.getAvailability(req.query) });
});

exports.calendar = asyncHandler(async (req, res) => {
  res.json({ data: await roomService.getCalendar(req.query) });
});

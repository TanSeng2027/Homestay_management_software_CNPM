// Nạp tự động mọi model trong thư mục này rồi gọi associate().
// Mỗi file model export dạng: module.exports = (sequelize, DataTypes) => Model
// Thêm model mới chỉ cần tạo file, không phải sửa file này.
// File model viết theo mysql2 (object các hàm dùng db.query – của Sang, Trọng) được bỏ qua ở đây;
// các file đó vẫn require trực tiếp như cũ: require('../models/NguoiDung').
const fs = require('fs');
const path = require('path');
const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../config/db');

const models = {};

fs.readdirSync(__dirname)
  .filter((file) => file !== 'index.js' && file.endsWith('.js') && !file.startsWith('_'))
  .forEach((file) => {
    const exported = require(path.join(__dirname, file));
    if (typeof exported !== 'function') return; // model mysql2 (object hàm) – không phải Sequelize
    const model = exported.prototype instanceof Model ? exported : exported(sequelize, DataTypes);
    if (model && model.prototype instanceof Model) models[model.name] = model;
  });

Object.values(models).forEach((model) => {
  if (typeof model.associate === 'function') model.associate(models);
});

models.sequelize = sequelize;
module.exports = models;

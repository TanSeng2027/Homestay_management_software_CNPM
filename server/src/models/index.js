// Nạp tự động mọi model trong thư mục này rồi gọi associate().
// Mỗi file model export dạng: module.exports = (sequelize, DataTypes) => Model
// Thêm model mới chỉ cần tạo file, không phải sửa file này.
const fs = require('fs');
const path = require('path');
const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../config/db');

const models = {};

fs.readdirSync(__dirname)
  .filter((file) => file !== 'index.js' && file.endsWith('.js') && !file.startsWith('_'))
  .forEach((file) => {
    const exported = require(path.join(__dirname, file));
    const model = exported.prototype instanceof Model ? exported : exported(sequelize, DataTypes);
    models[model.name] = model;
  });

Object.values(models).forEach((model) => {
  if (typeof model.associate === 'function') model.associate(models);
});

models.sequelize = sequelize;
module.exports = models;

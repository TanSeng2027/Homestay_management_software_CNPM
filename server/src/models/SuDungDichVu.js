module.exports = (sequelize, DataTypes) => {
  const SuDungDichVu = sequelize.define(
    'SuDungDichVu',
    {
      MaSD: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      MaHoSo: { type: DataTypes.STRING(10), allowNull: false },
      MaDV: { type: DataTypes.INTEGER, allowNull: false },
      SoLuong: { type: DataTypes.INTEGER, allowNull: false },
      DonGia: { type: DataTypes.INTEGER, allowNull: false }, // giá tại thời điểm ghi, đổi giá danh mục không ảnh hưởng
      ThanhTien: { type: DataTypes.INTEGER, allowNull: false },
      GhiChu: { type: DataTypes.STRING(255) },
      ThoiGian: { type: DataTypes.DATE, allowNull: false },
      NguoiGhi: { type: DataTypes.STRING(10) },
      DaHuy: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    { tableName: 'SuDungDichVu', timestamps: false, indexes: [{ fields: ['MaHoSo'] }] },
  );

  SuDungDichVu.associate = (m) => {
    SuDungDichVu.belongsTo(m.HoSoLuuTru, { foreignKey: 'MaHoSo', as: 'hoSo' });
    SuDungDichVu.belongsTo(m.DichVu, { foreignKey: 'MaDV', as: 'dichVu' });
  };

  return SuDungDichVu;
};

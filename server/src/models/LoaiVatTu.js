module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'LoaiVatTu',
    {
      MaLoaiVT: { type: DataTypes.STRING(20), primaryKey: true }, // DO_VAI, PHONG_TAM, MINIBAR, TIEU_HAO
      TenLoaiVT: { type: DataTypes.STRING(100), allowNull: false },
    },
    { tableName: 'LoaiVatTu', timestamps: false },
  );

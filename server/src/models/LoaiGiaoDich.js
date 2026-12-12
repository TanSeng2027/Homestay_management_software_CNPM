module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'LoaiGiaoDich',
    {
      MaLoaiGD: { type: DataTypes.STRING(20), primaryKey: true },
      TenLoaiGD: { type: DataTypes.STRING(50), allowNull: false },
    },
    { tableName: 'LoaiGiaoDich', timestamps: false },
  );

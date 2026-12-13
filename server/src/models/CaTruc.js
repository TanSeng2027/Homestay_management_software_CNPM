module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'CaTruc',
    {
      MaCa: { type: DataTypes.STRING(10), primaryKey: true }, // SANG, CHIEU, DEM
      TenCa: { type: DataTypes.STRING(50), allowNull: false },
      GioBatDau: { type: DataTypes.STRING(5), allowNull: false }, // '06:00'
      GioKetThuc: { type: DataTypes.STRING(5), allowNull: false }, // '14:00'; ca đêm kết thúc ngày hôm sau
    },
    { tableName: 'CaTruc', timestamps: false },
  );

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'TrangThaiPhong',
    {
      MaTT: { type: DataTypes.STRING(20), primaryKey: true },
      TenTT: { type: DataTypes.STRING(50), allowNull: false },
    },
    { tableName: 'TrangThaiPhong', timestamps: false },
  );

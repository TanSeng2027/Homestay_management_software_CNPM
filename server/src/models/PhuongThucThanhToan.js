module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'PhuongThucThanhToan',
    {
      MaPT: { type: DataTypes.STRING(20), primaryKey: true },
      TenPT: { type: DataTypes.STRING(50), allowNull: false },
    },
    { tableName: 'PhuongThucThanhToan', timestamps: false },
  );

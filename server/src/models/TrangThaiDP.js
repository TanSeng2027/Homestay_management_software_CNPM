module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'TrangThaiDP',
    {
      MaTT: { type: DataTypes.STRING(20), primaryKey: true },
      TenTT: { type: DataTypes.STRING(50), allowNull: false },
    },
    { tableName: 'TrangThaiDP', timestamps: false },
  );

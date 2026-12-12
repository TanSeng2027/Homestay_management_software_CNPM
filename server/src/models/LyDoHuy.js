module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'LyDoHuy',
    {
      MaLyDo: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      TenLyDo: { type: DataTypes.STRING(200), allowNull: false },
    },
    { tableName: 'LyDoHuy', timestamps: false },
  );

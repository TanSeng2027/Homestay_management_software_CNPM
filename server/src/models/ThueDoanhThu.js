// Bản chốt báo cáo thuế theo kỳ (BM06)
module.exports = (sequelize, DataTypes) => {
  const ThueDoanhThu = sequelize.define(
    'ThueDoanhThu',
    {
      MaBC: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      LoaiKy: { type: DataTypes.STRING(10), allowNull: false }, // THANG | NAM
      Ky: { type: DataTypes.STRING(7), allowNull: false }, // '2026-10' hoặc '2026'
      TongDoanhThu: { type: DataTypes.INTEGER, allowNull: false },
      TongThueGTGT: { type: DataTypes.INTEGER, allowNull: false },
      TongThueTNCN: { type: DataTypes.INTEGER, allowNull: false },
      NguoiLap: { type: DataTypes.STRING(10) },
    },
    { tableName: 'ThueDoanhThu', timestamps: true, createdAt: 'NgayLap', updatedAt: false, indexes: [{ fields: ['LoaiKy', 'Ky'] }] },
  );
  ThueDoanhThu.associate = (m) => {
    ThueDoanhThu.hasMany(m.ChiTietThueDoanhThu, { foreignKey: 'MaBC', as: 'chiTiets' });
  };
  return ThueDoanhThu;
};

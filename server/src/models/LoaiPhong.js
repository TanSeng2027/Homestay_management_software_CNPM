module.exports = (sequelize, DataTypes) => {
  const LoaiPhong = sequelize.define(
    'LoaiPhong',
    {
      MaLoaiPhong: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      MaHomestay: { type: DataTypes.INTEGER, allowNull: false },
      TenLoaiPhong: { type: DataTypes.STRING(100), allowNull: false },
      SucChua: { type: DataTypes.INTEGER, allowNull: false },
      GiaCoBan: { type: DataTypes.INTEGER, allowNull: false }, // đồng/đêm
      DienTich: { type: DataTypes.DECIMAL(6, 1) },
      LoaiGiuong: { type: DataTypes.STRING(100) },
      TienNghi: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
      HinhAnh: { type: DataTypes.STRING(255) },
      MoTa: { type: DataTypes.TEXT },
    },
    { tableName: 'LoaiPhong', timestamps: false },
  );

  LoaiPhong.associate = (m) => {
    LoaiPhong.belongsTo(m.Homestay, { foreignKey: 'MaHomestay', as: 'homestay' });
    LoaiPhong.hasMany(m.Phong, { foreignKey: 'MaLoaiPhong', as: 'phongs' });
  };

  return LoaiPhong;
};

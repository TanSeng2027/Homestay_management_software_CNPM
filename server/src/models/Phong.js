module.exports = (sequelize, DataTypes) => {
  const Phong = sequelize.define(
    'Phong',
    {
      MaPhong: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      SoPhong: { type: DataTypes.STRING(10), allowNull: false }, // P101
      MaHomestay: { type: DataTypes.INTEGER, allowNull: false },
      MaLoaiPhong: { type: DataTypes.INTEGER, allowNull: false },
      Tang: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      SucChua: { type: DataTypes.INTEGER, allowNull: false },
      GiaPhong: { type: DataTypes.INTEGER, allowNull: false }, // đồng/đêm
      MoTa: { type: DataTypes.STRING(500) },
      MaTT: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'SAN_SANG' },
    },
    {
      tableName: 'Phong',
      timestamps: false,
      indexes: [{ unique: true, fields: ['MaHomestay', 'SoPhong'] }],
    },
  );

  Phong.associate = (m) => {
    Phong.belongsTo(m.Homestay, { foreignKey: 'MaHomestay', as: 'homestay' });
    Phong.belongsTo(m.LoaiPhong, { foreignKey: 'MaLoaiPhong', as: 'loaiPhong' });
    Phong.belongsTo(m.TrangThaiPhong, { foreignKey: 'MaTT', as: 'trangThai' });
    Phong.hasMany(m.DatPhong, { foreignKey: 'MaPhong', as: 'datPhongs' });
  };

  return Phong;
};

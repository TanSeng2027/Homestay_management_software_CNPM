module.exports = (sequelize, DataTypes) => {
  const DatPhong = sequelize.define(
    'DatPhong',
    {
      MaDP: { type: DataTypes.STRING(10), primaryKey: true }, // DP000001
      MaKH: { type: DataTypes.STRING(10), allowNull: false },
      MaPhong: { type: DataTypes.INTEGER, allowNull: false },
      NgayNhan: { type: DataTypes.DATEONLY, allowNull: false },
      NgayTra: { type: DataTypes.DATEONLY, allowNull: false },
      SoDem: { type: DataTypes.INTEGER, allowNull: false },
      SoNguoiLon: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      SoTreEm: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      DonGia: { type: DataTypes.INTEGER, allowNull: false }, // giá/đêm lúc đặt
      TongTienPhong: { type: DataTypes.INTEGER, allowNull: false },
      TienCoc: { type: DataTypes.INTEGER, allowNull: false }, // tiền cọc tối thiểu phải nộp
      MaTT: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'CHO_XAC_NHAN' },
      NguonDat: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'WEBSITE' },
      GhiChu: { type: DataTypes.STRING(500) },
      GhiChuNoiBo: { type: DataTypes.TEXT },
      NguoiTao: { type: DataTypes.STRING(10) },
      NguoiXacNhan: { type: DataTypes.STRING(10) },
      NgayXacNhan: { type: DataTypes.DATE },
      LyDoTuChoi: { type: DataTypes.STRING(500) },
      MaLyDoHuy: { type: DataTypes.INTEGER },
      GhiChuHuy: { type: DataTypes.STRING(500) },
      NgayHuy: { type: DataTypes.DATE },
      TienHoanDuKien: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    {
      tableName: 'DatPhong',
      timestamps: true,
      createdAt: 'NgayTao',
      updatedAt: 'NgayCapNhat',
      indexes: [{ fields: ['MaPhong', 'NgayNhan', 'NgayTra'] }, { fields: ['MaTT'] }],
    },
  );

  DatPhong.associate = (m) => {
    DatPhong.belongsTo(m.KhachHang, { foreignKey: 'MaKH', as: 'khachHang' });
    DatPhong.belongsTo(m.Phong, { foreignKey: 'MaPhong', as: 'phong' });
    DatPhong.belongsTo(m.TrangThaiDP, { foreignKey: 'MaTT', as: 'trangThai' });
    DatPhong.belongsTo(m.LyDoHuy, { foreignKey: 'MaLyDoHuy', as: 'lyDoHuy' });
  };

  return DatPhong;
};

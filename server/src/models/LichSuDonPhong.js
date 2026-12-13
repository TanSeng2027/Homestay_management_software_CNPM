// Mỗi dòng là một việc của Buồng phòng: kiểm tra phòng khi trả hoặc dọn phòng.
module.exports = (sequelize, DataTypes) => {
  const LichSuDonPhong = sequelize.define(
    'LichSuDonPhong',
    {
      MaLS: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      MaPhong: { type: DataTypes.INTEGER, allowNull: false },
      MaHoSo: { type: DataTypes.STRING(10) },
      LoaiCongViec: { type: DataTypes.STRING(30), allowNull: false }, // KIEM_TRA_TRA_PHONG | DON_PHONG
      TrangThai: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'CHO_NHAN' },
      NguoiYeuCau: { type: DataTypes.STRING(10) },
      ThoiGianYeuCau: { type: DataTypes.DATE, allowNull: false },
      NguoiThucHien: { type: DataTypes.STRING(10) },
      ThoiGianBatDau: { type: DataTypes.DATE },
      ThoiGianKetThuc: { type: DataTypes.DATE },
      KetQua: { type: DataTypes.STRING(20) }, // DAT | HU_HONG
      Checklist: { type: DataTypes.JSON, allowNull: false, defaultValue: [] }, // [{ ten, dat }]
      MoTaHuHong: { type: DataTypes.TEXT },
      HinhAnh: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
      PhiDenBu: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      TrangThaiDenBu: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'KHONG' },
      MaYeuCauDuyet: { type: DataTypes.INTEGER },
      GhiChuDuyet: { type: DataTypes.STRING(500) },
    },
    { tableName: 'LichSuDonPhong', timestamps: false, indexes: [{ fields: ['MaPhong', 'TrangThai'] }] },
  );

  LichSuDonPhong.associate = (m) => {
    LichSuDonPhong.belongsTo(m.Phong, { foreignKey: 'MaPhong', as: 'phong' });
    LichSuDonPhong.belongsTo(m.HoSoLuuTru, { foreignKey: 'MaHoSo', as: 'hoSo' });
  };

  return LichSuDonPhong;
};

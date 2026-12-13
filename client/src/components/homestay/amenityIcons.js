// Người phụ trách: Nguyễn Đức Trọng
// Biểu tượng cho từng tiện nghi (tên trùng cột Homestay.TienNghi).
import { Bath, Bike, Car, CookingPot, Flame, Mountain, Snowflake, Sparkles, Trees, Waves, Wifi } from 'lucide-react';

const ICONS = {
  Wifi,
  'Bếp ăn': CookingPot,
  'Bếp riêng': CookingPot,
  'Bếp nhỏ': CookingPot,
  'Thuê xe máy': Bike,
  'Sân BBQ': Flame,
  'Hồ bơi': Waves,
  'Chỗ để xe': Car,
  'Máy sưởi': Snowflake,
  'Bồn tắm': Bath,
  'Sân vườn riêng': Trees,
  'View đồi chè': Mountain,
  'Ban công view đồi': Mountain,
};

export default function amenityIcon(name) {
  return ICONS[name] || Sparkles;
}

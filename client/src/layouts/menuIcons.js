// Người phụ trách: Nguyễn Đức Trọng
// Đổi tên icon trong constants/menu.js (chữ) sang icon thật của thư viện lucide-react.
// Thêm icon mới cho menu: thêm 1 dòng 'ten-icon': TenComponent.
import {
  Archive, BadgeCheck, BarChart3, BedDouble, Brush, CalendarDays, CheckCircle2, CheckSquare, Circle, ClipboardList,
  Clock, Coffee, CreditCard, DoorOpen, History, Home, IdCard, KeyRound, Layers, LayoutDashboard, LayoutGrid,
  LineChart, List, LogIn, LogOut, MessageSquare, Package, PieChart, PlusCircle, Receipt, Repeat, Shield,
  SlidersHorizontal, Star, User, Users,
} from 'lucide-react';

const ICONS = {
  archive: Archive,
  'badge-check': BadgeCheck,
  'bar-chart': BarChart3,
  bed: BedDouble,
  broom: Brush,
  calendar: CalendarDays,
  chart: LineChart,
  'check-circle': CheckCircle2,
  'check-square': CheckSquare,
  clipboard: ClipboardList,
  clock: Clock,
  coffee: Coffee,
  'credit-card': CreditCard,
  dashboard: LayoutDashboard,
  door: DoorOpen,
  grid: LayoutGrid,
  history: History,
  home: Home,
  'id-card': IdCard,
  key: KeyRound,
  layers: Layers,
  list: List,
  'log-in': LogIn,
  'log-out': LogOut,
  message: MessageSquare,
  package: Package,
  'pie-chart': PieChart,
  'plus-circle': PlusCircle,
  receipt: Receipt,
  repeat: Repeat,
  shield: Shield,
  sliders: SlidersHorizontal,
  star: Star,
  user: User,
  users: Users,
};

/** Tên icon không có trong bảng thì hiện chấm tròn, không làm vỡ menu. */
export default function menuIcon(name) {
  return ICONS[name] || Circle;
}

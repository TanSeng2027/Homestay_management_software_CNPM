// Người phụ trách: Lữ Chiến Tấn Sang
// Đo độ mạnh mật khẩu cho thanh hiển thị ở MH02, MH03, MH32.
//   const { score, label, color } = passwordStrength('Matkhau@123', 8); // score 0..4

const LEVELS = [
  { label: 'Quá ngắn', color: '#DC2626' },
  { label: 'Yếu', color: '#DC2626' },
  { label: 'Trung bình', color: '#D97706' },
  { label: 'Khá', color: '#0F766E' },
  { label: 'Mạnh', color: '#16A34A' },
];

export function passwordStrength(password = '', minLength = 8) {
  if (!password || password.length < minLength) return { score: 0, ...LEVELS[0] };
  let score = 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= minLength + 4) score += 1;
  return { score, ...LEVELS[score] };
}

export default passwordStrength;

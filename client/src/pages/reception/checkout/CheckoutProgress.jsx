// Thanh tiến trình chung 5 bước của luồng trả phòng (MH17A–E)
import Stepper from '../../../components/Stepper';

export const CHECKOUT_STEPS = ['Chọn khách', 'Kiểm tra phòng', 'Bảng kê chi phí', 'Thanh toán', 'Hoàn tất'];

/** step: 0..4 là bước đang làm; 5 là đã xong cả 5 bước */
export default function CheckoutProgress({ step }) {
  return <Stepper steps={CHECKOUT_STEPS} current={step} />;
}

// Người phụ trách: Nguyễn Đức Trọng
// Thanh tiến trình nhiều bước. current đếm từ 0; current = số bước nghĩa là đã xong hết.
//   <Stepper steps={['Chọn phòng', 'Thông tin khách', 'Xác nhận']} current={1} />
import { Check } from 'lucide-react';

export default function Stepper({ steps = [], current = 0 }) {
  return (
    <ol className="stepper">
      {steps.map((step, i) => {
        const label = typeof step === 'object' ? step.label : step;
        const state = i < current ? 'is-done' : i === current ? 'is-active' : '';
        return (
          <li key={label} className={`stepper__item ${state}`.trim()} aria-current={i === current ? 'step' : undefined}>
            <span className="stepper__dot">{i < current ? <Check size={16} /> : i + 1}</span>
            <span>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

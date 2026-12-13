// Người phụ trách: Nguyễn Đức Trọng
// Dữ liệu nội dung, biểu tượng và hàm kiểm tra của trang chính sách.

import {
  AlertTriangle,
  Banknote,
  BedDouble,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Cigarette,
  CircleHelp,
  ClipboardList,
  Clock3,
  CreditCard,
  DoorOpen,
  FileText,
  Home,
  IdCard,
  Landmark,
  Mail,
  MapPin,
  Mountain,
  PawPrint,
  Phone,
  Trees,
  Utensils,
  Volume2,
  Wallet,
  ChevronDown,
  Send,
  Info,
} from 'lucide-react';

// Ánh xạ tên biểu tượng trong dữ liệu sang component Lucide.
export const policyIconMap = {
  AlertTriangle,
  Banknote,
  BedDouble,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Cigarette,
  CircleHelp,
  ClipboardList,
  Clock3,
  CreditCard,
  DoorOpen,
  FileText,
  Home,
  IdCard,
  Landmark,
  Mail,
  MapPin,
  Mountain,
  PawPrint,
  Phone,
  Trees,
  Utensils,
  Volume2,
  Wallet,
  ChevronDown,
  Send,
  Info,
};

// Nội dung hiển thị của trang chính sách.
export const policyContent = {
  sidebar: {
    eyebrow: 'GÓC NHỎ',
    navAriaLabel: 'Điều hướng các mục chính sách',
    supportTitle: 'Cần hỗ trợ?',
    supportDescription:
      'Liên hệ với chúng tôi để được giải đáp các thắc mắc về đặt phòng và lưu trú.',
    supportAction: 'Liên hệ ngay',
  },

  navigation: [
    {
      id: 'gioi-thieu',
      label: 'Giới thiệu',
      icon: 'Home',
    },
    {
      id: 'dat-huy',
      label: 'Chính sách đặt và hủy phòng',
      icon: 'CalendarDays',
    },
    {
      id: 'thanh-toan',
      label: 'Chính sách thanh toán',
      icon: 'CreditCard',
    },
    {
      id: 'quy-dinh',
      label: 'Quy định lưu trú',
      icon: 'ClipboardList',
    },
    {
      id: 'hoi-dap',
      label: 'Câu hỏi thường gặp',
      icon: 'CircleHelp',
    },
    {
      id: 'lien-he',
      label: 'Liên hệ',
      icon: 'Mail',
    },
  ],

  intro: {
    eyebrow: 'CHÀO MỪNG ĐẾN VỚI GÓC NHỎ',
    title: 'Về Góc Nhỏ',
    description:
      'Một nơi nghỉ dưỡng mộc mạc giữa thành phố Đà Lạt, nơi bạn có thể tạm rời xa nhịp sống bận rộn, tận hưởng không khí trong lành và những khoảnh khắc bình yên bên người thân.',
    address: '12 Đường Hoa Hồng, Phường 4, Đà Lạt, Lâm Đồng',
    highlights: [
      {
        icon: 'Mountain',
        title: 'View thung lũng',
        description: 'Ngắm nhìn thung lũng và những đồi thông xanh mát.',
      },
      {
        icon: 'Trees',
        title: 'Không gian sân vườn',
        description: 'Không gian xanh dành cho những phút giây thư giãn.',
      },
      {
        icon: 'Utensils',
        title: 'Khu vực BBQ',
        description: 'Không gian sân vườn để tổ chức những buổi BBQ.',
      },
    ],
    stats: [
      {
        icon: 'BedDouble',
        value: '15',
        label: 'Phòng nghỉ',
      },
      {
        icon: 'Home',
        value: '5',
        label: 'Loại phòng',
      },
      {
        icon: 'DoorOpen',
        value: '14:00',
        label: 'Giờ nhận phòng',
      },
      {
        icon: 'Clock3',
        value: '12:00',
        label: 'Giờ trả phòng',
      },
    ],
  },

  cancellation: {
    title: 'Chính sách đặt và hủy phòng',
    description:
      'Góc Nhỏ áp dụng chính sách hoàn tiền cọc theo thời điểm hủy phòng và trạng thái xác nhận đơn đặt phòng.',
    tableCaption: 'Điều kiện hoàn tiền cọc khi hủy phòng',
    headers: [
      'Trường hợp',
      'Thời điểm',
      'Tiền cọc được hoàn',
    ],
    rows: [
      {
        id: 'cancel-before-24h',
        case: 'Hủy trước giờ nhận phòng',
        time: 'Từ 24 giờ trở lên trước giờ nhận phòng',
        refund: 'Hoàn 100% tiền cọc',
        refundType: 'full',
      },
      {
        id: 'cancel-within-24h',
        case: 'Hủy trong vòng 24 giờ',
        time: 'Dưới 24 giờ trước giờ nhận phòng',
        refund: 'Không hoàn cọc',
        refundType: 'none',
      },
      {
        id: 'no-show',
        case: 'Không đến (no-show)',
        time: 'Không đến nhận phòng theo đơn đặt',
        refund: 'Không hoàn cọc',
        refundType: 'none',
      },
      {
        id: 'rejected-booking',
        case: 'Đơn chờ xác nhận bị homestay từ chối',
        time: 'Trước khi đơn đặt phòng được xác nhận',
        refund: 'Hoàn 100% tiền cọc',
        refundType: 'full',
      },
    ],
    note:
      'Tiền hoàn sẽ được chuyển trong 3–5 ngày làm việc.',
    noteIcon: 'Info',
  },

  payment: {
    title: 'Chính sách thanh toán',
    description:
      'Các khoản thanh toán được thực hiện theo từng giai đoạn của quá trình đặt phòng và lưu trú tại Góc Nhỏ.',
    depositLabel: 'Mức tiền cọc tối thiểu',
    depositPercent: 50,
    depositDescription:
      'Khách hàng cần đặt cọc tối thiểu 50% tổng tiền phòng khi thực hiện đặt phòng.',
    balanceTitle: 'Thanh toán phần còn lại',
    balanceDescription:
      'Phần tiền phòng còn lại và các dịch vụ phát sinh được thanh toán khi khách trả phòng.',
    methodsTitle: 'Phương thức thanh toán',
    methods: [
      {
        icon: 'Banknote',
        label: 'Tiền mặt',
      },
      {
        icon: 'Landmark',
        label: 'Chuyển khoản',
      },
      {
        icon: 'Wallet',
        label: 'Ví điện tử',
      },
    ],
    invoiceTitle: 'Xuất hóa đơn',
    invoiceDescription:
      'Góc Nhỏ hỗ trợ xuất hóa đơn theo yêu cầu của khách hàng.',
  },

  rules: {
    title: 'Quy định lưu trú',
    description:
      'Để đảm bảo trải nghiệm nghỉ dưỡng thoải mái cho tất cả khách lưu trú, vui lòng thực hiện các quy định sau:',
    items: [
      {
        icon: 'Clock3',
        title: 'Thời gian nhận và trả phòng',
        description: 'Nhận phòng lúc 14:00, trả phòng lúc 12:00.',
      },
      {
        icon: 'IdCard',
        title: 'Giấy tờ tùy thân',
        description:
          'Xuất trình CCCD hoặc hộ chiếu khi thực hiện thủ tục nhận phòng.',
      },
      {
        icon: 'Cigarette',
        title: 'Không hút thuốc',
        description: 'Không hút thuốc trong phòng nghỉ.',
      },
      {
        icon: 'Volume2',
        title: 'Giữ gìn sự yên tĩnh',
        description: 'Vui lòng giữ yên lặng sau 22:00.',
      },
      {
        icon: 'PawPrint',
        title: 'Thú cưng',
        description:
          'Không mang thú cưng vào homestay, trừ trường hợp đã thông báo trước.',
      },
      {
        icon: 'AlertTriangle',
        title: 'Bảo quản tài sản',
        description:
          'Khách lưu trú phải bồi thường theo bảng giá khi làm hỏng đồ dùng của homestay.',
      },
    ],
  },

  faq: {
    title: 'Câu hỏi thường gặp',
    description:
      'Một số thông tin giúp bạn chuẩn bị tốt hơn cho kỳ nghỉ tại Góc Nhỏ.',
    items: [
      {
        question: 'Tôi muốn đổi ngày đặt phòng thì thực hiện thế nào?',
        answer:
          'Bạn vui lòng liên hệ trực tiếp với Góc Nhỏ qua hotline hoặc email, cung cấp thông tin đơn đặt phòng và ngày muốn thay đổi. Việc đổi ngày sẽ được kiểm tra theo tình trạng phòng còn trống. Nhân viên sẽ thông báo thông tin liên quan trước khi cập nhật đơn.',
      },
      {
        question: 'Trẻ em có được tính tiền phòng không?',
        answer:
          'Chi phí dành cho trẻ em có thể phụ thuộc vào độ tuổi và loại phòng. Bạn vui lòng cung cấp số lượng cùng độ tuổi của trẻ khi liên hệ để Góc Nhỏ kiểm tra và tư vấn cụ thể trước khi đặt phòng.',
      },
      {
        question: 'Homestay có chỗ đỗ ô tô không?',
        answer:
          'Để xác nhận vị trí đỗ phù hợp với loại xe và thời điểm lưu trú, bạn vui lòng liên hệ trước với Góc Nhỏ qua hotline 0263 3 888 999.',
      },
      {
        question: 'Tôi có thể nhận phòng sớm hơn 14:00 không?',
        answer:
          'Việc nhận phòng sớm phụ thuộc vào tình trạng phòng thực tế tại thời điểm bạn đến. Bạn nên liên hệ trước với homestay để được kiểm tra và xác nhận khả năng nhận phòng sớm.',
      },
      {
        question: 'Khi nào tôi có thể đánh giá kỳ nghỉ của mình?',
        answer:
          'Bạn có thể gửi đánh giá sau khi trả phòng. Thời hạn thực hiện đánh giá là trong vòng 14 ngày kể từ khi trả phòng.',
      },
      {
        question: 'Làm thế nào để nhận lại tiền cọc khi hủy phòng?',
        answer:
          'Nếu đơn đặt phòng thuộc trường hợp được hoàn cọc theo chính sách, tiền hoàn sẽ được chuyển trong 3–5 ngày làm việc. Trường hợp hủy trong vòng 24 giờ hoặc không đến nhận phòng sẽ không được hoàn cọc.',
      },
    ],
  },

  contact: {
    title: 'Liên hệ với Góc Nhỏ',
    description:
      'Bạn cần hỗ trợ thêm về phòng nghỉ, đặt phòng hoặc các dịch vụ tại homestay? Hãy để lại thông tin, chúng tôi sẽ liên hệ lại.',
    formTitle: 'Gửi thông tin liên hệ',
    formDescription:
      'Vui lòng điền đầy đủ thông tin để Góc Nhỏ có thể phản hồi bạn.',
    formAriaLabel: 'Biểu mẫu gửi thông tin liên hệ',
    fields: [
      {
        name: 'hoTen',
        label: 'Họ và tên',
        placeholder: 'Nhập họ và tên của bạn',
        type: 'text',
        required: true,
      },
      {
        name: 'email',
        label: 'Email',
        placeholder: 'example@email.com',
        type: 'email',
        required: true,
      },
      {
        name: 'soDienThoai',
        label: 'Số điện thoại',
        placeholder: 'Nhập số điện thoại 10 chữ số',
        type: 'tel',
        required: true,
      },
      {
        name: 'noiDung',
        label: 'Nội dung',
        placeholder: 'Nhập nội dung bạn cần hỗ trợ...',
        type: 'text',
        multiline: true,
        rows: 4,
        required: true,
      },
    ],
    submitLabel: 'Gửi liên hệ',
    submitIcon: 'Send',
    successMessage:
      'Đã gửi liên hệ, chúng tôi sẽ phản hồi trong 24 giờ',
    infoTitle: 'Thông tin liên hệ',
    information: [
      {
        icon: 'Phone',
        label: 'Hotline',
        value: '0263 3 888 999',
        href: 'tel:02633888999',
      },
      {
        icon: 'Mail',
        label: 'Email',
        value: 'lienhe@gocnho.local',
        href: 'mailto:lienhe@gocnho.local',
      },
      {
        icon: 'MapPin',
        label: 'Địa chỉ',
        value: '12 Đường Hoa Hồng, Phường 4, Đà Lạt, Lâm Đồng',
      },
      {
        icon: 'Clock3',
        label: 'Giờ làm việc',
        value: '7:00–22:00',
      },
    ],
    mapTitle: 'Vị trí Góc Nhỏ',
    mapLabel: 'Bản đồ minh họa',
    mapCaption:
      '12 Đường Hoa Hồng, Phường 4, Đà Lạt, Lâm Đồng',
    mapAriaLabel: 'Bản đồ minh họa vị trí Homestay Góc Nhỏ',
  },

  validation: {
    required: 'Vui lòng nhập thông tin này.',
    invalidEmail: 'Email không đúng định dạng.',
    invalidPhone: 'Số điện thoại phải gồm đúng 10 chữ số.',
  },
};

// Tạo dữ liệu rỗng cho biểu mẫu liên hệ.
export const taoFormLienHeMoi = () => ({
  hoTen: '',
  email: '',
  soDienThoai: '',
  noiDung: '',
});

// Kiểm tra dữ liệu biểu mẫu liên hệ.
export const kiemTraLienHe = (duLieu) => {
  const loi = {};
  const ten = duLieu.hoTen.trim();
  const email = duLieu.email.trim();
  const soDienThoai = duLieu.soDienThoai.trim();
  const noiDung = duLieu.noiDung.trim();

  const emailHopLe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const soDienThoaiHopLe = /^\d{10}$/;

  if (!ten) {
    loi.hoTen = policyContent.validation.required;
  }

  if (!email) {
    loi.email = policyContent.validation.required;
  } else if (!emailHopLe.test(email)) {
    loi.email = policyContent.validation.invalidEmail;
  }

  if (!soDienThoai) {
    loi.soDienThoai = policyContent.validation.required;
  } else if (!soDienThoaiHopLe.test(soDienThoai)) {
    loi.soDienThoai = policyContent.validation.invalidPhone;
  }

  if (!noiDung) {
    loi.noiDung = policyContent.validation.required;
  }

  return loi;
};

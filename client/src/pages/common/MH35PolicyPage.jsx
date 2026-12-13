// Người phụ trách: Nguyễn Đức Trọng
// Component trang giới thiệu, chính sách, câu hỏi thường gặp và liên hệ.

import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Input, toast } from '../../components';
import {
  kiemTraLienHe,
  policyContent,
  policyIconMap,
  taoFormLienHeMoi,
} from './policyContent';
import './MH35PolicyPage.css';

const { Home, MapPin, Mountain, Trees, Phone, CreditCard, CheckCircle2, Mail, Send } = policyIconMap;

function MH35PolicyPage() {
  const location = useLocation();

  const [mucDangXem, setMucDangXem] = useState('gioi-thieu');
  const [cauHoiDangMo, setCauHoiDangMo] = useState(0);

  const [duLieuLienHe, setDuLieuLienHe] = useState(taoFormLienHeMoi);
  const [loiLienHe, setLoiLienHe] = useState({});

  // Theo dõi section đang xuất hiện trong vùng nhìn bằng IntersectionObserver.
  useEffect(() => {
    const cacSection = policyContent.navigation
      .map((muc) => document.getElementById(muc.id))
      .filter(Boolean);

    if (!('IntersectionObserver' in window)) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const cacSectionDangHienThi = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              a.boundingClientRect.top - b.boundingClientRect.top
          );

        if (cacSectionDangHienThi.length > 0) {
          setMucDangXem(cacSectionDangHienThi[0].target.id);
        }
      },
      {
        root: null,
        rootMargin: '-88px 0px -65% 0px',
        threshold: [0, 0.1, 0.25],
      }
    );

    cacSection.forEach((section) => observer.observe(section));

    return () => {
      observer.disconnect();
    };
  }, []);

  // Xử lý trường hợp người dùng truy cập trực tiếp bằng URL có hash.
  useEffect(() => {
    if (!location.hash) {
      return undefined;
    }

    const id = decodeURIComponent(location.hash.slice(1));
    const section = document.getElementById(id);

    if (!section) {
      return undefined;
    }

    setMucDangXem(id);

    const frameId = window.requestAnimationFrame(() => {
      section.scrollIntoView({
        behavior: 'auto',
        block: 'start',
      });
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [location.hash]);

  // Cập nhật nội dung từng trường trong form.
  const capNhatTruong = (truong) => (event) => {
    const giaTri = event.target.value;

    setDuLieuLienHe((duLieuCu) => ({
      ...duLieuCu,
      [truong]: giaTri,
    }));

    setLoiLienHe((loiCu) => {
      const loiMoi = { ...loiCu };
      delete loiMoi[truong];
      return loiMoi;
    });
  };

  // Xử lý gửi biểu mẫu liên hệ.
  const xuLyGuiLienHe = (event) => {
    event.preventDefault();

    const cacLoi = kiemTraLienHe(duLieuLienHe);

    setLoiLienHe(cacLoi);

    if (Object.keys(cacLoi).length > 0) {
      return;
    }

    toast.success(policyContent.contact.successMessage);

    setDuLieuLienHe(taoFormLienHeMoi());
    setLoiLienHe({});
  };

  // Đóng hoặc mở câu hỏi trong accordion.
  const xuLyMoCauHoi = (index) => {
    setCauHoiDangMo((indexCu) => (
      indexCu === index ? -1 : index
    ));
  };

  return (
    <div className="policy-page">
      <div className="policy-layout">
        {/* Menu điều hướng bên trái */}
        <aside className="policy-sidebar">
          <div className="policy-sidebar-inner">
            <div className="policy-sidebar-heading">
              <div className="policy-sidebar-logo">
                <span className="policy-sidebar-logo-mark">
                  <Home size={19} aria-hidden="true" />
                </span>

                <span className="policy-sidebar-brand">
                  {policyContent.sidebar.eyebrow}
                </span>
              </div>

              <nav aria-label={policyContent.sidebar.navAriaLabel}>
                <ul className="policy-nav-list">
                  {policyContent.navigation.map((muc) => {
                    const Icon = policyIconMap[muc.icon];

                    return (
                      <li key={muc.id}>
                        <a
                          href={`#${muc.id}`}
                          className={`policy-nav-link ${
                            muc.id === mucDangXem
                              ? 'policy-nav-link-active'
                              : ''
                          }`}
                          aria-current={
                            muc.id === mucDangXem
                              ? 'location'
                              : undefined
                          }
                          onClick={() => setMucDangXem(muc.id)}
                        >
                          <Icon
                            className="policy-nav-icon"
                            size={18}
                            aria-hidden="true"
                          />

                          <span>{muc.label}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>

            <div className="policy-sidebar-support">
              <div className="policy-sidebar-support-icon">
                <Phone size={18} aria-hidden="true" />
              </div>

              <h3>{policyContent.sidebar.supportTitle}</h3>

              <p>
                {policyContent.sidebar.supportDescription}
              </p>

              <a
                href="#lien-he"
                className="policy-sidebar-support-link"
                onClick={() => setMucDangXem('lien-he')}
              >
                {policyContent.sidebar.supportAction}
                <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        </aside>

        {/* Nội dung chính bên phải */}
        <div className="policy-content">
          {/* SECTION 1: GIỚI THIỆU */}
          <section
            id="gioi-thieu"
            className="policy-section policy-intro-section"
          >
            <div className="policy-intro-hero">
              <div className="policy-intro-main">
                <span className="policy-eyebrow">
                  {policyContent.intro.eyebrow}
                </span>

                <h1>{policyContent.intro.title}</h1>

                <p className="policy-intro-description">
                  {policyContent.intro.description}
                </p>

                <div className="policy-intro-address">
                  <MapPin size={17} aria-hidden="true" />

                  <span>
                    {policyContent.intro.address}
                  </span>
                </div>
              </div>

              <div className="policy-intro-decoration" aria-hidden="true">
                <div className="policy-intro-decoration-circle">
                  <Mountain size={94} strokeWidth={1.15} />
                </div>

                <div className="policy-intro-decoration-label">
                  <Trees size={17} />
                  <span>Đà Lạt · Bình yên · Mộc mạc</span>
                </div>
              </div>
            </div>

            <div className="policy-stats-grid">
              {policyContent.intro.stats.map((item) => {
                const Icon = policyIconMap[item.icon];

                return (
                  <div
                    className="policy-stat-card"
                    key={item.label}
                  >
                    <div className="policy-stat-icon">
                      <Icon size={21} aria-hidden="true" />
                    </div>

                    <div className="policy-stat-content">
                      <strong>{item.value}</strong>
                      <span>{item.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="policy-intro-highlights">
              {policyContent.intro.highlights.map((item) => {
                const Icon = policyIconMap[item.icon];

                return (
                  <article
                    className="policy-highlight-card"
                    key={item.title}
                  >
                    <div className="policy-highlight-icon">
                      <Icon size={23} aria-hidden="true" />
                    </div>

                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* SECTION 2: CHÍNH SÁCH ĐẶT VÀ HỦY PHÒNG */}
          <section
            id="dat-huy"
            className="policy-section"
            aria-labelledby="policy-cancellation-title"
          >
            <div className="policy-section-heading">
              <span className="policy-section-number">01</span>

              <div>
                <h2 id="policy-cancellation-title">
                  {policyContent.cancellation.title}
                </h2>

                <p>{policyContent.cancellation.description}</p>
              </div>
            </div>

            <div className="policy-panel">
              <div className="policy-table-wrapper">
                <table className="policy-table">
                  <caption className="policy-table-caption">
                    {policyContent.cancellation.tableCaption}
                  </caption>

                  <thead>
                    <tr>
                      {policyContent.cancellation.headers.map((header) => (
                        <th scope="col" key={header}>
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {policyContent.cancellation.rows.map((row) => (
                      <tr key={row.id}>
                        <td className="policy-table-case">
                          {row.case}
                        </td>

                        <td>{row.time}</td>

                        <td>
                          <span
                            className={`policy-refund-label ${
                              row.refundType === 'full'
                                ? 'policy-refund-full'
                                : 'policy-refund-none'
                            }`}
                          >
                            {row.refund}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="policy-note">
                {(() => {
                  const Icon = policyIconMap[
                    policyContent.cancellation.noteIcon
                  ];

                  return <Icon size={19} aria-hidden="true" />;
                })()}

                <p>{policyContent.cancellation.note}</p>
              </div>
            </div>
          </section>

          {/* SECTION 3: CHÍNH SÁCH THANH TOÁN */}
          <section
            id="thanh-toan"
            className="policy-section"
            aria-labelledby="policy-payment-title"
          >
            <div className="policy-section-heading">
              <span className="policy-section-number">02</span>

              <div>
                <h2 id="policy-payment-title">
                  {policyContent.payment.title}
                </h2>

                <p>{policyContent.payment.description}</p>
              </div>
            </div>

            <div className="policy-payment-grid">
              <article className="policy-deposit-card">
                <div className="policy-deposit-icon">
                  <CreditCard size={25} aria-hidden="true" />
                </div>

                <span className="policy-deposit-label">
                  {policyContent.payment.depositLabel}
                </span>

                <strong className="policy-deposit-percent">
                  {policyContent.payment.depositPercent}%
                </strong>

                <p>
                  {policyContent.payment.depositDescription}
                </p>
              </article>

              <article className="policy-balance-card">
                <div className="policy-information-icon">
                  <CheckCircle2 size={23} aria-hidden="true" />
                </div>

                <h3>{policyContent.payment.balanceTitle}</h3>

                <p>
                  {policyContent.payment.balanceDescription}
                </p>

                <div className="policy-payment-divider" />

                <h3>{policyContent.payment.invoiceTitle}</h3>

                <p>
                  {policyContent.payment.invoiceDescription}
                </p>
              </article>
            </div>

            <div className="policy-methods-card">
              <h3>{policyContent.payment.methodsTitle}</h3>

              <div className="policy-methods-list">
                {policyContent.payment.methods.map((method) => {
                  const Icon = policyIconMap[method.icon];

                  return (
                    <div
                      className="policy-method-item"
                      key={method.label}
                    >
                      <div className="policy-method-icon">
                        <Icon size={22} aria-hidden="true" />
                      </div>

                      <span>{method.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION 4: QUY ĐỊNH LƯU TRÚ */}
          <section
            id="quy-dinh"
            className="policy-section"
            aria-labelledby="policy-rules-title"
          >
            <div className="policy-section-heading">
              <span className="policy-section-number">03</span>

              <div>
                <h2 id="policy-rules-title">
                  {policyContent.rules.title}
                </h2>

                <p>{policyContent.rules.description}</p>
              </div>
            </div>

            <div className="policy-rules-list">
              {policyContent.rules.items.map((rule, index) => {
                const Icon = policyIconMap[rule.icon];

                return (
                  <article
                    className="policy-rule-item"
                    key={rule.title}
                  >
                    <div className="policy-rule-icon">
                      <Icon size={21} aria-hidden="true" />
                    </div>

                    <div className="policy-rule-content">
                      <span className="policy-rule-index">
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      <div>
                        <h3>{rule.title}</h3>
                        <p>{rule.description}</p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* SECTION 5: CÂU HỎI THƯỜNG GẶP */}
          <section
            id="hoi-dap"
            className="policy-section"
            aria-labelledby="policy-faq-title"
          >
            <div className="policy-section-heading">
              <span className="policy-section-number">04</span>

              <div>
                <h2 id="policy-faq-title">
                  {policyContent.faq.title}
                </h2>

                <p>{policyContent.faq.description}</p>
              </div>
            </div>

            <div className="policy-faq-list">
              {policyContent.faq.items.map((item, index) => {
                const dangMo = cauHoiDangMo === index;
                const idPanel = `policy-faq-panel-${index}`;
                const Icon = policyIconMap.ChevronDown;

                return (
                  <article
                    className={`policy-faq-item ${
                      dangMo ? 'policy-faq-item-open' : ''
                    }`}
                    key={item.question}
                  >
                    <h3 className="policy-faq-heading">
                      <button
                        type="button"
                        className="policy-faq-button"
                        aria-expanded={dangMo}
                        aria-controls={idPanel}
                        onClick={() => xuLyMoCauHoi(index)}
                      >
                        <span className="policy-faq-number">
                          {String(index + 1).padStart(2, '0')}
                        </span>

                        <span className="policy-faq-question">
                          {item.question}
                        </span>

                        <span className="policy-faq-chevron">
                          <Icon size={19} aria-hidden="true" />
                        </span>
                      </button>
                    </h3>

                    {dangMo && (
                      <div
                        id={idPanel}
                        className="policy-faq-answer"
                      >
                        <p>{item.answer}</p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          {/* SECTION 6: LIÊN HỆ */}
          <section
            id="lien-he"
            className="policy-section policy-contact-section"
            aria-labelledby="policy-contact-title"
          >
            <div className="policy-section-heading">
              <span className="policy-section-number">05</span>

              <div>
                <h2 id="policy-contact-title">
                  {policyContent.contact.title}
                </h2>

                <p>{policyContent.contact.description}</p>
              </div>
            </div>

            <div className="policy-contact-grid">
              {/* Form liên hệ */}
              <div className="policy-contact-form-card">
                <div className="policy-contact-card-heading">
                  <div className="policy-contact-heading-icon">
                    <Mail size={21} aria-hidden="true" />
                  </div>

                  <div>
                    <h3>{policyContent.contact.formTitle}</h3>

                    <p>
                      {policyContent.contact.formDescription}
                    </p>
                  </div>
                </div>

                <form
                  className="policy-contact-form"
                  aria-label={policyContent.contact.formAriaLabel}
                  onSubmit={xuLyGuiLienHe}
                  noValidate
                >
                  {policyContent.contact.fields.map((field) => (
                    <div
                      className="policy-form-field"
                      key={field.name}
                    >
                      <Input
                        label={field.label}
                        placeholder={field.placeholder}
                        type={field.type}
                        value={duLieuLienHe[field.name]}
                        onChange={capNhatTruong(field.name)}
                        error={loiLienHe[field.name]}
                        required={field.required}
                        multiline={field.multiline || false}
                        rows={field.rows || 1}
                      />
                    </div>
                  ))}

                  <button
                    type="submit"
                    className="btn btn-primary policy-submit-button"
                  >
                    <Send size={17} aria-hidden="true" />

                    <span>
                      {policyContent.contact.submitLabel}
                    </span>
                  </button>
                </form>
              </div>

              {/* Thông tin liên hệ */}
              <div className="policy-contact-information">
                <div className="policy-contact-info-card">
                  <h3>{policyContent.contact.infoTitle}</h3>

                  <div className="policy-contact-info-list">
                    {policyContent.contact.information.map((item) => {
                      const Icon = policyIconMap[item.icon];

                      return (
                        <div
                          className="policy-contact-info-item"
                          key={item.label}
                        >
                          <div className="policy-contact-info-icon">
                            <Icon size={19} aria-hidden="true" />
                          </div>

                          <div className="policy-contact-info-content">
                            <span>{item.label}</span>

                            {item.href ? (
                              <a href={item.href}>
                                {item.value}
                              </a>
                            ) : (
                              <strong>{item.value}</strong>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bản đồ minh họa, không nhúng Google Maps */}
                <div
                  className="policy-map-card"
                  role="img"
                  aria-label={policyContent.contact.mapAriaLabel}
                >
                  <div className="policy-map-background">
                    <div className="policy-map-area policy-map-area-one" />
                    <div className="policy-map-area policy-map-area-two" />
                    <div className="policy-map-area policy-map-area-three" />

                    <div className="policy-map-road policy-map-road-one" />
                    <div className="policy-map-road policy-map-road-two" />
                    <div className="policy-map-road policy-map-road-three" />

                    <div className="policy-map-pin">
                      <MapPin size={31} fill="currentColor" />
                    </div>
                  </div>

                  <div className="policy-map-label">
                    <div>
                      <span className="policy-map-caption">
                        {policyContent.contact.mapLabel}
                      </span>

                      <strong>{policyContent.contact.mapTitle}</strong>

                      <p>{policyContent.contact.mapCaption}</p>
                    </div>

                    <div className="policy-map-label-icon">
                      <MapPin size={20} aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default MH35PolicyPage;

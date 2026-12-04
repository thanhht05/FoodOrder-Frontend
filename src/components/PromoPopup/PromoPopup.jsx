import { useEffect, useState } from "react";
import { Button, Modal, Tag, Typography, message } from "antd";
import { CopyOutlined, FireOutlined, GiftOutlined, RightOutlined } from "@ant-design/icons";
import { useLocation, useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { callFetchActivePopup } from "../../services/api";
import { useTranslation } from "../../i18n";
import "./promoPopup.scss";

const { Title, Paragraph, Text } = Typography;

const STORAGE_KEY = "promo_popup_seen_v1";

const toSlug = (str = "") =>
  str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

const formatVnd = (amount) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount || 0);

const getLocalDateKey = () => dayjs().format("YYYY-MM-DD");

const PromoPopup = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const [popup, setPopup] = useState(null);
  const [open, setOpen] = useState(false);

  const isExcludedRoute =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/login") ||
    location.pathname.startsWith("/register") ||
    location.pathname.startsWith("/payment");

  useEffect(() => {
    if (isExcludedRoute) return;

    let cancelled = false;

    const loadActivePopup = async () => {
      try {
        const res = await callFetchActivePopup();
        const activePopup = res?.data;
        if (cancelled || !activePopup || !activePopup.id) return;

        const today = getLocalDateKey();
        let seenRecord = null;
        try {
          seenRecord = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
        } catch {
          seenRecord = null;
        }

        // Show once per day per popupId so a new campaign activated today can still appear once
        if (seenRecord && seenRecord.popupId === activePopup.id && seenRecord.date === today) {
          return;
        }

        setPopup(activePopup);
        setOpen(true);
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ popupId: activePopup.id, date: today }));
      } catch (error) {
        console.error("Failed to fetch active promo popup:", error);
      }
    };

    loadActivePopup();

    return () => {
      cancelled = true;
    };
  }, [isExcludedRoute]);

  const handleCopyVoucher = async (code) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      message.success(t("promo.copiedCode", { code }));
    } catch {
      message.info(code);
    }
  };

  const handleProductClick = (product) => {
    setOpen(false);
    navigate(`/product/${toSlug(product.name)}?id=${product.id}`);
  };

  const handleCtaClick = () => {
    setOpen(false);
    if (!popup?.ctaUrl) return;
    if (/^https?:\/\//i.test(popup.ctaUrl)) {
      window.open(popup.ctaUrl, "_blank", "noopener,noreferrer");
    } else {
      navigate(popup.ctaUrl);
    }
  };

  if (!popup) return null;

  return (
    <Modal
      open={open}
      onCancel={() => setOpen(false)}
      footer={null}
      centered
      width={620}
      className="promo-popup-modal"
      destroyOnClose
    >
      <div className="promo-popup-body">
        {popup.imageUrl && (
          <div className="promo-popup-hero">
            <img src={popup.imageUrl} alt={popup.title} />
          </div>
        )}

        <div className="promo-popup-content">
          <Title level={3} className="promo-popup-title">
            {popup.title}
          </Title>
          {popup.description && (
            <Paragraph className="promo-popup-desc">{popup.description}</Paragraph>
          )}

          {popup.vouchers && popup.vouchers.length > 0 && (
            <div className="promo-section">
              <div className="promo-section-header">
                <GiftOutlined /> <span>{t("promo.vouchersTitle")}</span>
              </div>
              <div className="promo-voucher-list">
                {popup.vouchers.map((voucher) => (
                  <div key={voucher.id} className="promo-voucher-card">
                    <div className="promo-voucher-info">
                      <div className="promo-voucher-top">
                        <Tag color="volcano" className="promo-voucher-code">
                          {voucher.code}
                        </Tag>
                        <Text strong className="promo-voucher-discount">
                          {voucher.maxDiscount
                            ? t("promo.discountUpTo", {
                                percent: voucher.percentDiscount,
                                max: formatVnd(voucher.maxDiscount),
                              })
                            : t("promo.discountPercent", {
                                percent: voucher.percentDiscount,
                              })}
                        </Text>
                      </div>
                      {voucher.expiration && (
                        <Text type="secondary" className="promo-voucher-exp">
                          {t("promo.expiresOn", {
                            date: dayjs(voucher.expiration).format("DD/MM/YYYY"),
                          })}
                        </Text>
                      )}
                    </div>
                    <Button
                      type="primary"
                      size="small"
                      icon={<CopyOutlined />}
                      onClick={() => handleCopyVoucher(voucher.code)}
                    >
                      {t("promo.copyCode")}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {popup.products && popup.products.length > 0 && (
            <div className="promo-section">
              <div className="promo-section-header">
                <FireOutlined /> <span>{t("promo.productsTitle")}</span>
              </div>
              <div className="promo-product-grid">
                {popup.products.map((product) => (
                  <div
                    key={product.id}
                    className="promo-product-card"
                    onClick={() => handleProductClick(product)}
                  >
                    <div className="promo-product-thumb">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt={product.name} />
                      ) : (
                        <div className="promo-product-placeholder" />
                      )}
                    </div>
                    <div className="promo-product-info">
                      <div className="promo-product-name" title={product.name}>
                        {product.name}
                      </div>
                      <div className="promo-product-price">{formatVnd(product.price)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {popup.ctaText && (
            <div className="promo-popup-footer">
              <Button
                type="primary"
                size="large"
                block
                icon={<RightOutlined />}
                iconPosition="end"
                onClick={handleCtaClick}
              >
                {popup.ctaText}
              </Button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default PromoPopup;

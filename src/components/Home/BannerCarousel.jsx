import { Button, Carousel, Tag, message } from "antd";
import { CopyOutlined, GiftOutlined, RightOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "../../i18n";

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
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    amount || 0,
  );

const BannerCarousel = ({ banners, onSelectCategory }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleCopyVoucher = async (e, code) => {
    e?.stopPropagation();
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      message.success(t("promo.copiedCode", { code }));
    } catch {
      message.info(code);
    }
  };

  const handleBannerClick = (banner) => {
    switch (banner.targetType) {
      case "VOUCHER":
        if (banner.voucher?.code) {
          handleCopyVoucher(null, banner.voucher.code);
        }
        break;
      case "PRODUCT":
        if (banner.product?.id) {
          navigate(
            `/product/${toSlug(banner.product.name)}?id=${banner.product.id}`,
          );
        }
        break;
      case "CATEGORY":
        if (banner.category?.name && onSelectCategory) {
          onSelectCategory(banner.category.name);
        }
        break;
      case "URL":
        if (banner.targetValue) {
          if (/^https?:\/\//i.test(banner.targetValue)) {
            window.open(banner.targetValue, "_blank", "noopener,noreferrer");
          } else {
            navigate(banner.targetValue);
          }
        }
        break;
      default:
        break;
    }
  };

  return (
    <div className="banner-carousel-wrapper">
      <Carousel
        autoplay
        autoplaySpeed={5000}
        arrows
        dots
        className="storefront-banner-carousel"
      >
        {banners.map((banner) => {
          const isClickable = banner.targetType && banner.targetType !== "NONE";
          return (
            <div key={banner.id}>
              <div
                className={`banner-slide ${isClickable ? "clickable" : ""}`}
                onClick={() => isClickable && handleBannerClick(banner)}
              >
                <img
                  src={banner.imageUrl}
                  alt={banner.title}
                  className="banner-slide-img"
                />
                <div className="banner-slide-overlay">
                  <div className="banner-slide-content">
                    {banner.targetType === "VOUCHER" && banner.voucher && (
                      <div className="banner-voucher-pill">
                        <Tag
                          color="gold"
                          icon={<GiftOutlined />}
                          className="voucher-code-tag"
                        >
                          {banner.voucher.code}
                        </Tag>
                        <span className="voucher-discount-text">
                          {banner.voucher.maxDiscount
                            ? t("promo.discountUpTo", {
                                percent: banner.voucher.percentDiscount,
                                max: formatVnd(banner.voucher.maxDiscount),
                              })
                            : t("promo.discountPercent", {
                                percent: banner.voucher.percentDiscount,
                              })}
                        </span>
                      </div>
                    )}

                    <h2 className="banner-slide-title">{banner.title}</h2>
                    {banner.subtitle && (
                      <p className="banner-slide-subtitle">{banner.subtitle}</p>
                    )}

                    {banner.targetType === "VOUCHER" &&
                      banner.voucher?.code && (
                        <Button
                          type="primary"
                          icon={<CopyOutlined />}
                          className="banner-cta-btn"
                          onClick={(e) =>
                            handleCopyVoucher(e, banner.voucher.code)
                          }
                        >
                          {t("promo.copyCode")}: {banner.voucher.code}
                        </Button>
                      )}

                    {banner.targetType !== "VOUCHER" && isClickable && (
                      <Button
                        type="primary"
                        icon={<RightOutlined />}
                        iconPosition="end"
                        className="banner-cta-btn"
                      >
                        {t("promo.exploreNow")}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </Carousel>
    </div>
  );
};

export default BannerCarousel;

import { useEffect, useState } from "react";
import {
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Switch,
  Upload,
  message,
  notification,
} from "antd";
import { LoadingOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import {
  callCreateBanner,
  callFetchAllCategory,
  callFetchAllProcut,
  callFetchAllVouchers,
  callUpdateBanner,
  callUploadImage,
} from "../../../services/api";
import { useTranslation } from "../../../i18n";

const { RangePicker } = DatePicker;

const BannerModalForm = ({ open, onClose, initialData, onSuccess }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const targetType = Form.useWatch("targetType", form);

  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [vouchers, setVouchers] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    if (!open) return;

    const loadOptions = async () => {
      try {
        const [vRes, pRes, cRes] = await Promise.all([
          callFetchAllVouchers("?page=1&size=100"),
          callFetchAllProcut("page=1&size=100"),
          callFetchAllCategory(),
        ]);
        setVouchers(vRes?.data?.results || []);
        setProducts(pRes?.data?.results || []);
        setCategories(cRes?.data?.results || []);
      } catch (error) {
        console.error("Failed to load banner form options:", error);
      }
    };
    loadOptions();

    if (initialData) {
      setImageUrl(initialData.imageUrl || "");
      form.setFieldsValue({
        title: initialData.title,
        subtitle: initialData.subtitle,
        imageUrl: initialData.imageUrl,
        targetType: initialData.targetType || "NONE",
        targetValue: initialData.targetValue,
        voucherId: initialData.voucher?.id,
        productId: initialData.product?.id,
        categoryId: initialData.category?.id,
        displayOrder: initialData.displayOrder ?? 0,
        active: initialData.active ?? true,
        schedule:
          initialData.startAt || initialData.endAt
            ? [
                initialData.startAt ? dayjs(initialData.startAt) : null,
                initialData.endAt ? dayjs(initialData.endAt) : null,
              ]
            : null,
      });
    } else {
      setImageUrl("");
      form.resetFields();
      form.setFieldsValue({
        targetType: "NONE",
        displayOrder: 0,
        active: true,
      });
    }
  }, [open, initialData, form]);

  const handleUpload = async ({
    file,
    onSuccess: uploadOk,
    onError: uploadErr,
  }) => {
    setUploading(true);
    try {
      const res = await callUploadImage(file, "food-order/banners");
      const url = res?.data?.imgUrl;
      if (url) {
        setImageUrl(url);
        form.setFieldValue("imageUrl", url);
        uploadOk("ok");
      } else {
        throw new Error("Upload failed");
      }
    } catch (err) {
      message.error(t("admin.product.uploadFileError"));
      uploadErr(err);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (values) => {
    setSubmitting(true);
    const [startMoment, endMoment] = values.schedule || [];
    const payload = {
      title: values.title,
      subtitle: values.subtitle || null,
      imageUrl: imageUrl,
      targetType: values.targetType || "NONE",
      targetValue:
        values.targetType === "URL" ? values.targetValue || null : null,
      voucherId:
        values.targetType === "VOUCHER" ? values.voucherId || null : null,
      productId:
        values.targetType === "PRODUCT" ? values.productId || null : null,
      categoryId:
        values.targetType === "CATEGORY" ? values.categoryId || null : null,
      displayOrder: values.displayOrder ?? 0,
      active: values.active ?? true,
      startAt: startMoment ? startMoment.toISOString() : null,
      endAt: endMoment ? endMoment.toISOString() : null,
    };

    try {
      const res = initialData
        ? await callUpdateBanner(initialData.id, payload)
        : await callCreateBanner(payload);

      if (res && res.data) {
        message.success(
          initialData
            ? t("admin.banner.updateSuccess")
            : t("admin.banner.createSuccess"),
        );
        onClose();
        onSuccess();
      } else {
        notification.error({
          message: t("common.errorTitle"),
          description: res?.message,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={
        initialData
          ? t("admin.banner.updateModalTitle")
          : t("admin.banner.createModalTitle")
      }
      open={open}
      onOk={() => form.submit()}
      onCancel={onClose}
      confirmLoading={submitting}
      okText={initialData ? t("common.update") : t("common.create")}
      cancelText={t("common.cancel")}
      width={640}
      maskClosable={false}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item
          label={t("admin.banner.titleLabel")}
          name="title"
          rules={[{ required: true, message: t("admin.banner.titleRequired") }]}
        >
          <Input />
        </Form.Item>

        <Form.Item label={t("admin.banner.subtitleLabel")} name="subtitle">
          <Input.TextArea rows={2} />
        </Form.Item>

        <Form.Item
          label={t("admin.banner.imageLabel")}
          name="imageUrl"
          rules={[{ required: true, message: t("admin.banner.imageRequired") }]}
        >
          <div>
            <Upload
              listType="picture-card"
              showUploadList={false}
              customRequest={handleUpload}
              accept="image/*"
            >
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt="banner"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <div>
                  {uploading ? <LoadingOutlined /> : <PlusOutlined />}
                  <div style={{ marginTop: 8 }}>
                    {t("admin.product.uploadBtn")}
                  </div>
                </div>
              )}
            </Upload>
          </div>
        </Form.Item>

        <Form.Item label={t("admin.banner.targetTypeLabel")} name="targetType">
          <Select
            options={[
              { value: "NONE", label: t("admin.banner.targetNone") },
              { value: "VOUCHER", label: t("admin.banner.targetVoucher") },
              { value: "PRODUCT", label: t("admin.banner.targetProduct") },
              { value: "CATEGORY", label: t("admin.banner.targetCategory") },
              { value: "URL", label: t("admin.banner.targetUrl") },
            ]}
          />
        </Form.Item>

        {targetType === "VOUCHER" && (
          <Form.Item label={t("admin.banner.selectVoucher")} name="voucherId">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              options={vouchers.map((v) => ({
                value: v.id,
                label: `${v.code} (-${v.percentDiscount}%)`,
              }))}
            />
          </Form.Item>
        )}

        {targetType === "PRODUCT" && (
          <Form.Item label={t("admin.banner.selectProduct")} name="productId">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              options={products.map((p) => ({
                value: p.id,
                label: p.name,
              }))}
            />
          </Form.Item>
        )}

        {targetType === "CATEGORY" && (
          <Form.Item label={t("admin.banner.selectCategory")} name="categoryId">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              options={categories.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
            />
          </Form.Item>
        )}

        {targetType === "URL" && (
          <Form.Item label={t("admin.banner.urlLabel")} name="targetValue">
            <Input placeholder={t("admin.banner.urlPlaceholder")} />
          </Form.Item>
        )}

        <Form.Item
          label={t("admin.banner.displayOrderLabel")}
          name="displayOrder"
        >
          <InputNumber min={0} style={{ width: "100%" }} />
        </Form.Item>

        <Form.Item label={t("admin.banner.scheduleLabel")} name="schedule">
          <RangePicker
            showTime
            style={{ width: "100%" }}
            format="DD/MM/YYYY HH:mm"
          />
        </Form.Item>

        <Form.Item
          label={t("admin.banner.activeLabel")}
          name="active"
          valuePropName="checked"
        >
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default BannerModalForm;

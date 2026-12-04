import { useEffect, useState } from "react";
import {
  Button,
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
import { DeleteOutlined, LoadingOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import {
  callCreatePopup,
  callFetchAllProcut,
  callFetchAllVouchers,
  callUpdatePopup,
  callUploadImage,
} from "../../../services/api";
import { useTranslation } from "../../../i18n";

const { RangePicker } = DatePicker;

const PopupModalForm = ({ open, onClose, initialData, onSuccess }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();

  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [vouchers, setVouchers] = useState([]);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    if (!open) return;

    const loadOptions = async () => {
      try {
        const [vRes, pRes] = await Promise.all([
          callFetchAllVouchers("?page=1&size=100"),
          callFetchAllProcut("page=1&size=100"),
        ]);
        setVouchers(vRes?.data?.results || []);
        setProducts(pRes?.data?.results || []);
      } catch (error) {
        console.error("Failed to load popup form options:", error);
      }
    };
    loadOptions();

    if (initialData) {
      setImageUrl(initialData.imageUrl || "");
      form.setFieldsValue({
        title: initialData.title,
        description: initialData.description,
        imageUrl: initialData.imageUrl,
        voucherIds: (initialData.vouchers || []).map((v) => v.id),
        productIds: (initialData.products || []).map((p) => p.id),
        ctaText: initialData.ctaText,
        ctaUrl: initialData.ctaUrl,
        priority: initialData.priority ?? 0,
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
        priority: 0,
        active: true,
        voucherIds: [],
        productIds: [],
      });
    }
  }, [open, initialData, form]);

  const handleUpload = async ({ file, onSuccess: uploadOk, onError: uploadErr }) => {
    setUploading(true);
    try {
      const res = await callUploadImage(file, "food-order/popups");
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
      description: values.description || null,
      imageUrl: imageUrl || null,
      ctaText: values.ctaText || null,
      ctaUrl: values.ctaUrl || null,
      priority: values.priority ?? 0,
      active: values.active ?? true,
      startAt: startMoment ? startMoment.toISOString() : null,
      endAt: endMoment ? endMoment.toISOString() : null,
      voucherIds: values.voucherIds || [],
      productIds: values.productIds || [],
    };

    try {
      const res = initialData
        ? await callUpdatePopup(initialData.id, payload)
        : await callCreatePopup(payload);

      if (res && res.data) {
        message.success(
          initialData ? t("admin.popup.updateSuccess") : t("admin.popup.createSuccess"),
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
      title={initialData ? t("admin.popup.updateModalTitle") : t("admin.popup.createModalTitle")}
      open={open}
      onOk={() => form.submit()}
      onCancel={onClose}
      confirmLoading={submitting}
      okText={initialData ? t("common.update") : t("common.create")}
      cancelText={t("common.cancel")}
      width={680}
      maskClosable={false}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item
          label={t("admin.popup.titleLabel")}
          name="title"
          rules={[{ required: true, message: t("admin.popup.titleRequired") }]}
        >
          <Input />
        </Form.Item>

        <Form.Item label={t("admin.popup.descriptionLabel")} name="description">
          <Input.TextArea rows={3} />
        </Form.Item>

        <Form.Item label={t("admin.popup.imageLabel")} name="imageUrl">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Upload
              listType="picture-card"
              showUploadList={false}
              customRequest={handleUpload}
              accept="image/*"
            >
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt="popup"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <div>
                  {uploading ? <LoadingOutlined /> : <PlusOutlined />}
                  <div style={{ marginTop: 8 }}>{t("admin.product.uploadBtn")}</div>
                </div>
              )}
            </Upload>
            {imageUrl && (
              <Button
                danger
                icon={<DeleteOutlined />}
                onClick={() => {
                  setImageUrl("");
                  form.setFieldValue("imageUrl", null);
                }}
              >
                {t("common.delete")}
              </Button>
            )}
          </div>
        </Form.Item>

        <Form.Item label={t("admin.popup.vouchersLabel")} name="voucherIds">
          <Select
            mode="multiple"
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder={t("admin.popup.vouchersPlaceholder")}
            options={vouchers.map((v) => ({
              value: v.id,
              label: `${v.code} (-${v.percentDiscount}% | ${v.status})`,
            }))}
          />
        </Form.Item>

        <Form.Item label={t("admin.popup.productsLabel")} name="productIds">
          <Select
            mode="multiple"
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder={t("admin.popup.productsPlaceholder")}
            options={products.map((p) => ({
              value: p.id,
              label: `${p.name} (${p.price?.toLocaleString("vi-VN")}đ)`,
            }))}
          />
        </Form.Item>

        <Form.Item label={t("admin.popup.ctaTextLabel")} name="ctaText">
          <Input placeholder={t("admin.popup.ctaTextPlaceholder")} />
        </Form.Item>

        <Form.Item label={t("admin.popup.ctaUrlLabel")} name="ctaUrl">
          <Input placeholder={t("admin.popup.ctaUrlPlaceholder")} />
        </Form.Item>

        <Form.Item label={t("admin.popup.priorityLabel")} name="priority">
          <InputNumber min={0} style={{ width: "100%" }} />
        </Form.Item>

        <Form.Item label={t("admin.popup.scheduleLabel")} name="schedule">
          <RangePicker showTime style={{ width: "100%" }} format="DD/MM/YYYY HH:mm" />
        </Form.Item>

        <Form.Item
          label={t("admin.popup.activeLabel")}
          name="active"
          valuePropName="checked"
        >
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default PopupModalForm;

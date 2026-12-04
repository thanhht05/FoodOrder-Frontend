import { useEffect, useState } from "react";
import {
  Button,
  Col,
  Image,
  Input,
  Popconfirm,
  Row,
  Space,
  Switch,
  Table,
  Tag,
  message,
  notification,
} from "antd";
import { PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import {
  callDeleteBanner,
  callFetchAllBanners,
  callUpdateBannerStatus,
} from "../../../services/api";
import { useTranslation } from "../../../i18n";
import BannerModalForm from "./BannerModalForm";

const BannerTable = () => {
  const { t } = useTranslation();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;
  const [total, setTotal] = useState(0);
  const [searchTitle, setSearchTitle] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);

  const fetchBanners = async () => {
    setLoading(true);
    try {
      let query = `?page=${currentPage}&size=${pageSize}`;
      if (searchTitle.trim()) {
        query += `&title=${encodeURIComponent(searchTitle.trim())}`;
      }
      const res = await callFetchAllBanners(query);
      if (res && res.data) {
        setBanners(res.data.results || []);
        setTotal(res.data.meta?.totalElements || 0);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
  }, [currentPage, searchTitle]);

  const handleToggleStatus = async (checked, record) => {
    const res = await callUpdateBannerStatus(record.id, checked);
    if (res && res.data) {
      message.success(
        checked ? t("admin.banner.toggleActiveSuccess") : t("admin.banner.toggleInactiveSuccess"),
      );
      fetchBanners();
    } else {
      message.error(t("common.errorTitle"));
    }
  };

  const handleDelete = async (id) => {
    const res = await callDeleteBanner(id);
    if (res && !res.error) {
      message.success(t("admin.banner.deleteSuccess"));
      fetchBanners();
    } else {
      notification.error({
        message: t("common.errorTitle"),
        description: res?.message,
      });
    }
  };

  const renderTarget = (record) => {
    switch (record.targetType) {
      case "VOUCHER":
        return (
          <Tag color="gold">
            {t("admin.banner.targetVoucher")}: {record.voucher?.code || "-"}
          </Tag>
        );
      case "PRODUCT":
        return (
          <Tag color="blue">
            {t("admin.banner.targetProduct")}: {record.product?.name || "-"}
          </Tag>
        );
      case "CATEGORY":
        return (
          <Tag color="green">
            {t("admin.banner.targetCategory")}: {record.category?.name || "-"}
          </Tag>
        );
      case "URL":
        return <Tag color="purple">URL: {record.targetValue || "-"}</Tag>;
      default:
        return <Tag>{t("admin.banner.targetNone")}</Tag>;
    }
  };

  const columns = [
    {
      title: t("admin.banner.colImage"),
      dataIndex: "imageUrl",
      width: 120,
      render: (url) => (
        <Image src={url} width={96} height={54} style={{ objectFit: "cover", borderRadius: 6 }} />
      ),
    },
    {
      title: t("admin.banner.colTitle"),
      dataIndex: "title",
      render: (text, record) => (
        <div>
          <div style={{ fontWeight: 600 }}>{text}</div>
          {record.subtitle && (
            <div style={{ fontSize: 12, color: "#6b7280" }}>{record.subtitle}</div>
          )}
        </div>
      ),
    },
    {
      title: t("admin.banner.colTarget"),
      key: "target",
      render: (_, record) => renderTarget(record),
    },
    {
      title: t("admin.banner.colOrder"),
      dataIndex: "displayOrder",
      width: 90,
      align: "center",
    },
    {
      title: t("admin.banner.colSchedule"),
      key: "schedule",
      render: (_, record) => {
        if (!record.startAt && !record.endAt) {
          return <span style={{ color: "#6b7280" }}>{t("admin.banner.alwaysActive")}</span>;
        }
        const start = record.startAt ? dayjs(record.startAt).format("DD/MM/YYYY HH:mm") : "...";
        const end = record.endAt ? dayjs(record.endAt).format("DD/MM/YYYY HH:mm") : "...";
        return (
          <span style={{ fontSize: 12 }}>
            {start} → {end}
          </span>
        );
      },
    },
    {
      title: t("admin.banner.colStatus"),
      dataIndex: "active",
      width: 100,
      render: (active, record) => (
        <Switch checked={active} onChange={(checked) => handleToggleStatus(checked, record)} />
      ),
    },
    {
      title: t("admin.banner.colActions"),
      key: "actions",
      width: 160,
      render: (_, record) => (
        <Space>
          <Button
            size="small"
            onClick={() => {
              setEditingBanner(record);
              setModalOpen(true);
            }}
          >
            {t("common.edit")}
          </Button>
          <Popconfirm
            title={t("admin.banner.deleteTitle")}
            description={t("admin.banner.deleteConfirmDesc")}
            onConfirm={() => handleDelete(record.id)}
            okText={t("common.yes")}
            cancelText={t("common.no")}
          >
            <Button size="small" danger>
              {t("common.delete")}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Row gutter={[20, 20]}>
      <Col span={24}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <Input.Search
            placeholder={t("admin.banner.searchPlaceholder")}
            allowClear
            style={{ maxWidth: 320 }}
            onSearch={(val) => {
              setCurrentPage(1);
              setSearchTitle(val);
            }}
          />
          <Space>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setEditingBanner(null);
                setModalOpen(true);
              }}
            >
              {t("common.add")}
            </Button>
            <Button icon={<ReloadOutlined />} onClick={fetchBanners} />
          </Space>
        </div>

        <Table
          title={() => <strong>{t("admin.banner.tableTitle")}</strong>}
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={banners}
          pagination={{
            current: currentPage,
            pageSize,
            total,
            onChange: (page) => setCurrentPage(page),
          }}
        />
      </Col>

      <BannerModalForm
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingBanner}
        onSuccess={fetchBanners}
      />
    </Row>
  );
};

export default BannerTable;

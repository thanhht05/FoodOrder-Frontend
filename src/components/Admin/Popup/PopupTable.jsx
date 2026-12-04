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
  callDeletePopup,
  callFetchAllPopups,
  callUpdatePopupStatus,
} from "../../../services/api";
import { useTranslation } from "../../../i18n";
import PopupModalForm from "./PopupModalForm";

const PopupTable = () => {
  const { t } = useTranslation();
  const [popups, setPopups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;
  const [total, setTotal] = useState(0);
  const [searchTitle, setSearchTitle] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPopup, setEditingPopup] = useState(null);

  const fetchPopups = async () => {
    setLoading(true);
    try {
      let query = `?page=${currentPage}&size=${pageSize}`;
      if (searchTitle.trim()) {
        query += `&title=${encodeURIComponent(searchTitle.trim())}`;
      }
      const res = await callFetchAllPopups(query);
      if (res && res.data) {
        setPopups(res.data.results || []);
        setTotal(res.data.meta?.totalElements || 0);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPopups();
  }, [currentPage, searchTitle]);

  const handleToggleStatus = async (checked, record) => {
    const res = await callUpdatePopupStatus(record.id, checked);
    if (res && res.data) {
      message.success(
        checked ? t("admin.popup.toggleActiveSuccess") : t("admin.popup.toggleInactiveSuccess"),
      );
      fetchPopups();
    } else {
      message.error(t("common.errorTitle"));
    }
  };

  const handleDelete = async (id) => {
    const res = await callDeletePopup(id);
    if (res && !res.error) {
      message.success(t("admin.popup.deleteSuccess"));
      fetchPopups();
    } else {
      notification.error({
        message: t("common.errorTitle"),
        description: res?.message,
      });
    }
  };

  const columns = [
    {
      title: t("admin.popup.colImage"),
      dataIndex: "imageUrl",
      width: 110,
      render: (url) =>
        url ? (
          <Image src={url} width={88} height={50} style={{ objectFit: "cover", borderRadius: 6 }} />
        ) : (
          <span style={{ color: "#9ca3af" }}>-</span>
        ),
    },
    {
      title: t("admin.popup.colTitle"),
      dataIndex: "title",
      render: (text, record) => (
        <div>
          <div style={{ fontWeight: 600 }}>{text}</div>
          {record.description && (
            <div
              style={{
                fontSize: 12,
                color: "#6b7280",
                maxWidth: 280,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {record.description}
            </div>
          )}
        </div>
      ),
    },
    {
      title: t("admin.popup.colContent"),
      key: "content",
      render: (_, record) => (
        <Space size={4} wrap>
          <Tag color="volcano">
            {t("admin.popup.voucherCount", { count: record.vouchers?.length || 0 })}
          </Tag>
          <Tag color="blue">
            {t("admin.popup.productCount", { count: record.products?.length || 0 })}
          </Tag>
        </Space>
      ),
    },
    {
      title: t("admin.popup.colPriority"),
      dataIndex: "priority",
      width: 90,
      align: "center",
    },
    {
      title: t("admin.popup.colSchedule"),
      key: "schedule",
      render: (_, record) => {
        if (!record.startAt && !record.endAt) {
          return <span style={{ color: "#6b7280" }}>{t("admin.popup.alwaysActive")}</span>;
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
      title: t("admin.popup.colStatus"),
      dataIndex: "active",
      width: 100,
      render: (active, record) => (
        <Switch checked={active} onChange={(checked) => handleToggleStatus(checked, record)} />
      ),
    },
    {
      title: t("admin.popup.colActions"),
      key: "actions",
      width: 160,
      render: (_, record) => (
        <Space>
          <Button
            size="small"
            onClick={() => {
              setEditingPopup(record);
              setModalOpen(true);
            }}
          >
            {t("common.edit")}
          </Button>
          <Popconfirm
            title={t("admin.popup.deleteTitle")}
            description={t("admin.popup.deleteConfirmDesc")}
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
            placeholder={t("admin.popup.searchPlaceholder")}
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
                setEditingPopup(null);
                setModalOpen(true);
              }}
            >
              {t("common.add")}
            </Button>
            <Button icon={<ReloadOutlined />} onClick={fetchPopups} />
          </Space>
        </div>

        <Table
          title={() => <strong>{t("admin.popup.tableTitle")}</strong>}
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={popups}
          pagination={{
            current: currentPage,
            pageSize,
            total,
            onChange: (page) => setCurrentPage(page),
          }}
        />
      </Col>

      <PopupModalForm
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingPopup}
        onSuccess={fetchPopups}
      />
    </Row>
  );
};

export default PopupTable;

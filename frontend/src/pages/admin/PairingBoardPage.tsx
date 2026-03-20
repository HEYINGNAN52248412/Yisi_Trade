import { useEffect, useState } from "react";
import { Button, Modal, Spin, Empty, Tag, Typography, message } from "antd";
import { CheckCircleOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { getPairingBoard, matchOrder } from "../../api/orders";
import type { PairingBoardData } from "../../types";

const { Title } = Typography;

export default function AdminPairingBoardPage() {
  const { t } = useTranslation();
  const [data, setData] = useState<PairingBoardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [matchingCell, setMatchingCell] = useState<{ buyIntentId: string; sellIntentId: string; buyLabel: string; sellLabel: string } | null>(null);
  const [confirming, setConfirming] = useState(false);

  const load = async () => { setLoading(true); try { setData(await getPairingBoard()); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);

  const handleMatch = async () => {
    if (!matchingCell) return;
    setConfirming(true);
    try { await matchOrder(matchingCell.buyIntentId, matchingCell.sellIntentId); message.success(t("admin.matchCreated")); setMatchingCell(null); load(); }
    catch { message.error(t("admin.matchFailed")); }
    finally { setConfirming(false); }
  };

  if (loading) return <div style={{ textAlign: "center", padding: 64 }}><Spin size="large" /></div>;
  if (!data || (data.buyIntents.length === 0 && data.sellIntents.length === 0)) {
    return <div><Title level={2}>{t("admin.pairingBoardTitle")}</Title><Empty description={t("admin.noPendingIntents")} /></div>;
  }

  const matchedPairs = new Set(data.existingMatches.map((m) => `${m.buyIntentId}:${m.sellIntentId}`));

  return (
    <div>
      <Title level={2}>{t("admin.pairingBoardTitle")}</Title>
      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", width: "100%", minWidth: data.sellIntents.length * 160 + 200 }}>
          <thead>
            <tr>
              <th style={{ border: "1px solid #f0f0f0", padding: "12px 8px", background: "#fafafa", minWidth: 180, textAlign: "left" }}>{t("admin.buyVsSell")}</th>
              {data.sellIntents.map((si) => (
                <th key={si.id} style={{ border: "1px solid #f0f0f0", padding: "12px 8px", background: "#fff7e6", minWidth: 140, textAlign: "center", fontSize: 12 }}>
                  <div style={{ fontWeight: 600 }}>{si.seller?.companyName || si.seller?.name}</div>
                  <div style={{ color: "#8c8c8c" }}>{si.product}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.buyIntents.map((bi) => (
              <tr key={bi.id}>
                <td style={{ border: "1px solid #f0f0f0", padding: "12px 8px", background: "#e6f7ff", fontSize: 12 }}>
                  <div style={{ fontWeight: 600 }}>{bi.buyer?.companyName || bi.buyer?.name}</div>
                  <div style={{ color: "#8c8c8c" }}>{bi.product}</div>
                </td>
                {data.sellIntents.map((si) => {
                  const isMatched = matchedPairs.has(`${bi.id}:${si.id}`);
                  return (
                    <td key={si.id} style={{ border: "1px solid #f0f0f0", padding: 8, textAlign: "center", background: isMatched ? "#f6ffed" : "#fff" }}>
                      {isMatched ? (
                        <Tag icon={<CheckCircleOutlined />} color="success">{t("admin.matched")}</Tag>
                      ) : (
                        <Button size="small" type="dashed" onClick={() => setMatchingCell({
                          buyIntentId: bi.id, sellIntentId: si.id,
                          buyLabel: `${bi.buyer?.companyName || bi.buyer?.name} - ${bi.product}`,
                          sellLabel: `${si.seller?.companyName || si.seller?.name} - ${si.product}`,
                        })}>{t("admin.match")}</Button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal title={t("admin.confirmMatch")} open={!!matchingCell} onCancel={() => setMatchingCell(null)} onOk={handleMatch} confirmLoading={confirming} okText={t("admin.createMatch")}>
        {matchingCell && (<div><p>{t("admin.matchBetween")}</p><p><strong>{t("admin.buyer")}:</strong> {matchingCell.buyLabel}</p><p><strong>{t("admin.seller")}:</strong> {matchingCell.sellLabel}</p></div>)}
      </Modal>
    </div>
  );
}

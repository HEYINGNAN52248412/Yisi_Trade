import { Tag } from "antd";
import { TrophyOutlined } from "@ant-design/icons";

export default function TradeCreditBadge({ count }: { count: number }) {
  return (
    <Tag icon={<TrophyOutlined />} color="gold">
      {count}
    </Tag>
  );
}

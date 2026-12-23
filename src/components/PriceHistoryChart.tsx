"use client";

import React from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PriceSnapshot } from "@/types/commerce";
import { formatBRL } from "@/lib/margin-engine";

const SERIES: Array<{
  key: keyof Omit<PriceSnapshot, "date">;
  name: string;
  color: string;
}> = [
  { key: "mlPrice", name: "Mercado Livre", color: "#d97706" },
  { key: "shopeePrice", name: "Shopee", color: "#ea580c" },
  { key: "amazonPrice", name: "Amazon BR", color: "#0284c7" },
  { key: "tiktokPrice", name: "TikTok Shop", color: "#e11d48" },
  { key: "aliexpressPrice", name: "AliExpress", color: "#dc2626" },
  { key: "sheinPrice", name: "Shein", color: "#18181b" },
  { key: "temuPrice", name: "Temu", color: "#f97316" },
];

export function PriceHistoryChart({ data }: { data: PriceSnapshot[] }) {
  const activeSeries = SERIES.filter((s) =>
    data.some((point) => typeof point[s.key] === "number"),
  );

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12, fill: "#64748b" }}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            tickFormatter={(v: number) => `R$ ${v}`}
            tick={{ fontSize: 12, fill: "#64748b" }}
            axisLine={{ stroke: "#cbd5e1" }}
            width={68}
          />
          <Tooltip
            formatter={(value: number | string) => formatBRL(Number(value))}
            contentStyle={{
              borderRadius: 10,
              borderColor: "#e2e8f0",
              fontSize: 12,
              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {activeSeries.map((series) => (
            <Line
              key={series.key}
              type="monotone"
              dataKey={series.key}
              name={series.name}
              stroke={series.color}
              strokeWidth={2.25}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

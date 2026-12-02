import React from "react";
import { Paper, Typography, useTheme } from "@mui/material";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ChartPayload {
  type: "bar" | "line" | "pie";
  title?: string;
  data: Array<{ name: string; value: number; [key: string]: string | number }>;
}

const COLORS = ["#1976d2", "#9c27b0", "#2e7d32", "#ed6c02", "#d32f2f", "#0288d1"];

export const ChartRenderer: React.FC<{ payload: ChartPayload }> = ({ payload }) => {
  const theme = useTheme();
  const chartType = payload.type;
  const data = payload.data || [];

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        my: 1.5,
        bgcolor: theme.palette.mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
      }}
    >
      {payload.title && (
        <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>
          {payload.title}
        </Typography>
      )}
      <ResponsiveContainer width="100%" height={260}>
        {chartType === "line" ? (
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
            <XAxis dataKey="name" stroke={theme.palette.text.secondary} />
            <YAxis stroke={theme.palette.text.secondary} />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="value"
              stroke={theme.palette.primary.main}
              strokeWidth={2.5}
              dot={{ r: 4 }}
            />
          </LineChart>
        ) : chartType === "pie" ? (
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={88}
              label
            >
              {data.map((_, idx) => (
                <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        ) : (
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
            <XAxis dataKey="name" stroke={theme.palette.text.secondary} />
            <YAxis stroke={theme.palette.text.secondary} />
            <Tooltip />
            <Legend />
            <Bar dataKey="value" fill={theme.palette.primary.main} radius={[6, 6, 0, 0]} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </Paper>
  );
};

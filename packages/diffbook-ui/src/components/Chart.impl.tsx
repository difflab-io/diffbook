import * as React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  BarChart,
  AreaChart,
  PieChart,
  Line,
  Bar,
  Area,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export interface ChartSeries {
  key: string;
  label?: string;
  color?: string;
}

export interface ChartProps {
  type: 'line' | 'bar' | 'area' | 'pie';
  data: Record<string, string | number>[];
  series: ChartSeries[];
  xKey?: string;
  nameKey?: string;
  height?: number;
  showLegend?: boolean;
  showGrid?: boolean;
  showAxis?: boolean;
}

/** Return `var(--chart-N)` cycling through the five chart tokens. */
function defaultColor(index: number): string {
  return `var(--chart-${(index % 5) + 1})`;
}

/** Shared axis tick style. */
const AXIS_TICK = { fill: 'var(--muted-foreground)', fontSize: 12 };

/** Shared tooltip content style. */
const TOOLTIP_CONTENT_STYLE: React.CSSProperties = {
  backgroundColor: 'var(--popover)',
  color: 'var(--popover-foreground)',
  border: '1px solid var(--border)',
  borderRadius: '0.375rem',
  fontSize: '0.8125rem',
};

function CartesianChart({
  type,
  data,
  series,
  xKey = 'name',
  height = 320,
  showLegend = true,
  showGrid = true,
  showAxis = true,
}: Omit<ChartProps, 'nameKey'>) {
  const ChartContainer =
    type === 'line' ? LineChart : type === 'bar' ? BarChart : AreaChart;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ChartContainer data={data}>
        {showGrid && (
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
        )}
        {showAxis && (
          <XAxis dataKey={xKey} tick={AXIS_TICK} stroke="var(--border)" />
        )}
        {showAxis && <YAxis tick={AXIS_TICK} stroke="var(--border)" />}
        <Tooltip contentStyle={TOOLTIP_CONTENT_STYLE} />
        {showLegend && (
          <Legend
            wrapperStyle={{ fontSize: '0.8125rem', color: 'var(--muted-foreground)' }}
          />
        )}
        {series.map((s, i) => {
          const color = s.color ?? defaultColor(i);
          const name = s.label ?? s.key;
          if (type === 'line') {
            return (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={name}
                stroke={color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            );
          }
          if (type === 'bar') {
            return (
              <Bar key={s.key} dataKey={s.key} name={name} fill={color} />
            );
          }
          // area
          return (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={name}
              stroke={color}
              fill={color}
              fillOpacity={0.2}
            />
          );
        })}
      </ChartContainer>
    </ResponsiveContainer>
  );
}

function PieChartRenderer({
  data,
  series,
  nameKey = 'name',
  height = 320,
  showLegend = true,
}: Pick<ChartProps, 'data' | 'series' | 'nameKey' | 'height' | 'showLegend'>) {
  const valueKey = series[0]?.key ?? 'value';

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          dataKey={valueKey}
          nameKey={nameKey}
          cx="50%"
          cy="50%"
          outerRadius="70%"
          label
        >
          {data.map((_entry, i) => (
            <Cell
              key={`cell-${String(i)}`}
              fill={series[i]?.color ?? defaultColor(i)}
            />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_CONTENT_STYLE} />
        {showLegend && (
          <Legend
            wrapperStyle={{ fontSize: '0.8125rem', color: 'var(--muted-foreground)' }}
          />
        )}
      </PieChart>
    </ResponsiveContainer>
  );
}

export default function Chart(props: ChartProps) {
  const { type, ...rest } = props;

  return (
    <div className="not-prose my-4">
      {type === 'pie' ? (
        <PieChartRenderer {...rest} />
      ) : (
        <CartesianChart type={type} {...rest} />
      )}
    </div>
  );
}

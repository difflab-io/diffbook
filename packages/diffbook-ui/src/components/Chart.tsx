import * as React from 'react';
import { Island } from '../lib/island.js';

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

/**
 * MDX-map wrapper for the Chart island. Renders an `<Island>` placeholder at
 * SSR time; the client entry lazy-loads the real Recharts implementation and
 * hydrates it. Props must be JSON-serializable (they are — pure data).
 */
export function Chart(props: ChartProps) {
  const { height = 320 } = props;

  return (
    <Island name="Chart" props={props}>
      <div
        className="my-4 flex items-center justify-center rounded-md border border-border bg-muted/40"
        style={{ height }}
      >
        <span className="text-sm text-muted-foreground">Loading chart...</span>
      </div>
    </Island>
  );
}

export default Chart;

import React from 'react';

export interface LatencySparklineProps {
  dataPoints?: number[];
  avgLatencyMs?: number;
  height?: number;
  strokeColor?: string;
}

export const LatencySparkline: React.FC<LatencySparklineProps> = ({
  dataPoints,
  avgLatencyMs = 142,
  height = 80,
  strokeColor = '#508beb',
}) => {
  // Use provided data points or generate realistic sparkline points
  const points =
    dataPoints && dataPoints.length >= 5
      ? dataPoints
      : [60, 62, 61, 63, 61, 60, 57, 18, 48, 58, 60, 60];

  const min = Math.min(...points);
  const max = Math.max(...points, 1);
  const range = max - min || 1;

  const width = 600;
  const svgHeight = height;
  const padding = 10;
  const drawHeight = svgHeight - padding * 2;

  // Map data points to SVG coordinates
  const coords = points.map((p, idx) => {
    const x = (idx / (points.length - 1)) * width;
    // Lower latency is higher on the chart (smaller y)
    const y = padding + drawHeight - ((p - min) / range) * drawHeight;
    return { x, y };
  });

  // Construct smooth path string
  let pathD = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cp1x = p0.x + (p1.x - p0.x) / 2;
    const cp1y = p0.y;
    const cp2x = p0.x + (p1.x - p0.x) / 2;
    const cp2y = p1.y;
    pathD += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p1.x} ${p1.y}`;
  }

  const fillD = `${pathD} L ${width} ${svgHeight} L 0 ${svgHeight} Z`;

  return (
    <div className="w-full flex flex-col justify-between">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-[#c5cdd9]">
          Response time, last 24h
        </span>
        <span className="text-sm font-semibold text-white">
          avg {Math.round(avgLatencyMs)} ms
        </span>
      </div>
      <div className="w-full pt-2 flex items-end">
        <svg
          className="w-full h-20 overflow-visible"
          preserveAspectRatio="none"
          viewBox={`0 0 ${width} ${svgHeight}`}
        >
          <defs>
            <linearGradient id="latencyGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          {/* Filled Area */}
          <path d={fillD} fill="url(#latencyGradient)" />
          {/* Line Curve */}
          <path
            d={pathD}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
};

export default LatencySparkline;

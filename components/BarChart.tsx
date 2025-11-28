import React from 'react';

interface ChartData {
  name: string;
  value: number;
}

interface BarChartProps {
  data: ChartData[];
}

const BarChart: React.FC<BarChartProps> = ({ data }) => {
  if (!data || data.length === 0) {
    return <div className="text-center text-gray-500 py-8">داده‌ای برای نمایش وجود ندارد.</div>;
  }

  const maxValue = Math.max(...data.map(item => item.value), 1);
  const barColor = 'fill-purple-500';

  return (
    <div className="w-full h-64" role="graphics-document" aria-label="نمودار میله‌ای">
      <svg width="100%" height="100%" viewBox={`0 0 100 ${data.length * 12}`} preserveAspectRatio="none">
        <g transform="translate(10, 5)">
          {data.map((item, index) => {
            const barWidth = (item.value / maxValue) * 85;
            const y = index * 12;
            return (
              <g key={item.name} className="bar-group">
                <text x="-5" y={y + 5} dy=".35em" textAnchor="end" className="text-[4px] fill-gray-600 font-sans">
                  {item.name}
                </text>
                <rect
                  x="0"
                  y={y}
                  width={barWidth}
                  height="8"
                  rx="2"
                  className={barColor}
                >
                  <title>{`${item.name}: ${item.value}`}</title>
                </rect>
                <text x={barWidth + 2} y={y + 5} dy=".35em" className="text-[4px] fill-gray-800 font-semibold font-sans">
                  {item.value}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};

export default BarChart;
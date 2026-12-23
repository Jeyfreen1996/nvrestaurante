import { useState } from 'react';
import type { DailyMetricPoint, MarketingChannelMetric } from '../../types/management';
import { formatUYU } from '../../utils/geo';

interface DualBarTrendChartProps {
  data: DailyMetricPoint[];
  mode: 'traffic' | 'revenue';
}

export function DualBarTrendChart({ data, mode }: DualBarTrendChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = Math.max(
    1,
    ...data.map((d) => (mode === 'traffic' ? d.organicViews + d.paidViews : d.adRevenueUYU))
  );

  return (
    <div className="chart-block">
      <div className="bar-chart-grid" role="img" aria-label="Gráfico de evolución temporal">
        {data.map((point, idx) => {
          const isHovered = hoveredIdx === idx;
          if (mode === 'revenue') {
            const pct = Math.max(8, (point.adRevenueUYU / maxVal) * 100);
            return (
              <div
                key={point.label}
                className={`bar-col ${isHovered ? 'is-hovered' : ''}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {isHovered && (
                  <div className="chart-float-tip">
                    <strong>{point.label}</strong>
                    <span>{formatUYU(point.adRevenueUYU)}</span>
                    <small>{point.directions.toLocaleString('es-UY')} visitas</small>
                  </div>
                )}
                <div className="bar-track">
                  <div className="bar-fill bar-fill-accent" style={{ height: `${pct}%` }} />
                </div>
                <span className="bar-x-label">{point.label}</span>
              </div>
            );
          }

          const total = point.organicViews + point.paidViews;
          const totalPct = Math.max(10, (total / maxVal) * 100);
          const paidRatio = total > 0 ? (point.paidViews / total) * 100 : 0;

          return (
            <div
              key={point.label}
              className={`bar-col ${isHovered ? 'is-hovered' : ''}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {isHovered && (
                <div className="chart-float-tip">
                  <strong>{point.label}</strong>
                  <span>Orgánico: {point.organicViews.toLocaleString('es-UY')}</span>
                  <span>Anuncios: {point.paidViews.toLocaleString('es-UY')}</span>
                </div>
              )}
              <div className="bar-track">
                <div className="bar-stack" style={{ height: `${totalPct}%` }}>
                  <div className="bar-seg-paid" style={{ height: `${paidRatio}%` }} />
                  <div className="bar-seg-organic" style={{ height: `${100 - paidRatio}%` }} />
                </div>
              </div>
              <span className="bar-x-label">{point.label}</span>
            </div>
          );
        })}
      </div>

      <div className="chart-legend-row">
        {mode === 'traffic' ? (
          <>
            <span className="legend-item">
              <span className="legend-dot" style={{ background: 'var(--text-primary)' }} />
              Tráfico orgánico mapa
            </span>
            <span className="legend-item">
              <span className="legend-dot" style={{ background: 'var(--accent)' }} />
              Impulso anuncios pagos
            </span>
          </>
        ) : (
          <span className="legend-item">
            <span className="legend-dot" style={{ background: 'var(--accent)' }} />
            Ingresos por pauta publicitaria ($U)
          </span>
        )}
      </div>
    </div>
  );
}

interface FunnelStage {
  label: string;
  value: number;
  accent?: boolean;
}

export function ConversionFunnelChart({ stages }: { stages: FunnelStage[] }) {
  const base = Math.max(1, stages[0]?.value ?? 1);

  return (
    <div className="funnel-list">
      {stages.map((stage, i) => {
        const pctOfTotal = (stage.value / base) * 100;
        const prevVal = i > 0 ? stages[i - 1].value : stage.value;
        const stepRate = prevVal > 0 ? (stage.value / prevVal) * 100 : 100;

        return (
          <div key={stage.label} className="funnel-row">
            <div className="funnel-meta">
              <span className="funnel-label">{stage.label}</span>
              <div className="funnel-numbers">
                <strong>{stage.value.toLocaleString('es-UY')}</strong>
                <span className="funnel-rate">
                  {i === 0 ? '100%' : `${stepRate.toFixed(1)}% del paso previo`}
                </span>
              </div>
            </div>
            <div className="funnel-bar-bg">
              <div
                className={`funnel-bar-fill ${stage.accent ? 'is-accent' : ''}`}
                style={{ width: `${Math.max(4, pctOfTotal)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ChannelDonutChart({ channels }: { channels: MarketingChannelMetric[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const totalVisitors = channels.reduce((sum, c) => sum + c.visitors, 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const segments = channels.reduce<
    Array<{ channel: MarketingChannelMetric; dash: number; offset: number; share: number }>
  >((acc, channel) => {
    const share = totalVisitors > 0 ? channel.visitors / totalVisitors : 0;
    const dash = share * circumference;
    const prevOffset = acc.length > 0 ? acc[acc.length - 1].offset + acc[acc.length - 1].dash : 0;
    acc.push({ channel, dash, offset: prevOffset, share });
    return acc;
  }, []);

  const activeChannel = channels.find((c) => c.id === activeId) ?? null;

  return (
    <div className="donut-layout">
      <div className="donut-svg-wrap">
        <svg viewBox="0 0 156 156" className="donut-svg" aria-label="Distribución por canal de marketing">
          <circle
            cx="78"
            cy="78"
            r={radius}
            fill="none"
            stroke="var(--surface-hover)"
            strokeWidth="16"
          />
          {segments.map(({ channel, dash, offset }) => (
            <circle
              key={channel.id}
              cx="78"
              cy="78"
              r={radius}
              fill="none"
              stroke={channel.color}
              strokeWidth={activeId === channel.id ? 20 : 16}
              strokeDasharray={`${Math.max(0, dash - 2)} ${circumference}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 78 78)"
              style={{ transition: 'stroke-width 0.2s ease', cursor: 'pointer' }}
              onMouseEnter={() => setActiveId(channel.id)}
              onMouseLeave={() => setActiveId(null)}
            />
          ))}
        </svg>

        <div className="donut-center">
          <span className="donut-center-value">
            {activeChannel
              ? `${((activeChannel.visitors / Math.max(1, totalVisitors)) * 100).toFixed(0)}%`
              : `${(totalVisitors / 1000).toFixed(1)}k`}
          </span>
          <span className="donut-center-label">
            {activeChannel ? activeChannel.channel.split(' ')[0] : 'Visitas'}
          </span>
        </div>
      </div>

      <div className="donut-legend">
        {channels.map((c) => {
          const sharePct = ((c.visitors / Math.max(1, totalVisitors)) * 100).toFixed(1);
          return (
            <div
              key={c.id}
              className={`donut-legend-row ${activeId === c.id ? 'is-active' : ''}`}
              onMouseEnter={() => setActiveId(c.id)}
              onMouseLeave={() => setActiveId(null)}
            >
              <span className="legend-dot" style={{ background: c.color }} />
              <span className="donut-channel-name">{c.channel}</span>
              <span className="donut-channel-pct">{sharePct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface SparkAreaChartProps {
  points: { label: string; value: number }[];
  color?: string;
  unitSuffix?: string;
}

export function SparkAreaChart({
  points,
  color = 'var(--accent)',
  unitSuffix = '',
}: SparkAreaChartProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 460;
  const height = 148;
  const padX = 16;
  const padY = 18;

  const maxVal = Math.max(1, ...points.map((p) => p.value));
  const minVal = Math.min(...points.map((p) => p.value)) * 0.78;
  const span = Math.max(1, maxVal - minVal);

  const coords = points.map((p, i) => {
    const x = padX + (i / Math.max(1, points.length - 1)) * (width - padX * 2);
    const y = height - padY - ((p.value - minVal) / span) * (height - padY * 2);
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1]?.x ?? width} ${height - padY} L ${
    coords[0]?.x ?? padX
  } ${height - padY} Z`;

  return (
    <div className="spark-chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} className="spark-svg" preserveAspectRatio="none">
        <defs>
          <linearGradient id="mvdAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#mvdAreaGrad)" />
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((c, idx) => (
          <g key={c.label}>
            <circle
              cx={c.x}
              cy={c.y}
              r={hovered === idx ? 5.5 : 3.5}
              fill="var(--surface-solid)"
              stroke={color}
              strokeWidth="2.5"
              style={{ cursor: 'pointer', transition: 'r 0.15s ease' }}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
            />
          </g>
        ))}
      </svg>

      <div className="spark-x-axis">
        {coords.map((c, idx) => (
          <button
            key={c.label}
            type="button"
            className={`spark-x-tick ${hovered === idx ? 'is-active' : ''}`}
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
          >
            <span>{c.label}</span>
            {hovered === idx && (
              <strong>
                {c.value.toLocaleString('es-UY')}
                {unitSuffix}
              </strong>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

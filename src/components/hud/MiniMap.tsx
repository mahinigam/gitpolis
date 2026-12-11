import React, { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { Map as MapIcon, ChevronDown, ChevronUp } from 'lucide-react';
import type { CityBlueprint, CityLens } from '../../domain/city/types';
import type { CameraTelemetry, CitySceneEngine } from '../../engine/CityScene';

interface MiniMapProps {
  blueprint: CityBlueprint;
  comparisonBlueprint?: CityBlueprint | null;
  engineRef: RefObject<CitySceneEngine | null>;
  activeLens: CityLens;
  selectedDistrictId?: string;
  isNightUI: boolean;
  onFlyToPoint: (x: number, z: number) => void;
  onSelectDistrict: (districtId: string) => void;
}

function lensDotColor(
  district: CityBlueprint['districts'][number],
  lens: CityLens
): string {
  if (lens === 'architecture') return district.accentColor;
  if (lens === 'vitality') {
    if (district.vitality === 'active') return '#10b981';
    if (district.vitality === 'thriving') return '#0ea5e9';
    if (district.vitality === 'dormant') return '#f59e0b';
    return '#64748b';
  }
  if (lens === 'prestige') {
    const s = district.prosperity.prosperityScore;
    if (s >= 72) return '#f59e0b';
    if (s >= 42) return '#f97316';
    return '#64748b';
  }
  // tech_debt
  const h = district.prosperity.maintenanceHealth;
  if (h < 50) return '#ef4444';
  if (h < 78) return '#f59e0b';
  return '#10b981';
}

export const MiniMap: React.FC<MiniMapProps> = ({
  blueprint,
  comparisonBlueprint,
  engineRef,
  activeLens,
  selectedDistrictId,
  isNightUI,
  onFlyToPoint,
  onSelectDistrict,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [telemetry, setTelemetry] = useState<CameraTelemetry | null>(null);

  useEffect(() => {
    if (collapsed) return;
    const poll = () => {
      const next = engineRef.current?.getCameraTelemetry?.();
      if (next) setTelemetry(next);
    };
    poll();
    const id = window.setInterval(poll, 140);
    return () => window.clearInterval(id);
  }, [collapsed, engineRef]);

  const panelClass = isNightUI ? 'glass-panel-dark' : 'glass-panel';
  const subtle = isNightUI ? 'text-slate-300' : 'text-slate-700';

  if (collapsed) {
    return (
      <div className="pointer-events-auto fixed right-3 top-[58px] z-20 sm:right-4">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className={`${panelClass} flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap`}
          title="Show Island Radar Mini-Map"
        >
          <MapIcon className="h-3.5 w-3.5 text-amber-500" />
          <span>Radar</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-70" />
        </button>
      </div>
    );
  }

  const R = blueprint.islandRadius;
  const viewHalf = R * 1.15;
  const size = 172;
  const toSvg = (wx: number, wz: number) => ({
    x: ((wx + viewHalf) / (viewHalf * 2)) * size,
    y: ((wz + viewHalf) / (viewHalf * 2)) * size,
  });

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const nz = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    onFlyToPoint(nx * viewHalf, nz * viewHalf);
  };

  // Camera cone math
  const camPos = telemetry ? toSvg(telemetry.x, telemetry.z) : null;
  const tgtPos = telemetry ? toSvg(telemetry.targetX, telemetry.targetZ) : null;

  return (
    <div
      className={`${panelClass} pointer-events-auto fixed right-3 top-[58px] z-20 hidden w-[196px] flex-col overflow-hidden rounded-3xl p-2.5 shadow-xl sm:right-4 md:flex`}
    >
      <div className="mb-1.5 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          <MapIcon className="h-3.5 w-3.5 text-amber-500" />
          <span className="font-display text-[11px] font-bold">Island Radar</span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title="Collapse Radar"
          className={`rounded-lg p-0.5 cursor-pointer ${subtle} hover:opacity-100`}
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
      </div>

      <svg
        viewBox={`0 0 ${size} ${size}`}
        onClick={handleSvgClick}
        role="img"
        aria-label="Interactive city radar mini-map"
        className="h-[172px] w-[172px] cursor-crosshair rounded-2xl border border-slate-900/10 dark:border-white/10"
        style={{
          background: isNightUI
            ? 'radial-gradient(circle at 50% 50%, #10243d 0%, #091322 100%)'
            : 'radial-gradient(circle at 50% 50%, #2c6d91 0%, #1d4e6b 100%)',
        }}
      >
        {/* Island Disc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={(R / viewHalf) * (size / 2)}
          fill={isNightUI ? '#1b2636' : '#d8d4c8'}
          stroke={isNightUI ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)'}
          strokeWidth={1.5}
        />

        {/* Central Canal Band */}
        <rect
          x={size / 2 - (R / viewHalf) * (size / 2) * 0.94}
          y={size / 2 - 4}
          width={(R / viewHalf) * size * 0.94}
          height={8}
          rx={4}
          fill={isNightUI ? '#164e63' : '#38bdf8'}
          opacity={0.75}
        />

        {/* Twin Island Bridge Pointer */}
        {comparisonBlueprint && (
          <g>
            <line
              x1={size / 2 + (R / viewHalf) * (size / 2) - 4}
              y1={size / 2}
              x2={size - 4}
              y2={size / 2}
              stroke="#fbbf24"
              strokeWidth={2.5}
              strokeDasharray="3 2"
            />
            <circle cx={size - 5} cy={size / 2} r={3} fill="#fbbf24" />
          </g>
        )}

        {/* Central Plaza */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={5.5}
          fill="#f59e0b"
          stroke="#ffffff"
          strokeWidth={1.2}
        />

        {/* District Blocks */}
        {blueprint.districts.map((d) => {
          const p = toSvg(d.x, d.z);
          const w = Math.max(5, (d.width / (viewHalf * 2)) * size);
          const h = Math.max(5, (d.depth / (viewHalf * 2)) * size);
          const isSel = selectedDistrictId === d.id;
          return (
            <rect
              key={d.id}
              x={p.x - w / 2}
              y={p.y - h / 2}
              width={w}
              height={h}
              rx={2}
              fill={lensDotColor(d, activeLens)}
              stroke={isSel ? '#ffffff' : 'rgba(0,0,0,0.25)'}
              strokeWidth={isSel ? 1.8 : 0.7}
              className="cursor-pointer transition-opacity hover:opacity-90"
              onClick={(e) => {
                e.stopPropagation();
                onSelectDistrict(d.id);
              }}
            >
              <title>{`${d.id} (${d.primaryLanguage})`}</title>
            </rect>
          );
        })}

        {/* Live Camera Target & Sight Line */}
        {camPos && tgtPos && (
          <g className="pointer-events-none">
            <line
              x1={Math.max(4, Math.min(size - 4, camPos.x))}
              y1={Math.max(4, Math.min(size - 4, camPos.y))}
              x2={Math.max(4, Math.min(size - 4, tgtPos.x))}
              y2={Math.max(4, Math.min(size - 4, tgtPos.y))}
              stroke="#fbbf24"
              strokeWidth={1.3}
              strokeDasharray="2.5 2"
              opacity={0.9}
            />
            <circle
              cx={Math.max(5, Math.min(size - 5, tgtPos.x))}
              cy={Math.max(5, Math.min(size - 5, tgtPos.y))}
              r={3.2}
              fill="none"
              stroke="#fbbf24"
              strokeWidth={1.5}
            />
          </g>
        )}
      </svg>

      <div className={`mt-1.5 flex items-center justify-between px-1 text-[10px] font-medium ${subtle}`}>
        <span>Click to fly</span>
        <span
          className="font-mono-code font-bold uppercase whitespace-nowrap"
          title={blueprint.biome.label}
        >
          {blueprint.biome.label.split(' ').slice(0, 2).join(' ')}
        </span>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  X,
  Download,
  Star,
  Building2,
  Code2,
  Layers,
  Check,
  Link2,
  Sun,
  Sunset,
  Moon,
  Map as MapIcon,
} from 'lucide-react';
import type { CityBlueprint, PostcardPreset } from '../../domain/city/types';
import type { MunicipalDecisionPlan } from '../../domain/decision/types';

interface PostcardModalProps {
  blueprint: CityBlueprint;
  decisionPlan?: MunicipalDecisionPlan | null;
  snapshotDataUrl: string | null;
  timeOfDay: number;
  selectedDistrictId?: string;
  comparison?: string;
  view: string;
  weather: string;
  onRecapture: (preset: PostcardPreset) => void;
  onClose: () => void;
}

const PRESETS: Array<{ id: PostcardPreset; label: string; icon: React.ReactNode }> = [
  { id: 'current', label: 'Current View', icon: <Sun className="h-3.5 w-3.5" /> },
  { id: 'golden', label: 'Golden Hour', icon: <Sunset className="h-3.5 w-3.5" /> },
  { id: 'night', label: 'Starlit Night', icon: <Moon className="h-3.5 w-3.5" /> },
  { id: 'blueprint', label: 'Blueprint Plan', icon: <MapIcon className="h-3.5 w-3.5" /> },
];

function fmtLOC(loc: number): string {
  if (loc >= 1_000_000) return `${(loc / 1_000_000).toFixed(2)}M`;
  if (loc >= 1_000) return `${(loc / 1_000).toFixed(1)}k`;
  return loc.toLocaleString();
}

export const PostcardModal: React.FC<PostcardModalProps> = ({
  blueprint,
  decisionPlan,
  snapshotDataUrl,
  timeOfDay,
  selectedDistrictId,
  comparison,
  view,
  weather,
  onRecapture,
  onClose,
}) => {
  const [activePreset, setActivePreset] = useState<PostcardPreset>('current');
  const [downloaded, setDownloaded] = useState(false);
  const [copyFallback, setCopyFallback] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const handleSelectPreset = (preset: PostcardPreset) => {
    setActivePreset(preset);
    onRecapture(preset);
  };

  const handleCopyShareLink = async () => {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('autostart', '1');
    url.searchParams.set('user', blueprint.profile.login);
    if (comparison) url.searchParams.set('vs', comparison);
    else url.searchParams.delete('vs');
    const hour =
      activePreset === 'golden'
        ? 17.6
        : activePreset === 'night'
          ? 22.4
          : activePreset === 'blueprint'
            ? 12.8
            : timeOfDay;
    url.searchParams.set('tod', hour.toFixed(1));
    url.searchParams.set('weather', weather);
    if (!comparison && view)
      url.searchParams.set('view', activePreset === 'blueprint' ? 'plan' : view);
    else url.searchParams.delete('view');
    setCopyFallback('');
    if (selectedDistrictId) {
      url.searchParams.set('district', selectedDistrictId);
    } else {
      url.searchParams.delete('district');
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopyFallback(url.toString());
    }
  };

  const handleDownloadPostcard = async () => {
    if (!snapshotDataUrl) return;
    const img = new Image();
    img.src = snapshotDataUrl;
    await img.decode();

    const w = 1400;
    const imgH = 780;
    const footerH = decisionPlan ? 225 : 195;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = imgH + footerH;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#faf7f0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const pad = 28;
    const frameW = w - pad * 2;
    const frameH = imgH - pad;
    const scale = Math.max(frameW / img.width, frameH / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const drawX = pad + (frameW - drawW) / 2;
    const drawY = pad + (frameH - drawH) / 2;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pad, pad, frameW, frameH, 20);
    ctx.clip();
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();

    const fy = imgH + 46;
    ctx.fillStyle = '#18202c';
    ctx.font = '700 40px "Space Grotesk", sans-serif';
    ctx.fillText(decisionPlan?.citySummary.civicTitle || blueprint.cityName, pad + 8, fy);

    ctx.fillStyle = '#b45309';
    ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `@${blueprint.profile.login}  ·  ${blueprint.biome.label}  ·  ${blueprint.citySubtitle}`,
      pad + 8,
      fy + 32
    );

    if (decisionPlan) {
      ctx.fillStyle = '#475569';
      ctx.font = 'italic 500 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`"${decisionPlan.citySummary.foundingMotto}"`, pad + 8, fy + 60);
    }

    let lx = pad + 8;
    const barY = decisionPlan ? fy + 82 : fy + 56;
    const barW = 540;
    for (const l of blueprint.stats.languageBreakdown.slice(0, 6)) {
      const segW = Math.max(10, (l.percentage / 100) * barW);
      ctx.fillStyle = l.color;
      ctx.fillRect(lx, barY, segW, 10);
      lx += segW + 2;
    }

    ctx.fillStyle = '#64748b';
    ctx.font = '500 15px "JetBrains Mono", monospace';
    const langLabels = blueprint.stats.languageBreakdown
      .slice(0, 4)
      .map((l) => `${l.language} ${Math.round(l.percentage)}%`)
      .join('   ·   ');
    ctx.fillText(langLabels, pad + 8, barY + 34);

    const statsText = [
      `${blueprint.districts.length} REPO DISTRICTS`,
      `${blueprint.stats.totalBuildings} COMMIT STRUCTURES`,
      `~${fmtLOC(blueprint.stats.totalEstimatedLOC)} LINES OF CODE`,
      `${blueprint.stats.totalStars.toLocaleString()} GITHUB STARS`,
    ];
    ctx.textAlign = 'right';
    ctx.fillStyle = '#334155';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    statsText.forEach((line, idx) => {
      ctx.fillText(line, w - pad - 8, fy - 4 + idx * 28);
    });

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText('GENERATED WITH GITPOLIS', w - pad - 8, barY + 34);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `gitpolis-${blueprint.profile.login}-${activePreset}.png`;
    a.click();
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[92dvh] overflow-auto rounded-3xl border border-white/25 bg-[#faf7f0] text-slate-900 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Postcard Modal"
          className="absolute right-4 top-4 z-10 rounded-full bg-slate-900/80 p-2 text-white hover:bg-slate-900 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Live 3D Frame */}
        <div className="p-4 pb-0">
          <div className="overflow-hidden rounded-2xl bg-slate-900 shadow-inner aspect-[16/9]">
            {snapshotDataUrl ? (
              <img
                src={snapshotDataUrl}
                alt={blueprint.cityName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Capturing city vista…
              </div>
            )}
          </div>

          {/* Preset Lighting / View Selector */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                    activePreset === preset.id
                      ? 'border-amber-600 bg-amber-600 text-white shadow-xs'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {preset.icon}
                  {preset.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-800 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Link2 className="h-3.5 w-3.5" />
              )}
              {copiedLink ? 'Link Copied' : 'Copy Share Link'}
            </button>
            {copyFallback && (
              <input
                aria-label="Share link"
                className="w-full text-sm"
                readOnly
                value={copyFallback}
                onFocus={(e) => e.target.select()}
              />
            )}
          </div>
        </div>

        {/* Archival Postcard Plaque */}
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-amber-500/15 px-2.5 py-0.5 font-mono-code text-[10.5px] font-bold uppercase tracking-wider text-amber-800">
                  GitPolis Architectural Postcard
                </span>
                <span className="font-mono-code text-[10.5px] font-semibold text-slate-600">
                  {blueprint.biome.label}
                </span>
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-bold tracking-tight">
                {decisionPlan?.citySummary.civicTitle || blueprint.cityName}
              </h2>
              <p className="text-xs font-medium text-slate-600">
                @{blueprint.profile.login} · {blueprint.citySubtitle}
              </p>
              {decisionPlan && (
                <p className="mt-1 text-xs italic text-amber-900">
                  &ldquo;{decisionPlan.citySummary.foundingMotto}&rdquo;
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleDownloadPostcard}
              className="flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow transition hover:bg-amber-600 cursor-pointer whitespace-nowrap"
            >
              {downloaded ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {downloaded ? 'Saved Postcard PNG' : 'Download Postcard PNG'}
            </button>
          </div>

          {/* Stats Strip */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-2xl bg-slate-900/[0.04] p-2.5">
              <div className="flex items-center gap-1 text-[10.5px] text-slate-600">
                <Layers className="h-3 w-3" /> Repo Districts
              </div>
              <div className="mt-0.5 font-mono-code text-sm font-bold">
                {blueprint.districts.length}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-900/[0.04] p-2.5">
              <div className="flex items-center gap-1 text-[10.5px] text-slate-600">
                <Building2 className="h-3 w-3" /> Structures
              </div>
              <div className="mt-0.5 font-mono-code text-sm font-bold">
                {blueprint.stats.totalBuildings}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-900/[0.04] p-2.5">
              <div className="flex items-center gap-1 text-[10.5px] text-slate-600">
                <Code2 className="h-3 w-3" /> Est. LOC
              </div>
              <div className="mt-0.5 font-mono-code text-sm font-bold">
                ~{fmtLOC(blueprint.stats.totalEstimatedLOC)}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-900/[0.04] p-2.5">
              <div className="flex items-center gap-1 text-[10.5px] text-slate-600">
                <Star className="h-3 w-3 text-amber-500" /> Stars
              </div>
              <div className="mt-0.5 font-mono-code text-sm font-bold">
                {blueprint.stats.totalStars.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Language Skyline Bar */}
          <div className="mt-4">
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-200">
              {blueprint.stats.languageBreakdown.map((l) => (
                <div
                  key={l.language}
                  style={{ width: `${Math.max(3, l.percentage)}%`, backgroundColor: l.color }}
                />
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-700">
              {blueprint.stats.languageBreakdown.slice(0, 6).map((l) => (
                <span key={l.language} className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: l.color }} />
                  <span className="font-semibold">{l.language}</span>
                  <span className="font-mono-code text-[10px] text-slate-500">
                    {Math.round(l.percentage)}%
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

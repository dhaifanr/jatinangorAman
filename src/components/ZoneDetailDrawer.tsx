"use client";

import { AlertTriangle, Shield, X } from "lucide-react";
import {
  CriterionSpec,
  MapMode,
  ZoneData,
  formatDecimal,
  getLivingPalette,
  getOverallPalette,
  getStatusPalette,
  getZonePaletteByMode,
} from "@/lib/zones";

interface ZoneDetailDrawerProps {
  zone: ZoneData;
  allZones: ZoneData[];
  criteria: CriterionSpec[];
  mapMode: MapMode;
  onClose: () => void;
  onSelectZone: (code: string) => void;
}

export default function ZoneDetailDrawer({
  zone,
  allZones,
  criteria,
  mapMode,
  onClose,
  onSelectZone,
}: ZoneDetailDrawerProps) {
  const activePalette = getZonePaletteByMode(zone, mapMode);
  const safetyPalette = getStatusPalette(zone.zoneStatus);
  const livingPalette = getLivingPalette(zone.livingStatus);
  const overallPalette = getOverallPalette(zone.overallStatus);

  const sortedByTopsis = [...allZones].sort(
    (a, b) => a.topsisRank - b.topsisRank
  );

  const criteriaRows = [
    {
      spec: criteria[0],
      valueText: `Rp ${formatDecimal(zone.metrics.c1_harga_juta)} jt/thn`,
      percent: Math.min(100, Math.round((zone.metrics.c1_harga_juta / 22) * 100)),
      barColor: "bg-slate-600",
      valueColor: "text-slate-900",
    },
    {
      spec: criteria[1],
      valueText: `${formatDecimal(zone.metrics.c2_jarak_km)} km`,
      percent: Math.min(100, Math.round((zone.metrics.c2_jarak_km / 2.4) * 100)),
      barColor: zone.metrics.c2_jarak_km <= 1.7 ? "bg-emerald-500" : "bg-slate-500",
      valueColor:
        zone.metrics.c2_jarak_km <= 1.7 ? "text-emerald-700" : "text-slate-900",
    },
    {
      spec: criteria[2],
      valueText: `${formatDecimal(zone.metrics.c3_fasilitas, 1)} / 5,0`,
      percent: Math.round((zone.metrics.c3_fasilitas / 5) * 100),
      barColor: "bg-blue-500",
      valueColor: "text-slate-900",
    },
    {
      spec: criteria[3],
      valueText: `${formatDecimal(zone.metrics.c4_keamanan, 1)} / 5,0`,
      percent: Math.round((zone.metrics.c4_keamanan / 5) * 100),
      barColor:
        zone.zoneStatus === "aman"
          ? "bg-emerald-500"
          : zone.zoneStatus === "kurang_aman"
          ? "bg-amber-500"
          : "bg-red-500",
      valueColor:
        zone.zoneStatus === "aman"
          ? "text-emerald-700"
          : zone.zoneStatus === "kurang_aman"
          ? "text-amber-700"
          : "text-red-700",
    },
    {
      spec: criteria[4],
      valueText: `${formatDecimal(zone.metrics.c5_kebisingan, 1)} / 5,0`,
      percent: Math.round((zone.metrics.c5_kebisingan / 5) * 100),
      barColor:
        zone.metrics.c5_kebisingan >= 3.2 ? "bg-amber-500" : "bg-indigo-500",
      valueColor:
        zone.metrics.c5_kebisingan >= 3.2 ? "text-amber-700" : "text-slate-900",
    },
  ];

  return (
    <aside
      aria-label={`Detail kawasan ${zone.name}`}
      className="fixed bottom-0 left-0 right-0 z-30 flex max-h-[76dvh] flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl md:bottom-4 md:left-[344px] md:right-4 md:max-h-[56dvh] md:rounded-2xl lg:left-auto lg:top-4 lg:max-h-none lg:w-[372px] xl:right-5 xl:top-5 xl:bottom-5 xl:w-[412px]"
    >
      {/* Header */}
      <div
        className={`bg-gradient-to-r ${activePalette.headerGradient} px-4 pb-3.5 pt-2.5 text-white sm:px-5 lg:pt-4`}
      >
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/40 lg:hidden" />
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex shrink-0 items-center rounded-lg bg-white/20 px-2 py-1 text-xs font-extrabold tracking-wide text-white">
              {zone.code}
            </span>
            <h2 className="truncate text-sm font-bold text-white sm:text-base lg:text-[17px]">
              {zone.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel detail kawasan"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white transition hover:bg-white/25 active:scale-95 cursor-pointer lg:h-9 lg:w-9"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-white/90">
          <Shield className="h-3.5 w-3.5 shrink-0" />
          <span className="line-clamp-2 sm:truncate">{zone.overallVerdict}</span>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="pb-safe flex-1 space-y-3.5 overflow-y-auto p-4 lg:p-5">
        {/* 3 Category Strip: Keamanan | Kelayakan | Overall */}
        <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-center">
            <p className="text-[10px] font-semibold text-slate-500">
              1. Keamanan
            </p>
            <span
              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${safetyPalette.badgeBg} ${safetyPalette.badgeText}`}
            >
              {zone.zoneLabel}
            </span>
            <p className="mt-1 text-[10px] font-bold text-slate-700">
              Rank #{zone.safetyRank} (C4: {formatDecimal(zone.metrics.c4_keamanan, 1)})
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-center">
            <p className="text-[10px] font-semibold text-slate-500">
              2. Kelayakan
            </p>
            <span
              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${livingPalette.badgeBg} ${livingPalette.badgeText}`}
            >
              {zone.livingLabel}
            </span>
            <p className="mt-1 text-[10px] font-bold text-slate-700">
              Rank #{zone.livingRank} (Li: {formatDecimal(zone.livingScore, 3)})
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-center">
            <p className="text-[10px] font-semibold text-slate-500">
              3. Overall
            </p>
            <span
              className={`mt-1 inline-block truncate max-w-full rounded-full px-2 py-0.5 text-[10px] font-bold ${overallPalette.badgeBg} ${overallPalette.badgeText}`}
            >
              {zone.overallStatus === "aman_dan_layak"
                ? "Aman & Layak"
                : zone.overallStatus === "kompromi"
                ? "Kompromi"
                : "Kurang Optimal"}
            </span>
            <p className="mt-1 text-[10px] font-bold text-slate-700">
              Rank #{zone.topsisRank} (Vi: {formatDecimal(zone.topsisScore, 4)})
            </p>
          </div>
        </div>

        {/* 2x2 KPI Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          <div
            className={`rounded-xl border p-2.5 ${safetyPalette.bannerBg} ${safetyPalette.bannerBorder}`}
          >
            <p className={`text-[10px] font-semibold ${safetyPalette.bannerText}`}>
              Skor Keamanan (C4)
            </p>
            <p className={`mt-0.5 text-base font-extrabold ${safetyPalette.bannerText}`}>
              {formatDecimal(zone.metrics.c4_keamanan, 1)} / 5,0
            </p>
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-2.5">
            <p className="text-[10px] font-semibold text-indigo-800">
              Skor Overall TOPSIS (Vi)
            </p>
            <p className="mt-0.5 text-base font-extrabold text-indigo-950">
              {formatDecimal(zone.topsisScore, 4)}{" "}
              <span className="text-xs font-bold text-indigo-700">
                (#{zone.topsisRank})
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <p className="text-[10px] font-semibold text-slate-500">
              Harga Sewa (C1)
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-900">
              Rp {formatDecimal(zone.metrics.c1_harga_juta)} jt/thn
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5">
            <p className="text-[10px] font-semibold text-emerald-800">
              Jarak Kampus (C2)
            </p>
            <p className="mt-0.5 text-sm font-bold text-emerald-800">
              {formatDecimal(zone.metrics.c2_jarak_km)} km
            </p>
          </div>
        </div>

        {/* 5 Weighted Criteria Bars */}
        <div>
          <p className="mb-2 text-[10px] font-bold tracking-wider text-slate-500">
            RINCIAN 5 KRITERIA AHP-TOPSIS (PAPER V5)
          </p>
          <div className="space-y-2">
            {criteriaRows.map(({ spec, valueText, percent, barColor, valueColor }) => (
              <div key={spec.code} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-700">
                    {spec.code} {spec.name.split(" (")[0]} (
                    {Math.round(spec.ahpWeight * 100)}% |{" "}
                    {spec.type === "benefit" ? "Benefit" : "Cost"})
                  </span>
                  <span className={`font-bold ${valueColor}`}>{valueText}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full ${barColor}`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mini Comparison Bar Chart (6 Zones) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="mb-2 text-[11px] font-bold text-slate-900">
            Perbandingan Skor Overall TOPSIS (Vi) - 6 Kawasan
          </p>
          <div className="space-y-1.5">
            {sortedByTopsis.map((item) => {
              const isCurrent = item.code === zone.code;
              const widthPct = Math.round(item.topsisScore * 100);
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onSelectZone(item.code)}
                  className="flex w-full items-center gap-2 text-left text-[10px] cursor-pointer hover:opacity-90"
                >
                  <span
                    className={`w-28 shrink-0 truncate ${
                      isCurrent
                        ? "font-bold text-slate-950"
                        : "font-medium text-slate-600"
                    }`}
                  >
                    #{item.topsisRank} {item.code} {item.name.split(" (")[0]}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: isCurrent
                          ? activePalette.accentHex
                          : "#94A3B8",
                      }}
                    />
                  </div>
                  <span
                    className={`w-11 shrink-0 text-right tabular-nums ${
                      isCurrent
                        ? "font-bold text-slate-950"
                        : "font-semibold text-slate-600"
                    }`}
                  >
                    {formatDecimal(item.topsisScore, 4)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Profile & Trade-off Callout */}
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>Profil &amp; Catatan Model (Paper v5)</span>
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-amber-950">
            {zone.summary}
          </p>
        </div>
      </div>
    </aside>
  );
}

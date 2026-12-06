"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  Columns3,
  Database,
  Home,
  Info,
  List,
  Minus,
  Plus,
  PlusCircle,
  Search,
  Shield,
  X,
} from "lucide-react";
import type { DataSourceKind } from "@/lib/ahpTopsis";
import {
  CategoryFilter,
  JatinangorDataset,
  MapMode,
  filterAndSortZones,
  formatDecimal,
  getZoneBadgeLabelByMode,
  getZonePaletteByMode,
} from "@/lib/zones";
import type { MapActions } from "./JatinangorMap";
import ZoneDetailDrawer from "./ZoneDetailDrawer";
import MethodologyModal from "./MethodologyModal";
import CategoryBoardModal from "./CategoryBoardModal";
import SurveyInputModal from "./SurveyInputModal";

const JatinangorMap = dynamic(() => import("./JatinangorMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#E7EDF4] text-sm font-semibold text-slate-500">
      Memuat peta interaktif Jatinangor...
    </div>
  ),
});

interface MapExplorerProps {
  dataset: JatinangorDataset;
  dataSource: DataSourceKind;
  dataWarning?: string;
}

export default function MapExplorer({
  dataset: initialDataset,
  dataSource: initialDataSource,
  dataWarning,
}: MapExplorerProps) {
  const router = useRouter();
  const [dataset, setDataset] = useState<JatinangorDataset>(initialDataset);
  const [dataSource, setDataSource] = useState<DataSourceKind>(initialDataSource);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [mapMode, setMapMode] = useState<MapMode>("keamanan");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showCategoryBoard, setShowCategoryBoard] = useState(false);
  const [showSurveyModal, setShowSurveyModal] = useState(false);
  const [showMobileList, setShowMobileList] = useState(false);

  const mapActionsRef = useRef<MapActions | null>(null);

  const handleModeChange = (nextMode: MapMode) => {
    setMapMode(nextMode);
    setCategoryFilter("all");
  };

  const modeFilterChips = useMemo(() => {
    const zones = dataset.zones;
    if (mapMode === "keamanan") {
      return [
        {
          key: "all" as CategoryFilter,
          label: `Semua (${zones.length})`,
          active: "bg-slate-900 text-white border-slate-900",
          idle: "bg-slate-50 text-slate-700 border-slate-200",
        },
        {
          key: "aman" as CategoryFilter,
          label: `Aman (${zones.filter((z) => z.zoneStatus === "aman").length})`,
          active: "bg-emerald-600 text-white border-emerald-600",
          idle: "bg-emerald-50 text-emerald-800 border-emerald-200",
        },
        {
          key: "kurang_aman" as CategoryFilter,
          label: `Kurang (${
            zones.filter((z) => z.zoneStatus === "kurang_aman").length
          })`,
          active: "bg-amber-600 text-white border-amber-600",
          idle: "bg-amber-50 text-amber-800 border-amber-200",
        },
        {
          key: "tidak_aman" as CategoryFilter,
          label: `Tidak (${
            zones.filter((z) => z.zoneStatus === "tidak_aman").length
          })`,
          active: "bg-red-600 text-white border-red-600",
          idle: "bg-red-50 text-red-800 border-red-200",
        },
      ];
    }

    if (mapMode === "kelayakan") {
      return [
        {
          key: "all" as CategoryFilter,
          label: `Semua (${zones.length})`,
          active: "bg-slate-900 text-white border-slate-900",
          idle: "bg-slate-50 text-slate-700 border-slate-200",
        },
        {
          key: "layak" as CategoryFilter,
          label: `Layak (${
            zones.filter((z) => z.livingStatus === "layak").length
          })`,
          active: "bg-emerald-600 text-white border-emerald-600",
          idle: "bg-emerald-50 text-emerald-800 border-emerald-200",
        },
        {
          key: "cukup_layak" as CategoryFilter,
          label: `Cukup (${
            zones.filter((z) => z.livingStatus === "cukup_layak").length
          })`,
          active: "bg-amber-600 text-white border-amber-600",
          idle: "bg-amber-50 text-amber-800 border-amber-200",
        },
        {
          key: "tidak_layak" as CategoryFilter,
          label: `Tidak Layak (${
            zones.filter((z) => z.livingStatus === "tidak_layak").length
          })`,
          active: "bg-red-600 text-white border-red-600",
          idle: "bg-red-50 text-red-800 border-red-200",
        },
      ];
    }

    return [
      {
        key: "all" as CategoryFilter,
        label: `Semua (${zones.length})`,
        active: "bg-slate-900 text-white border-slate-900",
        idle: "bg-slate-50 text-slate-700 border-slate-200",
      },
      {
        key: "aman_dan_layak" as CategoryFilter,
        label: `Aman & Layak (${
          zones.filter((z) => z.overallStatus === "aman_dan_layak").length
        })`,
        active: "bg-emerald-600 text-white border-emerald-600",
        idle: "bg-emerald-50 text-emerald-800 border-emerald-200",
      },
      {
        key: "kompromi" as CategoryFilter,
        label: `Kompromi (${
          zones.filter((z) => z.overallStatus === "kompromi").length
        })`,
        active: "bg-amber-600 text-white border-amber-600",
        idle: "bg-amber-50 text-amber-800 border-amber-200",
      },
      {
        key: "kurang_optimal" as CategoryFilter,
        label: `Kurang Optimal (${
          zones.filter((z) => z.overallStatus === "kurang_optimal").length
        })`,
        active: "bg-red-600 text-white border-red-600",
        idle: "bg-red-50 text-red-800 border-red-200",
      },
    ];
  }, [dataset.zones, mapMode]);

  const filteredZones = useMemo(
    () =>
      filterAndSortZones(dataset.zones, mapMode, categoryFilter, searchQuery),
    [dataset.zones, mapMode, categoryFilter, searchQuery]
  );

  const selectedZone = useMemo(
    () => dataset.zones.find((z) => z.code === selectedCode) ?? null,
    [dataset.zones, selectedCode]
  );

  const topSafetyZone = useMemo(
    () => [...dataset.zones].sort((a, b) => a.safetyRank - b.safetyRank)[0],
    [dataset.zones]
  );

  const topOverallZone = useMemo(
    () => [...dataset.zones].sort((a, b) => a.topsisRank - b.topsisRank)[0],
    [dataset.zones]
  );

  const legendSummary = useMemo(() => {
    const short = (name: string) => name.split(" (")[0];
    const byLiving = (status: string) =>
      dataset.zones
        .filter((z) => z.livingStatus === status)
        .sort((a, b) => a.livingRank - b.livingRank)
        .map((z) => short(z.name))
        .join(", ") || "-";
    const byOverall = (status: string) =>
      dataset.zones
        .filter((z) => z.overallStatus === status)
        .sort((a, b) => a.topsisRank - b.topsisRank)
        .map((z) => `#${z.topsisRank} ${short(z.name)}`)
        .join(", ") || "-";
    return {
      layak: byLiving("layak"),
      cukupLayak: byLiving("cukup_layak"),
      tidakLayak: byLiving("tidak_layak"),
      optimal: byOverall("aman_dan_layak"),
      kompromi: byOverall("kompromi"),
      kurangOptimal: byOverall("kurang_optimal"),
    };
  }, [dataset.zones]);

  const handleSelectZone = (code: string, targetMode?: MapMode) => {
    if (targetMode && targetMode !== mapMode) {
      setMapMode(targetMode);
      setCategoryFilter("all");
    }
    setSelectedCode(code);
    setShowMobileList(false);
  };

  const handleSurveySubmitted = (
    updatedDataset: JatinangorDataset,
    kawasan: string
  ) => {
    setDataset(updatedDataset);
    setDataSource("supabase");
    const matchedZone = updatedDataset.zones.find(
      (z) => z.name.split(" (")[0].toLowerCase() === kawasan.toLowerCase()
    );
    if (matchedZone) {
      setSelectedCode(matchedZone.code);
    }
    router.refresh();
  };

  const renderZoneExplorerBody = () => (
    <>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari kawasan (Ciseke, Cikuda, GKPN...)"
          aria-label="Cari kawasan di Jatinangor"
          className="h-10 w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-9 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            aria-label="Bersihkan pencarian"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-500 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {modeFilterChips.map((chip) => {
          const isSelected = categoryFilter === chip.key;
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => setCategoryFilter(chip.key)}
              className={`min-h-[32px] rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                isSelected ? chip.active : chip.idle
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
        {mapMode === "keamanan"
          ? "URUTAN DAERAH PALING AMAN (SKOR C4)"
          : mapMode === "kelayakan"
          ? "URUTAN KELAYAKAN HUNIAN (LAYAK / TIDAK)"
          : "URUTAN OVERALL: AMAN & LAYAK (AHP-TOPSIS Vi)"}
      </p>

      {/* Kawasan Cards List */}
      <div className="mt-2 flex-1 space-y-2 overflow-y-auto pr-0.5">
        {filteredZones.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
            Kawasan tidak ditemukan.
          </div>
        ) : (
          filteredZones.map((zone) => {
            const palette = getZonePaletteByMode(zone, mapMode);
            const badgeLabel = getZoneBadgeLabelByMode(zone, mapMode);
            const isSelected = selectedCode === zone.code;

            const rankNumber =
              mapMode === "keamanan"
                ? zone.safetyRank
                : mapMode === "kelayakan"
                ? zone.livingRank
                : zone.topsisRank;

            const barPct =
              mapMode === "keamanan"
                ? Math.round((zone.metrics.c4_keamanan / 5) * 100)
                : mapMode === "kelayakan"
                ? Math.round(zone.livingScore * 100)
                : Math.round(zone.topsisScore * 100);

            const barText =
              mapMode === "keamanan"
                ? `Keamanan C4: ${formatDecimal(zone.metrics.c4_keamanan, 1)}/5`
                : mapMode === "kelayakan"
                ? `Skor Kelayakan Li: ${formatDecimal(zone.livingScore, 4)}`
                : `Skor Overall Vi: ${formatDecimal(zone.topsisScore, 4)}`;

            return (
              <button
                key={zone.code}
                type="button"
                onClick={() => handleSelectZone(zone.code)}
                className={`flex min-h-[56px] w-full overflow-hidden rounded-xl border text-left transition cursor-pointer ${
                  isSelected
                    ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900/15"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                }`}
              >
                <span
                  className="w-1.5 shrink-0"
                  style={{ backgroundColor: palette.accentHex }}
                />
                <div className="flex-1 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-bold text-slate-900">
                      #{rankNumber} {zone.code} - {zone.name.split(" (")[0]}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${palette.badgeBg} ${palette.badgeText}`}
                    >
                      {badgeLabel}
                    </span>
                  </div>

                  <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                    Rp {formatDecimal(zone.metrics.c1_harga_juta)} jt/thn |{" "}
                    {formatDecimal(zone.metrics.c2_jarak_km)} km |{" "}
                    {zone.zoneLabel} | {zone.livingLabel}
                  </p>

                  <div className="mt-1.5 flex items-center justify-between gap-3">
                    <span className="text-[10px] font-bold text-slate-700">
                      {barText}
                    </span>
                    <div className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-slate-200 sm:w-24">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${barPct}%`,
                          backgroundColor: palette.accentHex,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[10px] font-semibold leading-snug text-slate-600">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">
            Bobot AHP:{" "}
            {dataset.criteria
              .map((c) => `${Math.round(c.ahpWeight * 100)}%`)
              .join(" | ")}{" "}
            (CR = {formatDecimal(dataset.metadata.consistencyRatio, 3)})
          </span>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
              dataSource === "supabase"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            <Database className="h-2.5 w-2.5" />
            {dataset.metadata.sampleSize} resp
          </span>
        </div>
      </div>
    </>
  );

  const renderLegendItems = (compact = false) => {
    if (mapMode === "keamanan") {
      return (
        <>
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-emerald-500" />
            {compact ? "Aman (≥3,4)" : "Aman (C4 ≥ 3,4)"}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-amber-500" />
            {compact ? "Kurang (2,8–3,3)" : "Kurang Aman (2,8 - 3,3)"}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-red-500" />
            {compact ? "Tidak (<2,8)" : "Tidak Aman (C4 < 2,8)"}
          </span>
        </>
      );
    }

    if (mapMode === "kelayakan") {
      return (
        <>
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-emerald-500" />
            {compact ? "Layak" : `Layak (${legendSummary.layak})`}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-amber-500" />
            {compact ? "Cukup Layak" : `Cukup Layak (${legendSummary.cukupLayak})`}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-red-500" />
            {compact ? "Tidak Layak" : `Tidak Layak (${legendSummary.tidakLayak})`}
          </span>
        </>
      );
    }

    return (
      <>
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
          <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-emerald-500" />
          {compact ? "Optimal (#1-#2)" : `Optimal (${legendSummary.optimal})`}
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
          <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-amber-500" />
          {compact ? "Kompromi (#3-#4)" : `Kompromi (${legendSummary.kompromi})`}
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
          <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-red-500" />
          {compact ? "Kurang (#5-#6)" : `Kurang Optimal (${legendSummary.kurangOptimal})`}
        </span>
      </>
    );
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#E7EDF4]">
      {/* Fullscreen Interactive Leaflet Map */}
      <JatinangorMap
        zones={filteredZones}
        selectedZone={selectedZone}
        mapMode={mapMode}
        onSelectZone={(code) => handleSelectZone(code)}
        mapActionsRef={mapActionsRef}
      />

      {/* TABLET (iPad) & DESKTOP: Floating Left Control Panel (md+) */}
      <aside
        aria-label="Panel kontrol dan daftar kawasan"
        className="pointer-events-auto fixed bottom-4 left-4 top-4 z-20 hidden w-[312px] flex-col overflow-hidden rounded-[18px] border border-slate-300 bg-white shadow-2xl md:flex lg:w-[344px] xl:bottom-5 xl:left-5 xl:top-5 xl:w-[380px]"
      >
        {/* Dark Navy Gradient Hero Header */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 px-4 pb-3.5 pt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm">
                <Shield className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-[16px] font-bold leading-tight text-white xl:text-[17px]">
                  JatinangorAman
                </h1>
                <p className="truncate text-[11px] font-medium text-slate-300">
                  Smart Living &amp; Safety | AHP-TOPSIS
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowInfoModal(true)}
              aria-label="Informasi metodologi DSS"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-700/80 text-slate-200 transition hover:bg-slate-600 cursor-pointer"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>

          {/* CTA Buttons: 3-Column Comparison Board + Input Survey */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShowCategoryBoard(true)}
              className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800/80 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition hover:bg-slate-700 cursor-pointer"
            >
              <Columns3 className="h-3.5 w-3.5 shrink-0" />
              <span>Tabel 3 Kolom</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSurveyModal(true)}
              className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/20 px-2.5 py-2 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-500/30 cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5 shrink-0" />
              <span>Input Survei</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-1 flex-col overflow-hidden p-3.5 xl:p-4">
          {renderZoneExplorerBody()}
        </div>
      </aside>

      {/* TABLET (iPad) & DESKTOP: Top Floating Map HUD Bar (md+) */}
      <div className="pointer-events-none fixed left-[344px] right-4 top-4 z-20 hidden flex-wrap items-center justify-between gap-2 md:flex lg:left-[376px] xl:left-[416px] xl:right-5 xl:top-5">
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-slate-300 bg-white p-1 shadow-lg">
          <button
            type="button"
            onClick={() => handleModeChange("keamanan")}
            className={`min-h-[34px] rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer xl:px-3 ${
              mapMode === "keamanan"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            1. Paling Aman
          </button>
          <button
            type="button"
            onClick={() => handleModeChange("kelayakan")}
            className={`min-h-[34px] rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer xl:px-3 ${
              mapMode === "kelayakan"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            2. Layak / Tidak
          </button>
          <button
            type="button"
            onClick={() => handleModeChange("overall")}
            className={`min-h-[34px] rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer xl:px-3 ${
              mapMode === "overall"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            3. Overall
          </button>
        </div>

        {!selectedZone && (
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 shadow-lg">
            <button
              type="button"
              onClick={() => setShowSurveyModal(true)}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Input Survei</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCategoryBoard(true)}
              className="hidden min-h-[32px] items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-slate-800 cursor-pointer lg:inline-flex"
            >
              <Columns3 className="h-3.5 w-3.5" />
              <span>Tabel 3 Kolom</span>
            </button>
            {topSafetyZone && (
              <button
                type="button"
                onClick={() => handleSelectZone(topSafetyZone.code, "keamanan")}
                className="hidden min-h-[32px] rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100 cursor-pointer xl:inline-flex xl:items-center"
              >
                #1 Aman: {topSafetyZone.code}{" "}
                {topSafetyZone.name.split(" (")[0]} (
                {formatDecimal(topSafetyZone.metrics.c4_keamanan, 1)})
              </button>
            )}
            {topOverallZone && (
              <button
                type="button"
                onClick={() => handleSelectZone(topOverallZone.code, "overall")}
                className="hidden min-h-[32px] rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800 transition hover:bg-indigo-100 cursor-pointer xl:inline-flex xl:items-center"
              >
                #1 Overall: {topOverallZone.code}{" "}
                {topOverallZone.name.split(" (")[0]} (
                {formatDecimal(topOverallZone.topsisScore, 4)})
              </button>
            )}
          </div>
        )}
      </div>

      {/* TABLET (iPad) & DESKTOP: Bottom Legend Strip */}
      <div
        className={`pointer-events-auto fixed bottom-4 left-[344px] z-20 hidden max-w-[calc(100vw-420px)] flex-wrap items-center gap-x-3.5 gap-y-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-[11px] shadow-lg md:flex lg:left-[376px] lg:max-w-[calc(100vw-450px)] xl:bottom-5 xl:left-[416px] xl:px-4 xl:py-2.5 ${
          selectedZone ? "md:hidden lg:flex lg:max-w-[calc(100vw-820px)]" : ""
        }`}
      >
        {renderLegendItems(false)}
      </div>

      {/* TABLET & DESKTOP: Bottom-Right Zoom Controls */}
      <div
        className={`pointer-events-auto fixed bottom-4 z-20 hidden flex-col overflow-hidden rounded-xl border border-slate-300 bg-white shadow-lg transition-all md:flex xl:bottom-5 ${
          selectedZone
            ? "md:hidden lg:flex lg:right-[400px] xl:right-[444px]"
            : "md:right-4 xl:right-5"
        }`}
      >
        <button
          type="button"
          onClick={() => mapActionsRef.current?.zoomIn()}
          aria-label="Perbesar peta"
          className="flex h-10 w-10 items-center justify-center border-b border-slate-200 text-slate-900 hover:bg-slate-50 cursor-pointer xl:w-11"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => mapActionsRef.current?.zoomOut()}
          aria-label="Perkecil peta"
          className="flex h-10 w-10 items-center justify-center border-b border-slate-200 text-slate-900 hover:bg-slate-50 cursor-pointer xl:w-11"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setSelectedCode(null);
            mapActionsRef.current?.resetView();
          }}
          aria-label="Reset tampilan peta ke Jatinangor"
          className="flex h-10 w-10 items-center justify-center text-slate-900 hover:bg-slate-50 cursor-pointer xl:w-11"
        >
          <Home className="h-4 w-4" />
        </button>
      </div>

      {/* MOBILE (< 768px): Top Header + Scrollable Action & Mode Strip */}
      <div className="pointer-events-none fixed left-3 right-3 top-3 z-20 space-y-2 md:hidden">
        <div className="pointer-events-auto flex items-center justify-between gap-2 rounded-2xl bg-slate-900 px-3 py-2 text-white shadow-xl">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-white">
              <Shield className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <span className="block truncate text-sm font-bold leading-tight">
                JatinangorAman
              </span>
              <span className="block text-[10px] font-medium text-slate-300">
                {dataset.metadata.sampleSize} responden{" "}
                {dataSource === "supabase" ? "• Live" : "• Lokal"}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowSurveyModal(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition active:scale-95 cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Input</span>
            </button>
            <button
              type="button"
              onClick={() => setShowInfoModal(true)}
              aria-label="Info metodologi"
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 cursor-pointer"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Horizontal Scrollable Controls & Mode Switcher */}
        <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setShowMobileList((prev) => !prev)}
            className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold shadow-sm cursor-pointer ${
              showMobileList
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-300 bg-white text-slate-800"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Daftar ({filteredZones.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCategoryBoard(true)}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-800 shadow-sm cursor-pointer"
          >
            <Columns3 className="h-3.5 w-3.5" />
            <span>3 Kolom</span>
          </button>
          {(
            [
              { key: "keamanan", label: "1. Aman" },
              { key: "kelayakan", label: "2. Layak" },
              { key: "overall", label: "3. Overall" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleModeChange(tab.key)}
              className={`min-h-[36px] shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-bold shadow-sm cursor-pointer ${
                mapMode === tab.key
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* MOBILE (< 768px): Bottom Zoom & Legend Strip when no drawer/list open */}
      {!selectedZone && !showMobileList && (
        <>
          <div className="pointer-events-auto fixed bottom-16 right-3 z-20 flex flex-col overflow-hidden rounded-xl border border-slate-300 bg-white shadow-lg md:hidden">
            <button
              type="button"
              onClick={() => mapActionsRef.current?.zoomIn()}
              aria-label="Perbesar peta"
              className="flex h-10 w-10 items-center justify-center border-b border-slate-200 text-slate-900 active:bg-slate-100 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => mapActionsRef.current?.zoomOut()}
              aria-label="Perkecil peta"
              className="flex h-10 w-10 items-center justify-center border-b border-slate-200 text-slate-900 active:bg-slate-100 cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedCode(null);
                mapActionsRef.current?.resetView();
              }}
              aria-label="Reset peta"
              className="flex h-10 w-10 items-center justify-center text-slate-900 active:bg-slate-100 cursor-pointer"
            >
              <Home className="h-4 w-4" />
            </button>
          </div>

          <div className="pointer-events-auto pb-safe fixed bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-slate-300 bg-white/95 px-3 py-2 text-[10.5px] shadow-lg md:hidden">
            {renderLegendItems(true)}
          </div>
        </>
      )}

      {/* MOBILE (< 768px): Full-Featured Kawasan List Drawer (Search + Filter + List) */}
      {showMobileList && (
        <div className="pb-safe fixed inset-x-3 bottom-3 top-[116px] z-30 flex flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white p-3.5 shadow-2xl md:hidden">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-bold text-slate-900">
              Daftar Kawasan ({filteredZones.length})
            </p>
            <button
              type="button"
              onClick={() => setShowMobileList(false)}
              aria-label="Tutup daftar kawasan"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-1 flex-col overflow-hidden">
            {renderZoneExplorerBody()}
          </div>
        </div>
      )}

      {/* Detail Drawer (Mobile Bottom Sheet / iPad Compact Sheet / Desktop Right Panel) */}
      {selectedZone && (
        <ZoneDetailDrawer
          zone={selectedZone}
          allZones={dataset.zones}
          criteria={dataset.criteria}
          mapMode={mapMode}
          onClose={() => setSelectedCode(null)}
          onSelectZone={(code) => handleSelectZone(code)}
        />
      )}

      {/* 3-Column Comparison Board Modal */}
      {showCategoryBoard && (
        <CategoryBoardModal
          zones={dataset.zones}
          selectedCode={selectedCode}
          onSelectZone={handleSelectZone}
          onClose={() => setShowCategoryBoard(false)}
        />
      )}

      {/* Methodology Modal */}
      {showInfoModal && (
        <MethodologyModal
          metadata={dataset.metadata}
          criteria={dataset.criteria}
          zones={dataset.zones}
          onClose={() => setShowInfoModal(false)}
        />
      )}

      {/* Survey Input Modal */}
      {showSurveyModal && (
        <SurveyInputModal
          dataSource={dataSource}
          dataWarning={dataWarning}
          sampleSize={dataset.metadata.sampleSize}
          zones={dataset.zones}
          onSubmitted={handleSurveySubmitted}
          onClose={() => setShowSurveyModal(false)}
        />
      )}
    </main>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Database,
  History,
  Loader2,
  PlusCircle,
  RefreshCw,
  X,
} from "lucide-react";
import {
  ALLOWED_KAWASAN,
  ALLOWED_UNIVERSITIES,
  DataSourceKind,
  KawasanOption,
  SurveyResponseRow,
  UniversityOption,
} from "@/lib/ahpTopsis";
import { JatinangorDataset, ZoneData, formatDecimal } from "@/lib/zones";

interface SurveyInputModalProps {
  dataSource: DataSourceKind;
  dataWarning?: string;
  sampleSize: number;
  zones: ZoneData[];
  onSubmitted: (updatedDataset: JatinangorDataset, kawasan: string) => void;
  onClose: () => void;
}

const LIKERT_OPTIONS = [
  { value: 1, label: "1" },
  { value: 2, label: "2" },
  { value: 3, label: "3" },
  { value: 4, label: "4" },
  { value: 5, label: "5" },
];

export default function SurveyInputModal({
  dataSource,
  dataWarning,
  sampleSize,
  zones,
  onSubmitted,
  onClose,
}: SurveyInputModalProps) {
  const [activeTab, setActiveTab] = useState<"form" | "history">("form");
  const [respondentCode, setRespondentCode] = useState("");
  const [asalUniversitas, setAsalUniversitas] =
    useState<UniversityOption>("Unpad");
  const [kawasan, setKawasan] = useState<KawasanOption>("Ciseke");
  const [c1Harga, setC1Harga] = useState("12.5");
  const [c2Jarak, setC2Jarak] = useState("1.50");
  const [c3Fasilitas, setC3Fasilitas] = useState(4);
  const [c4Keamanan, setC4Keamanan] = useState(4);
  const [c5Kebisingan, setC5Kebisingan] = useState(2);
  const [catatan, setCatatan] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [recentRows, setRecentRows] = useState<SurveyResponseRow[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const selectedZoneBaseline = useMemo(
    () =>
      zones.find(
        (z) => z.name.split(" (")[0].toLowerCase() === kawasan.toLowerCase()
      ),
    [zones, kawasan]
  );

  const nextAutoCode = useMemo(
    () => `R${String(sampleSize + 1).padStart(2, "0")}`,
    [sampleSize]
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await fetch("/api/responses", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setRecentRows(json.responses ?? []);
      }
    } catch {
      // Ignore transient fetch errors
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (activeTab === "history") {
      loadHistory();
    }
  }, [activeTab]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          respondent_code: respondentCode.trim() || undefined,
          asal_universitas: asalUniversitas,
          kawasan,
          c1_harga_juta: Number(c1Harga),
          c2_jarak_km: Number(c2Jarak),
          c3_fasilitas: c3Fasilitas,
          c4_keamanan: c4Keamanan,
          c5_kebisingan: c5Kebisingan,
          catatan: catatan.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? "Gagal mengirim data survei.");
        return;
      }

      const savedCode = json.inserted?.respondent_code ?? nextAutoCode;
      setSuccessMsg(
        `Data ${savedCode} (${kawasan}) berhasil disimpan ke Supabase! Total responden sekarang: ${json.count}.`
      );
      setRespondentCode("");
      setCatatan("");
      onSubmitted(json.dataset, kawasan);
    } catch {
      setErrorMsg("Terjadi gangguan jaringan saat mengirim data.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="survey-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-5 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white">
              <PlusCircle className="h-4 w-4" />
            </span>
            <div>
              <h2 id="survey-modal-title" className="text-sm font-bold">
                Input Data Survei Responden (Supabase)
              </h2>
              <p className="text-[11px] text-slate-300">
                {dataSource === "supabase"
                  ? `Terhubung ke tabel public.survey_responses • ${sampleSize} responden aktif`
                  : `Mode Fallback Lokal (${sampleSize} responden)`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal input survei"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-700/80 text-slate-200 transition hover:bg-slate-600 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("form")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeTab === "form"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Form Input</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeTab === "history"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Data Supabase ({sampleSize})</span>
            </button>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              dataSource === "supabase"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            <Database className="h-3 w-3" />
            {dataSource === "supabase" ? "Supabase Live" : "Local Fallback"}
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {dataSource !== "supabase" && dataWarning && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-900">
              <strong>Info Koneksi Supabase:</strong> {dataWarning}
            </div>
          )}

          {activeTab === "form" ? (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-800">
                    Kawasan Kos
                  </span>
                  <select
                    value={kawasan}
                    onChange={(e) => setKawasan(e.target.value as KawasanOption)}
                    className="h-9.5 w-full rounded-xl border border-slate-300 bg-white px-3 font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                  >
                    {ALLOWED_KAWASAN.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-800">
                    Asal Universitas
                  </span>
                  <select
                    value={asalUniversitas}
                    onChange={(e) =>
                      setAsalUniversitas(e.target.value as UniversityOption)
                    }
                    className="h-9.5 w-full rounded-xl border border-slate-300 bg-white px-3 font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                  >
                    {ALLOWED_UNIVERSITIES.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-800">
                    Kode / Nama (Opsional)
                  </span>
                  <input
                    type="text"
                    maxLength={30}
                    value={respondentCode}
                    onChange={(e) => setRespondentCode(e.target.value)}
                    placeholder={`Otomatis: ${nextAutoCode}`}
                    className="h-9.5 w-full rounded-xl border border-slate-300 bg-white px-3 font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </label>
              </div>

              {selectedZoneBaseline && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-[11px] text-indigo-950">
                  <div className="flex flex-wrap items-center justify-between gap-1 font-bold">
                    <span>
                      Rata-rata {kawasan} di Supabase saat ini (
                      {selectedZoneBaseline.respondentCount ?? "-"} responden):
                    </span>
                    <span className="text-indigo-700">
                      Rank #{selectedZoneBaseline.topsisRank} (Vi:{" "}
                      {formatDecimal(selectedZoneBaseline.topsisScore, 4)})
                    </span>
                  </div>
                  <p className="mt-1 text-[10.5px] text-indigo-900">
                    C1: Rp{" "}
                    {formatDecimal(selectedZoneBaseline.metrics.c1_harga_juta)}{" "}
                    jt | C2:{" "}
                    {formatDecimal(selectedZoneBaseline.metrics.c2_jarak_km, 2)}{" "}
                    km | C3:{" "}
                    {formatDecimal(selectedZoneBaseline.metrics.c3_fasilitas, 1)}{" "}
                    | C4:{" "}
                    {formatDecimal(selectedZoneBaseline.metrics.c4_keamanan, 1)}{" "}
                    | C5:{" "}
                    {formatDecimal(
                      selectedZoneBaseline.metrics.c5_kebisingan,
                      1
                    )}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-800">
                    C1 — Harga Sewa / Tahun (Rp juta)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="100"
                    required
                    value={c1Harga}
                    onChange={(e) => setC1Harga(e.target.value)}
                    placeholder="Contoh: 12.5"
                    className="h-9.5 w-full rounded-xl border border-slate-300 bg-white px-3 font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-800">
                    C2 — Jarak ke Kampus (km)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.05"
                    max="25"
                    required
                    value={c2Jarak}
                    onChange={(e) => setC2Jarak(e.target.value)}
                    placeholder="Contoh: 1.45"
                    className="h-9.5 w-full rounded-xl border border-slate-300 bg-white px-3 font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </label>
              </div>

              {/* Likert 1-5 Groups */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                {[
                  {
                    label: "C3 — Fasilitas Penunjang (Air/WiFi)",
                    hint: "1 = Sangat Kurang, 5 = Sangat Lengkap",
                    value: c3Fasilitas,
                    setter: setC3Fasilitas,
                  },
                  {
                    label: "C4 — Sistem Keamanan (CCTV/Portal)",
                    hint: "1 = Sangat Rawan, 5 = Sangat Aman",
                    value: c4Keamanan,
                    setter: setC4Keamanan,
                  },
                  {
                    label: "C5 — Tingkat Kebisingan Lingkungan",
                    hint: "1 = Sangat Tenang, 5 = Sangat Bising",
                    value: c5Kebisingan,
                    setter: setC5Kebisingan,
                  },
                ].map((field) => (
                  <div key={field.label} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-semibold text-slate-800">
                        {field.label}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {field.hint}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {LIKERT_OPTIONS.map((opt) => {
                        const active = field.value === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => field.setter(opt.value)}
                            className={`h-8 rounded-lg border text-xs font-bold transition cursor-pointer ${
                              active
                                ? "border-slate-900 bg-slate-900 text-white"
                                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <label className="block space-y-1">
                <span className="font-semibold text-slate-800">
                  Catatan Singkat (Opsional)
                </span>
                <input
                  type="text"
                  maxLength={200}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Misal: Akses portal malam aktif, air lancar"
                  className="h-9.5 w-full rounded-xl border border-slate-300 bg-white px-3 font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </label>

              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-800">
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {submitting
                      ? "Menyimpan & Menghitung..."
                      : "Simpan & Hitung Ulang TOPSIS"}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-slate-600">
                  Menampilkan {recentRows.length} data terbaru dari tabel{" "}
                  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-slate-800">
                    survey_responses
                  </code>
                </p>
                <button
                  type="button"
                  onClick={loadHistory}
                  disabled={loadingHistory}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${loadingHistory ? "animate-spin" : ""}`}
                  />
                  <span>Muat Ulang</span>
                </button>
              </div>

              {loadingHistory ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memuat daftar responden dari Supabase...</span>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-2.5 py-2 font-semibold">Kode</th>
                        <th className="px-2.5 py-2 font-semibold">Kawasan</th>
                        <th className="px-2.5 py-2 font-semibold">Kampus</th>
                        <th className="px-2.5 py-2 text-right font-semibold">
                          C1
                        </th>
                        <th className="px-2.5 py-2 text-right font-semibold">
                          C2
                        </th>
                        <th className="px-2.5 py-2 text-center font-semibold">
                          C3/C4/C5
                        </th>
                        <th className="px-2.5 py-2 font-semibold">Catatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentRows.map((row, idx) => (
                        <tr key={row.id ?? idx} className="hover:bg-slate-50">
                          <td className="px-2.5 py-1.5 font-bold text-slate-900">
                            {row.respondent_code ?? `#${idx + 1}`}
                          </td>
                          <td className="px-2.5 py-1.5 font-medium text-slate-800">
                            {row.kawasan}
                          </td>
                          <td className="px-2.5 py-1.5 text-slate-600">
                            {row.asal_universitas}
                          </td>
                          <td className="px-2.5 py-1.5 text-right tabular-nums">
                            {formatDecimal(row.c1_harga_juta, 1)} jt
                          </td>
                          <td className="px-2.5 py-1.5 text-right tabular-nums">
                            {formatDecimal(row.c2_jarak_km, 2)} km
                          </td>
                          <td className="px-2.5 py-1.5 text-center tabular-nums font-semibold text-slate-700">
                            {row.c3_fasilitas} / {row.c4_keamanan} /{" "}
                            {row.c5_kebisingan}
                          </td>
                          <td className="max-w-[160px] truncate px-2.5 py-1.5 text-slate-500">
                            {row.catatan ?? "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

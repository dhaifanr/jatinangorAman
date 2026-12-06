"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Database,
  History,
  Loader2,
  PlusCircle,
  RefreshCw,
  X,
} from "lucide-react";
import {
  AhpPairwiseFields,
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

const UNIVERSITY_CHOICES: Array<{ value: UniversityOption; label: string }> = [
  { value: "Unpad", label: "Universitas Padjadjaran" },
  {
    value: "ITB",
    label: "Institut Teknologi Bandung Kampus Jatinangor",
  },
  { value: "Ikopin", label: "Ikopin University" },
  { value: "Lainnya", label: "Other:" },
];

const KAWASAN_CHOICES: Array<{ value: KawasanOption; label: string }> = [
  { value: "Ciseke", label: "A1 – Ciseke (Ciseke Besar / Ciseke Kecil)" },
  { value: "GKPN", label: "A2 - GKPN / Kolocokro" },
  { value: "Sayang", label: "A3 - Sayang" },
  { value: "Cikuda", label: "A4 - Cikuda" },
  { value: "Hegarmanah", label: "A5 - Hegarmanah" },
  { value: "Caringin", label: "A6 - Caringin" },
];

const AHP_QUESTIONS: Array<{
  key: keyof AhpPairwiseFields;
  title: string;
}> = [
  {
    key: "ahp_c1_vs_c2",
    title:
      "Harga Sewa (C1) vs Jarak ke Kampus (C2): Mana yang lebih Anda prioritaskan antara biaya sewa tahunan yang murah (C1) atau jarak tempuh yang dekat ke gerbang kampus (C2)?",
  },
  {
    key: "ahp_c1_vs_c3",
    title:
      "Harga Sewa (C1) vs Fasilitas (C3): Mana yang lebih Anda prioritaskan antara harga sewa yang terjangkau (C1) atau kelengkapan fasilitas penunjang seperti WiFi stabil dan air bersih (C3)?",
  },
  {
    key: "ahp_c1_vs_c4",
    title:
      "Harga Sewa (C1) vs Keamanan (C4): Mana yang lebih Anda prioritaskan antara harga sewa yang murah (C1) atau sistem keamanan lingkungan seperti CCTV, portal, dan penjaga kos (C4)?",
  },
  {
    key: "ahp_c1_vs_c5",
    title:
      "Harga Sewa (C1) vs Kebisingan (C5): Mana yang lebih Anda prioritaskan antara harga sewa yang terjangkau (C1) atau lingkungan yang tenang/minim polusi suara (C5)?",
  },
  {
    key: "ahp_c2_vs_c3",
    title:
      "Jarak ke Kampus (C2) vs Fasilitas (C3): Mana yang lebih Anda prioritaskan antara jarak yang dekat ke kampus (C2) atau kelengkapan fasilitas kamar/kos (C3)?",
  },
  {
    key: "ahp_c2_vs_c4",
    title:
      "Jarak ke Kampus (C2) vs Keamanan (C4): Mana yang lebih Anda prioritaskan antara jarak yang dekat ke kampus (C2) atau jaminan keamanan lingkungan dari risiko pencurian (C4)?",
  },
  {
    key: "ahp_c2_vs_c5",
    title:
      "Jarak ke Kampus (C2) vs Kebisingan (C5): Mana yang lebih Anda prioritaskan antara jarak yang dekat ke kampus (C2) atau ketenangan lingkungan kos (C5)?",
  },
  {
    key: "ahp_c3_vs_c4",
    title:
      "Fasilitas (C3) vs Keamanan (C4): Mana yang lebih Anda prioritaskan antara kelengkapan fasilitas air/internet (C3) atau sistem proteksi keamanan lingkungan (C4)?",
  },
  {
    key: "ahp_c3_vs_c5",
    title:
      "Fasilitas (C3) vs Kebisingan (C5): Mana yang lebih Anda prioritaskan antara kelengkapan fasilitas penunjang studi (C3) atau lingkungan yang tenang tanpa kebisingan jalan raya (C5)?",
  },
  {
    key: "ahp_c4_vs_c5",
    title:
      "Keamanan (C4) vs Kebisingan (C5): Mana yang lebih Anda prioritaskan antara keamanan lingkungan tempat tinggal (C4) atau ketenangan/rendahnya tingkat kebisingan (C5)?",
  },
];

type AhpAnswersState = Record<keyof AhpPairwiseFields, number | null>;

const INITIAL_AHP_ANSWERS: AhpAnswersState = {
  ahp_c1_vs_c2: null,
  ahp_c1_vs_c3: null,
  ahp_c1_vs_c4: null,
  ahp_c1_vs_c5: null,
  ahp_c2_vs_c3: null,
  ahp_c2_vs_c4: null,
  ahp_c2_vs_c5: null,
  ahp_c3_vs_c4: null,
  ahp_c3_vs_c5: null,
  ahp_c4_vs_c5: null,
};

export default function SurveyInputModal({
  dataSource,
  dataWarning,
  sampleSize,
  zones,
  onSubmitted,
  onClose,
}: SurveyInputModalProps) {
  const [activeTab, setActiveTab] = useState<"form" | "history">("form");
  const [section, setSection] = useState<1 | 2 | 3>(1);

  // Section 1
  const [asalUniversitas, setAsalUniversitas] = useState<UniversityOption | "">(
    ""
  );
  const [asalLainnya, setAsalLainnya] = useState("");
  const [kawasan, setKawasan] = useState<KawasanOption | "">("");

  // Section 2 (10 AHP Pairwise)
  const [ahpAnswers, setAhpAnswers] =
    useState<AhpAnswersState>(INITIAL_AHP_ANSWERS);

  // Section 3 (5 Kawasan evaluations)
  const [c1Harga, setC1Harga] = useState("");
  const [c2Jarak, setC2Jarak] = useState("");
  const [c3Fasilitas, setC3Fasilitas] = useState<number | null>(null);
  const [c4Keamanan, setC4Keamanan] = useState<number | null>(null);
  const [c5Kebisingan, setC5Kebisingan] = useState<number | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [recentRows, setRecentRows] = useState<SurveyResponseRow[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const ahpCompletedCount = useMemo(
    () => Object.values(ahpAnswers).filter((v) => v !== null).length,
    [ahpAnswers]
  );

  const selectedZoneBaseline = useMemo(() => {
    if (!kawasan) return undefined;
    return zones.find(
      (z) => z.name.split(" (")[0].toLowerCase() === kawasan.toLowerCase()
    );
  }, [zones, kawasan]);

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

  const handleNextSection = () => {
    setErrorMsg(null);
    if (section === 1) {
      if (!asalUniversitas) {
        setErrorMsg("Pilih Asal Perguruan Tinggi terlebih dahulu.");
        return;
      }
      if (asalUniversitas === "Lainnya" && !asalLainnya.trim()) {
        setErrorMsg("Isi nama perguruan tinggi pada kolom Other.");
        return;
      }
      if (!kawasan) {
        setErrorMsg(
          "Pilih Kawasan tempat tinggal/indekos Anda saat ini terlebih dahulu."
        );
        return;
      }
      setSection(2);
      return;
    }

    if (section === 2) {
      const missing = AHP_QUESTIONS.find((q) => ahpAnswers[q.key] === null);
      if (missing) {
        setErrorMsg(
          `Mohon lengkapi seluruh 10 perbandingan kriteria (${ahpCompletedCount}/10 terisi).`
        );
        return;
      }
      setSection(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsedC1 = Number(c1Harga.replace(",", "."));
    const parsedC2 = Number(c2Jarak.replace(",", "."));
    if (!Number.isFinite(parsedC1) || parsedC1 < 1 || parsedC1 > 100) {
      setErrorMsg("Harga (C1) harus diisi angka antara 1 – 100 (Rp juta/tahun).");
      return;
    }
    if (!Number.isFinite(parsedC2) || parsedC2 < 0.05 || parsedC2 > 25) {
      setErrorMsg("Jarak (C2) harus diisi angka antara 0,05 – 25 km.");
      return;
    }
    if (c3Fasilitas === null || c4Keamanan === null || c5Kebisingan === null) {
      setErrorMsg("Mohon pilih skala 1–5 untuk Fasilitas (C3), Keamanan (C4), dan Kebisingan (C5).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          asal_universitas: asalUniversitas,
          asal_universitas_lainnya:
            asalUniversitas === "Lainnya" ? asalLainnya.trim() : undefined,
          kawasan,
          ...ahpAnswers,
          c1_harga_juta: parsedC1,
          c2_jarak_km: parsedC2,
          c3_fasilitas: c3Fasilitas,
          c4_keamanan: c4Keamanan,
          c5_kebisingan: c5Kebisingan,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? "Gagal mengirim data survei.");
        return;
      }

      const savedCode =
        json.inserted?.respondent_code ?? `R${sampleSize + 1}`;
      setSuccessMsg(
        `Respons ${savedCode} (${kawasan}) berhasil disimpan ke Supabase! Bobot AHP & peringkat TOPSIS telah dihitung ulang untuk ${json.count} responden.`
      );
      onSubmitted(json.dataset, kawasan as string);

      // Reset form to Section 1
      setSection(1);
      setAsalUniversitas("");
      setAsalLainnya("");
      setKawasan("");
      setAhpAnswers(INITIAL_AHP_ANSWERS);
      setC1Harga("");
      setC2Jarak("");
      setC3Fasilitas(null);
      setC4Keamanan(null);
      setC5Kebisingan(null);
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
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-slate-900 to-slate-800 px-4 py-3.5 text-white sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-white">
              <PlusCircle className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="survey-modal-title"
                className="truncate text-xs font-bold sm:text-sm"
              >
                Kuesioner Survei Kawasan Kos Jatinangor
              </h2>
              <p className="truncate text-[10.5px] text-slate-300 sm:text-[11px]">
                {dataSource === "supabase"
                  ? `Terhubung ke Supabase • ${sampleSize} responden aktif`
                  : `Mode Fallback Lokal (${sampleSize} responden)`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal input survei"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-700/80 text-slate-200 transition hover:bg-slate-600 cursor-pointer sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 sm:px-5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("form")}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeTab === "form"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Isi Kuesioner</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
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
        <div className="pb-safe flex-1 overflow-y-auto bg-slate-50/60 p-4 sm:p-5">
          {dataSource !== "supabase" && dataWarning && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-900">
              <strong>Info Koneksi Supabase:</strong> {dataWarning}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[11.5px] font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {activeTab === "form" ? (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Section Progress Stepper */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
                <span className="inline-flex items-center rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                  Section {section} of 3
                </span>
                <div className="flex flex-wrap items-center gap-1 text-[11px] font-semibold text-slate-600">
                  {[
                    { num: 1 as const, label: "1. Profil" },
                    { num: 2 as const, label: "2. Bobot AHP" },
                    { num: 3 as const, label: "3. Kondisi Kos" },
                  ].map((s) => (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => {
                        if (s.num < section) {
                          setErrorMsg(null);
                          setSection(s.num);
                        }
                      }}
                      className={`rounded-md px-2 py-0.5 transition ${
                        section === s.num
                          ? "bg-slate-900 text-white font-bold"
                          : s.num < section
                          ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                          : "text-slate-400"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* SECTION 1 OF 3 */}
              {section === 1 && (
                <div className="space-y-4">
                  {/* Asal Perguruan Tinggi */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-[13px] font-semibold text-slate-900">
                      Asal Perguruan Tinggi <span className="text-red-500">*</span>
                    </p>
                    <div className="mt-3 space-y-2.5">
                      {UNIVERSITY_CHOICES.map((opt) => {
                        const checked = asalUniversitas === opt.value;
                        return (
                          <div key={opt.value} className="space-y-1.5">
                            <label className="flex cursor-pointer items-center gap-2.5 text-slate-800">
                              <input
                                type="radio"
                                name="asal_universitas"
                                value={opt.value}
                                checked={checked}
                                onChange={() => {
                                  setAsalUniversitas(opt.value);
                                  setErrorMsg(null);
                                }}
                                className="h-4 w-4 accent-emerald-600 cursor-pointer"
                              />
                              <span className="text-[12.5px] font-medium">
                                {opt.label}
                              </span>
                            </label>
                            {opt.value === "Lainnya" && checked && (
                              <input
                                type="text"
                                maxLength={100}
                                value={asalLainnya}
                                onChange={(e) => setAsalLainnya(e.target.value)}
                                placeholder="Tuliskan nama perguruan tinggi Anda..."
                                className="ml-6.5 h-10 w-[calc(100%-1.625rem)] rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs text-slate-900 focus:border-slate-900 focus:bg-white focus-visible:ring-2 focus-visible:ring-slate-900"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Kawasan tempat tinggal/indekos */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-[13px] font-semibold text-slate-900">
                      Kawasan tempat tinggal/indekos Anda Saat ini{" "}
                      <span className="text-red-500">*</span>
                    </p>
                    <div className="mt-3 space-y-2.5">
                      {KAWASAN_CHOICES.map((opt) => (
                        <label
                          key={opt.value}
                          className="flex cursor-pointer items-center gap-2.5 text-slate-800"
                        >
                          <input
                            type="radio"
                            name="kawasan"
                            value={opt.value}
                            checked={kawasan === opt.value}
                            onChange={() => {
                              setKawasan(opt.value);
                              setErrorMsg(null);
                            }}
                            className="h-4 w-4 accent-emerald-600 cursor-pointer"
                          />
                          <span className="text-[12.5px] font-medium">
                            {opt.label}
                          </span>
                        </label>
                      ))}
                    </div>

                    {selectedZoneBaseline && (
                      <div className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-[11px] text-indigo-950">
                        <span className="font-bold">
                          Data Supabase {kawasan} saat ini (
                          {selectedZoneBaseline.respondentCount ?? "-"} resp):
                        </span>{" "}
                        Sewa Rp{" "}
                        {formatDecimal(selectedZoneBaseline.metrics.c1_harga_juta)}{" "}
                        jt | Jarak{" "}
                        {formatDecimal(selectedZoneBaseline.metrics.c2_jarak_km, 2)}{" "}
                        km | Rank #{selectedZoneBaseline.topsisRank} (Vi{" "}
                        {formatDecimal(selectedZoneBaseline.topsisScore, 4)})
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SECTION 2 OF 3 */}
              {section === 2 && (
                <div className="space-y-3.5">
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[13px] font-bold text-slate-900">
                        Perbandingan Tingkat Kepentingan Kriteria
                      </h3>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-bold text-slate-700">
                        {ahpCompletedCount}/10 terisi
                      </span>
                    </div>
                    <ul className="mt-2.5 space-y-1 text-[11.5px] text-slate-700">
                      <li>
                        • <strong>1</strong> = Kriteria B{" "}
                        <strong>sedikit lebih penting</strong> dari Kriteria A (1/3)
                      </li>
                      <li>
                        • <strong>2</strong> = Kriteria B{" "}
                        <strong>agak lebih penting</strong> dari Kriteria A (1/2)
                      </li>
                      <li>
                        • <strong>3</strong> = Kedua kriteria{" "}
                        <strong>sama penting</strong> (1)
                      </li>
                      <li>
                        • <strong>4</strong> = Kriteria A{" "}
                        <strong>agak lebih penting</strong> dari Kriteria B (2)
                      </li>
                      <li>
                        • <strong>5</strong> = Kriteria A{" "}
                        <strong>sedikit lebih penting</strong> dari Kriteria B (3)
                      </li>
                    </ul>
                  </div>

                  {AHP_QUESTIONS.map((q, idx) => (
                    <div
                      key={q.key}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <p className="text-[12.5px] font-medium leading-relaxed text-slate-900">
                        <span className="mr-1 font-bold text-slate-500">
                          {idx + 1}.
                        </span>
                        {q.title} <span className="text-red-500">*</span>
                      </p>
                      <div className="mt-3 grid grid-cols-5 gap-2">
                        {[1, 2, 3, 4, 5].map((val) => {
                          const selected = ahpAnswers[q.key] === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => {
                                setAhpAnswers((prev) => ({
                                  ...prev,
                                  [q.key]: val,
                                }));
                                setErrorMsg(null);
                              }}
                              className={`flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
                                selected
                                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600"
                                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <span>{val}</span>
                              <span
                                className={`h-3.5 w-3.5 rounded-full border-2 ${
                                  selected
                                    ? "border-emerald-600 bg-emerald-600"
                                    : "border-slate-400"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* SECTION 3 OF 3 */}
              {section === 3 && (
                <div className="space-y-3.5">
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                    <h3 className="text-[13px] font-bold text-slate-900">
                      Evaluasi Kondisi Kawasan Hunian
                    </h3>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Kawasan terpilih: <strong>{kawasan}</strong>
                    </p>
                  </div>

                  {/* C1 Harga */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                    <label className="block space-y-2">
                      <span className="block text-[12.5px] font-medium leading-relaxed text-slate-900">
                        Harga (C1 – Cost): Bagaimana tingkat tarif harga sewa
                        kos/hunian di kawasan anda?{" "}
                        <span className="text-red-500">*</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="0.1"
                          min="1"
                          max="100"
                          required
                          value={c1Harga}
                          onChange={(e) => setC1Harga(e.target.value)}
                          placeholder="Contoh: 12.5"
                          className="h-10 w-full rounded-lg border-b-2 border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-emerald-600 focus:bg-white focus-visible:ring-2 focus-visible:ring-emerald-600"
                        />
                        <span className="shrink-0 text-[11px] font-semibold text-slate-500">
                          Rp juta / tahun
                        </span>
                      </div>
                    </label>
                  </div>

                  {/* C2 Jarak */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                    <label className="block space-y-2">
                      <span className="block text-[12.5px] font-medium leading-relaxed text-slate-900">
                        Jarak (C2 – Cost): Berapa jarak tempuh dari kawasan anda
                        menuju gerbang kampus utama?{" "}
                        <span className="text-red-500">*</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0.05"
                          max="25"
                          required
                          value={c2Jarak}
                          onChange={(e) => setC2Jarak(e.target.value)}
                          placeholder="Contoh: 1.50"
                          className="h-10 w-full rounded-lg border-b-2 border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-emerald-600 focus:bg-white focus-visible:ring-2 focus-visible:ring-emerald-600"
                        />
                        <span className="shrink-0 text-[11px] font-semibold text-slate-500">
                          km
                        </span>
                      </div>
                    </label>
                  </div>

                  {/* C3, C4, C5 Likert 1-5 */}
                  {[
                    {
                      title:
                        "Fasilitas (C3 – Benefit): Bagaimana kelengkapan dan keandalan fasilitas penunjang (ketersediaan air bersih, koneksi WiFi, penerangan) di kawasan anda?",
                      leftLabel: "Sangat buruk / minim",
                      rightLabel: "Sangat Lengkap / terbaik",
                      value: c3Fasilitas,
                      setter: setC3Fasilitas,
                    },
                    {
                      title:
                        "Keamanan (C4 – Benefit): Bagaimana tingkat keamanan lingkungan (keberadaan CCTV, portal malam, penerangan jalan, serta rasa aman dari risiko curanmor/kriminalitas) di kawasan anda?",
                      leftLabel: "Sangat tidak aman",
                      rightLabel: "Sangat aman",
                      value: c4Keamanan,
                      setter: setC4Keamanan,
                    },
                    {
                      title:
                        "Kebisingan (C5 – Cost): Bagaimana tingkat kebisingan lingkungan (suara lalu lintas kendaraan atau keramaian komersial) di kawasan anda?",
                      leftLabel: "Sangat tenang",
                      rightLabel: "Sangat bising",
                      value: c5Kebisingan,
                      setter: setC5Kebisingan,
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <p className="text-[12.5px] font-medium leading-relaxed text-slate-900">
                        {item.title} <span className="text-red-500">*</span>
                      </p>
                      <div className="mt-3 grid grid-cols-5 gap-2">
                        {[1, 2, 3, 4, 5].map((val) => {
                          const selected = item.value === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => {
                                item.setter(val);
                                setErrorMsg(null);
                              }}
                              className={`flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
                                selected
                                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600"
                                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <span>{val}</span>
                              <span
                                className={`h-3.5 w-3.5 rounded-full border-2 ${
                                  selected
                                    ? "border-emerald-600 bg-emerald-600"
                                    : "border-slate-400"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[10.5px] font-medium text-slate-500">
                        <span>1 = {item.leftLabel}</span>
                        <span>5 = {item.rightLabel}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-800">
                  {errorMsg}
                </div>
              )}

              {/* Footer Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 pb-2">
                <div>
                  {section > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setSection((section - 1) as 1 | 2);
                      }}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Kembali</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Tutup
                  </button>
                  {section < 3 ? (
                    <button
                      type="button"
                      onClick={handleNextSection}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 cursor-pointer"
                    >
                      <span>Lanjut</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      <span>
                        {submitting
                          ? "Menyimpan..."
                          : "Kirim & Hitung Ulang"}
                      </span>
                    </button>
                  )}
                </div>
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
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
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
                        <th className="px-2.5 py-2 text-center font-semibold">
                          AHP (10 Pasang)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentRows.map((row, idx) => {
                        const kampus =
                          row.asal_universitas === "Lainnya" &&
                          row.asal_universitas_lainnya
                            ? row.asal_universitas_lainnya
                            : row.asal_universitas;
                        const ahpStr =
                          row.ahp_c1_vs_c2 != null
                            ? `${row.ahp_c1_vs_c2},${row.ahp_c1_vs_c3},${row.ahp_c1_vs_c4},${row.ahp_c1_vs_c5},${row.ahp_c2_vs_c3},${row.ahp_c2_vs_c4},${row.ahp_c2_vs_c5},${row.ahp_c3_vs_c4},${row.ahp_c3_vs_c5},${row.ahp_c4_vs_c5}`
                            : "-";
                        return (
                          <tr key={row.id ?? idx} className="hover:bg-slate-50">
                            <td className="px-2.5 py-1.5 font-bold text-slate-900">
                              {row.respondent_code ?? `#${idx + 1}`}
                            </td>
                            <td className="px-2.5 py-1.5 font-medium text-slate-800">
                              {row.kawasan}
                            </td>
                            <td className="px-2.5 py-1.5 text-slate-600">
                              {kampus}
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
                            <td className="px-2.5 py-1.5 text-center font-mono text-[10px] text-slate-500">
                              {ahpStr}
                            </td>
                          </tr>
                        );
                      })}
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

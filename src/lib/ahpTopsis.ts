import {
  DATASET,
  JatinangorDataset,
  LivingStatus,
  OverallStatus,
  ZoneData,
  ZoneMetrics,
  ZoneStatus,
  formatDecimal,
} from "./zones";

export const ALLOWED_UNIVERSITIES = [
  "Unpad",
  "ITB",
  "Ikopin",
  "Lainnya",
] as const;

export const ALLOWED_KAWASAN = [
  "Ciseke",
  "GKPN",
  "Sayang",
  "Cikuda",
  "Hegarmanah",
  "Caringin",
] as const;

export type UniversityOption = (typeof ALLOWED_UNIVERSITIES)[number];
export type KawasanOption = (typeof ALLOWED_KAWASAN)[number];

export interface AhpPairwiseFields {
  ahp_c1_vs_c2?: number | null;
  ahp_c1_vs_c3?: number | null;
  ahp_c1_vs_c4?: number | null;
  ahp_c1_vs_c5?: number | null;
  ahp_c2_vs_c3?: number | null;
  ahp_c2_vs_c4?: number | null;
  ahp_c2_vs_c5?: number | null;
  ahp_c3_vs_c4?: number | null;
  ahp_c3_vs_c5?: number | null;
  ahp_c4_vs_c5?: number | null;
}

export interface SurveyResponseRow extends AhpPairwiseFields {
  id?: string;
  respondent_code?: string | null;
  asal_universitas: string;
  asal_universitas_lainnya?: string | null;
  kawasan: string;
  c1_harga_juta: number;
  c2_jarak_km: number;
  c3_fasilitas: number;
  c4_keamanan: number;
  c5_kebisingan: number;
  catatan?: string | null;
  created_at?: string;
}

export interface SurveyInputPayload {
  respondent_code?: string;
  asal_universitas: UniversityOption;
  asal_universitas_lainnya?: string;
  kawasan: KawasanOption;
  ahp_c1_vs_c2: number;
  ahp_c1_vs_c3: number;
  ahp_c1_vs_c4: number;
  ahp_c1_vs_c5: number;
  ahp_c2_vs_c3: number;
  ahp_c2_vs_c4: number;
  ahp_c2_vs_c5: number;
  ahp_c3_vs_c4: number;
  ahp_c3_vs_c5: number;
  ahp_c4_vs_c5: number;
  c1_harga_juta: number;
  c2_jarak_km: number;
  c3_fasilitas: number;
  c4_keamanan: number;
  c5_kebisingan: number;
  catatan?: string;
}

export type DataSourceKind = "supabase" | "local_fallback";

const DEFAULT_AHP_WEIGHTS = [0.28, 0.22, 0.18, 0.22, 0.1] as const;
const DEFAULT_CR = 0.042;
const CRITERIA_TYPES: Array<"cost" | "benefit"> = [
  "cost",
  "cost",
  "benefit",
  "benefit",
  "cost",
];

const SAATY_SCALE_MAP: Record<number, number> = {
  1: 1 / 3,
  2: 0.5,
  3: 1,
  4: 2,
  5: 3,
};

const AHP_PAIR_KEYS: Array<{
  key: keyof AhpPairwiseFields;
  i: number;
  j: number;
}> = [
  { key: "ahp_c1_vs_c2", i: 0, j: 1 },
  { key: "ahp_c1_vs_c3", i: 0, j: 2 },
  { key: "ahp_c1_vs_c4", i: 0, j: 3 },
  { key: "ahp_c1_vs_c5", i: 0, j: 4 },
  { key: "ahp_c2_vs_c3", i: 1, j: 2 },
  { key: "ahp_c2_vs_c4", i: 1, j: 3 },
  { key: "ahp_c2_vs_c5", i: 1, j: 4 },
  { key: "ahp_c3_vs_c4", i: 2, j: 3 },
  { key: "ahp_c3_vs_c5", i: 2, j: 4 },
  { key: "ahp_c4_vs_c5", i: 3, j: 4 },
];

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function computeAhpWeightsFromResponses(
  responses: SurveyResponseRow[]
): { weights: number[]; consistencyRatio: number; ahpSampleCount: number } {
  const pairwiseMatrix: number[][] = Array.from({ length: 5 }, () =>
    Array(5).fill(1)
  );
  let maxSamples = 0;

  for (const { key, i, j } of AHP_PAIR_KEYS) {
    const vals = responses
      .map((r) => r[key])
      .filter(
        (v): v is number =>
          typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5
      );

    if (vals.length === 0) continue;
    maxSamples = Math.max(maxSamples, vals.length);

    const logMean =
      vals.reduce((acc, s) => acc + Math.log(SAATY_SCALE_MAP[s]), 0) /
      vals.length;
    const gm = Math.exp(logMean);
    pairwiseMatrix[i][j] = gm;
    pairwiseMatrix[j][i] = 1 / gm;
  }

  if (maxSamples === 0) {
    return {
      weights: [...DEFAULT_AHP_WEIGHTS],
      consistencyRatio: DEFAULT_CR,
      ahpSampleCount: 0,
    };
  }

  const colSums = Array.from({ length: 5 }, (_, j) =>
    pairwiseMatrix.reduce((acc, row) => acc + row[j], 0)
  );
  const weights = pairwiseMatrix.map((row) => {
    const rowAvg =
      row.reduce((acc, val, j) => acc + val / colSums[j], 0) / 5;
    return rowAvg;
  });

  const lambdaMax =
    pairwiseMatrix.reduce((acc, row, i) => {
      const aw = row.reduce((s, val, j) => s + val * weights[j], 0);
      return acc + aw / weights[i];
    }, 0) / 5;

  const ci = (lambdaMax - 5) / 4;
  const ri = 1.12;
  const cr = Math.max(0, ci / ri);

  return {
    weights,
    consistencyRatio: roundTo(cr, 4),
    ahpSampleCount: maxSamples,
  };
}

function runTopsis(
  matrix: number[][],
  weights: number[],
  types: Array<"cost" | "benefit">
): Array<{ score: number; dPlus: number; dMinus: number }> {
  const rowCount = matrix.length;
  const colCount = weights.length;

  const denominators = Array.from({ length: colCount }, (_, j) => {
    const sumSq = matrix.reduce((acc, row) => acc + row[j] ** 2, 0);
    return Math.sqrt(sumSq) || 1;
  });

  const weighted = matrix.map((row) =>
    row.map((val, j) => (val / denominators[j]) * weights[j])
  );

  const idealPlus = Array.from({ length: colCount }, (_, j) => {
    const colVals = weighted.map((row) => row[j]);
    return types[j] === "cost" ? Math.min(...colVals) : Math.max(...colVals);
  });

  const idealMinus = Array.from({ length: colCount }, (_, j) => {
    const colVals = weighted.map((row) => row[j]);
    return types[j] === "cost" ? Math.max(...colVals) : Math.min(...colVals);
  });

  return Array.from({ length: rowCount }, (_, i) => {
    const dPlusSq = weighted[i].reduce(
      (acc, y, j) => acc + (y - idealPlus[j]) ** 2,
      0
    );
    const dMinusSq = weighted[i].reduce(
      (acc, y, j) => acc + (y - idealMinus[j]) ** 2,
      0
    );
    const dPlus = Math.sqrt(dPlusSq);
    const dMinus = Math.sqrt(dMinusSq);
    const denom = dPlus + dMinus;
    const score = denom === 0 ? 0 : dMinus / denom;
    return { score, dPlus, dMinus };
  });
}

function getSafetyStatus(c4: number): {
  zoneStatus: ZoneStatus;
  zoneLabel: string;
} {
  if (c4 >= 3.4) return { zoneStatus: "aman", zoneLabel: "Aman" };
  if (c4 >= 2.8) return { zoneStatus: "kurang_aman", zoneLabel: "Kurang Aman" };
  return { zoneStatus: "tidak_aman", zoneLabel: "Tidak Aman" };
}

function getLivingStatus(livingScore: number): {
  livingStatus: LivingStatus;
  livingLabel: string;
} {
  if (livingScore >= 0.6) {
    return { livingStatus: "layak", livingLabel: "Layak" };
  }
  if (livingScore >= 0.5) {
    return { livingStatus: "cukup_layak", livingLabel: "Cukup Layak" };
  }
  return { livingStatus: "tidak_layak", livingLabel: "Tidak Layak" };
}

function getOverallClassification(
  topsisRank: number,
  zoneStatus: ZoneStatus,
  livingStatus: LivingStatus
): { overallStatus: OverallStatus; overallLabel: string } {
  if (topsisRank === 1) {
    return {
      overallStatus: "aman_dan_layak",
      overallLabel: "Rekomendasi Utama (#1)",
    };
  }
  if (zoneStatus === "aman" && livingStatus === "layak") {
    return {
      overallStatus: "aman_dan_layak",
      overallLabel: `Aman & Layak (#${topsisRank})`,
    };
  }
  if (topsisRank <= 4) {
    if (livingStatus === "layak" && zoneStatus !== "aman") {
      return {
        overallStatus: "kompromi",
        overallLabel: `Layak (${zoneStatus === "tidak_aman" ? "Tidak Aman" : "Kurang Aman"})`,
      };
    }
    if (zoneStatus === "aman" && livingStatus !== "layak") {
      return {
        overallStatus: "kompromi",
        overallLabel: `Dipertimbangkan (#${topsisRank})`,
      };
    }
    return {
      overallStatus: "kompromi",
      overallLabel: `Kompromi (#${topsisRank})`,
    };
  }
  if (zoneStatus === "aman" && livingStatus === "tidak_layak") {
    return {
      overallStatus: "kurang_optimal",
      overallLabel: "Aman (Biaya Tinggi)",
    };
  }
  return {
    overallStatus: "kurang_optimal",
    overallLabel: `Kurang Optimal (#${topsisRank})`,
  };
}

function computeZoneAverageMetrics(
  baseZone: ZoneData,
  rows: SurveyResponseRow[]
): ZoneMetrics {
  if (rows.length === 0) return baseZone.metrics;
  const n = rows.length;
  const sum = rows.reduce(
    (acc, r) => {
      acc.c1 += Number(r.c1_harga_juta);
      acc.c2 += Number(r.c2_jarak_km);
      acc.c3 += Number(r.c3_fasilitas);
      acc.c4 += Number(r.c4_keamanan);
      acc.c5 += Number(r.c5_kebisingan);
      return acc;
    },
    { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 }
  );

  return {
    c1_harga_juta: roundTo(sum.c1 / n, 2),
    c2_jarak_km: roundTo(sum.c2 / n, 3),
    c3_fasilitas: roundTo(sum.c3 / n, 2),
    c4_keamanan: roundTo(sum.c4 / n, 2),
    c5_kebisingan: roundTo(sum.c5 / n, 2),
  };
}

export function computeDatasetFromResponses(
  responses: SurveyResponseRow[],
  source: DataSourceKind = "supabase"
): JatinangorDataset {
  const baseZones = DATASET.zones;

  const { weights: ahpWeights, consistencyRatio } =
    computeAhpWeightsFromResponses(responses);

  const grouped = new Map<string, SurveyResponseRow[]>();
  for (const z of baseZones) {
    grouped.set(z.name.split(" (")[0].toLowerCase(), []);
  }
  for (const row of responses) {
    const key = row.kawasan.trim().toLowerCase();
    const bucket = grouped.get(key);
    if (bucket) bucket.push(row);
  }

  const metricsList = baseZones.map((z) => {
    const shortName = z.name.split(" (")[0].toLowerCase();
    return computeZoneAverageMetrics(z, grouped.get(shortName) ?? []);
  });

  const fullMatrix = metricsList.map((m) => [
    m.c1_harga_juta,
    m.c2_jarak_km,
    m.c3_fasilitas,
    m.c4_keamanan,
    m.c5_kebisingan,
  ]);
  const livingMatrix = metricsList.map((m) => [
    m.c1_harga_juta,
    m.c2_jarak_km,
    m.c3_fasilitas,
    m.c5_kebisingan,
  ]);

  const overallResults = runTopsis(fullMatrix, ahpWeights, CRITERIA_TYPES);
  const livingResults = runTopsis(
    livingMatrix,
    [ahpWeights[0], ahpWeights[1], ahpWeights[2], ahpWeights[4]],
    ["cost", "cost", "benefit", "cost"]
  );

  const overallOrder = baseZones
    .map((_, idx) => ({ idx, val: overallResults[idx].score }))
    .sort((a, b) => b.val - a.val);
  const overallRankMap = new Map<number, number>();
  overallOrder.forEach((item, pos) => overallRankMap.set(item.idx, pos + 1));

  const livingOrder = baseZones
    .map((_, idx) => ({ idx, val: livingResults[idx].score }))
    .sort((a, b) => b.val - a.val);
  const livingRankMap = new Map<number, number>();
  livingOrder.forEach((item, pos) => livingRankMap.set(item.idx, pos + 1));

  const safetyOrder = baseZones
    .map((_, idx) => ({
      idx,
      c4: metricsList[idx].c4_keamanan,
      vi: overallResults[idx].score,
    }))
    .sort((a, b) => (b.c4 !== a.c4 ? b.c4 - a.c4 : b.vi - a.vi));
  const safetyRankMap = new Map<number, number>();
  safetyOrder.forEach((item, pos) => safetyRankMap.set(item.idx, pos + 1));

  const updatedZones: ZoneData[] = baseZones.map((baseZone, idx) => {
    const metrics = metricsList[idx];
    const shortName = baseZone.name.split(" (")[0].toLowerCase();
    const respondentCount = (grouped.get(shortName) ?? []).length;

    const topsisScore = roundTo(overallResults[idx].score, 4);
    const dPlus = roundTo(overallResults[idx].dPlus, 4);
    const dMinus = roundTo(overallResults[idx].dMinus, 4);
    const livingScore = roundTo(livingResults[idx].score, 4);

    const topsisRank = overallRankMap.get(idx) ?? idx + 1;
    const livingRank = livingRankMap.get(idx) ?? idx + 1;
    const safetyRank = safetyRankMap.get(idx) ?? idx + 1;

    const { zoneStatus, zoneLabel } = getSafetyStatus(metrics.c4_keamanan);
    const { livingStatus, livingLabel } = getLivingStatus(livingScore);
    const { overallStatus, overallLabel } = getOverallClassification(
      topsisRank,
      zoneStatus,
      livingStatus
    );

    const overallVerdict = `Peringkat #${topsisRank} Overall (Vi = ${formatDecimal(topsisScore, 4)}) & #${livingRank} Kelayakan: sewa Rp${formatDecimal(metrics.c1_harga_juta, 1)} jt/thn, jarak ${formatDecimal(metrics.c2_jarak_km, 2)} km, keamanan ${formatDecimal(metrics.c4_keamanan, 1)}/5 (${zoneLabel}).`;

    const summary = `Agregasi dari ${respondentCount} responden pada kawasan ${baseZone.name.split(" (")[0]}: harga sewa rata-rata Rp${formatDecimal(metrics.c1_harga_juta, 2)} jt/tahun, jarak ${formatDecimal(metrics.c2_jarak_km, 3)} km, fasilitas ${formatDecimal(metrics.c3_fasilitas, 1)}/5, keamanan ${formatDecimal(metrics.c4_keamanan, 1)}/5 (${zoneLabel}), dan kebisingan ${formatDecimal(metrics.c5_kebisingan, 1)}/5. Menempati peringkat #${topsisRank} AHP-TOPSIS (Vi = ${formatDecimal(topsisScore, 4)}).`;

    return {
      ...baseZone,
      zoneStatus,
      zoneLabel,
      safetyRank,
      livingStatus,
      livingLabel,
      livingScore,
      livingRank,
      overallStatus,
      overallLabel,
      overallVerdict,
      topsisRank,
      topsisScore,
      dPlus,
      dMinus,
      metrics,
      summary,
      respondentCount,
    };
  });

  const univCounts = new Map<string, number>();
  for (const r of responses) {
    const u =
      r.asal_universitas === "Lainnya" && r.asal_universitas_lainnya
        ? r.asal_universitas_lainnya
        : r.asal_universitas || "Lainnya";
    univCounts.set(u, (univCounts.get(u) ?? 0) + 1);
  }
  const univSummary = Array.from(univCounts.entries())
    .map(([u, cnt]) => `${u} ${cnt}`)
    .join(", ");

  const updatedCriteria = DATASET.criteria.map((c, j) => ({
    ...c,
    ahpWeight: roundTo(ahpWeights[j], 4),
  }));

  return {
    metadata: {
      ...DATASET.metadata,
      consistencyRatio,
      sampleSize: responses.length,
      isSimulated: source !== "supabase",
      priceCalibration:
        source === "supabase"
          ? `Data dinamis Supabase (${responses.length} responden: ${univSummary})`
          : `Data lokal fallback (${responses.length} responden: ${univSummary})`,
      note: `Nilai V_i tertinggi merupakan kompromi terbaik berdasarkan bobot kriteria AHP dinamis (harga ${Math.round(ahpWeights[0] * 100)}%, jarak ${Math.round(ahpWeights[1] * 100)}%, fasilitas ${Math.round(ahpWeights[2] * 100)}%, keamanan ${Math.round(ahpWeights[3] * 100)}%, kebisingan ${Math.round(ahpWeights[4] * 100)}%). Tiga kategori disajikan terpisah: (1) Keamanan (C4), (2) Kelayakan Hunian (C1, C2, C3, C5), dan (3) Overall Aman & Layak (AHP-TOPSIS V_i).`,
    },
    criteria: updatedCriteria,
    zones: updatedZones,
  };
}

export function validateSurveyPayload(
  raw: unknown
): { ok: true; data: SurveyInputPayload } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Payload harus berupa objek JSON." };
  }
  const body = raw as Record<string, unknown>;

  const asal =
    typeof body.asal_universitas === "string"
      ? body.asal_universitas.trim()
      : "";
  if (!ALLOWED_UNIVERSITIES.includes(asal as UniversityOption)) {
    return {
      ok: false,
      error: `Asal perguruan tinggi tidak valid. Pilih: ${ALLOWED_UNIVERSITIES.join(", ")}.`,
    };
  }

  let asalLainnya: string | undefined;
  if (typeof body.asal_universitas_lainnya === "string") {
    const trimmed = body.asal_universitas_lainnya.trim();
    if (trimmed.length > 100) {
      return {
        ok: false,
        error: "Nama perguruan tinggi lainnya maksimal 100 karakter.",
      };
    }
    if (trimmed.length > 0) {
      asalLainnya = trimmed;
    }
  }
  if (asal === "Lainnya" && !asalLainnya) {
    return {
      ok: false,
      error: "Mohon isi nama perguruan tinggi pada kolom Other.",
    };
  }

  const kawasan = typeof body.kawasan === "string" ? body.kawasan.trim() : "";
  if (!ALLOWED_KAWASAN.includes(kawasan as KawasanOption)) {
    return {
      ok: false,
      error: `Kawasan tidak valid. Pilih: ${ALLOWED_KAWASAN.join(", ")}.`,
    };
  }

  const parseScale15 = (val: unknown): number | null => {
    const n = Number(val);
    if (!Number.isInteger(n) || n < 1 || n > 5) return null;
    return n;
  };

  const ahpValues: Record<string, number> = {};
  for (const { key } of AHP_PAIR_KEYS) {
    const parsed = parseScale15(body[key]);
    if (parsed === null) {
      return {
        ok: false,
        error: `Perbandingan kriteria (${key.replace("ahp_", "").toUpperCase()}) wajib dipilih skala 1–5.`,
      };
    }
    ahpValues[key] = parsed;
  }

  const c1 = Number(body.c1_harga_juta);
  if (!Number.isFinite(c1) || c1 < 1 || c1 > 100) {
    return {
      ok: false,
      error:
        "Harga (C1) harus berupa angka antara 1 hingga 100 (dalam Rp juta/tahun).",
    };
  }

  const c2 = Number(body.c2_jarak_km);
  if (!Number.isFinite(c2) || c2 < 0.05 || c2 > 25) {
    return {
      ok: false,
      error: "Jarak (C2) harus berupa angka antara 0,05 hingga 25 km.",
    };
  }

  const c3 = parseScale15(body.c3_fasilitas);
  if (c3 === null) {
    return { ok: false, error: "Fasilitas (C3) wajib dipilih skala 1–5." };
  }

  const c4 = parseScale15(body.c4_keamanan);
  if (c4 === null) {
    return { ok: false, error: "Keamanan (C4) wajib dipilih skala 1–5." };
  }

  const c5 = parseScale15(body.c5_kebisingan);
  if (c5 === null) {
    return { ok: false, error: "Kebisingan (C5) wajib dipilih skala 1–5." };
  }

  let respondent_code: string | undefined;
  if (typeof body.respondent_code === "string") {
    const trimmedCode = body.respondent_code.trim();
    if (trimmedCode.length > 30) {
      return {
        ok: false,
        error: "Nama/kode responden maksimal 30 karakter.",
      };
    }
    if (trimmedCode.length > 0) {
      respondent_code = trimmedCode;
    }
  }

  let catatan: string | undefined;
  if (typeof body.catatan === "string") {
    const trimmed = body.catatan.trim();
    if (trimmed.length > 200) {
      return { ok: false, error: "Catatan maksimal 200 karakter." };
    }
    if (trimmed.length > 0) {
      catatan = trimmed;
    }
  }

  return {
    ok: true,
    data: {
      respondent_code,
      asal_universitas: asal as UniversityOption,
      asal_universitas_lainnya: asal === "Lainnya" ? asalLainnya : undefined,
      kawasan: kawasan as KawasanOption,
      ahp_c1_vs_c2: ahpValues.ahp_c1_vs_c2,
      ahp_c1_vs_c3: ahpValues.ahp_c1_vs_c3,
      ahp_c1_vs_c4: ahpValues.ahp_c1_vs_c4,
      ahp_c1_vs_c5: ahpValues.ahp_c1_vs_c5,
      ahp_c2_vs_c3: ahpValues.ahp_c2_vs_c3,
      ahp_c2_vs_c4: ahpValues.ahp_c2_vs_c4,
      ahp_c2_vs_c5: ahpValues.ahp_c2_vs_c5,
      ahp_c3_vs_c4: ahpValues.ahp_c3_vs_c4,
      ahp_c3_vs_c5: ahpValues.ahp_c3_vs_c5,
      ahp_c4_vs_c5: ahpValues.ahp_c4_vs_c5,
      c1_harga_juta: roundTo(c1, 2),
      c2_jarak_km: roundTo(c2, 3),
      c3_fasilitas: c3,
      c4_keamanan: c4,
      c5_kebisingan: c5,
      catatan,
    },
  };
}

import fs from "node:fs";
import path from "node:path";
import {
  DataSourceKind,
  SurveyInputPayload,
  SurveyResponseRow,
} from "./ahpTopsis";
import { createSupabaseServerClient } from "./supabase";

const FALLBACK_CSV_PATH = path.join(
  process.cwd(),
  "data",
  "responden_simulasi.csv"
);

function parseLocalFallbackCsv(): SurveyResponseRow[] {
  const raw = fs.readFileSync(FALLBACK_CSV_PATH, "utf-8");
  const lines = raw.trim().split(/\r?\n/);
  if (lines.length <= 1) return [];

  return lines.slice(1).map((line) => {
    const [
      respondent_code,
      asal_universitas,
      kawasan,
      c1,
      c2,
      c3,
      c4,
      c5,
    ] = line.split(",");
    return {
      id: respondent_code,
      respondent_code,
      asal_universitas,
      kawasan,
      c1_harga_juta: Number(c1),
      c2_jarak_km: Number(c2),
      c3_fasilitas: Number(c3),
      c4_keamanan: Number(c4),
      c5_kebisingan: Number(c5),
    };
  });
}

const PUBLIC_COLUMNS = [
  "id",
  "respondent_code",
  "asal_universitas",
  "asal_universitas_lainnya",
  "kawasan",
  "ahp_c1_vs_c2",
  "ahp_c1_vs_c3",
  "ahp_c1_vs_c4",
  "ahp_c1_vs_c5",
  "ahp_c2_vs_c3",
  "ahp_c2_vs_c4",
  "ahp_c2_vs_c5",
  "ahp_c3_vs_c4",
  "ahp_c3_vs_c5",
  "ahp_c4_vs_c5",
  "c1_harga_juta",
  "c2_jarak_km",
  "c3_fasilitas",
  "c4_keamanan",
  "c5_kebisingan",
  "catatan",
  "created_at",
].join(", ");

function mapDbRow(item: Record<string, unknown>): SurveyResponseRow {
  const numOrNull = (val: unknown) =>
    val === null || val === undefined ? null : Number(val);
  return {
    id: String(item.id),
    respondent_code: (item.respondent_code as string | null) ?? null,
    asal_universitas: String(item.asal_universitas),
    asal_universitas_lainnya:
      (item.asal_universitas_lainnya as string | null) ?? null,
    kawasan: String(item.kawasan),
    ahp_c1_vs_c2: numOrNull(item.ahp_c1_vs_c2),
    ahp_c1_vs_c3: numOrNull(item.ahp_c1_vs_c3),
    ahp_c1_vs_c4: numOrNull(item.ahp_c1_vs_c4),
    ahp_c1_vs_c5: numOrNull(item.ahp_c1_vs_c5),
    ahp_c2_vs_c3: numOrNull(item.ahp_c2_vs_c3),
    ahp_c2_vs_c4: numOrNull(item.ahp_c2_vs_c4),
    ahp_c2_vs_c5: numOrNull(item.ahp_c2_vs_c5),
    ahp_c3_vs_c4: numOrNull(item.ahp_c3_vs_c4),
    ahp_c3_vs_c5: numOrNull(item.ahp_c3_vs_c5),
    ahp_c4_vs_c5: numOrNull(item.ahp_c4_vs_c5),
    c1_harga_juta: Number(item.c1_harga_juta),
    c2_jarak_km: Number(item.c2_jarak_km),
    c3_fasilitas: Number(item.c3_fasilitas),
    c4_keamanan: Number(item.c4_keamanan),
    c5_kebisingan: Number(item.c5_kebisingan),
    catatan: (item.catatan as string | null) ?? null,
    created_at: (item.created_at as string | undefined) ?? undefined,
  };
}

export async function getSurveyResponses(): Promise<{
  rows: SurveyResponseRow[];
  source: DataSourceKind;
  warning?: string;
}> {
  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return {
      rows: parseLocalFallbackCsv(),
      source: "local_fallback",
      warning:
        "Supabase belum dikonfigurasi (.env.local). Menampilkan data fallback lokal.",
    };
  }

  const { data, error } = await supabase
    .from("survey_responses")
    .select(PUBLIC_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(5000);

  if (error) {
    console.error("[surveyRepo] Supabase query failed:", error.message);
    return {
      rows: parseLocalFallbackCsv(),
      source: "local_fallback",
      warning: "Gagal membaca tabel Supabase. Menggunakan data fallback lokal.",
    };
  }

  if (!data || data.length === 0) {
    return {
      rows: parseLocalFallbackCsv(),
      source: "local_fallback",
      warning:
        "Tabel survey_responses di Supabase masih kosong. Jalankan seed SQL di supabase/schema.sql.",
    };
  }

  const rows = (data as unknown as Record<string, unknown>[]).map(mapDbRow);
  return { rows, source: "supabase" };
}

export async function insertSurveyResponse(
  payload: SurveyInputPayload
): Promise<
  | { ok: true; row: SurveyResponseRow }
  | { ok: false; status: number; message: string }
> {
  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      status: 503,
      message:
        "Supabase belum terhubung. Tambahkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local.",
    };
  }

  let generatedCode = payload.respondent_code;
  if (!generatedCode) {
    const { count } = await supabase
      .from("survey_responses")
      .select("id", { count: "exact", head: true });
    const nextNum = (count ?? 0) + 1;
    generatedCode = `R${String(nextNum).padStart(2, "0")}`;
  }

  const { data, error } = await supabase
    .from("survey_responses")
    .insert({
      respondent_code: generatedCode,
      asal_universitas: payload.asal_universitas,
      asal_universitas_lainnya: payload.asal_universitas_lainnya ?? null,
      kawasan: payload.kawasan,
      ahp_c1_vs_c2: payload.ahp_c1_vs_c2,
      ahp_c1_vs_c3: payload.ahp_c1_vs_c3,
      ahp_c1_vs_c4: payload.ahp_c1_vs_c4,
      ahp_c1_vs_c5: payload.ahp_c1_vs_c5,
      ahp_c2_vs_c3: payload.ahp_c2_vs_c3,
      ahp_c2_vs_c4: payload.ahp_c2_vs_c4,
      ahp_c2_vs_c5: payload.ahp_c2_vs_c5,
      ahp_c3_vs_c4: payload.ahp_c3_vs_c4,
      ahp_c3_vs_c5: payload.ahp_c3_vs_c5,
      ahp_c4_vs_c5: payload.ahp_c4_vs_c5,
      c1_harga_juta: payload.c1_harga_juta,
      c2_jarak_km: payload.c2_jarak_km,
      c3_fasilitas: payload.c3_fasilitas,
      c4_keamanan: payload.c4_keamanan,
      c5_kebisingan: payload.c5_kebisingan,
      catatan: payload.catatan ?? null,
    })
    .select(PUBLIC_COLUMNS)
    .single();

  if (error || !data) {
    console.error("[surveyRepo] Supabase insert failed:", error?.message);
    return {
      ok: false,
      status: 500,
      message:
        "Gagal menyimpan data ke Supabase. Pastikan kolom & RLS policy tabel survey_responses sudah terbaru.",
    };
  }

  return {
    ok: true,
    row: mapDbRow(data as unknown as Record<string, unknown>),
  };
}

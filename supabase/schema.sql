-- ============================================================================
-- Skema Database Supabase untuk JatinangorAman (AHP-TOPSIS Dinamis)
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists pgcrypto;

create table if not exists public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  respondent_code text,
  asal_universitas text not null check (asal_universitas in ('Unpad', 'ITB', 'Ikopin', 'Lainnya')),
  asal_universitas_lainnya text check (char_length(asal_universitas_lainnya) <= 100),
  kawasan text not null check (kawasan in ('Ciseke', 'GKPN', 'Sayang', 'Cikuda', 'Hegarmanah', 'Caringin')),
  -- Section 2: Perbandingan Berpasangan Kriteria AHP (skala 1-5)
  ahp_c1_vs_c2 smallint check (ahp_c1_vs_c2 between 1 and 5),
  ahp_c1_vs_c3 smallint check (ahp_c1_vs_c3 between 1 and 5),
  ahp_c1_vs_c4 smallint check (ahp_c1_vs_c4 between 1 and 5),
  ahp_c1_vs_c5 smallint check (ahp_c1_vs_c5 between 1 and 5),
  ahp_c2_vs_c3 smallint check (ahp_c2_vs_c3 between 1 and 5),
  ahp_c2_vs_c4 smallint check (ahp_c2_vs_c4 between 1 and 5),
  ahp_c2_vs_c5 smallint check (ahp_c2_vs_c5 between 1 and 5),
  ahp_c3_vs_c4 smallint check (ahp_c3_vs_c4 between 1 and 5),
  ahp_c3_vs_c5 smallint check (ahp_c3_vs_c5 between 1 and 5),
  ahp_c4_vs_c5 smallint check (ahp_c4_vs_c5 between 1 and 5),
  -- Section 3: Evaluasi Kondisi Kawasan Hunian
  c1_harga_juta numeric(6, 2) not null check (c1_harga_juta >= 1 and c1_harga_juta <= 100),
  c2_jarak_km numeric(6, 3) not null check (c2_jarak_km >= 0.05 and c2_jarak_km <= 25),
  c3_fasilitas smallint not null check (c3_fasilitas between 1 and 5),
  c4_keamanan smallint not null check (c4_keamanan between 1 and 5),
  c5_kebisingan smallint not null check (c5_kebisingan between 1 and 5),
  catatan text check (char_length(catatan) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists idx_survey_responses_kawasan
  on public.survey_responses (kawasan);

create index if not exists idx_survey_responses_created_at
  on public.survey_responses (created_at desc);

alter table public.survey_responses enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert on public.survey_responses to anon, authenticated;

drop policy if exists "Public can read survey_responses" on public.survey_responses;
create policy "Public can read survey_responses"
  on public.survey_responses
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can insert survey_responses" on public.survey_responses;
create policy "Public can insert survey_responses"
  on public.survey_responses
  for insert
  to anon, authenticated
  with check (
    asal_universitas in ('Unpad', 'ITB', 'Ikopin', 'Lainnya')
    and kawasan in ('Ciseke', 'GKPN', 'Sayang', 'Cikuda', 'Hegarmanah', 'Caringin')
    and c1_harga_juta between 1 and 100
    and c2_jarak_km between 0.05 and 25
    and c3_fasilitas between 1 and 5
    and c4_keamanan between 1 and 5
    and c5_kebisingan between 1 and 5
    and (ahp_c1_vs_c2 is null or ahp_c1_vs_c2 between 1 and 5)
    and (ahp_c1_vs_c3 is null or ahp_c1_vs_c3 between 1 and 5)
    and (ahp_c1_vs_c4 is null or ahp_c1_vs_c4 between 1 and 5)
    and (ahp_c1_vs_c5 is null or ahp_c1_vs_c5 between 1 and 5)
    and (ahp_c2_vs_c3 is null or ahp_c2_vs_c3 between 1 and 5)
    and (ahp_c2_vs_c4 is null or ahp_c2_vs_c4 between 1 and 5)
    and (ahp_c2_vs_c5 is null or ahp_c2_vs_c5 between 1 and 5)
    and (ahp_c3_vs_c4 is null or ahp_c3_vs_c4 between 1 and 5)
    and (ahp_c3_vs_c5 is null or ahp_c3_vs_c5 between 1 and 5)
    and (ahp_c4_vs_c5 is null or ahp_c4_vs_c5 between 1 and 5)
  );

-- Seed awal 30 responden (hanya diisi jika tabel masih kosong)
insert into public.survey_responses (
  respondent_code, asal_universitas, kawasan,
  c1_harga_juta, c2_jarak_km, c3_fasilitas, c4_keamanan, c5_kebisingan,
  ahp_c1_vs_c2, ahp_c1_vs_c3, ahp_c1_vs_c4, ahp_c1_vs_c5,
  ahp_c2_vs_c3, ahp_c2_vs_c4, ahp_c2_vs_c5,
  ahp_c3_vs_c4, ahp_c3_vs_c5, ahp_c4_vs_c5
)
select * from (
  values
    ('R01','Unpad','Ciseke',9.50,1.000,3,2,5, 4,5,3,5,2,4,5,2,4,5),
    ('R02','ITB','Ciseke',16.50,1.520,4,3,4, 4,5,3,4,1,2,5,3,5,4),
    ('R03','Unpad','Ciseke',19.50,1.330,5,3,4, 4,5,1,4,3,2,3,3,4,5),
    ('R04','Unpad','Ciseke',10.50,1.480,3,2,5, 5,4,2,4,2,4,4,2,4,5),
    ('R05','ITB','Ciseke',12.00,1.630,3,2,4, 3,3,1,4,4,5,4,4,4,5),
    ('R06','Unpad','GKPN',21.00,2.200,5,4,2, 5,5,4,4,3,3,4,3,5,5),
    ('R07','ITB','GKPN',18.50,0.850,4,5,2, 5,3,3,5,3,5,3,1,4,5),
    ('R08','Unpad','GKPN',22.50,2.500,5,5,1, 4,4,4,5,3,4,5,1,5,5),
    ('R09','Ikopin','GKPN',17.50,1.550,4,4,2, 4,5,1,4,3,4,4,3,4,5),
    ('R10','Unpad','GKPN',20.50,2.380,5,4,2, 2,3,3,5,3,3,4,3,5,5),
    ('R11','Unpad','Sayang',9.50,1.850,3,3,4, 3,5,3,4,5,5,4,2,5,4),
    ('R12','Ikopin','Sayang',15.50,1.980,4,4,3, 2,4,4,4,3,4,5,1,5,5),
    ('R13','Unpad','Sayang',8.50,2.050,3,3,4, 5,5,2,2,3,5,5,1,4,5),
    ('R14','ITB','Sayang',18.50,1.650,4,4,3, 4,3,3,5,4,3,4,3,5,4),
    ('R15','Unpad','Sayang',11.00,1.950,3,3,4, 2,5,4,4,4,5,5,2,4,4),
    ('R16','Unpad','Cikuda',8.00,0.950,3,2,1, 5,5,1,3,2,4,4,2,5,4),
    ('R17','ITB','Cikuda',9.50,3.130,3,3,2, 3,5,3,3,2,3,4,3,3,4),
    ('R18','Unpad','Cikuda',7.50,1.730,2,2,2, 5,3,5,5,4,5,2,3,5,4),
    ('R19','ITB','Cikuda',11.50,3.210,3,3,2, 4,5,2,5,3,3,4,2,5,3),
    ('R20','Unpad','Cikuda',8.50,2.130,3,2,1, 3,4,4,4,3,4,4,1,5,4),
    ('R21','Unpad','Hegarmanah',10.50,1.150,4,3,2, 4,2,4,4,3,4,5,2,4,4),
    ('R22','Unpad','Hegarmanah',12.50,1.260,4,4,2, 5,3,4,5,3,5,3,2,5,4),
    ('R23','Unpad','Hegarmanah',9.00,1.220,3,3,2, 4,5,2,4,3,4,5,3,5,4),
    ('R24','Ikopin','Hegarmanah',14.50,2.890,4,4,3, 4,4,4,2,4,5,3,3,5,4),
    ('R25','ITB','Hegarmanah',11.50,1.870,3,3,2, 5,4,5,5,3,4,4,2,5,3),
    ('R26','Ikopin','Caringin',11.50,1.910,4,4,2, 4,4,3,4,3,4,3,2,5,5),
    ('R27','Unpad','Caringin',9.50,2.150,3,3,2, 4,4,3,5,2,4,4,2,5,4),
    ('R28','Ikopin','Caringin',16.50,1.910,4,4,3, 4,5,3,5,4,4,4,1,4,5),
    ('R29','Unpad','Caringin',10.00,2.250,3,4,2, 3,5,3,4,3,3,5,4,5,4),
    ('R30','ITB','Caringin',14.50,0.930,4,4,2, 4,5,3,5,2,4,5,1,5,5)
) as seed(
  respondent_code, asal_universitas, kawasan,
  c1_harga_juta, c2_jarak_km, c3_fasilitas, c4_keamanan, c5_kebisingan,
  ahp_c1_vs_c2, ahp_c1_vs_c3, ahp_c1_vs_c4, ahp_c1_vs_c5,
  ahp_c2_vs_c3, ahp_c2_vs_c4, ahp_c2_vs_c5,
  ahp_c3_vs_c4, ahp_c3_vs_c5, ahp_c4_vs_c5
)
where not exists (select 1 from public.survey_responses limit 1);

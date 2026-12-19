-- Measured face-scan fields on style_profile (scan_version 2).
-- Numbers only are retained; face photos are deleted after analyze-skin.

alter table public.style_profile
  add column if not exists skin_hex text,
  add column if not exists hair_hex text,
  add column if not exists eye_hex text,
  add column if not exists lab_l double precision,
  add column if not exists lab_a double precision,
  add column if not exists lab_b double precision,
  add column if not exists ita double precision,
  add column if not exists hue double precision,
  add column if not exists chroma double precision,
  add column if not exists confidence double precision,
  add column if not exists season_key text,
  add column if not exists undertone_answer_metal text,
  add column if not exists undertone_answer_veins text,
  add column if not exists scan_version integer,
  add column if not exists scanned_at timestamptz;

comment on column public.style_profile.skin_hex is 'Measured skin colour hex from face scan';
comment on column public.style_profile.season_key is '12-season key from classifier (e.g. Warm Autumn)';
comment on column public.style_profile.scan_version is '2 = measure+classify pipeline';
comment on column public.style_profile.undertone_answer_metal is 'Confirm Q1: gold / silver / both';
comment on column public.style_profile.undertone_answer_veins is 'Confirm Q2: green / blue / mix';

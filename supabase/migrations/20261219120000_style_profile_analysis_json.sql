-- Persist the full SkinAnalysisResult so login can restore a completed scan
-- without calling Gemini again. Existing rows are backfilled from saved columns.

alter table public.style_profile
  add column if not exists analysis jsonb;

comment on column public.style_profile.analysis is
  'Full face-scan analysis JSON restored on login; no photo is kept';

update public.style_profile
set analysis = jsonb_build_object(
  'quality', 'ok',
  'skin_tone', skin_tone,
  'undertone', coalesce(undertone, 'neutral'),
  'undertone_label', case coalesce(undertone, 'neutral')
    when 'cool' then 'Cool Rosy'
    when 'olive' then 'Olive Neutral'
    when 'warm' then 'Warm Golden'
    else 'True Neutral'
  end,
  'undertone_hex', coalesce(skin_hex, '#C4A574'),
  'headline', coalesce(season_palette, skin_tone, 'Your palette'),
  'description',
    'Your saved colour analysis is '
    || coalesce(skin_tone, 'your skin tone')
    || case
      when season_palette is not null then ' in the ' || season_palette || ' season.'
      else '.'
    end,
  'what_it_means', jsonb_build_array(
    coalesce(best_metal, 'Your best metal') || ' flatters your saved undertone',
    'Build looks from your saved colour palette',
    'Your saved skin tone is ' || coalesce(skin_tone, 'on file')
  ),
  'season_palette', coalesce(season_palette, season_key, ''),
  'season_detail', coalesce(season_key, season_palette, ''),
  'palette_description', 'Colours saved from your completed face scan.',
  'best_colors', coalesce(best_colors, '[]'::jsonb),
  'avoid_colors', coalesce(avoid_colors, '[]'::jsonb),
  'best_metal', jsonb_build_object(
    'name', coalesce(best_metal, 'Mixed Metals'),
    'reason', 'Saved from your colour analysis.'
  ),
  'second_metal', jsonb_build_object(
    'name', case
      when best_metal ilike '%silver%' or best_metal ilike '%platinum%' then 'White Gold'
      when best_metal ilike '%mixed%' then 'Yellow Gold'
      when best_metal ilike '%white gold%' then 'Silver & Platinum'
      else 'Rose Gold'
    end,
    'reason', 'Saved as a complementary metal from your colour analysis.'
  ),
  'stone_matches', coalesce(
    (
      select jsonb_agg(jsonb_build_object('name', stone_name, 'hex', '#C4A574'))
      from unnest(coalesce(stone_matches, '{}'::text[])) as stone_name
    ),
    '[]'::jsonb
  ),
  'confidence', confidence,
  'scan_version', scan_version
)
where skin_tone is not null
  and analysis is null;

CREATE OR REPLACE FUNCTION public.applicant_score_items(_owner uuid) RETURNS TABLE(item text,points integer,done boolean) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 WITH t AS (SELECT * FROM applicant_trust WHERE owner_id=_owner)
 SELECT 'email',5,EXISTS(SELECT 1 FROM auth.users WHERE id=_owner AND email_confirmed_at IS NOT NULL)
 UNION ALL SELECT 'phone',5,EXISTS(SELECT 1 FROM profiles WHERE id=_owner AND nullif(btrim(phone),'') IS NOT NULL)
 UNION ALL SELECT 'id',20,EXISTS(SELECT 1 FROM t WHERE id_verified_at IS NOT NULL)
 UNION ALL SELECT 'selfie',10,EXISTS(SELECT 1 FROM t WHERE selfie_verified_at IS NOT NULL)
 UNION ALL SELECT 'cv',5,EXISTS(SELECT 1 FROM applicant_cvs WHERE owner_id=_owner)
 UNION ALL SELECT 'profile',10,EXISTS(SELECT 1 FROM applicant_profiles WHERE owner_id=_owner AND status='published' AND char_length(btrim(role_title))>0 AND hourly_rate>0 AND years_experience IS NOT NULL AND coalesce(cardinality(past_titles),0)>=1 AND coalesce(cardinality(industries),0)>=1 AND coalesce(cardinality(highlights),0)>=3 AND hours_per_week IS NOT NULL AND start_availability IS NOT NULL AND coalesce(cardinality(availability_list),0)>=1 AND coalesce(cardinality(time_zones),0)>=1)
 UNION ALL SELECT 'video',8,EXISTS(SELECT 1 FROM applicant_profiles WHERE owner_id=_owner AND nullif(btrim(video_path),'') IS NOT NULL)
 UNION ALL SELECT 'voice',4,EXISTS(SELECT 1 FROM applicant_profiles WHERE owner_id=_owner AND (nullif(btrim(voice_path),'') IS NOT NULL OR nullif(btrim(voice_link),'') IS NOT NULL))
 UNION ALL SELECT 'portfolio',4,EXISTS(SELECT 1 FROM t WHERE portfolio_url IS NOT NULL)
 UNION ALL SELECT 'linkedin',4,EXISTS(SELECT 1 FROM t WHERE linkedin_url IS NOT NULL)
 UNION ALL SELECT 'speed',5,EXISTS(SELECT 1 FROM t WHERE speed_mbps>=25 AND speed_tested_at IS NOT NULL)
 UNION ALL SELECT 'backup_internet',5,EXISTS(SELECT 1 FROM t WHERE backup_internet)
 UNION ALL SELECT 'backup_power',5,EXISTS(SELECT 1 FROM t WHERE backup_power)
 UNION ALL SELECT 'assessment',10,EXISTS(SELECT 1 FROM public.compatibility_results WHERE owner_id=_owner)
$$;
REVOKE ALL ON FUNCTION public.applicant_score_items(uuid) FROM PUBLIC,anon,authenticated;
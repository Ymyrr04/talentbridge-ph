CREATE TABLE public.applicant_trust (
 owner_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE DEFAULT auth.uid(),
 linkedin_url text, portfolio_url text,
 backup_internet boolean NOT NULL DEFAULT false, backup_internet_note text,
 backup_power boolean NOT NULL DEFAULT false, backup_power_note text,
 phone_verified_at timestamptz, id_verified_at timestamptz, selfie_verified_at timestamptz,
 speed_mbps numeric, speed_tested_at timestamptz, assessment_passed_at timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT trust_linkedin CHECK (linkedin_url IS NULL OR (linkedin_url LIKE 'https://%' AND char_length(linkedin_url) BETWEEN 9 AND 300)),
 CONSTRAINT trust_portfolio CHECK (portfolio_url IS NULL OR (portfolio_url LIKE 'https://%' AND char_length(portfolio_url) BETWEEN 9 AND 300)),
 CONSTRAINT trust_internet_note CHECK (char_length(backup_internet_note) <= 120),
 CONSTRAINT trust_power_note CHECK (char_length(backup_power_note) <= 120),
 CONSTRAINT trust_speed CHECK (speed_mbps IS NULL OR speed_mbps >= 0)
);
GRANT SELECT ON public.applicant_trust TO authenticated;
GRANT INSERT (owner_id, linkedin_url, portfolio_url, backup_internet, backup_internet_note, backup_power, backup_power_note) ON public.applicant_trust TO authenticated;
GRANT UPDATE (linkedin_url, portfolio_url, backup_internet, backup_internet_note, backup_power, backup_power_note) ON public.applicant_trust TO authenticated;
GRANT ALL ON public.applicant_trust TO service_role;
ALTER TABLE public.applicant_trust ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner or admin reads trust" ON public.applicant_trust FOR SELECT TO authenticated USING (owner_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Applicant inserts own trust" ON public.applicant_trust FOR INSERT TO authenticated WITH CHECK (owner_id=auth.uid() AND public.has_role(auth.uid(),'applicant'));
CREATE POLICY "Applicant updates own trust" ON public.applicant_trust FOR UPDATE TO authenticated USING (owner_id=auth.uid() AND public.has_role(auth.uid(),'applicant')) WITH CHECK (owner_id=auth.uid() AND public.has_role(auth.uid(),'applicant'));
CREATE FUNCTION public.protect_applicant_trust() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF current_user IN ('authenticated','anon') THEN
  IF TG_OP='INSERT' THEN
   IF NEW.phone_verified_at IS NOT NULL OR NEW.id_verified_at IS NOT NULL OR NEW.selfie_verified_at IS NOT NULL OR NEW.speed_mbps IS NOT NULL OR NEW.speed_tested_at IS NOT NULL OR NEW.assessment_passed_at IS NOT NULL THEN RAISE EXCEPTION 'Verification results can only be set server-side.'; END IF;
  ELSIF NEW.owner_id IS DISTINCT FROM OLD.owner_id OR NEW.phone_verified_at IS DISTINCT FROM OLD.phone_verified_at OR NEW.id_verified_at IS DISTINCT FROM OLD.id_verified_at OR NEW.selfie_verified_at IS DISTINCT FROM OLD.selfie_verified_at OR NEW.speed_mbps IS DISTINCT FROM OLD.speed_mbps OR NEW.speed_tested_at IS DISTINCT FROM OLD.speed_tested_at OR NEW.assessment_passed_at IS DISTINCT FROM OLD.assessment_passed_at THEN
   RAISE EXCEPTION 'Verification results can only be set server-side.';
  END IF;
 END IF;
 NEW.updated_at:=now(); RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.protect_applicant_trust() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER protect_applicant_trust BEFORE INSERT OR UPDATE ON public.applicant_trust FOR EACH ROW EXECUTE FUNCTION public.protect_applicant_trust();
CREATE FUNCTION public.applicant_score_level(_score integer) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT CASE WHEN _score<40 THEN 'Getting started' WHEN _score<70 THEN 'Good' WHEN _score<90 THEN 'Strong' ELSE 'Excellent' END $$;
REVOKE ALL ON FUNCTION public.applicant_score_level(integer) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.applicant_score_items(_owner uuid) RETURNS TABLE(item text,points integer,done boolean) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 WITH t AS (SELECT * FROM applicant_trust WHERE owner_id=_owner)
 SELECT 'email',5,EXISTS(SELECT 1 FROM auth.users WHERE id=_owner AND email_confirmed_at IS NOT NULL)
 UNION ALL SELECT 'phone',10,EXISTS(SELECT 1 FROM t WHERE phone_verified_at IS NOT NULL)
 UNION ALL SELECT 'id',15,EXISTS(SELECT 1 FROM t WHERE id_verified_at IS NOT NULL)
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
 UNION ALL SELECT 'assessment',10,EXISTS(SELECT 1 FROM t WHERE assessment_passed_at IS NOT NULL)
$$;
REVOKE ALL ON FUNCTION public.applicant_score_items(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.applicant_score_summary(_owner uuid) RETURNS TABLE(score integer,level text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT s.total,public.applicant_score_level(s.total) FROM (SELECT coalesce(sum(points) FILTER(WHERE done),0)::integer AS total FROM public.applicant_score_items(_owner)) s
$$;
REVOKE ALL ON FUNCTION public.applicant_score_summary(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.applicant_score(_owner uuid) RETURNS TABLE(total integer,level text,breakdown jsonb) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT (auth.uid()=_owner OR public.has_role(auth.uid(),'admin') OR (public.has_role(auth.uid(),'client') AND EXISTS(SELECT 1 FROM job_applications a JOIN job_posts j ON j.id=a.job_id WHERE a.applicant_id=_owner AND j.owner_id=auth.uid()))) THEN RAISE EXCEPTION 'Not allowed to view this applicant score.' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT s.score,s.level,(SELECT jsonb_agg(jsonb_build_object('item',i.item,'points',i.points,'done',i.done)) FROM public.applicant_score_items(_owner) i) FROM public.applicant_score_summary(_owner) s;
END $$;
REVOKE ALL ON FUNCTION public.applicant_score(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.applicant_score(uuid) TO authenticated;
DROP FUNCTION public.incoming_applications();
CREATE FUNCTION public.incoming_applications() RETURNS TABLE(id uuid,job_id uuid,job_title text,applicant_name text,role_title text,hourly_rate numeric,cover_note text,status text,created_at timestamptz,cv_path text,cv_original_filename text,portfolio_url text,score integer,level text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT a.id,a.job_id,j.title,p.name,ap.role_title,ap.hourly_rate,a.cover_note,a.status,a.created_at,c.cv_path,c.cv_original_filename,a.portfolio_url,s.score,s.level
 FROM job_applications a JOIN job_posts j ON j.id=a.job_id JOIN profiles p ON p.id=a.applicant_id JOIN applicant_profiles ap ON ap.id=a.applicant_profile_id LEFT JOIN applicant_cvs c ON c.owner_id=a.applicant_id CROSS JOIN LATERAL public.applicant_score_summary(a.applicant_id) s WHERE j.owner_id=auth.uid() ORDER BY a.created_at DESC
$$;
REVOKE ALL ON FUNCTION public.incoming_applications() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.incoming_applications() TO authenticated;
DROP FUNCTION public.browse_talent();
CREATE FUNCTION public.browse_talent() RETURNS TABLE(id uuid,role_title text,hourly_rate numeric,updated_at timestamptz,initials text,score integer,level text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT ap.id,ap.role_title,ap.hourly_rate,ap.updated_at,upper(coalesce((regexp_match(p.name,'^\s*(\S)'))[1],'?')) || upper(coalesce((regexp_match(p.name,'^\s*\S+\s+(\S)'))[1],'')),s.score,s.level
 FROM applicant_profiles ap JOIN profiles p ON p.id=ap.owner_id CROSS JOIN LATERAL public.applicant_score_summary(ap.owner_id) s
 WHERE ap.status='published' AND (public.has_role(auth.uid(),'client') OR public.has_role(auth.uid(),'admin')) ORDER BY ap.updated_at DESC
$$;
REVOKE ALL ON FUNCTION public.browse_talent() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.browse_talent() TO authenticated;
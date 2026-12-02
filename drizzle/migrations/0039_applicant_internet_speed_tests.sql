ALTER TABLE public.applicant_trust ADD COLUMN speed_upload_mbps numeric;
ALTER TABLE public.applicant_trust ADD CONSTRAINT trust_upload_speed CHECK (speed_upload_mbps IS NULL OR speed_upload_mbps BETWEEN 0 AND 10000);
CREATE TABLE public.applicant_speed_test_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 tested_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.applicant_speed_test_runs TO authenticated;
GRANT ALL ON public.applicant_speed_test_runs TO service_role;
ALTER TABLE public.applicant_speed_test_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads speed test runs" ON public.applicant_speed_test_runs FOR SELECT TO authenticated USING (owner_id=auth.uid());
CREATE INDEX applicant_speed_test_runs_owner_date ON public.applicant_speed_test_runs(owner_id,tested_at);
REVOKE ALL ON public.applicant_speed_test_runs FROM anon,authenticated;
GRANT SELECT ON public.applicant_speed_test_runs TO authenticated;
GRANT ALL ON public.applicant_speed_test_runs TO service_role;
REVOKE INSERT (speed_upload_mbps), UPDATE (speed_upload_mbps) ON public.applicant_trust FROM anon,authenticated;
CREATE OR REPLACE FUNCTION public.protect_applicant_trust() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF current_user IN ('authenticated','anon') THEN
  IF TG_OP='INSERT' THEN
   IF NEW.phone_verified_at IS NOT NULL OR NEW.id_verified_at IS NOT NULL OR NEW.selfie_verified_at IS NOT NULL OR NEW.speed_mbps IS NOT NULL OR NEW.speed_upload_mbps IS NOT NULL OR NEW.speed_tested_at IS NOT NULL OR NEW.assessment_passed_at IS NOT NULL THEN RAISE EXCEPTION 'Verification results can only be set server-side.'; END IF;
  ELSIF NEW.owner_id IS DISTINCT FROM OLD.owner_id OR NEW.phone_verified_at IS DISTINCT FROM OLD.phone_verified_at OR NEW.id_verified_at IS DISTINCT FROM OLD.id_verified_at OR NEW.selfie_verified_at IS DISTINCT FROM OLD.selfie_verified_at OR NEW.speed_mbps IS DISTINCT FROM OLD.speed_mbps OR NEW.speed_upload_mbps IS DISTINCT FROM OLD.speed_upload_mbps OR NEW.speed_tested_at IS DISTINCT FROM OLD.speed_tested_at OR NEW.assessment_passed_at IS DISTINCT FROM OLD.assessment_passed_at THEN
   RAISE EXCEPTION 'Verification results can only be set server-side.';
  END IF;
 END IF;
 NEW.updated_at:=now(); RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.protect_applicant_trust() FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.save_applicant_speed_test(_owner uuid,_download numeric,_upload numeric) RETURNS TABLE(speed_mbps numeric,speed_upload_mbps numeric,speed_tested_at timestamptz) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE tested timestamptz:=now(); day_start timestamptz:=date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
BEGIN
 IF NOT public.has_role(_owner,'applicant') THEN RAISE EXCEPTION 'Only applicants can save speed tests.'; END IF;
 IF _download IS NULL OR _upload IS NULL OR _download::text IN ('NaN','Infinity','-Infinity') OR _upload::text IN ('NaN','Infinity','-Infinity') OR _download<0 OR _download>10000 OR _upload<0 OR _upload>10000 THEN RAISE EXCEPTION 'Speeds must be numbers between 0 and 10000 Mbps.'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('speed_tests:' || _owner::text));
 IF (SELECT count(*) FROM public.applicant_speed_test_runs WHERE owner_id=_owner AND tested_at>=day_start) >=3 THEN RAISE EXCEPTION 'You have reached today''s 3-test limit. Try again tomorrow.'; END IF;
 INSERT INTO public.applicant_speed_test_runs(owner_id,tested_at) VALUES(_owner,tested);
 INSERT INTO public.applicant_trust(owner_id,speed_mbps,speed_upload_mbps,speed_tested_at) VALUES(_owner,_download,_upload,tested)
 ON CONFLICT(owner_id) DO UPDATE SET speed_mbps=EXCLUDED.speed_mbps,speed_upload_mbps=EXCLUDED.speed_upload_mbps,speed_tested_at=EXCLUDED.speed_tested_at;
 RETURN QUERY SELECT _download,_upload,tested;
END $$;
REVOKE ALL ON FUNCTION public.save_applicant_speed_test(uuid,numeric,numeric) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_applicant_speed_test(uuid,numeric,numeric) TO service_role;
CREATE FUNCTION public.incoming_application_internet() RETURNS TABLE(application_id uuid,speed_mbps numeric,speed_tested_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT a.id,t.speed_mbps,t.speed_tested_at FROM public.job_applications a JOIN public.job_posts j ON j.id=a.job_id JOIN public.applicant_trust t ON t.owner_id=a.applicant_id
 WHERE j.owner_id=auth.uid() AND t.speed_mbps IS NOT NULL AND t.speed_tested_at IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.incoming_application_internet() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.incoming_application_internet() TO authenticated;
ALTER TABLE public.compatibility_results ADD COLUMN shared_with_clients_at timestamptz, ADD COLUMN share_prompt_dismissed_at timestamptz;
ALTER TABLE public.compatibility_progress ADD COLUMN consent_version text;

CREATE OR REPLACE FUNCTION public.complete_compatibility(_owner uuid, _snapshot jsonb, _version text, _result jsonb, _minutes numeric)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE p public.compatibility_progress;
BEGIN
 IF NOT public.has_role(_owner,'applicant') THEN RAISE EXCEPTION 'Only applicants can submit compatibility profiles.' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('compatibility:'||_owner::text));
 IF EXISTS(SELECT 1 FROM public.compatibility_results WHERE owner_id=_owner) THEN RAISE EXCEPTION 'Compatibility profile already completed.'; END IF;
 SELECT * INTO p FROM public.compatibility_progress WHERE owner_id=_owner FOR UPDATE;
 IF NOT FOUND OR p.consent_at IS NULL THEN RAISE EXCEPTION 'Consent is required before submitting.'; END IF;
 IF to_jsonb(p) IS DISTINCT FROM _snapshot THEN RAISE EXCEPTION 'Your answers changed. Please submit again.'; END IF;
 INSERT INTO public.compatibility_results(owner_id,version,answers,option_order,result,minutes_taken,completed_at,shared_with_clients_at)
 VALUES(_owner,_version,p.answers,p.option_order,_result,_minutes,(_result->>'completed_at')::timestamptz,
   CASE WHEN p.consent_version='share-v1' THEN now() END);
 DELETE FROM public.compatibility_progress WHERE owner_id=_owner;
END;
$function$;

CREATE OR REPLACE FUNCTION public.my_compatibility_sharing()
 RETURNS TABLE(completed boolean, shared_at timestamptz, prompt_dismissed_at timestamptz)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT true, r.shared_with_clients_at, r.share_prompt_dismissed_at FROM public.compatibility_results r WHERE r.owner_id=auth.uid() $$;

CREATE OR REPLACE FUNCTION public.set_compatibility_sharing(_share boolean)
 RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE v timestamptz;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required.' USING ERRCODE='42501'; END IF;
 UPDATE public.compatibility_results SET shared_with_clients_at = CASE WHEN _share THEN coalesce(shared_with_clients_at, now()) END,
   share_prompt_dismissed_at = coalesce(share_prompt_dismissed_at, now())
 WHERE owner_id=auth.uid() RETURNING shared_with_clients_at INTO v;
 IF NOT FOUND THEN RAISE EXCEPTION 'Complete your profile first.'; END IF;
 RETURN v;
END; $$;

CREATE OR REPLACE FUNCTION public.compatibility_summary(_owner uuid)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
 SELECT jsonb_build_object(
   'manage', r.result->'working_with'->'manage',
   'communicate', r.result->'working_with'->'communicate',
   'onboard', r.result->'working_with'->'onboard',
   'comfort_with_change', r.result->'working_with'->'comfort_with_change',
   'looking_for', r.result->'working_with'->'looking_for',
   'preferences', r.result->'working_with'->'preferences',
   'metrics', coalesce((SELECT jsonb_agg(jsonb_build_object('name', m.key, 'left_pole', m.value->'left_pole', 'right_pole', m.value->'right_pole', 'result', m.value->'result'))
      FROM jsonb_each(coalesce(r.result->'metrics','{}'::jsonb)) m), '[]'::jsonb))
 FROM public.compatibility_results r
 WHERE r.owner_id=_owner AND auth.uid() IS NOT NULL AND (
   auth.uid()=_owner OR public.has_role(auth.uid(),'admin') OR
   (r.shared_with_clients_at IS NOT NULL AND EXISTS(SELECT 1 FROM public.job_applications a JOIN public.job_posts j ON j.id=a.job_id WHERE a.applicant_id=_owner AND j.owner_id=auth.uid())))
$$;

CREATE OR REPLACE FUNCTION public.incoming_application_work_style()
 RETURNS TABLE(application_id uuid, applicant_id uuid)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT a.id, a.applicant_id FROM public.job_applications a JOIN public.job_posts j ON j.id=a.job_id
 JOIN public.compatibility_results r ON r.owner_id=a.applicant_id AND r.shared_with_clients_at IS NOT NULL WHERE j.owner_id=auth.uid() $$;

REVOKE ALL ON FUNCTION public.my_compatibility_sharing(), public.set_compatibility_sharing(boolean), public.compatibility_summary(uuid), public.incoming_application_work_style() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_compatibility_sharing(), public.set_compatibility_sharing(boolean), public.compatibility_summary(uuid), public.incoming_application_work_style() TO authenticated;
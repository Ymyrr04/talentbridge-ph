CREATE OR REPLACE FUNCTION public.complete_compatibility(_owner uuid,_snapshot jsonb,_version text,_result jsonb,_minutes numeric) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.compatibility_progress;
BEGIN
 IF NOT public.has_role(_owner,'applicant') THEN RAISE EXCEPTION 'Only applicants can submit compatibility profiles.' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('compatibility:'||_owner::text));
 IF EXISTS(SELECT 1 FROM public.compatibility_results WHERE owner_id=_owner) THEN RAISE EXCEPTION 'Compatibility profile already completed.'; END IF;
 SELECT * INTO p FROM public.compatibility_progress WHERE owner_id=_owner FOR UPDATE;
 IF NOT FOUND OR p.consent_at IS NULL THEN RAISE EXCEPTION 'Consent is required before submitting.'; END IF;
 IF to_jsonb(p) IS DISTINCT FROM _snapshot THEN RAISE EXCEPTION 'Your answers changed. Please submit again.'; END IF;
 INSERT INTO public.compatibility_results(owner_id,version,answers,option_order,result,minutes_taken,completed_at) VALUES(_owner,_version,p.answers,p.option_order,_result,_minutes,(_result->>'completed_at')::timestamptz);
 DELETE FROM public.compatibility_progress WHERE owner_id=_owner;
END;
$$;
REVOKE ALL ON FUNCTION public.complete_compatibility(uuid,jsonb,text,jsonb,numeric) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_compatibility(uuid,jsonb,text,jsonb,numeric) TO service_role;
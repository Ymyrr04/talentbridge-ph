CREATE TABLE public.id_verifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','failed','name_mismatch')),
 id_path text NOT NULL,
 selfie_path text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 submitted_at timestamptz,
 reviewed_at timestamptz,
 reviewed_by uuid REFERENCES public.profiles(id),
 consent_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.id_verifications TO authenticated;
GRANT ALL ON public.id_verifications TO service_role;
ALTER TABLE public.id_verifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner or admin reads identity requests" ON public.id_verifications FOR SELECT TO authenticated USING (owner_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE INDEX id_verifications_owner_created ON public.id_verifications(owner_id,created_at DESC);
COMMENT ON TABLE public.id_verifications IS 'Private manual ID/selfie review; no extracted names, ID numbers, birthdates, addresses or document outputs. Photos are in private identity-uploads storage.';
CREATE FUNCTION public.begin_id_verification(_owner uuid) RETURNS public.id_verifications LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.id_verifications; new_id uuid:=gen_random_uuid();
BEGIN
 IF NOT public.has_role(_owner,'applicant') THEN RAISE EXCEPTION 'Only applicants can verify their ID.'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('id_verification:'||_owner::text));
 IF EXISTS(SELECT 1 FROM public.applicant_trust WHERE owner_id=_owner AND id_verified_at IS NOT NULL AND selfie_verified_at IS NOT NULL) THEN RAISE EXCEPTION 'Your ID and selfie are already verified.'; END IF;
 SELECT * INTO r FROM public.id_verifications WHERE owner_id=_owner AND status='pending' ORDER BY created_at DESC LIMIT 1;
 IF FOUND THEN RETURN r; END IF;
 IF (SELECT count(*) FROM public.id_verifications WHERE owner_id=_owner AND created_at>now()-interval '30 days')>=2 THEN RAISE EXCEPTION 'You have reached the 2-attempt limit for 30 days. Please try again later.'; END IF;
 INSERT INTO public.id_verifications(id,owner_id,id_path,selfie_path) VALUES(new_id,_owner,_owner::text||'/'||new_id::text||'/id',_owner::text||'/'||new_id::text||'/selfie') RETURNING * INTO r;
 RETURN r;
END $$;
REVOKE ALL ON FUNCTION public.begin_id_verification(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.begin_id_verification(uuid) TO service_role;
CREATE FUNCTION public.submit_id_verification(_owner uuid,_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.id_verifications;
BEGIN
 IF NOT public.has_role(_owner,'applicant') THEN RAISE EXCEPTION 'Only applicants can verify their ID.'; END IF;
 SELECT * INTO r FROM public.id_verifications WHERE id=_id AND owner_id=_owner FOR UPDATE;
 IF NOT FOUND OR r.status<>'pending' THEN RAISE EXCEPTION 'Verification request is unavailable.'; END IF;
 IF r.submitted_at IS NOT NULL THEN RETURN; END IF;
 IF NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='identity-uploads' AND name=r.id_path) OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='identity-uploads' AND name=r.selfie_path) THEN RAISE EXCEPTION 'Upload both your ID photo and selfie first.'; END IF;
 UPDATE public.id_verifications SET submitted_at=now(),updated_at=now() WHERE id=_id;
END $$;
REVOKE ALL ON FUNCTION public.submit_id_verification(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.submit_id_verification(uuid,uuid) TO service_role;
CREATE FUNCTION public.admin_review_id_verification(_id uuid,_decision text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.id_verifications;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Only admins can review identity requests.' USING ERRCODE='42501'; END IF;
 IF _decision IS NULL OR _decision NOT IN ('verified','failed','name_mismatch') THEN RAISE EXCEPTION 'Invalid review decision.'; END IF;
 SELECT * INTO r FROM public.id_verifications WHERE id=_id FOR UPDATE;
 IF NOT FOUND OR r.submitted_at IS NULL OR r.status<>'pending' THEN RAISE EXCEPTION 'This request is not awaiting review.'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('id_verification:'||r.owner_id::text));
 UPDATE public.id_verifications SET status=_decision,reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now() WHERE id=_id;
 IF _decision='verified' THEN
 INSERT INTO public.applicant_trust(owner_id,id_verified_at,selfie_verified_at) VALUES(r.owner_id,now(),now()) ON CONFLICT(owner_id) DO UPDATE SET id_verified_at=EXCLUDED.id_verified_at,selfie_verified_at=EXCLUDED.selfie_verified_at;
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.admin_review_id_verification(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_review_id_verification(uuid,text) TO authenticated;
CREATE FUNCTION public.identity_upload_allowed(_path text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND public.has_role(auth.uid(),'applicant') AND EXISTS(SELECT 1 FROM public.id_verifications v WHERE v.owner_id=auth.uid() AND v.status='pending' AND v.submitted_at IS NULL AND _path IN(v.id_path,v.selfie_path))
$$;
REVOKE ALL ON FUNCTION public.identity_upload_allowed(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.identity_upload_allowed(text) TO authenticated;
CREATE FUNCTION public.identity_photo_read_allowed(_path text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND EXISTS(SELECT 1 FROM public.id_verifications v WHERE _path IN(v.id_path,v.selfie_path) AND (v.owner_id=auth.uid() OR public.has_role(auth.uid(),'admin')))
$$;
REVOKE ALL ON FUNCTION public.identity_photo_read_allowed(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.identity_photo_read_allowed(text) TO authenticated;
CREATE POLICY "Applicant uploads identity photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='identity-uploads' AND public.identity_upload_allowed(name));
CREATE POLICY "Owner or admin reads private identity photos" ON storage.objects FOR SELECT TO authenticated USING(bucket_id='identity-uploads' AND public.identity_photo_read_allowed(name));
CREATE POLICY "Applicant replaces unsubmitted identity photos" ON storage.objects FOR UPDATE TO authenticated USING(bucket_id='identity-uploads' AND public.identity_upload_allowed(name)) WITH CHECK(bucket_id='identity-uploads' AND public.identity_upload_allowed(name));
CREATE POLICY "Applicant removes unsubmitted identity photos" ON storage.objects FOR DELETE TO authenticated USING(bucket_id='identity-uploads' AND public.identity_upload_allowed(name));
CREATE FUNCTION public.incoming_application_identity() RETURNS TABLE(application_id uuid,id_verified boolean) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT a.id,(t.id_verified_at IS NOT NULL AND t.selfie_verified_at IS NOT NULL) FROM public.job_applications a JOIN public.job_posts j ON j.id=a.job_id LEFT JOIN public.applicant_trust t ON t.owner_id=a.applicant_id WHERE j.owner_id=auth.uid() AND public.has_role(auth.uid(),'client')
$$;
REVOKE ALL ON FUNCTION public.incoming_application_identity() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.incoming_application_identity() TO authenticated;
CREATE FUNCTION public.browse_talent_identity() RETURNS TABLE(profile_id uuid,id_verified boolean) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT p.id,(t.id_verified_at IS NOT NULL AND t.selfie_verified_at IS NOT NULL) FROM public.applicant_profiles p LEFT JOIN public.applicant_trust t ON t.owner_id=p.owner_id WHERE p.status='published' AND (public.has_role(auth.uid(),'client') OR public.has_role(auth.uid(),'admin'))
$$;
REVOKE ALL ON FUNCTION public.browse_talent_identity() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.browse_talent_identity() TO authenticated;
CREATE TABLE public.compatibility_progress (
 owner_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
 answers jsonb NOT NULL DEFAULT '{}'::jsonb,
 option_order jsonb NOT NULL DEFAULT '{}'::jsonb,
 timing jsonb NOT NULL DEFAULT '{}'::jsonb,
 position integer NOT NULL DEFAULT 0,
 consent_at timestamptz,
 started_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT compatibility_progress_objects CHECK (jsonb_typeof(answers)='object' AND jsonb_typeof(option_order)='object' AND jsonb_typeof(timing)='object'),
 CONSTRAINT compatibility_progress_position CHECK (position BETWEEN 0 AND 34)
);
GRANT SELECT,INSERT,UPDATE ON public.compatibility_progress TO authenticated;
GRANT ALL ON public.compatibility_progress TO service_role;
ALTER TABLE public.compatibility_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read compatibility progress" ON public.compatibility_progress FOR SELECT TO authenticated USING (owner_id=auth.uid());
CREATE POLICY "Admins read compatibility progress" ON public.compatibility_progress FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Owners insert compatibility progress" ON public.compatibility_progress FOR INSERT TO authenticated WITH CHECK (owner_id=auth.uid());
CREATE POLICY "Owners update compatibility progress" ON public.compatibility_progress FOR UPDATE TO authenticated USING (owner_id=auth.uid()) WITH CHECK (owner_id=auth.uid());

CREATE TABLE public.compatibility_results (
 owner_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 version text NOT NULL,
 answers jsonb NOT NULL,
 option_order jsonb NOT NULL,
 result jsonb NOT NULL,
 minutes_taken numeric NOT NULL,
 completed_at timestamptz NOT NULL DEFAULT now(),
 recruiter_archetype text,
 CONSTRAINT compatibility_results_objects CHECK (jsonb_typeof(answers)='object' AND jsonb_typeof(option_order)='object' AND jsonb_typeof(result)='object'),
 CONSTRAINT compatibility_results_minutes CHECK (minutes_taken>=0 AND minutes_taken::text NOT IN ('NaN','Infinity','-Infinity'))
);
GRANT SELECT ON public.compatibility_results TO authenticated;
GRANT UPDATE(recruiter_archetype) ON public.compatibility_results TO authenticated;
GRANT ALL ON public.compatibility_results TO service_role;
ALTER TABLE public.compatibility_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read compatibility results" ON public.compatibility_results FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update recruiter archetype" ON public.compatibility_results FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE FUNCTION public.has_completed_compatibility(_owner uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT (auth.uid()=_owner OR public.has_role(auth.uid(),'admin')) THEN
  RAISE EXCEPTION 'Not allowed to view compatibility completion.' USING ERRCODE='42501';
 END IF;
 RETURN EXISTS(SELECT 1 FROM public.compatibility_results WHERE owner_id=_owner);
END;
$$;
REVOKE ALL ON FUNCTION public.has_completed_compatibility(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_completed_compatibility(uuid) TO authenticated;

CREATE FUNCTION public.protect_compatibility_progress() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='UPDATE' AND NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN RAISE EXCEPTION 'Progress owner cannot change.'; END IF;
 IF EXISTS(SELECT 1 FROM public.compatibility_results WHERE owner_id=NEW.owner_id) THEN RAISE EXCEPTION 'Compatibility profile already completed.'; END IF;
 NEW.updated_at:=now();
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.protect_compatibility_progress() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER protect_compatibility_progress BEFORE INSERT OR UPDATE ON public.compatibility_progress FOR EACH ROW EXECUTE FUNCTION public.protect_compatibility_progress();

CREATE FUNCTION public.complete_compatibility(_owner uuid,_snapshot jsonb,_version text,_result jsonb,_minutes numeric) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.compatibility_progress;
BEGIN
 IF NOT public.has_role(_owner,'applicant') THEN RAISE EXCEPTION 'Only applicants can submit compatibility profiles.' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('compatibility:'||_owner::text));
 IF EXISTS(SELECT 1 FROM public.compatibility_results WHERE owner_id=_owner) THEN RAISE EXCEPTION 'Compatibility profile already completed.'; END IF;
 SELECT * INTO p FROM public.compatibility_progress WHERE owner_id=_owner FOR UPDATE;
 IF NOT FOUND OR p.consent_at IS NULL THEN RAISE EXCEPTION 'Consent is required before submitting.'; END IF;
 IF to_jsonb(p) IS DISTINCT FROM _snapshot THEN RAISE EXCEPTION 'Your answers changed. Please submit again.'; END IF;
 INSERT INTO public.compatibility_results(owner_id,version,answers,option_order,result,minutes_taken) VALUES(_owner,_version,p.answers,p.option_order,_result,_minutes);
 DELETE FROM public.compatibility_progress WHERE owner_id=_owner;
END;
$$;
REVOKE ALL ON FUNCTION public.complete_compatibility(uuid,jsonb,text,jsonb,numeric) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_compatibility(uuid,jsonb,text,jsonb,numeric) TO service_role;
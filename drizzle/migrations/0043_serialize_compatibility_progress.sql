CREATE OR REPLACE FUNCTION public.protect_compatibility_progress() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='UPDATE' AND NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN RAISE EXCEPTION 'Progress owner cannot change.'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('compatibility:'||NEW.owner_id::text));
 IF EXISTS(SELECT 1 FROM public.compatibility_results WHERE owner_id=NEW.owner_id) THEN RAISE EXCEPTION 'Compatibility profile already completed.'; END IF;
 NEW.updated_at:=now();
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.protect_compatibility_progress() FROM PUBLIC,anon,authenticated;
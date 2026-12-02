REVOKE ALL ON public.compatibility_results FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.compatibility_results TO authenticated;
GRANT UPDATE(recruiter_archetype) ON public.compatibility_results TO authenticated;
GRANT ALL ON public.compatibility_results TO service_role;
REVOKE ALL ON public.compatibility_progress FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.compatibility_progress TO authenticated;
GRANT ALL ON public.compatibility_progress TO service_role;
CREATE FUNCTION public.protect_compatibility_result() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF current_user IN ('authenticated','anon') AND (to_jsonb(NEW)-'recruiter_archetype') IS DISTINCT FROM (to_jsonb(OLD)-'recruiter_archetype') THEN
  RAISE EXCEPTION 'Only the recruiter archetype can be edited.' USING ERRCODE='42501';
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.protect_compatibility_result() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER protect_compatibility_result BEFORE UPDATE ON public.compatibility_results FOR EACH ROW EXECUTE FUNCTION public.protect_compatibility_result();
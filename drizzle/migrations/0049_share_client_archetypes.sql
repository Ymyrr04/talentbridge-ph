CREATE OR REPLACE FUNCTION public.compatibility_summary(_owner uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT jsonb_build_object(
  'clear_match', r.result->'archetypes'->'provisional_clear_match',
  'blend', r.result->'archetypes'->'provisional_blend',
  'ranking', coalesce((SELECT jsonb_agg(jsonb_build_object('name', a.value->>'name') ORDER BY a.ordinality)
    FROM jsonb_array_elements(coalesce(r.result->'archetypes'->'provisional_ranking','[]'::jsonb)) WITH ORDINALITY a(value, ordinality)
    WHERE a.ordinality <= 3), '[]'::jsonb))
 FROM public.compatibility_results r
 WHERE r.owner_id=_owner AND auth.uid() IS NOT NULL AND (
  auth.uid()=_owner OR public.has_role(auth.uid(),'admin') OR
  (r.shared_with_clients_at IS NOT NULL AND EXISTS(SELECT 1 FROM public.job_applications a JOIN public.job_posts j ON j.id=a.job_id WHERE a.applicant_id=_owner AND j.owner_id=auth.uid())))
$$;
REVOKE ALL ON FUNCTION public.compatibility_summary(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compatibility_summary(uuid) TO authenticated, service_role;
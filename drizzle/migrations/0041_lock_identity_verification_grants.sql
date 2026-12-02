REVOKE ALL ON public.id_verifications FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.id_verifications TO authenticated;
GRANT ALL ON public.id_verifications TO service_role;
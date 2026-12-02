REVOKE ALL ON public.applicant_trust FROM anon, authenticated;
GRANT SELECT ON public.applicant_trust TO authenticated;
GRANT INSERT (owner_id, linkedin_url, portfolio_url, backup_internet, backup_internet_note, backup_power, backup_power_note) ON public.applicant_trust TO authenticated;
GRANT UPDATE (linkedin_url, portfolio_url, backup_internet, backup_internet_note, backup_power, backup_power_note) ON public.applicant_trust TO authenticated;
GRANT ALL ON public.applicant_trust TO service_role;
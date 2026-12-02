<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Open Jobs and direct job links share JobDetail and its query so application actions and job-view tracking remain consistent.
- Both intro recorders use useRecordingMedia for microphone selection, readiness and metering; live monitoring never feeds speakers, preventing feedback while recording.
- Role gating: role dashboards use `ssr: false` + `beforeLoad: requireRole(role)` from `src/lib/auth.ts` — session lives in browser storage, and one helper keeps redirect rules consistent.
- Roles live only in `public.user_roles` (one row per user, no client write grants); assigned by the `handle_new_user` signup trigger from metadata limited to applicant/client — admin is set manually in the database.
- Route files never use a `.client.` / `.server.` filename segment (e.g. use `signup/client.tsx`, not `signup.client.tsx`) — the bundler treats those as environment-only modules and breaks SSR.
- Role areas: `src/routes/<role>/route.tsx` is the layout that runs `requireRole` once and renders `AppShell` with that role's nav; child pages need no guard code.
- Per-user limits (e.g. max applicant profiles) are enforced by DB triggers, with the UI only mirroring them — client checks can be bypassed.
- CVs live in the private `cv-uploads` bucket under `{user_id}/`; views use short-lived signed URLs and the app removes the file when its profile is deleted or the CV replaced.
- Cross-role reads (applications, jobs board, talent) go through SECURITY DEFINER RPCs that return only allowed columns — base-table RLS stays owner-only.
- Preview-only test helpers live in src/dev/ and are only loaded behind import.meta.env.DEV — keeps sample credentials and login shortcuts out of the published site.
- Messaging: one realtime subscription lives in AppShell (useMessagesRealtime) and invalidates message queries — pages never open their own channels, avoiding duplicate connections.
- useEffect callbacks always use a block body ({ ... }) — newer browsers return Promises from DOM calls like scrollIntoView, and React crashes if an effect returns a non-function.
- AI features run in createServerFn (*.functions.ts) with helpers in *.server.ts under src/lib, never Supabase Edge Functions — TanStack Start keeps server logic in one runtime; inputs like CVs are read server-side from the caller's own storage.
- Dashboard job recommendations use the pure browser-safe jobRecommendations helper with the owner's profile query and existing jobs RPC; deterministic ranking avoids sending personal profile data to an external service.
- The applicant dashboard search renders from its own submitted-query state and only writes the URL as a shareable mirror — client-side search-param navigation on this route changes the address bar without re-rendering the component, so rendering from the URL alone silently shows no results.
- Profile publication transitions enforce completeness in a database trigger; both form and list switch mirror the same requirements, preventing bypass through direct updates.
- Client application selection and mobile preview visibility use separate state, so auto-selection never hides the mobile list or defeats Back.
- CV byte limits are shared by browser uploads and server parsing, preventing oversized files from reaching document extraction.
- Privileged public-schema functions deny anonymous execution; trigger-only functions also deny authenticated execution, reducing unnecessary callable endpoints.
- Transitive security patches use package overrides, keeping fixes in every dependency path rather than adding unused direct packages.
- Job moderation (pending/approved/flagged) is changed only via admin RPCs; a trigger stops clients editing it, and flagged jobs are excluded inside the applicant job RPCs so hiding can't be bypassed.
- Applicant scores are computed on demand in restricted database helpers; only safe trust fields are writable by applicants, and browsing exposes totals/levels rather than verification details.
- Optional score phone entry uses libphonenumber-js calling-code metadata and stores a single international number in the existing profile column, keeping Settings compatible.
- Speed measurements load Cloudflare's engine only on user action; authenticated server functions save through a service-only atomic database function so protected fields and the daily test cap cannot be bypassed.
- Manual identity review uses private per-attempt paths, service-only atomic submissions and an admin-authorized transactional review RPC; submitted photos are immutable, client reads expose only badge booleans, and pure validation schemas stay separate from browser queries to keep server imports safe.
- Compatibility submission uses an authenticated server function, the unchanged approved scoring source, and a service-only snapshot-checked transaction; only admins read results or edit the recruiter archetype, preventing answer injection and duplicate completion.
- Compatibility flow persists question-index positions, acknowledged section intros and a once-shuffled option order; applicant completion reads return only name/date/status, never the private scored payload.
- Admin compatibility views render the stored payload without rescoring; calibration writes only recruiter_archetype through admin-only RLS and column grants, preserving original results.
- Client work-style summaries come only from the compatibility_summary RPC (allow-listed working_with fields + metric labels, gated by shared_with_clients_at and an application to the client's job), and parseWorkStyle re-filters in the browser — archetypes, scores, flags and raw answers never reach clients.

# Roadmap
- [x] Add private ID/selfie uploads and admin review without Stripe; verified two attempts per rolling 30 days, consent, protected photos, admin approve/reject/name mismatch, 30-point award, client badges, mobile layout and complete synthetic test-data cleanup.
- [x] Add optional speed test with progress, protected saving, 3-tests-per-day limit, retest reminder and client preview; verified real download/upload, saved points, cancellation, limit/validation, privacy, mobile and test-data cleanup.
- [x] Replace verified-phone scoring with optional number entry; verified 5-point phone/20-point ID weights, digit/length toasts, save/remove, mobile layout, and client privacy.
- [x] Add optional applicant score, owner-only checklist settings, and applicant/client score displays; verified saved points, restricted verification writes, client badges and mobile preview.
- [x] System audit: 44 tests pass; applicant/client page and mobile application flows checked; dependency vulnerabilities and unnecessary anonymous function access fixed.
- [x] Open Jobs uses a selectable list with job details on the right and a mobile back button.
- [x] Applicant dashboard search runs only on the Search button or Enter, not per keystroke.
- [x] Top bar shows text shortcuts (Dashboard, Messages with unread count, Open Jobs / Job Posts) beside the profile menu — no icon-only buttons.
- [ ] Enable new-message push notifications (requires Firebase connection with web push).
- [x] Add and verify applicant dashboard recommendations based on profile titles, skills, and tools.
- [x] Applicant area: profiles (max 3), CV uploads, settings
- [x] Client area: job posts, browse shell, pricing, settings, phone on profile
- [x] Job applications: applicants apply, clients review
- [x] Admin dashboard: all applicants/clients, exports with CVs, analytics, role sorting + counts
- [ ] Real pricing numbers for /client/pricing (placeholders now)
- [x] Profiles list "Publish" switch applies the same required-field rules as the form, with database enforcement on publication transitions.

- [ ] Email client on new applicant; email recipient on new message (applicant and client) — waiting on sender domain setup
- [ ] Summarize all admins' Markbot questions and usage — blocked: Markbot conversation and usage records are not accessible from this project; needs access in its project or an export.

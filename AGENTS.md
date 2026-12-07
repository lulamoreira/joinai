# Architecture rules

- Agenda holidays and recurring federal optional dates are generated in the browser-safe `holidays.ts` module by displayed year and shared by all calendar views; optional dates are labeled as forecasts with partial-day periods, never inferred bridge days, to avoid presenting future annual decrees as confirmed.
- Appointment lists consume company-scoped RLS results without frontend participation filters; upcoming-list selection lives in the browser-safe `upcomingAppointments.ts` helper so its chronological behavior can be regression-tested independently.
- User-company assignment is a dedicated admin selector that clears the previous sector on company changes; a database trigger allows tenant changes only for super admins and validates sector membership, preventing self-service cross-company access.- Recurring-series edits ("Este e os próximos"/"Todos da série") go through the SECURITY INVOKER RPC `editar_serie_compromissos` in one transaction, so RLS (creator-only) still applies and each row keeps its own local date; never revoke its EXECUTE grant.
- Monthly recurrences derive each occurrence from the original start with `addMonthsClamped` (clamped to month end) to avoid day drift on 29–31.
- RSVP (Vou/Não vou/Talvez) lives in `compromisso_presencas.resposta`, separate from `confirmado` ("Participei"); RSVP upserts send only RSVP columns so they never clear attendance.
- Appointment reminders (phase 1) run client-side in `useLembretes`, mounted once in the header bell; dedup via localStorage `hub:lembretes_disparados:<email>` plus Notification `tag`, so multiple tabs fire once. Pure timing/link rules live in `meeting.ts` (tested).
- Meeting links must be https (DB CHECK + `normalizeMeetingLink`) to block `javascript:` and other schemes.
- Home "Hoje" panel is rendered by `AgendaSection` and portaled into a layout slot (`todayContainer`), so it reuses the agenda's in-memory data and one shared `usePresencas` query; its selection rules live in the tested `todayPanel.ts`.
- Home layout uses one DOM with `contents` wrappers + `order-*` on mobile and a 2-column grid with a sticky aside at `lg`, so visibility flags never leave gaps in either layout.
- App tiles show edit/delete/drag only in the "Organizar" mode; dragging is also disabled while a search is active so reordering never saves a filtered order.
- CalendarView owns presentation-only Month/Week/List state and bounded visible-period indexing; CalendarMode supplies only the first-use default, preserving the existing user setting.
- Calendar and DayAppointmentsDialog share DayDetails and existing RSVP/attendance controls; AgendaSection retains mutation and recurring-series dialogs so calendar edits do not close its workspace.
- Week event placement uses tested interval lanes and geometry-only inline coordinates; all calendar colors derive from semantic theme tokens.
- Do not position Dialog through CSS in styles.css; those rules do not override DialogContent translate utilities. Use utilities in className to keep positioning and animation transforms consistent.
- Conflict detection and free-slot suggestions live in browser-safe pure helpers; RSVP exclusions use bounded paginated reads only for possible overlaps, keeping attendance and all data permissions unchanged.
- Calendar export uses pure RFC 5545 serialization plus browser-only download handlers; occurrences remain individual VEVENTs and never include invitation fields to avoid sending emails.
- The router creates a request-isolated QueryClient exposed through the root provider, so browser conflict queries deduplicate without sharing private cache across SSR requests.

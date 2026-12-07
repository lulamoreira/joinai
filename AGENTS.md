# Architecture rules

- Agenda holidays and recurring federal optional dates are generated in the browser-safe `holidays.ts` module by displayed year and shared by all calendar views; optional dates are labeled as forecasts with partial-day periods, never inferred bridge days, to avoid presenting future annual decrees as confirmed.
- Appointment lists consume company-scoped RLS results without frontend participation filters; upcoming-list selection lives in the browser-safe `upcomingAppointments.ts` helper so its chronological behavior can be regression-tested independently.
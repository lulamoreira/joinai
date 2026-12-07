# Architecture rules

- Agenda holidays are generated in the browser-safe `holidays.ts` module by displayed year and shared by all calendar views; this avoids stale year-specific lists and external requests.
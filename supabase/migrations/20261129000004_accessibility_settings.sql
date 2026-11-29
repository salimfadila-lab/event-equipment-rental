-- Accessibility statement details (Regulation 35ה of the Equal Rights for Persons with
-- Disabilities (Service Accessibility Adjustments) Regulations, 2013).
-- The business owner fills these in the admin panel (/admin/settings).
insert into settings(key, value) values
  ('accessibility_coordinator_name', '""'),
  ('accessibility_phone', '""'),
  ('accessibility_email', '""'),
  ('accessibility_updated_at', '"2026-11-29"')
on conflict (key) do nothing;

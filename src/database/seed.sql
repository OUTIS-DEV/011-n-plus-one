-- Deterministic teams, people, projects and tasks for the team dashboard.
-- Rerunning resets the challenge_011 schema only.
TRUNCATE TABLE challenge_011.tasks, challenge_011.projects, challenge_011.teams, challenge_011.users RESTART IDENTITY;

INSERT INTO challenge_011.users (name, email) VALUES
  ('Amara Okafor', 'amara.okafor@trailhead.test'),
  ('Ben Whitlock', 'ben.whitlock@trailhead.test'),
  ('Chloé Martin', 'chloe.martin@trailhead.test'),
  ('Dev Patel', 'dev.patel@trailhead.test'),
  ('Eilidh Fraser', 'eilidh.fraser@trailhead.test'),
  ('Farah Haddad', 'farah.haddad@trailhead.test'),
  ('Gareth Lloyd', 'gareth.lloyd@trailhead.test'),
  ('Hana Sato', 'hana.sato@trailhead.test'),
  ('Idris Bello', 'idris.bello@trailhead.test'),
  ('Jess Moreau', 'jess.moreau@trailhead.test'),
  ('Kofi Mensah', 'kofi.mensah@trailhead.test'),
  ('Lena Novak', 'lena.novak@trailhead.test');

INSERT INTO challenge_011.teams (slug, name) VALUES
  ('pathfinders', 'Pathfinders'),
  ('billing', 'Billing'),
  ('platform', 'Platform'),
  ('research', 'Research');

-- Pathfinders: three projects (ids 1-3). Two share an owner; the newest has no tasks yet.
INSERT INTO challenge_011.projects (team_id, name, owner_id, due_on) VALUES
  (1, 'Trail map redesign', 5, DATE '2027-01-15'),
  (1, 'Offline mode', 2, DATE '2027-02-01'),
  (1, 'Accessibility audit', 5, DATE '2027-01-22');

-- Billing: ten active projects and one archived (ids 4-14).
INSERT INTO challenge_011.projects (team_id, name, owner_id, due_on, archived_at)
SELECT 2,
       (ARRAY['Invoices', 'Refunds', 'Tax rules', 'Dunning', 'Payouts', 'Receipts', 'Price plans', 'VAT export', 'Card updater', 'Usage meter', 'Legacy plans'])[g],
       1 + (g * 5) % 12,
       DATE '2027-01-04' + (g * 11) % 60,
       CASE WHEN g = 11 THEN TIMESTAMPTZ '2026-10-01 09:00:00+00' END
FROM generate_series(1, 11) AS g;

-- Platform: forty-eight active projects and two archived (ids 15-64).
INSERT INTO challenge_011.projects (team_id, name, owner_id, due_on, archived_at)
SELECT 3,
       (ARRAY['Search', 'Auth', 'Queue', 'Cache', 'Gateway', 'Logging', 'Metrics', 'Storage', 'Scheduler', 'Mailer', 'Webhooks', 'Exports'])[1 + g % 12]
         || ' '
         || (ARRAY['migration', 'hardening', 'upgrade', 'audit', 'rewrite'])[1 + g / 12],
       1 + (g * 7) % 12,
       DATE '2027-01-04' + (g * 17) % 90,
       CASE WHEN g IN (20, 41) THEN TIMESTAMPTZ '2026-09-15 09:00:00+00' END
FROM generate_series(0, 49) AS g;

-- Tasks: between 2 and 12 per project, except the new Pathfinders audit and every
-- thirteenth project, which have none yet. Archived projects keep their tasks.
INSERT INTO challenge_011.tasks (project_id, title, status, created_at)
SELECT p.id,
       format('%s task %s', p.name, i),
       CASE WHEN (i + p.id) % 5 IN (0, 1) THEN 'done'
            WHEN (i + p.id) % 5 = 2 THEN 'in_progress'
            ELSE 'todo' END,
       TIMESTAMPTZ '2026-11-02 09:00:00+00' + (p.id * 37 + i) * INTERVAL '1 minute'
FROM challenge_011.projects AS p
CROSS JOIN LATERAL generate_series(1, CASE WHEN p.id = 3 OR p.id % 13 = 0 THEN 0 ELSE 2 + (p.id * 7) % 11 END) AS i
ORDER BY p.id, i;

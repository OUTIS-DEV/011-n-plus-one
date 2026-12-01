CREATE SCHEMA IF NOT EXISTS challenge_011;

CREATE TABLE IF NOT EXISTS challenge_011.users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS challenge_011.teams (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS challenge_011.projects (
  id SERIAL PRIMARY KEY,
  team_id INTEGER NOT NULL REFERENCES challenge_011.teams (id),
  name TEXT NOT NULL,
  owner_id INTEGER NOT NULL REFERENCES challenge_011.users (id),
  due_on DATE NOT NULL,
  archived_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS challenge_011.tasks (
  id SERIAL PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES challenge_011.projects (id),
  title TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('todo', 'in_progress', 'done')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS projects_team_id_idx ON challenge_011.projects (team_id);
CREATE INDEX IF NOT EXISTS tasks_project_id_idx ON challenge_011.tasks (project_id);

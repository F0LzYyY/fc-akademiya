CREATE TABLE role (id text PRIMARY KEY, title text NOT NULL);
INSERT INTO role VALUES ('admin','Суперадминистратор'),('editor','Редактор'),('manager','Менеджер команд'),('content','Контент-менеджер');
CREATE TABLE staff_user (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE,
  name text NOT NULL, password_hash text NOT NULL, role_id text NOT NULL REFERENCES role,
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE staff_session (
  token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES staff_user ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX staff_session_expiry ON staff_session(expires_at);
CREATE TABLE rate_limit (key text PRIMARY KEY, hits int NOT NULL, expires_at timestamptz NOT NULL);
CREATE INDEX rate_limit_expiry ON rate_limit(expires_at);
CREATE TABLE audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_id uuid REFERENCES staff_user ON DELETE SET NULL,
  action text NOT NULL, entity text NOT NULL, record_id text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_recent ON audit_log(created_at DESC);
CREATE TABLE media_asset (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, alt text NOT NULL,
  width int NOT NULL, height int NOT NULL, photo bytea NOT NULL, thumbnail bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TYPE publish_state AS ENUM ('draft','published','archived');
CREATE TABLE coach (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, title text NOT NULL,
  position text, specialization text, education text, licenses text, experience text, awards text,
  body text, source_url text, media_id uuid REFERENCES media_asset ON DELETE RESTRICT,
  status publish_state NOT NULL DEFAULT 'draft', published_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE team (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, title text NOT NULL,
  age_group text NOT NULL, season text NOT NULL, summary text, body text, awards text, source_url text,
  media_id uuid REFERENCES media_asset ON DELETE RESTRICT, status publish_state NOT NULL DEFAULT 'draft',
  published_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE team_coach (
  team_id uuid REFERENCES team ON DELETE CASCADE, coach_id uuid REFERENCES coach ON DELETE CASCADE,
  PRIMARY KEY (team_id,coach_id)
);
CREATE INDEX team_coach_reverse ON team_coach(coach_id);
CREATE TABLE tournament (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, title text NOT NULL,
  season text NOT NULL, body text, source_url text, status publish_state NOT NULL DEFAULT 'draft',
  published_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE facility (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, title text NOT NULL,
  category text NOT NULL, address text, map_url text, phone text, summary text, body text,
  field_type text, dimensions text, surface text, lighting text, winter text, changing text,
  showers text, extra_rooms text, accessibility text, stands text, usage text, ownership text,
  source_url text, media_id uuid REFERENCES media_asset ON DELETE RESTRICT, status publish_state NOT NULL DEFAULT 'draft',
  published_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE match (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, title text NOT NULL,
  team_id uuid NOT NULL REFERENCES team ON DELETE RESTRICT, tournament_id uuid REFERENCES tournament ON DELETE SET NULL,
  facility_id uuid REFERENCES facility ON DELETE SET NULL, venue text, starts_at timestamptz NOT NULL,
  score_for int CHECK(score_for >= 0), score_against int CHECK(score_against >= 0),
  category text NOT NULL CHECK(category IN ('upcoming','completed','cancelled')), body text,
  source_url text, media_id uuid REFERENCES media_asset ON DELETE RESTRICT, status publish_state NOT NULL DEFAULT 'draft',
  published_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (category <> 'completed' OR (score_for IS NOT NULL AND score_against IS NOT NULL))
);
CREATE TABLE training_schedule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, title text NOT NULL,
  team_id uuid NOT NULL REFERENCES team ON DELETE RESTRICT, facility_id uuid REFERENCES facility ON DELETE SET NULL,
  starts_at timestamptz NOT NULL, ends_at timestamptz, venue text, body text,
  status publish_state NOT NULL DEFAULT 'draft', published_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at IS NULL OR ends_at >= starts_at)
);
CREATE TABLE news_category (id text PRIMARY KEY, title text NOT NULL);
INSERT INTO news_category VALUES ('club','Новости клуба'),('matches','Матчи и результаты'),('tournaments','Турниры'),('training','Тренировки и сборы'),('achievements','Достижения воспитанников'),('parents','Объявления для родителей'),('events','Мероприятия');
CREATE TABLE news (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, title text NOT NULL,
  category text NOT NULL REFERENCES news_category, summary text, body text, author text, seo_title text, seo_description text,
  team_id uuid REFERENCES team ON DELETE SET NULL, tournament_id uuid REFERENCES tournament ON DELETE SET NULL,
  source_url text, media_id uuid REFERENCES media_asset ON DELETE RESTRICT, status publish_state NOT NULL DEFAULT 'draft',
  published_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE announcement (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, title text NOT NULL,
  category text NOT NULL, body text, team_id uuid REFERENCES team ON DELETE SET NULL,
  starts_at timestamptz, ends_at timestamptz, urgent boolean NOT NULL DEFAULT false,
  pinned boolean NOT NULL DEFAULT false, priority int NOT NULL DEFAULT 0, status publish_state NOT NULL DEFAULT 'draft',
  published_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(), CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at)
);
CREATE TABLE equipment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, title text NOT NULL,
  category text NOT NULL, summary text, body text, source_url text, media_id uuid REFERENCES media_asset ON DELETE RESTRICT,
  status publish_state NOT NULL DEFAULT 'draft', published_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE gallery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, title text NOT NULL,
  category text NOT NULL, body text, facility_id uuid REFERENCES facility ON DELETE SET NULL,
  team_id uuid REFERENCES team ON DELETE SET NULL, news_id uuid REFERENCES news ON DELETE SET NULL,
  match_id uuid REFERENCES match ON DELETE SET NULL, status publish_state NOT NULL DEFAULT 'draft',
  published_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE gallery_asset (
  gallery_id uuid REFERENCES gallery ON DELETE CASCADE, media_id uuid REFERENCES media_asset ON DELETE RESTRICT,
  position int NOT NULL, PRIMARY KEY (gallery_id,media_id)
);
CREATE INDEX news_public ON news(status,published_at DESC);
CREATE INDEX teams_filters ON team(status,season,age_group);
CREATE INDEX matches_calendar ON match(status,team_id,starts_at);
CREATE INDEX trainings_calendar ON training_schedule(status,team_id,starts_at);
CREATE INDEX announcements_public ON announcement(status,pinned DESC,priority DESC,published_at DESC);
CREATE TABLE site_settings (key text PRIMARY KEY, value text NOT NULL, media_id uuid REFERENCES media_asset ON DELETE RESTRICT);
CREATE TABLE inquiry (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, contact text NOT NULL,
  message text NOT NULL, consent_at timestamptz NOT NULL DEFAULT now(), processed boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS radar_processes (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('job','freelance')),
 origin TEXT NOT NULL, portal TEXT NOT NULL, company TEXT NOT NULL, title TEXT NOT NULL, sent TEXT, state TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS radar_events (
 process_id TEXT NOT NULL REFERENCES radar_processes(id),
 event_on TEXT NOT NULL, kind TEXT NOT NULL,
 PRIMARY KEY (process_id,event_on,kind)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS radar_events_by_day ON radar_events(event_on,kind);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS radar_coverage (
 platform TEXT PRIMARY KEY, status TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS radar_settings (
 id INTEGER PRIMARY KEY CHECK (id=1), cutoff TEXT NOT NULL, week_from TEXT NOT NULL, week_to TEXT NOT NULL
);

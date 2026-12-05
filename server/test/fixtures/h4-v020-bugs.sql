-- Synthetic Bug fixture from v0.2.0 (90176e2d56567ba118fe95a877adcd0bb0705c69)
PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;
CREATE TABLE test_cases (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        preconditions TEXT,
        steps TEXT NOT NULL,
        expected_result TEXT NOT NULL,
        severity TEXT NOT NULL CHECK (severity IN ('Critical', 'Major', 'Minor', 'Trivial')),
        status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready', 'passed', 'failed', 'skipped')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
INSERT INTO test_cases VALUES(10,'Synthetic source case [Core]',NULL,'["open"]','Visible form','Major','ready','2020-01-01','2020-01-01');
INSERT INTO test_cases VALUES(20,'Synthetic alternate case [Core]',NULL,'["inspect"]','Visible result','Minor','ready','2020-01-01','2020-01-01');
CREATE TABLE suites (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        feature TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready', 'in-progress', 'passed', 'failed')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
INSERT INTO suites VALUES(30,'Synthetic suite','Core','ready','2020-01-01','2020-01-01');
CREATE TABLE suite_test_cases (
        suite_id INTEGER NOT NULL REFERENCES suites(id) ON DELETE CASCADE,
        test_case_id INTEGER NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
        sort_order INTEGER NOT NULL,
        PRIMARY KEY (suite_id, test_case_id)
      );
INSERT INTO suite_test_cases VALUES(30,10,0);
INSERT INTO suite_test_cases VALUES(30,20,1);
CREATE TABLE test_runs_v2 (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        suite_id INTEGER NOT NULL REFERENCES suites(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'in-progress' CHECK (status IN ('in-progress', 'passed', 'failed')),
        pass_count INTEGER NOT NULL DEFAULT 0,
        fail_count INTEGER NOT NULL DEFAULT 0,
        skip_count INTEGER NOT NULL DEFAULT 0,
        start_time TEXT NOT NULL,
        end_time TEXT,
        created_by TEXT NOT NULL
      );
INSERT INTO test_runs_v2 VALUES(40,30,'failed',0,1,0,'2020-01-01',NULL,'synthetic tester');
CREATE TABLE test_run_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id INTEGER NOT NULL REFERENCES test_runs_v2(id) ON DELETE CASCADE,
        test_case_id INTEGER NOT NULL REFERENCES test_cases(id),
        result TEXT NOT NULL DEFAULT 'pending' CHECK (result IN ('pending', 'passed', 'failed', 'skipped')),
        duration_ms INTEGER,
        notes TEXT
      );
INSERT INTO test_run_results VALUES(50,40,10,'failed',NULL,NULL);
CREATE TABLE bugs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL CHECK (length(CAST(unhex(replace(hex(title), '0', '1')) AS TEXT)) BETWEEN 1 AND 200),
  description TEXT NOT NULL CHECK (length(CAST(unhex(replace(hex(description), '0', '1')) AS TEXT)) BETWEEN 1 AND 5000),
  severity TEXT NOT NULL CHECK (severity IN ('Critical', 'Major', 'Minor', 'Trivial')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in-progress', 'resolved', 'closed')),
  test_case_id INTEGER REFERENCES test_cases(id) ON DELETE SET NULL,
  source_result_id INTEGER REFERENCES test_run_results(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (source_result_id IS NULL OR test_case_id IS NOT NULL)
);
INSERT INTO bugs VALUES(1,'Synthetic linked defect',replace('Steps: Open the synthetic screen\nExpected: The form is visible\nActual: The form is absent','\n',char(10)),'Major','open',10,50,'2026-12-03T12:00:00.000Z','2026-12-03T12:00:00.000Z');
INSERT INTO bugs VALUES(2,'Multiline Unicode reproduction',replace('Steps: Open 🧪\nPress Résumé\nExpected: Café is shown\nActual: Café is hidden','\n',char(10)),'Major','open',20,NULL,'2026-12-03T12:00:00.000Z','2026-12-03T12:00:00.000Z');
INSERT INTO bugs VALUES(3,'Raw legacy note',replace('Imported QA note.\n  Keep these  spaces and the café text.\nUse the raw editor.','\n',char(10)),'Major','open',NULL,NULL,'2026-12-03T12:00:00.000Z','2026-12-03T12:00:00.000Z');
INSERT INTO bugs VALUES(4,'Ambiguous legacy reproduction',replace('Steps: Open the page\nExpected: Example\nExpected: Show the form\nActual: No form','\n',char(10)),'Major','open',NULL,NULL,'2026-12-03T12:00:00.000Z','2026-12-03T12:00:00.000Z');
DELETE FROM sqlite_sequence;
INSERT INTO sqlite_sequence VALUES('test_cases',20);
INSERT INTO sqlite_sequence VALUES('suites',30);
INSERT INTO sqlite_sequence VALUES('test_runs_v2',40);
INSERT INTO sqlite_sequence VALUES('test_run_results',50);
INSERT INTO sqlite_sequence VALUES('bugs',4);
CREATE INDEX idx_bugs_test_case_id ON bugs(test_case_id);
CREATE INDEX idx_bugs_source_result_id ON bugs(source_result_id);
CREATE TRIGGER retain_bug_source_identity
BEFORE UPDATE OF id, run_id, test_case_id ON test_run_results
WHEN (NEW.id IS NOT OLD.id OR NEW.run_id IS NOT OLD.run_id OR NEW.test_case_id IS NOT OLD.test_case_id)
  AND EXISTS (SELECT 1 FROM bugs WHERE source_result_id = OLD.id)
BEGIN
  SELECT RAISE(ABORT, 'cannot change the identity of a retained bug source');
END;
COMMIT;
PRAGMA user_version = 1;

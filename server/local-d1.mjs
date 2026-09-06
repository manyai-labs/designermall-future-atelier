import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
export function createLocalDatabase(filename, migrations = path.resolve("drizzle")) {
  const database = new DatabaseSync(filename);
  database.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  database.exec("CREATE TABLE IF NOT EXISTS __local_migrations (name TEXT PRIMARY KEY)");
  for (const file of readdirSync(migrations).filter((name) => name.endsWith(".sql")).sort()) {
    if (database.prepare("SELECT name FROM __local_migrations WHERE name = ?").get(file)) continue;
    database.exec("BEGIN");
    try {
      database.exec(readFileSync(path.join(migrations, file), "utf8"));
      database.prepare("INSERT INTO __local_migrations (name) VALUES (?)").run(file);
      database.exec("COMMIT");
    } catch (error) { database.exec("ROLLBACK"); throw error; }
  }
  function prepare(sql, values = []) {
    const execute = (mode = "all") => {
      const statement = database.prepare(sql);
      if (mode === "run") {
        const result = statement.run(...values);
        return { success: true, results: [], meta: { changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid) } };
      }
      const rows = statement.all(...values);
      const changes = database.prepare("SELECT changes() AS changes").get().changes;
      return { success: true, results: rows, meta: { changes: Number(changes) } };
    };
    return {
      bind: (...params) => prepare(sql, params.map((value) => value === undefined ? null : value)),
      all: async () => execute(),
      first: async (column) => { const row = execute().results[0]; return column ? row?.[column] ?? null : row ?? null; },
      run: async () => execute("run"),
      raw: async () => execute().results.map(Object.values),
      execute,
    };
  }
  return {
    prepare,
    batch: async (statements) => {
      database.exec("BEGIN");
      try { const results = statements.map((statement) => statement.execute()); database.exec("COMMIT"); return results; }
      catch (error) { database.exec("ROLLBACK"); throw error; }
    },
    close: () => database.close(),
  };
}

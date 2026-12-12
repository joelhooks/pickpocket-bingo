import * as NodeFileSystem from "@effect/platform-node/NodeFileSystem";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { catalog } from "@pickpocket-bingo/game/catalog";
import { Effect, FileSystem } from "effect";

// Deterministic, repeatable D1 import. Never write content back from the
// editor. Only the versioned, reviewed catalog belongs in this table.
const sql = (value: string) => `'${value.replaceAll("'", "''")}'`;
const data = catalog.map(
  ({ id, text, pool, tag }) =>
    `(${sql(id)},${sql(text)},${sql(pool)},${sql(tag)},2)`
);
const statements: string[] = [];
for (let i = 0; i < data.length; i += 100) {
  statements.push(
    `INSERT INTO squares (id,label,pool,tag,version) VALUES\n${data.slice(i, i + 100).join(",\n")}\nON CONFLICT(id) DO UPDATE SET label=excluded.label,pool=excluded.pool,tag=excluded.tag,version=excluded.version;\n`
  );
}
const writeCatalog = Effect.gen(function* writeCatalog() {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.makeDirectory(".alchemy", { recursive: true });
  yield* fs.writeFileString(".alchemy/catalog-v2.sql", statements.join("\n"));
});
NodeRuntime.runMain(writeCatalog.pipe(Effect.provide(NodeFileSystem.layer)));

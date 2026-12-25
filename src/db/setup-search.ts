import { sql } from "drizzle-orm";
import { getDb } from "./index";

async function setupSearch() {
  const db = getDb();
  console.log("Configurando extensão pg_trgm e índices GIN...");

  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`);

  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS suppliers_name_trgm_idx ON suppliers USING gin (name gin_trgm_ops)`,
  );
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS suppliers_hub_trgm_idx ON suppliers USING gin (hub gin_trgm_ops)`,
  );
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS suppliers_city_trgm_idx ON suppliers USING gin (city gin_trgm_ops)`,
  );
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS suppliers_description_trgm_idx ON suppliers USING gin (description gin_trgm_ops)`,
  );
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS canonical_products_name_trgm_idx ON canonical_products USING gin (name gin_trgm_ops)`,
  );

  console.log("pg_trgm e índices GIN configurados com sucesso!");
}

setupSearch()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Erro ao configurar pg_trgm:", err);
    process.exit(1);
  });

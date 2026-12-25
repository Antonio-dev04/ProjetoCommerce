import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { eq } from "drizzle-orm";
import { getDb } from "./index";
import { suppliers } from "./schema";
import { parseSuppliersImportText } from "../lib/supplier-import";
import { newId } from "../lib/api-utils";

async function run() {
  const fileArg = process.argv[2];
  if (!fileArg) {
    console.error(
      "Uso: npm run db:import-suppliers -- <caminho-do-arquivo.csv|json>",
    );
    process.exit(1);
  }

  const fullPath = resolve(process.cwd(), fileArg);
  const raw = readFileSync(fullPath, "utf8");
  const { items, errors } = parseSuppliersImportText(raw);

  if (errors.length > 0) {
    console.warn("Avisos de validação:");
    for (const err of errors) console.warn(" -", err);
  }

  if (items.length === 0) {
    console.error("Nenhum fornecedor válido encontrado para importar.");
    process.exit(1);
  }

  const db = getDb();
  let created = 0;
  let updated = 0;

  for (const item of items) {
    let targetId = item.id;
    if (!targetId && item.cnpj) {
      const [existing] = await db
        .select({ id: suppliers.id })
        .from(suppliers)
        .where(eq(suppliers.cnpj, item.cnpj))
        .limit(1);
      if (existing) targetId = existing.id;
    }

    const id = targetId ?? newId("sup");
    const [existingById] = await db
      .select({ id: suppliers.id })
      .from(suppliers)
      .where(eq(suppliers.id, id))
      .limit(1);

    if (existingById) {
      await db
        .update(suppliers)
        .set({
          name: item.name,
          cnpj: item.cnpj,
          cnpjVerified: item.cnpjVerified,
          city: item.city,
          state: item.state,
          hub: item.hub,
          categories: item.categories,
          tags: item.tags,
          moqBRL: item.moqBRL,
          moqUnits: item.moqUnits,
          issuesNFe: item.issuesNFe,
          shipsNationwide: item.shipsNationwide,
          avgDispatchDays: item.avgDispatchDays,
          whatsapp: item.whatsapp,
          websiteUrl: item.websiteUrl,
          instagramHandle: item.instagramHandle,
          priceTier: item.priceTier,
          description: item.description,
          status: item.status,
        })
        .where(eq(suppliers.id, id));
      updated++;
    } else {
      await db.insert(suppliers).values({
        id,
        name: item.name,
        cnpj: item.cnpj,
        cnpjVerified: item.cnpjVerified,
        city: item.city,
        state: item.state,
        hub: item.hub,
        categories: item.categories,
        tags: item.tags,
        moqBRL: item.moqBRL,
        moqUnits: item.moqUnits,
        issuesNFe: item.issuesNFe,
        shipsNationwide: item.shipsNationwide,
        avgDispatchDays: item.avgDispatchDays,
        whatsapp: item.whatsapp,
        websiteUrl: item.websiteUrl,
        instagramHandle: item.instagramHandle,
        priceTier: item.priceTier,
        description: item.description,
        status: item.status,
      });
      created++;
    }
  }

  console.log(
    `Importação concluída: ${created} criados, ${updated} atualizados (total ${items.length}).`,
  );
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Erro na importação:", err);
    process.exit(1);
  });

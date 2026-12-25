import { adminSupplierUpsertSchema } from "@/lib/validation";
import type { z } from "zod";

export type AdminSupplierInput = z.infer<typeof adminSupplierUpsertSchema>;

export const SUPPLIERS_CSV_TEMPLATE = [
  "name,cnpj,cnpjVerified,city,state,hub,categories,tags,moqBRL,moqUnits,issuesNFe,shipsNationwide,avgDispatchDays,whatsapp,websiteUrl,instagramHandle,priceTier,description",
  '"Distribuidora Exemplo SP","12.345.678/0001-90",true,"São Paulo","SP","25 de Março","casa-cozinha;eletronicos","processador;usb;cozinha",500,10,true,true,2,"5511999990000","https://exemplo.com.br","@exemplosp","intermediario","Distribuidor atacadista de utilidades e eletrônicos com estoque nacional."',
  '"Importadora Sul","98.765.432/0001-10",true,"Itajaí","SC","Porto Itajaí","ferramentas-auto;pet-shop","ferramenta;pet;led",800,15,true,true,1,"5547999991111","https://sulimport.com.br","@sulimport","economico","Importadora direta com despacho rápido para todo o Brasil."',
].join("\n");

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseBool(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const norm = value.trim().toLowerCase();
    if (["true", "1", "sim", "s", "yes", "y"].includes(norm)) return true;
    if (["false", "0", "nao", "não", "n", "no"].includes(norm)) return false;
  }
  return fallback;
}

function parseList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(/[;|]/)
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

export function parseSuppliersImportText(raw: string): {
  items: AdminSupplierInput[];
  errors: string[];
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { items: [], errors: ["Conteúdo vazio."] };
  }

  const errors: string[] = [];
  const items: AdminSupplierInput[] = [];

  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const rows = Array.isArray(parsed)
        ? parsed
        : parsed &&
            typeof parsed === "object" &&
            Array.isArray((parsed as { items?: unknown[] }).items)
          ? (parsed as { items: unknown[] }).items
          : null;

      if (!rows) {
        return {
          items: [],
          errors: ["JSON deve ser um array de fornecedores ou { items: [...] }."],
        };
      }

      rows.forEach((row, idx) => {
        const res = adminSupplierUpsertSchema.safeParse(row);
        if (res.success) {
          items.push(res.data);
        } else {
          errors.push(
            `Item ${idx + 1}: ${res.error.issues[0]?.message ?? "Dados inválidos"}`,
          );
        }
      });

      return { items, errors };
    } catch {
      return { items: [], errors: ["JSON inválido."] };
    }
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      items: [],
      errors: ["CSV precisa de cabeçalho e ao menos 1 linha de dados."],
    };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.trim());
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const record: Record<string, unknown> = {};
    headers.forEach((header, idx) => {
      record[header] = cols[idx] ?? "";
    });

    const normalized = {
      id: record.id ? String(record.id).trim() : undefined,
      name: String(record.name ?? ""),
      cnpj: String(record.cnpj ?? ""),
      cnpjVerified: parseBool(record.cnpjVerified, false),
      city: String(record.city ?? ""),
      state: String(record.state ?? "").toUpperCase(),
      hub: String(record.hub ?? ""),
      categories: parseList(record.categories),
      tags: parseList(record.tags),
      moqBRL: Number(record.moqBRL || 0),
      moqUnits: Number(record.moqUnits || 1),
      issuesNFe: parseBool(record.issuesNFe, false),
      shipsNationwide: parseBool(record.shipsNationwide, true),
      avgDispatchDays: Number(record.avgDispatchDays || 2),
      whatsapp: String(record.whatsapp ?? ""),
      websiteUrl: String(record.websiteUrl ?? ""),
      instagramHandle: String(record.instagramHandle ?? ""),
      priceTier: record.priceTier || "intermediario",
      description: String(record.description ?? ""),
      status: record.status === "suspended" ? "suspended" : "active",
    };

    const res = adminSupplierUpsertSchema.safeParse(normalized);
    if (res.success) {
      items.push(res.data);
    } else {
      errors.push(
        `Linha ${i + 1}: ${res.error.issues[0]?.message ?? "Dados inválidos"}`,
      );
    }
  }

  return { items, errors };
}

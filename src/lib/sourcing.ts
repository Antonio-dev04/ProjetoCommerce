import type { RadarProduct, Supplier } from "@/types/commerce";

export interface MatchedSupplier {
  supplier: Supplier;
  matchType: "curado" | "semantico" | "categoria";
  matchLabel: string;
  estimatedWholesaleMin?: number;
  estimatedWholesaleMax?: number;
  minUnits?: number;
  score: number;
}

export function getSupplierAverageRating(supplier: Supplier): number {
  if (supplier.reviews.length === 0) return 0;
  const total = supplier.reviews.reduce((sum, r) => sum + r.rating, 0);
  return Math.round((total / supplier.reviews.length) * 10) / 10;
}

function normalizeToken(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function extractTokens(text: string): string[] {
  return normalizeToken(text)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);
}

/**
 * Motor de matching em 3 camadas (conforme docs/ARQUITETURA.md):
 * 1. Match Curado (vínculo direto produto <-> fornecedor)
 * 2. Match Semântico / Tags & Tokens (interseção de palavras-chave, nome e especialidades)
 * 3. Match por Categoria/Nicho
 */
export function matchSuppliersForProduct(
  product: RadarProduct,
  suppliers: Supplier[],
): MatchedSupplier[] {
  const productTokens = new Set<string>([
    ...product.tags.map(normalizeToken),
    ...extractTokens(product.name),
  ]);
  const results: MatchedSupplier[] = [];

  for (const supplier of suppliers) {
    if (supplier.status === "suspended") continue;

    const directLink = supplier.productLinks.find(
      (link) => link.productId === product.id,
    );

    if (directLink) {
      results.push({
        supplier,
        matchType: "curado",
        matchLabel: "Produto verificado no catálogo",
        estimatedWholesaleMin: directLink.minWholesalePrice,
        estimatedWholesaleMax: directLink.maxWholesalePrice,
        minUnits: directLink.minUnits,
        score: 100 + getSupplierAverageRating(supplier),
      });
      continue;
    }

    const supplierTokenSet = new Set<string>([
      ...supplier.tags.map(normalizeToken),
      ...extractTokens(supplier.description),
    ]);
    const overlappingTags = Array.from(supplierTokenSet).filter((token) =>
      productTokens.has(token),
    );
    const sameCategory = supplier.categories.includes(product.categoryId);

    if (overlappingTags.length >= 2) {
      results.push({
        supplier,
        matchType: "semantico",
        matchLabel: `Alta afinidade (${overlappingTags.slice(0, 2).join(", ")})`,
        score: 75 + overlappingTags.length * 5 + getSupplierAverageRating(supplier),
      });
    } else if (sameCategory) {
      results.push({
        supplier,
        matchType: "categoria",
        matchLabel: "Fornecedor da mesma categoria",
        score: 50 + overlappingTags.length * 5 + getSupplierAverageRating(supplier),
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

export function buildWhatsappQuoteMessage(
  supplierName: string,
  productName?: string,
  quantity = 30,
): string {
  if (productName) {
    return `Olá, equipe ${supplierName}! Encontrei vocês pelo ProjetoCommerce. Gostaria de cotar "${productName}" para pedido inicial de ~${quantity} unidades. Vocês têm disponibilidade, tabela de atacado e emissão de NF-e?`;
  }
  return `Olá, equipe ${supplierName}! Encontrei vocês pelo ProjetoCommerce e gostaria de receber o catálogo atualizado de atacado e condições de pedido mínimo.`;
}

export function buildWhatsappUrl(
  whatsappDigits: string,
  message: string,
): string {
  const cleanDigits = whatsappDigits.replace(/\D/g, "");
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

export interface ExternalSearchShortcut {
  id: string;
  label: string;
  region: "Brasil" | "Importação";
  url: string;
  hint: string;
}

export function buildExternalSearchShortcuts(
  productName: string,
): ExternalSearchShortcut[] {
  const cleaned = productName
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const encoded = encodeURIComponent(cleaned);

  return [
    {
      id: "ml-atacado",
      label: "Mercado Livre Atacado",
      region: "Brasil",
      url: `https://lista.mercadolivre.com.br/${encodeURIComponent(cleaned + " atacado")}`,
      hint: "Comparar lotes prontos no Brasil",
    },
    {
      id: "google-atacado",
      label: "Distribuidores BR (Google)",
      region: "Brasil",
      url: `https://www.google.com/search?q=${encodeURIComponent(`${cleaned} atacado distribuidor fornecedor cnpj`)}`,
      hint: "Encontrar distribuidoras nacionais",
    },
    {
      id: "alibaba",
      label: "Alibaba.com",
      region: "Importação",
      url: `https://www.alibaba.com/trade/search?SearchText=${encoded}`,
      hint: "Cotar fábricas para importação",
    },
    {
      id: "1688",
      label: "1688 (China Direto)",
      region: "Importação",
      url: `https://s.1688.com/selloffer/offer_search.htm?keywords=${encoded}`,
      hint: "Referência de custo fábrica na China",
    },
    {
      id: "aliexpress",
      label: "AliExpress (Validação)",
      region: "Importação",
      url: `https://pt.aliexpress.com/w/wholesale-${encodeURIComponent(cleaned.toLowerCase().replace(/\s+/g, "-"))}.html`,
      hint: "Testar amostra em baixa quantidade",
    },
  ];
}

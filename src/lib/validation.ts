import { z } from "zod";

export const categoryIdSchema = z.enum([
  "casa-cozinha",
  "eletronicos",
  "beleza-saude",
  "pet-shop",
  "ferramentas-auto",
]);

export const marketplaceIdSchema = z.enum([
  "mercadolivre",
  "shopee",
  "amazon",
  "tiktokshop",
  "aliexpress",
  "shein",
  "temu",
]);

export const listingModalitySchema = z.enum([
  "ml_classico",
  "ml_premium",
  "shopee_padrao",
  "shopee_frete_gratis",
  "amazon_fbm",
  "amazon_fba",
  "tiktok_shop",
  "aliexpress_br",
  "shein_br",
  "temu_br",
]);

export const taxRegimeSchema = z.enum(["mei", "simples", "presumido"]);

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(80),
  email: z.string().trim().toLowerCase().email("E-mail inválido.").max(120),
  password: z
    .string()
    .min(6, "A senha deve ter pelo menos 6 caracteres.")
    .max(128),
  workspaceName: z.string().trim().min(2).max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido."),
  password: z.string().min(1, "Informe sua senha."),
});

export const marginInputSchema = z.object({
  modality: listingModalitySchema,
  categoryId: categoryIdSchema,
  salePrice: z.number().finite().min(0).max(1_000_000),
  unitCost: z.number().finite().min(0).max(1_000_000),
  packagingCost: z.number().finite().min(0).max(100_000),
  shippingCost: z.number().finite().min(0).max(100_000),
  useAutoShipping: z.boolean().optional(),
  taxRegime: taxRegimeSchema,
  taxRatePct: z.number().finite().min(0).max(60),
  adsAcosPct: z.number().finite().min(0).max(80),
  targetMarginPct: z.number().finite().min(0).max(90).optional(),
});

export const createSimulationSchema = z.object({
  productId: z.string().trim().min(1).optional(),
  productName: z.string().trim().min(1, "Informe o nome do produto.").max(180),
  input: marginInputSchema,
});

export const watchlistCreateSchema = z.object({
  productId: z.string().trim().min(1),
  targetBuyCost: z.number().finite().min(0).max(1_000_000).optional(),
  alertDropPct: z.number().finite().min(1).max(80).optional(),
  notes: z.string().max(1000).optional(),
});

export const watchlistPatchSchema = z.object({
  targetBuyCost: z.number().finite().min(0).max(1_000_000).optional(),
  alertDropPct: z.number().finite().min(1).max(80).optional(),
  notes: z.string().max(1000).optional(),
});

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  qualityScore: z.number().int().min(1).max(5).optional(),
  deliveryScore: z.number().int().min(1).max(5).optional(),
  comment: z.string().trim().min(4, "Escreva um comentário curto.").max(1000),
  authorName: z.string().trim().min(2).max(80).optional(),
});

export const workspacePreferencesSchema = z.object({
  defaultTaxRegime: taxRegimeSchema,
  defaultTaxRatePct: z.number().finite().min(0).max(60),
});

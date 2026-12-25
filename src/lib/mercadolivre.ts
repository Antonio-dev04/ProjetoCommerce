import { createHash, randomBytes } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  canonicalProducts,
  ingestionJobs,
  marketplaceConnections,
  marketplaceFeeRules,
  marketplaceListings,
  priceSnapshots,
} from "@/db/schema";
import {
  AppError,
  formatPtBrDateTime,
  newId,
} from "@/lib/api-utils";
import type { CategoryId } from "@/types/commerce";

export const ML_OAUTH_STATE_COOKIE = "pc_ml_state";
export const ML_OAUTH_VERIFIER_COOKIE = "pc_ml_verifier";
const ML_PROVIDER = "mercadolivre";
const ML_AUTH_BASE = "https://auth.mercadolivre.com.br/authorization";
const ML_API_BASE = "https://api.mercadolibre.com";

const CATEGORY_MAP: Array<{ categoryId: CategoryId; mlCategoryId: string; fallbackQuery: string }> = [
  { categoryId: "casa-cozinha", mlCategoryId: "MLB1574", fallbackQuery: "utilidades cozinha" },
  { categoryId: "eletronicos", mlCategoryId: "MLB1051", fallbackQuery: "carregador usb c" },
  { categoryId: "beleza-saude", mlCategoryId: "MLB1246", fallbackQuery: "escova secadora" },
  { categoryId: "pet-shop", mlCategoryId: "MLB1071", fallbackQuery: "bebedouro gatos" },
  { categoryId: "ferramentas-auto", mlCategoryId: "MLB263532", fallbackQuery: "compressor ar portatil" },
];

export function getMercadoLivreConfig() {
  const clientId = process.env.ML_CLIENT_ID?.trim();
  const clientSecret = process.env.ML_CLIENT_SECRET?.trim();
  const redirectUri =
    process.env.ML_REDIRECT_URI?.trim() ||
    "https://projetocommerce-rbzk.onrender.com/api/auth/mercadolivre/callback";

  if (!clientId || !clientSecret) {
    throw new AppError(
      "Credenciais do Mercado Livre (ML_CLIENT_ID / ML_CLIENT_SECRET) não estão configuradas.",
      500,
      "ML_CONFIG_MISSING",
    );
  }

  return { clientId, clientSecret, redirectUri };
}

export function generatePkcePair() {
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  return { codeVerifier, codeChallenge };
}

export function buildMercadoLivreAuthUrl(state: string, codeChallenge?: string) {
  const { clientId, redirectUri } = getMercadoLivreConfig();
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
    ...(codeChallenge
      ? { code_challenge: codeChallenge, code_challenge_method: "S256" }
      : {}),
  });
  return `${ML_AUTH_BASE}?${params.toString()}`;
}

interface MlTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope?: string;
  user_id?: number;
  refresh_token?: string;
}

async function fetchUserNickname(accessToken: string): Promise<string | null> {
  try {
    const res = await fetch(`${ML_API_BASE}/users/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { nickname?: string };
    return data.nickname ?? null;
  } catch {
    return null;
  }
}

async function saveConnection(token: MlTokenResponse, existingRefresh?: string | null) {
  const db = getDb();
  const expiresAt = new Date(Date.now() + Math.max(60, token.expires_in) * 1000);
  const nickname = await fetchUserNickname(token.access_token);
  const accountId = token.user_id ? String(token.user_id) : null;

  await db
    .insert(marketplaceConnections)
    .values({
      provider: ML_PROVIDER,
      accountId,
      accountNickname: nickname,
      accessToken: token.access_token,
      refreshToken: token.refresh_token ?? existingRefresh ?? null,
      scope: token.scope ?? "",
      expiresAt,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: marketplaceConnections.provider,
      set: {
        accountId: accountId ?? undefined,
        accountNickname: nickname ?? undefined,
        accessToken: token.access_token,
        refreshToken: token.refresh_token ?? existingRefresh ?? null,
        scope: token.scope ?? "",
        expiresAt,
        updatedAt: new Date(),
      },
    });

  return { accountId, accountNickname: nickname, expiresAt };
}

export async function exchangeCodeForToken(
  code: string,
  codeVerifier?: string,
) {
  const { clientId, clientSecret, redirectUri } = getMercadoLivreConfig();
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId,
    client_secret: clientSecret,
    code,
    redirect_uri: redirectUri,
    ...(codeVerifier ? { code_verifier: codeVerifier } : {}),
  });

  const res = await fetch(`${ML_API_BASE}/oauth/token`, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/x-www-form-urlencoded",
    },
    body,
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("[ML_OAUTH_EXCHANGE_FAILED]", res.status, text);
    throw new AppError(
      "Falha ao trocar código OAuth pelo token do Mercado Livre.",
      502,
      "ML_OAUTH_FAILED",
    );
  }

  const token = (await res.json()) as MlTokenResponse;
  return saveConnection(token);
}

let activeRefreshPromise: Promise<string> | null = null;

export async function getValidAccessToken(): Promise<string> {
  const db = getDb();
  const [conn] = await db
    .select()
    .from(marketplaceConnections)
    .where(eq(marketplaceConnections.provider, ML_PROVIDER))
    .limit(1);

  if (!conn) {
    throw new AppError(
      "Conta do Mercado Livre ainda não conectada. Acesse /api/auth/mercadolivre/login para autorizar.",
      401,
      "ML_NOT_CONNECTED",
    );
  }

  // Refresh if expiring in the next 2 minutes
  if (conn.expiresAt.getTime() > Date.now() + 2 * 60 * 1000) {
    return conn.accessToken;
  }

  if (!conn.refreshToken) {
    throw new AppError(
      "Token expirado e sem refresh_token. Reconecte em /api/auth/mercadolivre/login.",
      401,
      "ML_REFRESH_MISSING",
    );
  }

  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  const refreshToken = conn.refreshToken;
  activeRefreshPromise = (async () => {
    const { clientId, clientSecret } = getMercadoLivreConfig();
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    });

    const res = await fetch(`${ML_API_BASE}/oauth/token`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/x-www-form-urlencoded",
      },
      body,
      cache: "no-store",
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[ML_TOKEN_REFRESH_FAILED]", res.status, text);
      throw new AppError(
        "Não foi possível renovar o token do Mercado Livre. Reconecte sua conta.",
        401,
        "ML_REFRESH_FAILED",
      );
    }

    const refreshed = (await res.json()) as MlTokenResponse;
    await saveConnection(refreshed, refreshToken);
    return refreshed.access_token;
  })().finally(() => {
    activeRefreshPromise = null;
  });

  return activeRefreshPromise;
}

export async function disconnectMercadoLivre() {
  const db = getDb();
  await db
    .delete(marketplaceConnections)
    .where(eq(marketplaceConnections.provider, ML_PROVIDER));
}

export async function getMercadoLivreStatus() {
  const db = getDb();
  const [conn] = await db
    .select({
      provider: marketplaceConnections.provider,
      accountId: marketplaceConnections.accountId,
      accountNickname: marketplaceConnections.accountNickname,
      scope: marketplaceConnections.scope,
      expiresAt: marketplaceConnections.expiresAt,
      updatedAt: marketplaceConnections.updatedAt,
    })
    .from(marketplaceConnections)
    .where(eq(marketplaceConnections.provider, ML_PROVIDER))
    .limit(1);

  const recentJobs = await db
    .select()
    .from(ingestionJobs)
    .where(eq(ingestionJobs.marketplace, ML_PROVIDER))
    .orderBy(desc(ingestionJobs.startedAt))
    .limit(5);

  return {
    configured: Boolean(process.env.ML_CLIENT_ID && process.env.ML_CLIENT_SECRET),
    cronConfigured: Boolean(process.env.CRON_SECRET?.trim()),
    redirectUri:
      process.env.ML_REDIRECT_URI?.trim() ||
      "https://projetocommerce-rbzk.onrender.com/api/auth/mercadolivre/callback",
    connected: Boolean(conn),
    accountId: conn?.accountId ?? null,
    accountNickname: conn?.accountNickname ?? null,
    expiresAt: conn?.expiresAt ?? null,
    updatedAt: conn?.updatedAt ?? null,
    lastJob: recentJobs[0] ?? null,
    recentJobs,
  };
}

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function shortDayMonth(date = new Date()) {
  const br = date.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const [day, month] = br.split("/");
  return `${day}/${month}`;
}

const GENERIC_TREND_BLACKLIST = [
  "ofertas",
  "oferta",
  "entrega rapida",
  "frete gratis",
  "presentes",
  "presente",
  "promocao",
  "black friday",
  "cupom",
  "desconto",
];

function isRealProductKeyword(keyword: string) {
  const norm = keyword
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  if (norm.length < 3) return false;
  return !GENERIC_TREND_BLACKLIST.some(
    (bad) => norm === bad || norm.startsWith(`${bad} `) || norm.endsWith(` ${bad}`),
  );
}

interface MlCatalogProduct {
  id: string;
  name?: string;
  buy_box_winner?: {
    item_id?: string;
    price?: number;
    listing_type_id?: string;
    permalink?: string;
  } | null;
  permalink?: string;
}

interface MlProductItemsResponse {
  results?: Array<{
    item_id?: string;
    price?: number;
    listing_type_id?: string;
    permalink?: string;
  }>;
  paging?: { total?: number };
}

interface MlTrend {
  keyword: string;
  url?: string;
}

interface MlSearchItem {
  id: string;
  title: string;
  price: number;
  sold_quantity?: number;
  permalink?: string;
  listing_type_id?: string;
}

interface MlSearchResponse {
  results?: MlSearchItem[];
  paging?: { total?: number };
}

export async function syncMercadoLivreRadar(trendsPerCategory = 2) {
  const db = getDb();
  const jobId = newId("job-ml");
  await db.insert(ingestionJobs).values({
    id: jobId,
    marketplace: ML_PROVIDER,
    status: "running",
    itemsUpdated: 0,
  });

  try {
    const accessToken = await getValidAccessToken();
    const authHeaders = { Authorization: `Bearer ${accessToken}` };
    const snapshotDate = shortDayMonth();
    const updatedLabel = formatPtBrDateTime();

    let itemsUpdated = 0;
    const syncedKeywords: Array<{ categoryId: CategoryId; keyword: string; avgPrice: number }> = [];
    const diagnostics: Array<{ categoryId: CategoryId; step: string; status: number; detail?: string }> = [];

    for (const cat of CATEGORY_MAP) {
      let keywords: string[] = [];

      // 1. Official Trends endpoint
      try {
        const trendsRes = await fetch(
          `${ML_API_BASE}/trends/MLB/${cat.mlCategoryId}`,
          { headers: authHeaders, cache: "no-store" },
        );
        if (trendsRes.ok) {
          const trends = (await trendsRes.json()) as MlTrend[];
          keywords = trends
            .map((t) => t.keyword?.trim())
            .filter((k): k is string => Boolean(k) && isRealProductKeyword(k))
            .slice(0, trendsPerCategory);
          diagnostics.push({
            categoryId: cat.categoryId,
            step: "trends",
            status: trendsRes.status,
            detail: `${keywords.length} keywords: ${keywords.join(", ")}`,
          });
        } else {
          diagnostics.push({
            categoryId: cat.categoryId,
            step: "trends",
            status: trendsRes.status,
            detail: (await trendsRes.text()).slice(0, 140),
          });
        }
      } catch (err) {
        console.warn("[ML_TRENDS_FALLBACK]", cat.mlCategoryId, err);
        diagnostics.push({
          categoryId: cat.categoryId,
          step: "trends",
          status: 0,
          detail: err instanceof Error ? err.message : "network error",
        });
      }

      let fromOfficialTrends = false;
      if (keywords.length > 0) {
        fromOfficialTrends = true;
      } else {
        keywords = [cat.fallbackQuery];
      }

      for (const keyword of keywords) {
        const searchParams = new URLSearchParams({
          q: keyword,
          limit: "20",
        });
        const searchRes = await fetch(
          `${ML_API_BASE}/sites/MLB/search?${searchParams.toString()}`,
          { headers: authHeaders, cache: "no-store" },
        );

        let results: MlSearchItem[] = [];
        let catalogHits: MlCatalogProduct[] = [];
        let totalResults = 0;

        if (searchRes.ok) {
          const payload = (await searchRes.json()) as MlSearchResponse;
          results = (payload.results ?? []).filter(
            (item) => typeof item.price === "number" && item.price > 0,
          );
          totalResults = payload.paging?.total ?? results.length;
        } else {
          const errBody = (await searchRes.text()).slice(0, 140);
          diagnostics.push({
            categoryId: cat.categoryId,
            step: `search:${keyword}`,
            status: searchRes.status,
            detail: errBody,
          });
          console.warn("[ML_SEARCH_SKIPPED]", keyword, searchRes.status, errBody);

          // Fallback: official Catalog Products Search + Product detail/items
          const prodParams = new URLSearchParams({
            status: "active",
            site_id: "MLB",
            q: keyword,
            limit: "5",
          });
          const prodRes = await fetch(
            `${ML_API_BASE}/products/search?${prodParams.toString()}`,
            { headers: authHeaders, cache: "no-store" },
          );
          if (prodRes.ok) {
            const prodData = (await prodRes.json()) as {
              results?: MlCatalogProduct[];
              paging?: { total?: number };
            };
            const catalogItems = prodData.results ?? [];
            catalogHits = catalogItems;
            totalResults = prodData.paging?.total ?? catalogItems.length;

            // Fetch real prices from /products/{id} and /products/{id}/items for top 3 catalog hits
            for (const item of catalogItems.slice(0, 3)) {
              if (
                typeof item.buy_box_winner?.price === "number" &&
                item.buy_box_winner.price > 0
              ) {
                results.push({
                  id: item.buy_box_winner.item_id ?? item.id,
                  title: item.name ?? keyword,
                  price: item.buy_box_winner.price,
                  permalink: item.buy_box_winner.permalink ?? item.permalink,
                  listing_type_id: item.buy_box_winner.listing_type_id,
                });
                continue;
              }

              try {
                const detailRes = await fetch(`${ML_API_BASE}/products/${item.id}`, {
                  headers: authHeaders,
                  cache: "no-store",
                });
                if (detailRes.ok) {
                  const detail = (await detailRes.json()) as MlCatalogProduct;
                  if (
                    typeof detail.buy_box_winner?.price === "number" &&
                    detail.buy_box_winner.price > 0
                  ) {
                    results.push({
                      id: detail.buy_box_winner.item_id ?? item.id,
                      title: detail.name ?? item.name ?? keyword,
                      price: detail.buy_box_winner.price,
                      permalink:
                        detail.buy_box_winner.permalink ??
                        detail.permalink ??
                        item.permalink,
                      listing_type_id: detail.buy_box_winner.listing_type_id,
                    });
                    continue;
                  }
                }

                const itemsRes = await fetch(
                  `${ML_API_BASE}/products/${item.id}/items?limit=5`,
                  { headers: authHeaders, cache: "no-store" },
                );
                if (itemsRes.ok) {
                  const itemsData = (await itemsRes.json()) as MlProductItemsResponse;
                  for (const offer of itemsData.results ?? []) {
                    if (typeof offer.price === "number" && offer.price > 0) {
                      results.push({
                        id: offer.item_id ?? item.id,
                        title: item.name ?? keyword,
                        price: offer.price,
                        permalink: offer.permalink ?? item.permalink,
                        listing_type_id: offer.listing_type_id,
                      });
                    }
                  }
                } else if (results.length === 0) {
                  diagnostics.push({
                    categoryId: cat.categoryId,
                    step: `product_items:${item.id}`,
                    status: itemsRes.status,
                    detail: (await itemsRes.text()).slice(0, 140),
                  });
                  if (itemsRes.status === 403) {
                    break;
                  }
                }
              } catch (err) {
                console.warn("[ML_PRODUCT_DETAIL_ERR]", item.id, err);
              }
            }

            diagnostics.push({
              categoryId: cat.categoryId,
              step: `products_search:${keyword}`,
              status: prodRes.status,
              detail: `${results.length} priced offers from ${catalogItems.length} catalog products (total ${totalResults})`,
            });
          } else {
            diagnostics.push({
              categoryId: cat.categoryId,
              step: `products_search:${keyword}`,
              status: prodRes.status,
              detail: (await prodRes.text()).slice(0, 140),
            });
          }
        }

        if (results.length === 0 && catalogHits.length === 0 && !fromOfficialTrends) {
          continue;
        }

        const hasPrice = results.length > 0;
        const prices = hasPrice
          ? results.map((r) => r.price).sort((a, b) => a - b)
          : [];
        const minPrice = hasPrice ? Number(prices[0].toFixed(2)) : 0;
        const maxPrice = hasPrice
          ? Number(prices[prices.length - 1].toFixed(2))
          : 0;
        const avgPrice = hasPrice
          ? Number(
              (prices.reduce((acc, p) => acc + p, 0) / prices.length).toFixed(
                2,
              ),
            )
          : 0;
        const estimatedMonthlySales = results.reduce(
          (acc, r) => acc + Math.max(0, Math.round((r.sold_quantity ?? 0) * 0.25)),
          0,
        );

        const competition =
          totalResults > 2000 ? "alta" : totalResults > 500 ? "media" : "baixa";
        const opportunityScore = Math.min(
          98,
          Math.max(
            55,
            Math.round(
              (competition === "baixa" ? 88 : competition === "media" ? 78 : 68) +
                Math.min(10, (results.length || catalogHits.length) / 2),
            ),
          ),
        );

        const slug = slugify(keyword);
        const productId = `prod-ml-${slug}`;
        const displayName =
          keyword.charAt(0).toUpperCase() + keyword.slice(1);
        const tags = Array.from(
          new Set(
            slug
              .split("-")
              .filter((t) => t.length >= 3)
              .slice(0, 6),
          ),
        );
        const estimatedWholesaleCost = hasPrice
          ? Number((avgPrice * 0.36).toFixed(2))
          : 0;
        const referenceUrl =
          results[0]?.permalink ||
          catalogHits[0]?.permalink ||
          `https://lista.mercadolivre.com.br/${encodeURIComponent(keyword)}`;
        const defaultModality =
          results[0]?.listing_type_id === "gold_pro" ? "ml_premium" : "ml_classico";
        const summary = hasPrice
          ? `Tendência coletada em tempo real via API oficial do Mercado Livre (${totalResults.toLocaleString("pt-BR")} anúncios encontrados).`
          : totalResults > 0
            ? `Tendência oficial do Mercado Livre (${totalResults.toLocaleString("pt-BR")} itens no catálogo). Abra no ML para conferir o preço e simule na Calculadora.`
            : "Tendência oficial do Mercado Livre em alta nas buscas. Abra no ML para conferir o preço e simule na Calculadora.";

        await db
          .insert(canonicalProducts)
          .values({
            id: productId,
            name: displayName,
            ean: "",
            categoryId: cat.categoryId,
            tags,
            primaryMarketplace: ML_PROVIDER,
            trendStatus: "em_alta",
            growth30dPct: competition === "baixa" ? 48 : 32,
            opportunityScore,
            competition,
            avgSalePrice: avgPrice,
            estimatedWholesaleCost,
            estimatedWeightGrams: 500,
            estimatedMonthlyDemand: Math.max(estimatedMonthlySales, 250),
            summary,
            lastUpdatedAt: updatedLabel,
          })
          .onConflictDoUpdate({
            target: canonicalProducts.id,
            set: {
              ...(hasPrice ? { avgSalePrice: avgPrice } : {}),
              opportunityScore,
              competition,
              estimatedMonthlyDemand: Math.max(estimatedMonthlySales, 250),
              summary,
              lastUpdatedAt: updatedLabel,
            },
          });

        await db
          .insert(marketplaceListings)
          .values({
            id: `${productId}__${ML_PROVIDER}`,
            productId,
            marketplace: ML_PROVIDER,
            minPrice,
            avgPrice,
            maxPrice,
            activeSellers: Math.min(totalResults, 999),
            estimatedMonthlySales: Math.max(estimatedMonthlySales, 120),
            referenceUrl,
            defaultModality,
          })
          .onConflictDoUpdate({
            target: [
              marketplaceListings.productId,
              marketplaceListings.marketplace,
            ],
            set: {
              minPrice,
              avgPrice,
              maxPrice,
              activeSellers: Math.min(totalResults, 999),
              estimatedMonthlySales: Math.max(estimatedMonthlySales, 120),
              referenceUrl,
              defaultModality,
              updatedAt: new Date(),
            },
          });

        if (hasPrice) {
          const snapId = `${productId}__${snapshotDate.replace(/\//g, "-")}`;
          await db
            .insert(priceSnapshots)
            .values({
              id: snapId,
              productId,
              snapshotDate,
              sortOrder: Math.floor(Date.now() / 86400000),
              mlPrice: avgPrice,
            })
            .onConflictDoUpdate({
              target: [priceSnapshots.productId, priceSnapshots.snapshotDate],
              set: { mlPrice: avgPrice },
            });
        }

        syncedKeywords.push({ categoryId: cat.categoryId, keyword: displayName, avgPrice });
        itemsUpdated += 1;
      }
    }

    await db
      .update(ingestionJobs)
      .set({
        status: "completed",
        itemsUpdated,
        finishedAt: new Date(),
      })
      .where(eq(ingestionJobs.id, jobId));

    return {
      jobId,
      status: "completed",
      itemsUpdated,
      syncedKeywords,
      diagnostics,
      finishedAt: new Date().toISOString(),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    await db
      .update(ingestionJobs)
      .set({
        status: "failed",
        errorMessage: message,
        finishedAt: new Date(),
      })
      .where(eq(ingestionJobs.id, jobId));
    throw error;
  }
}

import { parseMlListingPricesResponse } from "@/lib/mercadolivre-parser";
export { parseMlListingPricesResponse };

export async function syncMercadoLivreFeeRules() {
  const db = getDb();
  const referencePrice = 100;
  let authHeaders: Record<string, string> = {};

  try {
    const accessToken = await getValidAccessToken();
    authHeaders = { Authorization: `Bearer ${accessToken}` };
  } catch {
    // /sites/MLB/listing_prices often works publicly without OAuth
  }

  const classicUpdates: Record<string, number> = {};
  const premiumUpdates: Record<string, number> = {};
  const diagnostics: Array<{
    categoryId: string;
    mlCategoryId: string;
    status: number;
    classicPct: number | null;
    premiumPct: number | null;
    detail?: string;
  }> = [];

  for (const cat of CATEGORY_MAP) {
    try {
      const res = await fetch(
        `${ML_API_BASE}/sites/MLB/listing_prices?price=${referencePrice}&category_id=${cat.mlCategoryId}`,
        { headers: authHeaders, cache: "no-store" },
      );

      if (!res.ok) {
        diagnostics.push({
          categoryId: cat.categoryId,
          mlCategoryId: cat.mlCategoryId,
          status: res.status,
          classicPct: null,
          premiumPct: null,
          detail: (await res.text()).slice(0, 140),
        });
        continue;
      }

      const payload = (await res.json()) as unknown;
      const { classicPct, premiumPct } = parseMlListingPricesResponse(
        payload,
        referencePrice,
      );

      if (classicPct !== null) {
        classicUpdates[cat.categoryId] = classicPct;
      }
      if (premiumPct !== null) {
        premiumUpdates[cat.categoryId] = premiumPct;
      }

      diagnostics.push({
        categoryId: cat.categoryId,
        mlCategoryId: cat.mlCategoryId,
        status: res.status,
        classicPct,
        premiumPct,
      });
    } catch (err) {
      diagnostics.push({
        categoryId: cat.categoryId,
        mlCategoryId: cat.mlCategoryId,
        status: 0,
        classicPct: null,
        premiumPct: null,
        detail: err instanceof Error ? err.message : "network error",
      });
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const version = `ml-api-${today.replace(/-/g, ".")}`;
  let updated = false;

  const updateRule = async (
    modality: "ml_classico" | "ml_premium",
    updates: Record<string, number>,
  ) => {
    if (Object.keys(updates).length === 0) return;
    const [existing] = await db
      .select()
      .from(marketplaceFeeRules)
      .where(eq(marketplaceFeeRules.id, modality))
      .limit(1);

    if (!existing) return;

    await db
      .update(marketplaceFeeRules)
      .set({
        version,
        effectiveFrom: today,
        categoryCommissions: {
          ...existing.categoryCommissions,
          ...updates,
        },
        updatedAt: new Date(),
      })
      .where(eq(marketplaceFeeRules.id, modality));
    updated = true;
  };

  await Promise.all([
    updateRule("ml_classico", classicUpdates),
    updateRule("ml_premium", premiumUpdates),
  ]);

  return {
    updated,
    classicCommissions: classicUpdates,
    premiumCommissions: premiumUpdates,
    effectiveFrom: today,
    diagnostics,
  };
}

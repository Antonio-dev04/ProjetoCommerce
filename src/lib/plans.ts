export type WorkspacePlan = "free" | "starter" | "pro" | "scale";
export type PaidWorkspacePlan = Exclude<WorkspacePlan, "free">;

export const PLAN_UNLOCK_QUOTAS: Record<WorkspacePlan, number> = {
  free: 3,
  starter: 10,
  pro: 30,
  scale: 50,
};

export const DEFAULT_SIGNUP_PLAN: WorkspacePlan = "free";

export function getPlanUnlockQuota(plan: string): number {
  return PLAN_UNLOCK_QUOTAS[plan as WorkspacePlan] ?? PLAN_UNLOCK_QUOTAS.free;
}

export interface PlanDefinition {
  id: PaidWorkspacePlan;
  name: string;
  tagline: string;
  monthlyPriceBRL: number;
  credits: number;
  highlighted?: boolean;
  features: string[];
}

export const PAID_PLANS: PlanDefinition[] = [
  {
    id: "starter",
    name: "Starter",
    tagline: "Para quem está validando os primeiros produtos campeões.",
    monthlyPriceBRL: 49,
    credits: PLAN_UNLOCK_QUOTAS.starter,
    features: [
      "10 desbloqueios de fornecedores/mês",
      "Radar de produtos em alta completo",
      "Calculadora multicanal nos 7 marketplaces",
      "Watchlist e simulações salvas na nuvem",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "Ideal para lojistas ativos escalando catálogo e margem.",
    monthlyPriceBRL: 99,
    credits: PLAN_UNLOCK_QUOTAS.pro,
    highlighted: true,
    features: [
      "30 desbloqueios de fornecedores/mês",
      "Tudo do plano Starter incluso",
      "Prioridade nos alertas de queda de preço",
      "Suporte prioritário na curadoria de fornecedores",
    ],
  },
  {
    id: "scale",
    name: "Scale",
    tagline: "Para operações multi-conta e alto volume de sourcing.",
    monthlyPriceBRL: 179,
    credits: PLAN_UNLOCK_QUOTAS.scale,
    features: [
      "50 desbloqueios de fornecedores/mês",
      "Tudo do plano Pro incluso",
      "Capacidade máxima mensal de contatos",
      "Acesso antecipado a novos canais do Radar",
    ],
  },
];

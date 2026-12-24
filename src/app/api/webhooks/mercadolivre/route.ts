import { ok } from "@/lib/api-utils";

export async function GET() {
  return ok({ ok: true, provider: "mercadolivre" });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      topic?: string;
      resource?: string;
      user_id?: number | string;
      application_id?: number | string;
    };
    console.log("[ML_WEBHOOK]", {
      topic: body?.topic ?? null,
      resource: body?.resource ?? null,
      user_id: body?.user_id ?? null,
      application_id: body?.application_id ?? null,
    });
  } catch {
    // Ignore malformed bodies; Mercado Livre requires fast 200 OK
  }
  return ok({ ok: true });
}

import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { requireSession } from "@/lib/auth";
import {
  buildMercadoLivreAuthUrl,
  generatePkcePair,
  ML_OAUTH_STATE_COOKIE,
  ML_OAUTH_VERIFIER_COOKIE,
} from "@/lib/mercadolivre";

export async function GET() {
  try {
    await requireSession();
    const state = randomBytes(16).toString("hex");
    const { codeVerifier, codeChallenge } = generatePkcePair();
    const authUrl = buildMercadoLivreAuthUrl(state, codeChallenge);

    const cookieOpts = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 10, // 10 minutes
    };

    const response = NextResponse.redirect(authUrl);
    response.cookies.set(ML_OAUTH_STATE_COOKIE, state, cookieOpts);
    response.cookies.set(ML_OAUTH_VERIFIER_COOKIE, codeVerifier, cookieOpts);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

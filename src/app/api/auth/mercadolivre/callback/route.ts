import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AppError, handleApiError } from "@/lib/api-utils";
import {
  exchangeCodeForToken,
  getMercadoLivreConfig,
  ML_OAUTH_STATE_COOKIE,
  ML_OAUTH_VERIFIER_COOKIE,
} from "@/lib/mercadolivre";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const errorParam = url.searchParams.get("error");

    if (errorParam) {
      throw new AppError(
        `Autorização recusada pelo Mercado Livre: ${errorParam}`,
        400,
        "ML_OAUTH_DENIED",
      );
    }

    if (!code || !state) {
      throw new AppError(
        "Parâmetros code ou state ausentes no callback do Mercado Livre.",
        400,
        "ML_OAUTH_INVALID_CALLBACK",
      );
    }

    const cookieStore = await cookies();
    const expectedState = cookieStore.get(ML_OAUTH_STATE_COOKIE)?.value;
    const codeVerifier = cookieStore.get(ML_OAUTH_VERIFIER_COOKIE)?.value;

    if (!expectedState || expectedState !== state) {
      throw new AppError(
        "Estado OAuth inválido ou expirado. Tente conectar novamente.",
        400,
        "ML_OAUTH_STATE_MISMATCH",
      );
    }

    await exchangeCodeForToken(code, codeVerifier);

    const forwardedHost = request.headers.get("x-forwarded-host");
    const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
    const publicOrigin = forwardedHost
      ? `${forwardedProto}://${forwardedHost}`
      : url.hostname === "0.0.0.0"
        ? new URL(getMercadoLivreConfig().redirectUri).origin
        : url.origin;

    const redirectUrl = new URL("/admin?tab=integrations&ml=connected", publicOrigin);
    const response = NextResponse.redirect(redirectUrl);
    const clearOpts = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    };
    response.cookies.set(ML_OAUTH_STATE_COOKIE, "", clearOpts);
    response.cookies.set(ML_OAUTH_VERIFIER_COOKIE, "", clearOpts);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AppError, handleApiError } from "@/lib/api-utils";
import {
  exchangeCodeForToken,
  ML_OAUTH_STATE_COOKIE,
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

    if (!expectedState || expectedState !== state) {
      throw new AppError(
        "Estado OAuth inválido ou expirado. Tente conectar novamente.",
        400,
        "ML_OAUTH_STATE_MISMATCH",
      );
    }

    await exchangeCodeForToken(code);

    const redirectUrl = new URL("/radar?ml=connected", url.origin);
    const response = NextResponse.redirect(redirectUrl);
    response.cookies.set(ML_OAUTH_STATE_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

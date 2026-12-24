import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import {
  buildMercadoLivreAuthUrl,
  ML_OAUTH_STATE_COOKIE,
} from "@/lib/mercadolivre";

export async function GET() {
  try {
    const state = randomBytes(16).toString("hex");
    const authUrl = buildMercadoLivreAuthUrl(state);

    const response = NextResponse.redirect(authUrl);
    response.cookies.set(ML_OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 10, // 10 minutes
    });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

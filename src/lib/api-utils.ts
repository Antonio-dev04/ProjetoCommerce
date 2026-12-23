import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class AppError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 400, code = "BAD_REQUEST") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function handleApiError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.status },
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Dados inválidos enviados na requisição.",
        code: "VALIDATION_ERROR",
        issues: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  console.error("[API_ERROR]", error);
  return NextResponse.json(
    { error: "Erro interno no servidor.", code: "INTERNAL_ERROR" },
    { status: 500 },
  );
}

export function newId(prefix: string) {
  return `${prefix}-${randomUUID()}`;
}

export function getCurrentMonthKey(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function formatPtBrDate(date = new Date()) {
  return date.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

export function formatPtBrDateTime(date = new Date()) {
  const datePart = date.toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });
  const timePart = date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
  return `${datePart} ${timePart}`;
}

export function maskWhatsapp(whatsapp: string) {
  if (!whatsapp || whatsapp.length < 6) return "••••-••••";
  return `${whatsapp.slice(0, 4)} •••••-${whatsapp.slice(-2)}`;
}

export function maskWebsite(url: string) {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    return `https://••••.${parsed.hostname.split(".").slice(-2).join(".")}`;
  } catch {
    return "https://••••.com.br";
  }
}

export function maskInstagram(handle: string) {
  if (!handle) return "";
  const clean = handle.replace(/^@/, "");
  if (clean.length <= 3) return "@•••";
  return `@${clean.slice(0, 2)}••••`;
}

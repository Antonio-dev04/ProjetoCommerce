"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Lock, Mail, Store, User } from "lucide-react";
import { GlideTabs, MaskReveal } from "@/components/ui";
import { useWorkspace } from "@/context/WorkspaceContext";

type AuthMode = "login" | "register";

export default function LoginPage() {
  const router = useRouter();
  const { authenticated, user, workspace, refreshWorkspace, logout } =
    useWorkspace();

  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : {
              name,
              email,
              password,
              ...(workspaceName.trim()
                ? { workspaceName: workspaceName.trim() }
                : {}),
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Não foi possível autenticar. Tente novamente.");
        return;
      }

      setSuccess(
        mode === "login"
          ? "Login realizado! Carregando seu workspace..."
          : "Conta criada com seu workspace exclusivo!",
      );
      await refreshWorkspace();
      router.push("/radar");
    } catch {
      setError("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  if (authenticated && user) {
    return (
      <div className="max-w-md mx-auto py-8">
        <MaskReveal direction="up">
          <div className="rounded-2xl bg-white border border-[#e7e5e0] p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/brand/logo-inline-monogram.svg"
                alt="P·COMMERCE"
                width={44}
                height={44}
                className="h-11 w-11 rounded-xl shrink-0"
              />
              <div>
                <h1 className="text-lg font-bold text-stone-900">
                  Você já está conectado
                </h1>
                <p className="text-xs text-stone-500">
                  Seus favoritos e simulações estão isolados na sua conta.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#f5f3ff] border border-[#ddd6fe] p-4 space-y-1 text-sm">
              <div className="font-semibold text-[#1e1136]">{user.name}</div>
              <div className="text-xs text-stone-600">{user.email}</div>
              {workspace && (
                <div className="text-xs text-[#6d28d9] font-medium pt-1">
                  Workspace: {workspace.name}
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <Link
                href="/radar"
                className="pc-pressable flex-1 min-h-[42px] inline-flex items-center justify-center rounded-xl bg-[#1e1136] text-yellow-300 text-sm font-semibold hover:bg-[#2c194f]"
              >
                Ir para o Radar
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                className="pc-pressable min-h-[42px] px-4 rounded-xl border border-[#e7e5e0] text-sm font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Sair
              </button>
            </div>
          </div>
        </MaskReveal>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto py-4 sm:py-8 space-y-4">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#6d28d9]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Voltar para o painel
      </Link>

      <MaskReveal direction="up">
        <div className="rounded-2xl bg-white border border-[#e7e5e0] p-6 sm:p-7 shadow-xs space-y-5">
          <div className="flex items-center gap-3">
            <img
              src="/brand/logo-inline-monogram.svg"
              alt="P·COMMERCE"
              width={44}
              height={44}
              className="h-11 w-11 rounded-xl shrink-0"
            />
            <div className="leading-none">
              <div className="font-display text-lg text-[#1e1136] tracking-wider">
                P·COMMERCE
              </div>
              <p className="text-xs text-stone-500 mt-1">
                Cada conta possui seu próprio workspace isolado
              </p>
            </div>
          </div>

          <GlideTabs<AuthMode>
            options={[
              { value: "login", label: "Entrar" },
              { value: "register", label: "Criar conta" },
            ]}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError(null);
              setSuccess(null);
            }}
            fullWidth
            ariaLabel="Modo de autenticação"
          />

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-stone-700">
                    Seu nome
                  </span>
                  <div className="relative">
                    <User className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex.: Antonio"
                      className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-[#e7e5e0] bg-[#f8f7f4] text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/30 focus:border-[#6d28d9]"
                    />
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-stone-700">
                    Nome da loja / workspace{" "}
                    <span className="font-normal text-stone-400">
                      (opcional)
                    </span>
                  </span>
                  <div className="relative">
                    <Store className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={workspaceName}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                      placeholder="Ex.: Loja do Antonio"
                      className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-[#e7e5e0] bg-[#f8f7f4] text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/30 focus:border-[#6d28d9]"
                    />
                  </div>
                </label>
              </>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-stone-700">
                {mode === "login" ? "E-mail ou usuário" : "E-mail"}
              </span>
              <div className="relative">
                <Mail className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={mode === "login" ? "text" : "email"}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    mode === "login"
                      ? "seu@email.com ou usuário"
                      : "voce@exemplo.com"
                  }
                  autoComplete="username"
                  className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-[#e7e5e0] bg-[#f8f7f4] text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/30 focus:border-[#6d28d9]"
                />
              </div>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-stone-700">
                Senha
              </span>
              <div className="relative">
                <Lock className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={mode === "register" ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === "register" ? "Mínimo 6 caracteres" : "Sua senha"
                  }
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-[#e7e5e0] bg-[#f8f7f4] text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/30 focus:border-[#6d28d9]"
                />
              </div>
            </label>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            {success && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700 font-medium flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="pc-pressable w-full min-h-[44px] rounded-xl bg-[#6d28d9] hover:bg-[#5b21b6] text-white text-sm font-semibold shadow-xs cursor-pointer disabled:opacity-60"
            >
              {loading
                ? "Processando..."
                : mode === "login"
                  ? "Entrar na minha conta"
                  : "Criar conta gratuita"}
            </button>
          </form>

          <p className="text-[11px] text-stone-500 leading-relaxed text-center pt-1 border-t border-[#e7e5e0]">
            Sem login, seus favoritos ficam salvos apenas no seu navegador
            (modo local) e nunca interferem na conta de outras pessoas.
          </p>
        </div>
      </MaskReveal>
    </div>
  );
}

"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useSignIn, useSignUp } from "@clerk/nextjs";
import { Mail, Smartphone } from "lucide-react";
import { AuthShell, ScreenTitle } from "./AuthShell";
import { Alert, Button, GoogleGlyph, PasswordInput, PasswordStrength, TextField } from "./ui";
import { clerkErrorCode, clerkErrorMessage } from "@/components/auth/clerkErrors";
import { formatPhone, onlyDigits } from "@/lib/documents";
import type { AuthSettings } from "@/lib/clerkSettings";

type Mode = "login" | "signup";
type Screen =
  | "start"
  | "email"
  | "login-code"
  | "phone"
  | "phone-code"
  | "forgot"
  | "forgot-code"
  | "signup-email"
  | "signup-password"
  | "signup-code";

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/**
 * Acesso ao TrueLead® em etapas, no estilo dos melhores CRMs: primeiro só o
 * método (Google, e-mail ou celular), depois a verificação. Os dados da
 * empresa ficam pro onboarding, já com a conta criada.
 */
export function AuthFlow({ initialMode, settings }: { initialMode: Mode; settings: AuthSettings }) {
  const router = useRouter();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const ready = !!signIn && !!signUp;

  const [mode, setMode] = useState<Mode>(initialMode);
  const [screen, setScreen] = useState<Screen>("start");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const go = (s: Screen) => {
    setError(null);
    setInfo(null);
    setScreen(s);
  };
  const switchMode = (m: Mode) => {
    setMode(m);
    setPassword("");
    go("start");
    window.history.replaceState(null, "", m === "signup" ? "/portal/login?modo=criar" : "/portal/login");
  };
  const toPortal = () => {
    router.push("/portal");
    router.refresh();
  };

  /**
   * Erro do Clerk → mensagem. "session_exists" (já existe uma sessão aberta
   * neste navegador) não é erro pra pessoa: só leva ela pro portal.
   */
  const fail = (err: unknown): string | undefined => {
    if (clerkErrorCode(err) === "session_exists") {
      toPortal();
      return undefined;
    }
    return clerkErrorMessage(err);
  };

  /** Executa uma etapa mostrando carregando/erro de forma uniforme. */
  async function run(key: string, fn: () => Promise<string | void>) {
    if (!ready || busy) return;
    setBusy(key);
    setError(null);
    setInfo(null);
    try {
      const msg = await fn();
      if (msg) setError(msg);
    } catch (err) {
      setError(fail(err) || null);
    } finally {
      setBusy(null);
    }
  }

  /* ---------------------------------------------------------------- Google */
  const google = () =>
    run("google", async () => {
      const params = {
        strategy: "oauth_google" as const,
        redirectUrl: "/portal",
        redirectCallbackUrl: "/portal/sso-callback",
      };
      const { error } = mode === "signup" ? await signUp!.sso(params) : await signIn!.sso(params);
      if (error) return fail(error);
    });

  /* --------------------------------------------------------- entrar e-mail */
  const finishSignIn = async () => {
    const { error } = await signIn!.finalize();
    if (error) return fail(error);
    toPortal();
  };

  const emailLogin = (e: FormEvent) => {
    e.preventDefault();
    run("email", async () => {
      const { error } = await signIn!.password({ emailAddress: email.trim(), password });
      if (error) {
        return fail(error);
      }
      if (signIn!.status === "complete") return finishSignIn();
      if (signIn!.status === "needs_client_trust" || signIn!.status === "needs_second_factor") {
        if (!signIn!.supportedSecondFactors.some((f) => f.strategy === "email_code")) {
          return "Esse login pede uma verificação extra que ainda não está disponível aqui.";
        }
        const { error: sendErr } = await signIn!.mfa.sendEmailCode();
        if (sendErr) return fail(sendErr);
        go("login-code");
        return;
      }
      return `Não foi possível entrar (status: ${signIn!.status}).`;
    });
  };

  const loginCode = (code: string) =>
    run("code", async () => {
      const { error } = await signIn!.mfa.verifyEmailCode({ code });
      if (error) return fail(error);
      if (signIn!.status === "complete") return finishSignIn();
      return `Não foi possível entrar (status: ${signIn!.status}).`;
    });

  /* -------------------------------------------------------- entrar celular */
  const phoneE164 = () => `+55${onlyDigits(phone)}`;
  const sendPhoneCode = (e?: FormEvent) => {
    e?.preventDefault();
    run("phone", async () => {
      if (onlyDigits(phone).length < 10) return "Informe o celular com DDD.";
      const { error } = await signIn!.phoneCode.sendCode({ phoneNumber: phoneE164() });
      if (error) {
        if (clerkErrorCode(error) === "form_identifier_not_found") {
          return "Não achamos uma conta com esse celular. Entre com e-mail ou Google — depois você pode adicionar o celular no seu perfil.";
        }
        return fail(error);
      }
      if (screen === "phone") go("phone-code");
      else setInfo("Código reenviado.");
    });
  };
  const phoneCode = (code: string) =>
    run("code", async () => {
      const { error } = await signIn!.phoneCode.verifyCode({ code });
      if (error) return fail(error);
      if (signIn!.status === "complete") return finishSignIn();
      return `Não foi possível entrar (status: ${signIn!.status}).`;
    });

  /* ------------------------------------------------------ esqueci a senha */
  const sendReset = (e?: FormEvent) => {
    e?.preventDefault();
    run("forgot", async () => {
      if (!isEmail(email)) return "Informe um e-mail válido.";
      const { error } = await signIn!.create({ identifier: email.trim() });
      if (error) return fail(error);
      const { error: sendErr } = await signIn!.resetPasswordEmailCode.sendCode();
      if (sendErr) return fail(sendErr);
      if (screen === "forgot") go("forgot-code");
      else setInfo("Código reenviado.");
    });
  };
  const resetPassword = (code: string) =>
    run("code", async () => {
      if (password.length < settings.passwordMinLength) {
        return `A nova senha precisa ter pelo menos ${settings.passwordMinLength} caracteres.`;
      }
      const { error } = await signIn!.resetPasswordEmailCode.verifyCode({ code });
      if (error) return fail(error);
      const { error: pwErr } = await signIn!.resetPasswordEmailCode.submitPassword({
        password,
        signOutOfOtherSessions: true,
      });
      if (pwErr) return fail(pwErr);
      if (signIn!.status === "complete") return finishSignIn();
      return `Não foi possível concluir (status: ${signIn!.status}).`;
    });

  /* ------------------------------------------------------------ criar conta */
  const signupEmail = (e: FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) return setError("Informe um e-mail válido.");
    go("signup-password");
  };
  const signupPassword = (e: FormEvent) => {
    e.preventDefault();
    run("signup", async () => {
      if (password.length < settings.passwordMinLength) {
        return `A senha precisa ter pelo menos ${settings.passwordMinLength} caracteres.`;
      }
      const { error } = await signUp!.password({
        emailAddress: email.trim(),
        password,
        unsafeMetadata: { source: "portal-signup" },
      });
      if (error) return fail(error);
      if (signUp!.missingFields.includes("protect_check")) {
        return "Não foi possível concluir a verificação anti-robô. Recarregue a página e tente de novo.";
      }
      const { error: sendErr } = await signUp!.verifications.sendEmailCode();
      if (sendErr) return fail(sendErr);
      go("signup-code");
    });
  };
  const signupCode = (code: string) =>
    run("code", async () => {
      const { error } = await signUp!.verifications.verifyEmailCode({ code });
      if (error) return fail(error);
      if (signUp!.status !== "complete") {
        return `A conta ainda pede: ${signUp!.missingFields.join(", ") || signUp!.status}.`;
      }
      const { error: finErr } = await signUp!.finalize();
      if (finErr) return fail(finErr);
      toPortal();
    });
  const resendSignup = () =>
    run("resend", async () => {
      const { error } = await signUp!.verifications.sendEmailCode();
      if (error) return fail(error);
      setInfo("Código reenviado.");
    });

  /* ----------------------------------------------------------------- telas */
  // o "Voltar" fica no canto da moldura; aqui só dizemos pra onde ele leva
  const BACK: Partial<Record<Screen, Screen>> = {
    email: "start",
    phone: "start",
    forgot: "email",
    "signup-email": "start",
    "signup-password": "signup-email",
    "login-code": "email",
    "phone-code": "phone",
    "signup-code": "signup-password",
    "forgot-code": "forgot",
  };
  const back = (_to: Screen) => null;
  const messages = (
    <>
      {error && <Alert>{error}</Alert>}
      {info && <Alert tone="info">{info}</Alert>}
    </>
  );

  let body: ReactNode = null;

  if (screen === "start") {
    const login = mode === "login";
    body = (
      <>
        <ScreenTitle
          title={login ? "Bem-vindo de volta" : "Crie sua conta"}
          subtitle={
            <>
              {login ? "Primeira vez aqui?" : "Já tem conta?"}{" "}
              <button type="button" onClick={() => switchMode(login ? "signup" : "login")} className="font-medium text-white hover:underline">
                {login ? "Criar conta" : "Entrar"}
              </button>
            </>
          }
        />
        <div className="space-y-3">
          {settings.google && (
            <Button variant="primary" onClick={google} busy={busy === "google"} disabled={!ready} icon={<GoogleGlyph />}>
              Continuar com Google
            </Button>
          )}
          <Button variant="secondary" onClick={() => go(login ? "email" : "signup-email")} disabled={!ready} icon={<Mail className="size-[18px]" />}>
            Continuar com e-mail
          </Button>
          {login && settings.phone && (
            <Button variant="secondary" onClick={() => go("phone")} disabled={!ready} icon={<Smartphone className="size-[18px]" />}>
              Continuar com celular
            </Button>
          )}
        </div>
        {(error || info) && <div className="mt-4 space-y-3">{messages}</div>}
        {!login && (
          <p className="mt-5 text-center text-[13px] leading-relaxed text-white/45">
            Seu acesso é liberado depois da aprovação da nossa equipe.
          </p>
        )}
        <p className="mx-auto mt-8 max-w-[300px] text-center text-[12px] leading-relaxed text-white/35">
          Ao continuar, você concorda com os{" "}
          <a href="/termos" className="underline underline-offset-2 hover:text-white/70">
            Termos de Uso
          </a>{" "}
          e a{" "}
          <a href="/privacidade" className="underline underline-offset-2 hover:text-white/70">
            Política de Privacidade
          </a>
          .
        </p>
      </>
    );
  }

  if (screen === "email") {
    body = (
      <form onSubmit={emailLogin} className="space-y-3">
        {back("start")}
        <ScreenTitle title="Entrar com e-mail" />
        <TextField
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          autoFocus
          placeholder="voce@empresa.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          label=""
          placeholder="Senha"
        />
        {messages}
        <Button type="submit" busy={busy === "email"}>
          Entrar
        </Button>
        <p className="text-center">
          <button type="button" onClick={() => go("forgot")} className="text-[14px] text-white/55 hover:text-white">
            Esqueceu a senha?
          </button>
        </p>
      </form>
    );
  }

  if (screen === "phone") {
    body = (
      <form onSubmit={sendPhoneCode} className="space-y-3">
        {back("start")}
        <ScreenTitle title="Entrar com celular" subtitle="Enviaremos um código por SMS." />
        <TextField
          id="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          prefix="+55"
          required
          autoFocus
          placeholder="(47) 99999-0000"
          value={phone}
          onChange={(e) => setPhone(formatPhone(e.target.value))}
        />
        {messages}
        <Button type="submit" busy={busy === "phone"}>
          Enviar código
        </Button>
      </form>
    );
  }

  if (screen === "forgot") {
    body = (
      <form onSubmit={sendReset} className="space-y-3">
        {back("email")}
        <ScreenTitle title="Redefinir senha" subtitle="Enviaremos um código para o seu e-mail." />
        <TextField
          id="forgot-email"
          type="email"
          autoComplete="email"
          required
          autoFocus
          placeholder="voce@empresa.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {messages}
        <Button type="submit" busy={busy === "forgot"}>
          Enviar código
        </Button>
      </form>
    );
  }

  if (screen === "signup-email") {
    body = (
      <form onSubmit={signupEmail} className="space-y-3">
        {back("start")}
        <ScreenTitle title="Qual é o seu e-mail?" subtitle="Use o e-mail da empresa, se tiver." />
        <TextField
          id="signup-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          autoFocus
          placeholder="voce@empresa.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {messages}
        <Button type="submit">Continuar</Button>
      </form>
    );
  }

  if (screen === "signup-password") {
    body = (
      <form onSubmit={signupPassword} className="space-y-3">
        {back("signup-email")}
        <ScreenTitle title="Crie uma senha" subtitle={<>Para entrar como <span className="text-white">{email}</span>.</>} />
        <div>
          <PasswordInput
            id="signup-password"
            name="password"
            label=""
            placeholder="Crie uma senha"
            autoComplete="new-password"
            autoFocus
            value={password}
            onChange={setPassword}
          />
          <PasswordStrength value={password} minLength={settings.passwordMinLength} />
        </div>
        {messages}
        <Button type="submit" busy={busy === "signup"}>
          Criar conta
        </Button>
      </form>
    );
  }

  if (screen === "login-code" || screen === "phone-code" || screen === "signup-code" || screen === "forgot-code") {
    const cfg = {
      "login-code": { title: "Confirme que é você", sub: "Esse aparelho é novo. Enviamos um código para o seu e-mail.", submit: loginCode, resend: () => run("resend", async () => { const { error } = await signIn!.mfa.sendEmailCode(); if (error) return fail(error); setInfo("Código reenviado."); }), backTo: "email" as Screen },
      "phone-code": { title: "Digite o código", sub: `Enviamos um SMS para +55 ${phone}.`, submit: phoneCode, resend: () => sendPhoneCode(), backTo: "phone" as Screen },
      "signup-code": { title: "Confirme seu e-mail", sub: `Enviamos um código para ${email}.`, submit: signupCode, resend: resendSignup, backTo: "signup-password" as Screen },
      "forgot-code": { title: "Nova senha", sub: `Digite o código enviado para ${email} e escolha a nova senha.`, submit: resetPassword, resend: () => sendReset(), backTo: "forgot" as Screen },
    }[screen];
    body = (
      <CodeScreen
        key={screen}
        title={cfg.title}
        subtitle={cfg.sub}
        busy={busy === "code"}
        onSubmit={cfg.submit}
        onResend={cfg.resend}
        back={back(cfg.backTo)}
        messages={messages}
        extra={
          screen === "forgot-code" ? (
            <div>
              <PasswordInput id="new-password" name="new-password" label="" placeholder="Nova senha" autoComplete="new-password" value={password} onChange={setPassword} />
              <PasswordStrength value={password} minLength={settings.passwordMinLength} />
            </div>
          ) : null
        }
        autoSubmit={screen !== "forgot-code"}
        submitLabel={screen === "forgot-code" ? "Salvar e entrar" : "Confirmar"}
      />
    );
  }

  return (
    <AuthShell onBack={BACK[screen] ? () => go(BACK[screen]!) : undefined}>
      <div key={screen} className="animate-[fade-up_.35s_ease-out_both]">
        {body}
      </div>
    </AuthShell>
  );
}

/** Código de 6 dígitos num campo só; confirma sozinho ao completar. */
function CodeScreen({
  title,
  subtitle,
  busy,
  onSubmit,
  onResend,
  back,
  messages,
  extra,
  autoSubmit,
  submitLabel,
}: {
  title: string;
  subtitle: string;
  busy: boolean;
  onSubmit: (code: string) => void;
  onResend: () => void;
  back: ReactNode;
  messages: ReactNode;
  extra?: ReactNode;
  autoSubmit: boolean;
  submitLabel: string;
}) {
  const [code, setCode] = useState("");
  const submitted = useRef("");
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (code.length === 6) onSubmit(code);
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      {back}
      <ScreenTitle title={title} subtitle={subtitle} />
      <input
        aria-label="Código de verificação"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        maxLength={6}
        value={code}
        onChange={(e) => {
          const v = onlyDigits(e.target.value).slice(0, 6);
          setCode(v);
          if (autoSubmit && v.length === 6 && submitted.current !== v) {
            submitted.current = v;
            onSubmit(v);
          }
        }}
        placeholder="••••••"
        className="h-16 w-full rounded-[16px] bg-white/[0.06] text-center font-mono text-[30px] tracking-[0.6em] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] outline-none placeholder:text-white/20 focus:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.28),0_0_0_4px_rgba(255,255,255,0.06)]"
      />
      {extra}
      {messages}
      <Button type="submit" busy={busy} disabled={code.length < 6}>
        {submitLabel}
      </Button>
      <p className="text-center text-[14px] text-white/45">
        Não recebeu?{" "}
        <button type="button" onClick={onResend} className="font-medium text-white/80 hover:text-white">
          Reenviar código
        </button>
      </p>
    </form>
  );
}

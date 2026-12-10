import { isClerkAPIResponseError } from "@clerk/nextjs/errors";

/** Traduz os erros mais comuns do Clerk pra mensagens em português. */
const MESSAGES: Record<string, string> = {
  form_identifier_not_found: "E-mail ou senha incorretos.",
  form_password_incorrect: "E-mail ou senha incorretos.",
  form_identifier_exists: "Já existe uma conta com esse e-mail. Entre com sua senha.",
  form_password_pwned:
    "Essa senha apareceu em vazamentos de dados conhecidos. Escolha outra, por segurança.",
  form_password_not_strong_enough: "Senha fraca. Misture letras, números e símbolos.",
  form_code_incorrect: "Código incorreto. Confira o e-mail e tente de novo.",
  verification_expired: "O código expirou. Peça um novo.",
  verification_failed: "Muitas tentativas. Peça um novo código.",
  form_param_format_invalid: "Confira o formato do e-mail.",
  too_many_requests: "Muitas tentativas seguidas. Aguarde um pouco e tente de novo.",
  session_exists: "Você já está conectado. Abrindo o portal…",
  user_locked: "Conta bloqueada temporariamente por excesso de tentativas.",
  protect_check_execution_failed:
    "A verificação anti-robô não pôde ser concluída. Recarregue a página e tente de novo (se usar bloqueador de anúncios, desative nesta página).",
  protect_check_script_load_failed: "Não foi possível carregar a verificação anti-robô. Recarregue a página.",
};

export function clerkErrorCode(err: unknown): string | undefined {
  if (isClerkAPIResponseError(err)) return err.errors?.[0]?.code;
  const e = err as any;
  return e?.errors?.[0]?.code || e?.code;
}

/** O mínimo de caracteres vem das configurações do Clerk; lê o número da mensagem dele. */
function passwordLengthMessage(longMessage?: string) {
  const min = longMessage?.match(/(\d+)/)?.[1];
  return min
    ? `A senha precisa ter pelo menos ${min} caracteres.`
    : "A senha é curta demais. Use uma senha mais longa.";
}

export function clerkErrorMessage(err: unknown) {
  const code = clerkErrorCode(err);
  if (code === "form_password_length_too_short") {
    const e = err as any;
    return passwordLengthMessage(e?.errors?.[0]?.longMessage || e?.errors?.[0]?.message || e?.longMessage || e?.message);
  }
  if (isClerkAPIResponseError(err)) {
    const first = err.errors?.[0];
    if (first?.code && MESSAGES[first.code]) return MESSAGES[first.code];
    return first?.longMessage || first?.message || "Não foi possível concluir. Tente de novo.";
  }
  if (code && MESSAGES[code]) return MESSAGES[code];
  const e = err as any;
  return e?.errors?.[0]?.longMessage || e?.longMessage || e?.message || "Não foi possível concluir. Tente de novo.";
}

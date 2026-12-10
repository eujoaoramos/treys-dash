/**
 * Lê as regras de login configuradas no Clerk (senha mínima, Google, celular)
 * pelo endpoint público da instância, pra a tela de acesso se adaptar sozinha
 * quando você mudar algo no painel do Clerk. Fica em cache por 1h.
 */
export type AuthSettings = {
  passwordMinLength: number;
  google: boolean;
  phone: boolean;
};

const FALLBACK: AuthSettings = { passwordMinLength: 8, google: true, phone: false };

function frontendApiHost() {
  const pk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || "";
  const encoded = pk.replace(/^pk_(test|live)_/, "");
  try {
    return Buffer.from(encoded, "base64").toString("utf8").replace(/\$$/, "");
  } catch {
    return null;
  }
}

export async function getAuthSettings(): Promise<AuthSettings> {
  const host = frontendApiHost();
  if (!host) return FALLBACK;
  try {
    const res = await fetch(`https://${host}/v1/environment`, { next: { revalidate: 3600 } });
    if (!res.ok) return FALLBACK;
    const env = await res.json();
    const u = env.user_settings || {};
    return {
      passwordMinLength: Number(u.password_settings?.min_length) || FALLBACK.passwordMinLength,
      google: !!u.social?.oauth_google?.enabled,
      phone: !!(u.attributes?.phone_number?.enabled && u.attributes?.phone_number?.used_for_first_factor),
    };
  } catch {
    return FALLBACK;
  }
}

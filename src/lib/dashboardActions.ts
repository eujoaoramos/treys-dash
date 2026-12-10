"use server";

import { revalidatePath } from "next/cache";
import { syncAllMetaAccounts } from "@/lib/syncMeta";
import { assertClientAccess, type ClientCtx } from "@/lib/clientGuard";

/**
 * Sincroniza os dados da Meta de UM cliente sob demanda (botão "Atualizar
 * dados" do painel). Confere o acesso antes — ação de servidor é pública.
 */
export async function syncClientNow(ctx: ClientCtx) {
  await assertClientAccess(ctx);
  const result = await syncAllMetaAccounts(ctx.clientId);
  revalidatePath("/", "layout");
  return result;
}

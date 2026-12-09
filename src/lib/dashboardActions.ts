"use server";

import { syncAllMetaAccounts } from "@/lib/syncMeta";
import { revalidatePath } from "next/cache";

/**
 * Sincroniza os dados da Meta de UM cliente sob demanda — usado pelo botão
 * "Atualizar dados" no próprio dashboard do cliente. Mesma lógica usada pelo
 * cron diário e pelo "Sincronizar agora" do admin, só que escopada a esse
 * client_id e disparável por quem está vendo o próprio dashboard.
 */
export async function syncClientNow(clientId: string, basePath: string) {
  const result = await syncAllMetaAccounts(clientId);
  revalidatePath(basePath);
  return result;
}

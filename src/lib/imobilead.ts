/**
 * Cliente para a API do Imobilead.
 *
 * IMPORTANTE: cada cliente da agência tem seu próprio login no Imobilead
 * (não existe uma chave única que acesse todas as contas). Por isso a
 * credencial vem por parâmetro (`credentials`), lida da coluna jsonb
 * `imobilead_links.credentials` no banco — nunca de uma env var global.
 *
 * ATENÇÃO: os nomes de campos/endpoints abaixo são placeholders.
 * Assim que você me passar a documentação (ou um exemplo de resposta),
 * eu ajusto `mapToLead`, `buildAuthHeaders` e o path do fetch pra bater
 * com o formato real.
 *
 * O que essa função PRECISA devolver, no mínimo, pra alimentar o funil
 * do dashboard (agendaram / compareceram / vendas):
 *   - um id único do lead
 *   - o nome (opcional, só pra exibição no admin)
 *   - um status que mapeie para: novo | agendado | compareceu | venda | perdido
 *   - o valor da venda, se status = venda
 *   - a data de criação/atualização
 */

const BASE_URL = process.env.IMOBILEAD_API_BASE_URL; // a URL base costuma ser a mesma pra todos os clientes, só a credencial muda

export type ImobileadCredentials = {
  api_key?: string;
  username?: string;
  password?: string;
  // adicionar outros campos aqui conforme o esquema real (ex: client_secret, token)
};

export type ImobileadLead = {
  id: string;
  name?: string;
  status: "novo" | "agendado" | "compareceu" | "venda" | "perdido";
  value?: number;
  createdAt: string;
  updatedAt: string;
};

/**
 * Mapa de status do Imobilead -> status interno do nosso sistema.
 * AJUSTAR assim que soubermos os nomes reais que eles usam
 * (ex: pode ser "scheduled", "visited", "won", "lost" em inglês,
 * ou algo em português específico da ferramenta).
 */
const STATUS_MAP: Record<string, ImobileadLead["status"]> = {
  new: "novo",
  scheduled: "agendado",
  visited: "compareceu",
  won: "venda",
  lost: "perdido",
};

function mapToLead(raw: any): ImobileadLead {
  return {
    id: String(raw.id),
    name: raw.name ?? raw.nome ?? undefined,
    status: STATUS_MAP[raw.status] ?? "novo",
    value: raw.value ?? raw.valor ?? undefined,
    createdAt: raw.created_at ?? raw.createdAt,
    updatedAt: raw.updated_at ?? raw.updatedAt ?? raw.created_at,
  };
}

/** Monta os headers de autenticação a partir da credencial salva pra esse cliente. */
function buildAuthHeaders(credentials: ImobileadCredentials): Record<string, string> {
  if (credentials.api_key) {
    return { Authorization: `Bearer ${credentials.api_key}` }; // ajustar esquema real (pode ser header custom tipo X-API-Key)
  }
  if (credentials.username && credentials.password) {
    const basic = Buffer.from(`${credentials.username}:${credentials.password}`).toString("base64");
    return { Authorization: `Basic ${basic}` };
  }
  throw new Error("Credenciais do Imobilead incompletas pra esse cliente.");
}

/**
 * Busca leads de uma conta/empreendimento do Imobilead atualizados desde `since`,
 * autenticando com a credencial específica DESSE cliente.
 * PLACEHOLDER: troque o path e os params pelo endpoint real deles.
 */
export async function fetchImobileadLeads(
  imobileadAccountId: string,
  since: string,
  credentials: ImobileadCredentials
): Promise<ImobileadLead[]> {
  if (!BASE_URL) {
    throw new Error("IMOBILEAD_API_BASE_URL não configurado.");
  }

  const url = new URL(`${BASE_URL}/leads`); // ajustar path real
  url.searchParams.set("account_id", imobileadAccountId); // ajustar nome do param real
  url.searchParams.set("updated_since", since);

  const res = await fetch(url.toString(), {
    headers: buildAuthHeaders(credentials),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Imobilead API: erro ${res.status}`);
  }

  const json = await res.json();
  const rawLeads: any[] = json.data ?? json.leads ?? json; // ajustar conforme formato real da resposta
  return rawLeads.map(mapToLead);
}

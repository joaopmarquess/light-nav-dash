// Carteira › Entradas › IA: chat sobre as entradas carregadas na tela. A ferramenta consultar_entradas
// não roda aqui: o navegador a executa sobre os títulos já carregados (src/lib/entradasIa.ts).
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { convertToModelMessages, jsonSchema, tool, type UIMessage } from "npm:ai@7.0.180";
import { authorizeAxis } from "../_shared/axisAuthorization.ts";
import { createResponsesCall } from "../_shared/responses.ts";

const GATEWAY = "https://ai.gateway.lovable.dev/v1";
const MODELO = "openai/gpt-6.1-sol";
const cors = { ...corsHeaders, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-lovable-aig-run-id", "Access-Control-Expose-Headers": "X-Lovable-AIG-Run-ID" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const nul = (type: string, description: string) => ({ type: [type, "null"], description });
const DIMENSOES = ["vendedor", "grupo", "planoCodigo", "produto", "empresa", "cidade", "uf", "mes"];

const consultarEntradas = tool({
  description: "Consulta as entradas (novos beneficiários) carregadas na tela Carteira › Entradas, com a mesma chave (Venda/Outros) e filtro da tela. Conta matrículas distintas como o grid; retorna totais, grupos (até 2 níveis) e, se pedido, uma lista. Use sempre que a pergunta envolver números.",
  inputSchema: jsonSchema({
    type: "object", additionalProperties: false,
    required: ["filtros", "agruparPor", "limiteGrupos", "listarEntradas"],
    properties: {
      filtros: {
        type: ["object", "null"], additionalProperties: false,
        required: ["dataDe", "dataAte", "vendedor", "grupo", "planoCodigo", "produto", "empresa", "cidade", "uf", "nome"],
        properties: {
          dataDe: nul("string", "Data inicial de vigência AAAA-MM-DD (dentro do período da tela)."),
          dataAte: nul("string", "Data final de vigência AAAA-MM-DD."),
          vendedor: nul("string", "Parte do nome do vendedor."),
          grupo: nul("string", "Parte do nome do grupo de vendedor."),
          planoCodigo: nul("string", "Plano de 4 dígitos = início da matrícula (ex.: '1800')."),
          produto: nul("string", "Parte da descrição do plano."),
          empresa: nul("string", "Parte do nome da empresa estipulante."),
          cidade: nul("string", "Parte do nome da cidade do plano."),
          uf: nul("string", "UF exata (ex.: SP)."),
          nome: nul("string", "Parte do nome do beneficiário."),
        },
      },
      agruparPor: { type: ["array", "null"], items: { type: "string", enum: DIMENSOES }, description: "Até 2 dimensões. mes = mês da vigência; planoCodigo = plano de 4 dígitos; produto = descrição do plano." },
      limiteGrupos: nul("integer", "Máximo de grupos por nível (padrão 30, máximo 100)."),
      listarEntradas: nul("integer", "Quantas entradas listar (0–50)."),
    },
  }),
});

const instrucoes = (contexto: string) => `Você é o assistente da tela Carteira › Entradas do AXIS, do Bensaúde (use sempre "o Bensaúde"). Responda em português do Brasil, de forma curta e direta.
- Para qualquer número, chame consultar_entradas; nunca invente valores. Pode chamar mais de uma vez.
- Quantidade = matrículas distintas (como o grid). Só existem os dados carregados na tela (planos de saúde, período e chave aplicados); se a pergunta pedir algo fora disso, diga para ajustar a tela e buscar de novo.
- O vendedor 274 aparece como TRANSFERENCIA DE CONTRATO.
- Use tabelas markdown quando houver vários grupos; números no formato 1.234.
- Não mostre CPF.
Contexto da tela:
${contexto}`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método inválido" }, 405);
  if (!await authorizeAxis(req, "Carteira · Entradas")) return json({ error: "Acesso não autorizado às Entradas." }, 403);
  const apiKey = Deno.env.get("LOVABLE_API_KEY");
  if (!apiKey) return json({ error: "IA não configurada." }, 500);
  let body: { messages?: unknown; contexto?: unknown };
  try { body = await req.json(); } catch { return json({ error: "Pedido inválido." }, 400); }
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 200) return json({ error: "Conversa inválida." }, 400);
  const contexto = typeof body.contexto === "string" ? body.contexto.slice(0, 8000) : "";
  try {
    const messages = body.messages as UIMessage[];
    const modelMessages = await convertToModelMessages(messages);
    const call = createResponsesCall(req, { baseURL: GATEWAY, apiKey, model: MODELO }, modelMessages, instrucoes(contexto), { tools: { consultar_entradas: consultarEntradas } });
    return await call.response(cors, messages, (e) => {
      const err = e as { statusCode?: number; message?: string };
      console.error("carteira-entradas-ia stream", err?.statusCode, err?.message);
      if (err?.statusCode === 402) return "Os créditos de IA acabaram. Um administrador pode comprar mais em Configurações › Planos e créditos.";
      if (err?.statusCode === 429) return "Muitas perguntas seguidas. Aguarde um pouco e pergunte de novo.";
      if (err?.statusCode === 403) return err.message || "O acesso à IA foi negado.";
      return "A IA não conseguiu responder agora. Tente de novo.";
    });
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") return new Response(null, { status: 499, headers: cors });
    console.error("carteira-entradas-ia", e);
    return json({ error: "Não foi possível falar com a IA agora." }, 500);
  }
});

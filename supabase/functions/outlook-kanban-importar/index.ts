import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { cartaoDoEmail, chaveConfere, entradaEmail } from "./cartao.ts";

// Outlook Control | Kanban: recebe um e-mail do Microsoft Power Automate (com prazo e responsável opcionais) e cria um cartão em "A Fazer"
// no quadro do administrador principal. Autenticação pela chave do cabeçalho x-api-key; nunca altera cartões existentes.
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const TABELA = "outlook_kanban_cartoes";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, erro: "Use o método POST." }, 405);
  if (!await chaveConfere(req.headers.get("x-api-key"), Deno.env.get("OUTLOOK_KANBAN_CHAVE"))) return json({ ok: false, erro: "Chave de acesso ausente ou inválida." }, 401);

  const parsed = entradaEmail.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, erro: "Requisição inválida.", campos: parsed.error.flatten().fieldErrors, outros: parsed.error.flatten().formErrors }, 400);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const donos = await admin.from("user_roles").select("user_id").eq("role", "admin").limit(2);
  if (donos.error || donos.data.length !== 1) {
    console.error("Quadro de destino indefinido", donos.error ?? donos.data.length);
    return json({ ok: false, erro: "Quadro de destino não identificado." }, 500);
  }
  const dono = donos.data[0].user_id as string;

  const existente = () => admin.from(TABELA).select("id,importado_em").eq("criado_por", dono).eq("email_id", parsed.data.id_email).maybeSingle();
  const novo = await admin.from(TABELA).insert(cartaoDoEmail(parsed.data, dono)).select("id,importado_em").single();
  if (!novo.error) return json({ ok: true, situacao: "criado", id: novo.data.id, importado_em: novo.data.importado_em }, 201);
  if (novo.error.code === "23505") {
    const ja = await existente();
    if (ja.data) return json({ ok: true, situacao: "duplicado", id: ja.data.id, importado_em: ja.data.importado_em }, 200);
  }
  console.error("Falha ao criar o cartão", novo.error);
  return json({ ok: false, erro: "Não foi possível criar o cartão." }, 500);
});

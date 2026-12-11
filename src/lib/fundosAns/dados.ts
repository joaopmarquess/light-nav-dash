/** Persistência dos extratos (PDF original no armazenamento privado + leitura em tabela) e das versões do relatório. */
import { supabase } from "@/integrations/supabase/client";
import { lerExtrato, type ExtratoLido } from "./extrato";
import { linhasDoConteudo } from "./linhas";

export const BUCKET_FUNDOS = "fundos-ans";
export interface ExtratoSalvo { id: string; nome: string; caminho: string; sha256: string; importado_em: string; lido: ExtratoLido }

async function sha256(buf: ArrayBuffer) {
  const h = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function lerPdf(nome: string, buf: ArrayBuffer): Promise<ExtratoLido> {
  const pdfjs = await import("pdfjs-dist");
  const worker: { default: string } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
  const linhas = [];
  for (let i = 1; i <= doc.numPages; i++) linhas.push(...linhasDoConteudo(i, (await (await doc.getPage(i)).getTextContent()).items as never));
  return lerExtrato(nome, linhas);
}
export async function listarExtratos(): Promise<ExtratoSalvo[]> {
  const { data, error } = await supabase.from("fundos_ans_extratos").select("id,nome,caminho,sha256,importado_em,lido").order("inicio");
  if (error) throw error;
  return (data ?? []) as unknown as ExtratoSalvo[];
}
export type ResultadoImportacao = { nome: string; status: "importado" | "repetido" | "erro"; mensagem?: string; lido?: ExtratoLido };
export async function importarPdf(arquivo: File, existentes: ExtratoSalvo[]): Promise<ResultadoImportacao> {
  try {
    const buf = await arquivo.arrayBuffer(); const hash = await sha256(buf);
    if (existentes.some((e) => e.sha256 === hash)) return { nome: arquivo.name, status: "repetido", mensagem: "Arquivo idêntico já importado." };
    const lido = await lerPdf(arquivo.name, buf);
    if (!lido.secoes.length) return { nome: arquivo.name, status: "erro", mensagem: lido.avisos.join(" "), lido };
    const caminho = `${hash}.pdf`;
    const up = await supabase.storage.from(BUCKET_FUNDOS).upload(caminho, arquivo, { contentType: "application/pdf", upsert: false });
    if (up.error && !/exists|duplicate/i.test(up.error.message)) throw up.error;
    const { error } = await supabase.from("fundos_ans_extratos").insert({ nome: arquivo.name, caminho, sha256: hash, banco: lido.banco, inicio: lido.inicio, fim: lido.fim, lido: lido as never });
    if (error) throw error;
    await supabase.from("fundos_ans_auditoria").insert({ evento: "importacao", detalhe: { arquivo: arquivo.name, sha256: hash, avisos: lido.avisos } as never });
    return { nome: arquivo.name, status: "importado", lido };
  } catch (e) { return { nome: arquivo.name, status: "erro", mensagem: e instanceof Error ? e.message : String(e) }; }
}
export async function excluirExtrato(e: ExtratoSalvo) {
  const { error } = await supabase.from("fundos_ans_extratos").delete().eq("id", e.id);
  if (error) throw error;
  await supabase.from("fundos_ans_auditoria").insert({ evento: "exclusao_extrato", detalhe: { arquivo: e.nome, sha256: e.sha256, observacao: "PDF original preservado no armazenamento" } as never });
}
export async function abrirPdf(caminho: string, pagina: number) {
  const { data, error } = await supabase.storage.from(BUCKET_FUNDOS).createSignedUrl(caminho, 600);
  if (error) throw error;
  window.open(`${data.signedUrl}#page=${pagina}`, "_blank", "noopener");
}
export async function listarVersoes() {
  const { data, error } = await supabase.from("fundos_ans_relatorios").select("versao,nome,gerado_em,usuario_email,periodo_inicio,periodo_fim").order("versao", { ascending: false });
  if (error) throw error; return data ?? [];
}
/** Registra a próxima versão sequencial; em caso de corrida, tenta o número seguinte (nunca sobrescreve). */
export async function registrarVersao(v: { email: string | null; periodo: [string, string]; arquivos: string[]; criterios: unknown; resultados: unknown }) {
  for (let t = 0; t < 5; t++) {
    const { data: ult } = await supabase.from("fundos_ans_relatorios").select("versao").order("versao", { ascending: false }).limit(1);
    const versao = (ult?.[0]?.versao ?? 0) + 1;
    const { error } = await supabase.from("fundos_ans_relatorios").insert({ versao, nome: `Desempenho_Fundos_ANS_v${versao}`, usuario_email: v.email, periodo_inicio: v.periodo[0], periodo_fim: v.periodo[1], arquivos: v.arquivos as never, criterios: v.criterios as never, resultados: v.resultados as never });
    if (!error) return versao;
    if (error.code !== "23505") throw error;
  }
  throw new Error("Não foi possível reservar o número da versão.");
}

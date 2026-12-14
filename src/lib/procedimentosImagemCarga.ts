import { hostinger } from "./hostingerClient";
import { PROCEDIMENTOS_IMAGEM } from "./procedimentosImagemCodigos";
import { linhasImagem, periodoImagem, TAMANHO_PAGINA_IMAGEM, type CadastroImagem, type MovimentoImagem } from "./procedimentosImagem";

export async function ultimaBaseImagem(signal: AbortSignal) {
  const { data, error } = await hostinger.from("assistencial").select("bscmp")
    .not("bscmp", "is", null).order("bscmp", { ascending: false, nullsFirst: false }).limit(1).abortSignal(signal);
  if (error) throw error;
  return data?.[0]?.bscmp ? Number(data[0].bscmp) : null;
}

export async function carregarPaginaImagem(de: string, ate: string, pagina: number, signal: AbortSignal) {
  const { inicio, fim } = periodoImagem(de, ate);
  const movimentos: MovimentoImagem[] = [];
  const offset = pagina * TAMANHO_PAGINA_IMAGEM;
  // Request one extra row to expose Next without counting millions of events.
  while (movimentos.length < TAMANHO_PAGINA_IMAGEM + 1) {
    signal.throwIfAborted();
    const { data, error } = await hostinger.from("assistencial")
      .select("ideAssist,bscmp,cdregusr,nmcli,dsmunben,cdcrdexe,dscrdexe,cdcrdsol,dscrdsol,nrgui,dtexe,cdamb,dsamb,vrevt")
      .gte("bscmp", inicio).lte("bscmp", fim).in("cdamb", [...PROCEDIMENTOS_IMAGEM])
      .order("ideAssist").range(offset + movimentos.length, offset + TAMANHO_PAGINA_IMAGEM).abortSignal(signal);
    if (error) throw error;
    const lote = (data ?? []) as MovimentoImagem[];
    if (!lote.length) break;
    movimentos.push(...lote);
  }
  const exibidos = movimentos.slice(0, TAMANHO_PAGINA_IMAGEM);
  const ids = [...new Set(exibidos.map(r => r.cdregusr).filter(id => id !== null))];
  const cadastros: CadastroImagem[] = [];
  if (ids.length) {
    let offsetCadastro = 0;
    while (true) {
      const { data, error } = await hostinger.from("carteira_beneficiario")
        .select("CDREGUSR,NOME_BENEFICIARIO,NASCIMENTO,CIDADE_OFICIAL").in("CDREGUSR", ids)
        .order("CDREGUSR").order("NOME_BENEFICIARIO").order("NASCIMENTO").order("CIDADE_OFICIAL")
        .range(offsetCadastro, offsetCadastro + 999).abortSignal(signal);
      if (error) throw error;
      const lote = (data ?? []) as CadastroImagem[];
      if (!lote.length) break;
      cadastros.push(...lote); offsetCadastro += lote.length;
    }
  }
  return { linhas: linhasImagem(exibidos, cadastros, de, ate), proxima: movimentos.length > TAMANHO_PAGINA_IMAGEM };
}
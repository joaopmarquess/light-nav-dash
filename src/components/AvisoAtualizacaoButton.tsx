import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Megaphone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { resultadoComunicado, textoComunicado } from "@/lib/avisoAtualizacao";
import { buscarAxisRelease, sugestaoRelease } from "@/lib/axisRelease";

/** Envia por e-mail, a todos os usuários com situação OK, o aviso de atualização escrito pelo administrador. */
export function AvisoAtualizacaoButton({ ativos }: { ativos: number }) {
  const [open, setOpen] = useState(false);
  const [rascunho, setTexto] = useState<string | null>(null);
  const release = useQuery({ queryKey: ['axis-release'], queryFn: buscarAxisRelease, enabled: open,
    staleTime: 0, retry: false, refetchOnWindowFocus: false });
  const sugestao = release.data ? sugestaoRelease(release.data) : '';
  const texto = rascunho ?? sugestao;
  const versao = release.data ? `v${release.data.version} · build ${release.data.build}` : '';
  const [email, setEmail] = useState(true);
  const [revisar, setRevisar] = useState(false);
  const [resultado, setResultado] = useState("");
  const [busy, setBusy] = useState(false);
  const comunicado = textoComunicado(versao, texto);
  const valido = !release.isFetching && !release.isError && !!release.data && email && texto.trim().length >= 3 && comunicado.length <= 3000 && ativos > 0;
  async function enviar() {
    if (busy || !valido) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("avisar-atualizacao", { body: { novidades: comunicado } });
      if (error || data?.error || !data || typeof data.enviados !== 'number' || typeof data.total !== 'number') throw new Error(data?.error ?? "Não foi possível confirmar o envio. O texto foi preservado.");
      const r = resultadoComunicado(data);
      setResultado(r.mensagem);
      if (r.nivel === 'erro') toast.error(r.mensagem);
      else if (r.nivel === 'parcial') toast.warning(r.mensagem);
      else toast.success(r.mensagem);
      if (r.limpar) { setOpen(false); setTexto(null); setRevisar(false); }
    } catch (e) {
      const mensagem = e instanceof Error ? e.message : "Não foi possível enviar. O texto foi preservado.";
      setResultado(mensagem); toast.error(mensagem);
    } finally { setBusy(false); }
  }
  return <>
    <Button variant="outline" onClick={() => { setOpen(true); setRevisar(false); setResultado(""); }}><Megaphone className="mr-2 h-4 w-4" />Avisar atualização</Button>
    <Dialog open={open} onOpenChange={o => { if (!busy) setOpen(o); }}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
      <DialogHeader><DialogTitle>Avisar usuários sobre a atualização</DialogTitle><DialogDescription>Use após publicar a atualização. Confira a sugestão e inclua apenas mudanças que já estão disponíveis aos usuários.</DialogDescription></DialogHeader>
      <div className="space-y-4">
        {!revisar ? <>
          <div className="space-y-1"><Label htmlFor="aviso-versao" className="text-xs text-muted-foreground">Identificação da atualização</Label><Input id="aviso-versao" value={versao} placeholder={release.isFetching ? 'Buscando versão recente…' : 'Versão indisponível'} readOnly /></div>
          {release.isError && <div role="alert" className="text-sm">{release.error.message} <Button variant="ghost" onClick={() => void release.refetch()}>Tentar novamente</Button></div>}
          <div className="space-y-1"><Label htmlFor="aviso-novidades" className="text-xs text-muted-foreground">O que mudou (uma novidade por linha)</Label><Textarea id="aviso-novidades" rows={7} maxLength={3000} value={texto} onChange={(e) => setTexto(e.target.value)} /></div>
          <Button variant="ghost" disabled={release.isFetching || release.isError || !sugestao} onClick={() => { if (!texto.trim() || window.confirm('Substituir o texto pela sugestão?')) setTexto(null); }}>Usar sugestão</Button>
          <p className="text-xs text-muted-foreground">{release.isFetching ? 'Buscando as últimas atualizações importantes…' : release.data && !sugestao ? 'Nenhuma atualização identificada no histórico disponível. Você pode escrever o resumo antes de enviar.' : 'Novos menus ou apps e memórias de cálculo recebem destaque. Celular aparece apenas quando houver alterações nele; mudanças simples são agrupadas como “pequenos ajustes”. Confira antes de enviar.'} {comunicado.length}/3.000 caracteres.</p>
          <fieldset className="space-y-2"><legend className="mb-2 text-xs text-muted-foreground">Canais do comunicado</legend><label className="flex items-center gap-2 text-sm"><Checkbox checked={email} onCheckedChange={v => setEmail(v === true)} />E-mail</label><label className="flex items-center gap-2 text-sm text-muted-foreground"><Checkbox checked={false} disabled />Push — ainda não configurado</label></fieldset>
          <p className="text-xs text-muted-foreground">O e-mail será enviado aos {ativos} usuários com situação OK, com o botão “Abrir o AXIS”. Push depende da configuração do serviço e da autorização de cada usuário.</p>
          <Button onClick={() => { setRevisar(true); setResultado(''); }} disabled={!valido}>Revisar comunicado</Button>
        </> : <>
          <h3 className="text-sm font-semibold">Prévia do comunicado</h3>
          <div className="whitespace-pre-wrap rounded-md border border-border bg-muted/30 p-4 text-sm">{comunicado}</div>
          <p className="text-sm">Canal: E-mail · {ativos} usuários com situação OK. Nenhuma notificação push será enviada.</p>
          <div className="flex gap-2"><Button variant="outline" disabled={busy} onClick={() => setRevisar(false)}>Voltar ao texto</Button><Button onClick={enviar} disabled={busy || !valido}>{busy ? "Enviando…" : "Enviar comunicado por e-mail"}</Button></div>
        </>}
        {resultado && <p role="status" className="text-sm">{resultado}</p>}
      </div>
    </DialogContent></Dialog>
  </>;
}

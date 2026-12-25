import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const ResetPassword = () => {
  const nav = useNavigate();
  const [pronto, setPronto] = useState(false);
  const [senha, setSenha] = useState("");
  const [conf, setConf] = useState("");
  const [erro, setErro] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    return params.has("error") || params.has("error_code")
      ? "Este link é inválido, expirou ou já foi utilizado. Solicite um novo link e abra somente o e-mail mais recente."
      : null;
  });
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (window.location.hash.match(/type=(recovery|invite)/)) setPronto(true);
    const { data } = supabase.auth.onAuthStateChange((e) => { if (e === "PASSWORD_RECOVERY") setPronto(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErro(null);
    if (senha.length < 8) return setErro("A senha deve ter pelo menos 8 caracteres.");
    if (senha !== conf) return setErro("As senhas não conferem.");
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) {
      if (error.code === "same_password") return setErro("A nova senha é igual à sua senha atual. Escolha uma senha diferente; não é necessário pedir outro link por esse motivo.");
      if (error.code === "otp_expired" || error.code === "session_not_found" || error.code === "refresh_token_not_found") return setErro("Sua sessão de recuperação expirou. Solicite um novo link e abra somente o e-mail mais recente.");
      return setErro("Não foi possível alterar a senha. Escolha outra senha ou peça um novo link.");
    }
    setOk(true);
    setTimeout(() => nav("/", { replace: true }), 1500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-card border border-border rounded-xl shadow-sm p-8 space-y-5">
        <h1 className="text-lg font-semibold text-center text-foreground">Criar nova senha</h1>
        {!pronto ? (
          <div className="space-y-3 text-center">
            <p role={erro ? "alert" : undefined} className="text-sm text-muted-foreground">{erro || "Abra esta página pelo link enviado ao seu e-mail."}</p>
            <Link to="/login" className="text-sm text-primary underline">Voltar à entrada e solicitar novo link</Link>
          </div>
        ) : ok ? (
          <p className="text-sm text-primary text-center">Senha alterada! Entrando…</p>
        ) : (
          <>
            <div className="space-y-2"><Label htmlFor="s">Nova senha</Label><Input id="s" type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required /></div>
            <div className="space-y-2"><Label htmlFor="c">Confirmar senha</Label><Input id="c" type="password" value={conf} onChange={(e) => setConf(e.target.value)} required /></div>
            {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
            <Button type="submit" className="w-full">Salvar senha</Button>
          </>
        )}
      </form>
    </div>
  );
};
export default ResetPassword;

DROP POLICY IF EXISTS "Quem acessa o Bench Vidas registra pedidos em seu nome" ON public.bench_vidas_pedidos;
CREATE POLICY "Administrador ou Master registra pedidos em seu nome"
  ON public.bench_vidas_pedidos FOR INSERT TO authenticated
  WITH CHECK (
    solicitado_por = auth.uid() AND situacao = 'pendente'
    AND public.axis_can_access(auth.uid(), 'Carteira · Bench Vidas')
    AND (public.axis_is_admin(auth.uid()) OR public.has_role(auth.uid(), 'master'))
  );
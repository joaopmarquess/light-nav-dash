ALTER POLICY "Imagem CSV: leitura por quem tem o menu" ON public.assistencial_imagem
  USING ((SELECT public.axis_can_access((SELECT auth.uid()), 'Assistencial · Imagem CSV')));
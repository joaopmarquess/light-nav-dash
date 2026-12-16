ALTER POLICY "Imagem CSV: leitura por quem tem o menu" ON public.assistencial_imagem
  USING ((SELECT public.axis_can_access((SELECT auth.uid()), 'Assistencial · Imagem CSV') OR public.axis_can_access((SELECT auth.uid()), 'Assistencial · Imagem Compara')));
ALTER POLICY "Imagem Hipo: leitura por quem tem o menu" ON public.assistencial_imagem_hipo
  USING ((SELECT public.axis_can_access((SELECT auth.uid()), 'Assistencial · Imagem Hipo') OR public.axis_can_access((SELECT auth.uid()), 'Assistencial · Imagem Compara')));
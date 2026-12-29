-- MM IBNM 2.0 · fotos dos membros: bucket fechado, cada um na sua pasta (<id do membro>/arquivo)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 204800, array['image/jpeg', 'image/webp']);

create policy mmibnm_fotos_ler on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (select privado.eh_aprovado()));
create policy mmibnm_fotos_criar on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (select privado.eh_aprovado()) and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy mmibnm_fotos_trocar on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (select privado.eh_aprovado()) and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'fotos' and (select privado.eh_aprovado()) and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy mmibnm_fotos_tirar on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (select privado.eh_aprovado()) and (storage.foldername(name))[1] = (select auth.uid())::text);

-- join_requests is written only through functions: members may only read their rows.
revoke all on public.join_requests from anon;
revoke insert, update, delete, truncate, references, trigger on public.join_requests from authenticated;

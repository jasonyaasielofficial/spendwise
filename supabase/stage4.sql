create or replace function delete_account() returns void language plpgsql security definer set search_path=public as $$
begin
 delete from transactions where user_id=auth.uid();
 delete from recurring_transactions where user_id=auth.uid();
 delete from budgets where user_id=auth.uid();
 delete from auth.users where id=auth.uid();
end $$;
revoke execute on function delete_account() from public, anon;
grant execute on function delete_account() to authenticated;

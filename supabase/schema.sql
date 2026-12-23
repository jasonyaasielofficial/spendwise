create table profiles (user_id uuid primary key references auth.users on delete cascade, full_name text, created_at timestamptz default now(), updated_at timestamptz default now());
create table user_settings (user_id uuid primary key references auth.users on delete cascade, currency text not null default 'LKR', theme text not null default 'light' check (theme in ('light','dark')), language text not null default 'en' check (language in ('en','si','ta')), notify boolean not null default true, created_at timestamptz default now(), updated_at timestamptz default now());
create table wallets (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, name text not null, kind text not null check (kind in ('cash','bank','digital')), created_at timestamptz default now(), updated_at timestamptz default now(), unique (id,user_id));
create table categories (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, name text not null, type text not null check (type in ('income','expense')), created_at timestamptz default now(), updated_at timestamptz default now(), unique (user_id,name,type), unique (id,user_id,type), unique (id,user_id));
create table recurring_transactions (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, category_id uuid not null, type text not null check (type in ('income','expense')), amount numeric(14,2) not null check (amount>0), frequency text not null check (frequency in ('daily','weekly','monthly')), start_date date not null, end_date date check (end_date>=start_date), next_date date not null, note text, created_at timestamptz default now(), updated_at timestamptz default now(), unique (id,user_id), foreign key (category_id,user_id,type) references categories(id,user_id,type));
create table transactions (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, category_id uuid not null, wallet_id uuid, recurring_id uuid, type text not null check (type in ('income','expense')), amount numeric(14,2) not null check (amount>0), date date not null default current_date, note text check (char_length(note)<=200), receipt_path text, created_at timestamptz default now(), updated_at timestamptz default now(), unique (recurring_id,date), foreign key (category_id,user_id,type) references categories(id,user_id,type), foreign key (wallet_id,user_id) references wallets(id,user_id), foreign key (recurring_id,user_id) references recurring_transactions(id,user_id));
create index on transactions (user_id,date desc);
create table budgets (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, category_id uuid not null, month date not null check (extract(day from month)=1), amount numeric(14,2) not null check (amount>0), created_at timestamptz default now(), updated_at timestamptz default now(), unique (user_id,category_id,month), foreign key (category_id,user_id) references categories(id,user_id));
create table savings_goals (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, name text not null, target numeric(14,2) not null check (target>0), target_date date, completed boolean not null default false, created_at timestamptz default now(), updated_at timestamptz default now(), unique (id,user_id));
create table savings_contributions (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, goal_id uuid not null, amount numeric(14,2) not null check (amount>0), date date not null default current_date, created_at timestamptz default now(), updated_at timestamptz default now(), foreign key (goal_id,user_id) references savings_goals(id,user_id) on delete cascade);
create table notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, message text not null, read boolean not null default false, created_at timestamptz default now(), updated_at timestamptz default now());

create function touch() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
do $$ declare t text; begin
 foreach t in array array['profiles','user_settings','wallets','categories','recurring_transactions','transactions','budgets','savings_goals','savings_contributions','notifications'] loop
  execute format('alter table %I enable row level security',t);
  execute format('create policy own on %I for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid())',t);
  execute format('create trigger touch before update on %I for each row execute function touch()',t);
 end loop; end $$;

create function new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into profiles(user_id,full_name) values(new.id,new.raw_user_meta_data->>'full_name');
 insert into user_settings(user_id) values(new.id);
 insert into categories(user_id,name,type) select new.id,n,'income' from unnest(array['Salary','Part-time Jobs','Freelancing','Business','Scholarships','Allowances','Gifts','Other Income']) n;
 insert into categories(user_id,name,type) select new.id,n,'expense' from unnest(array['Food & Beverages','Transportation','Education','University Expenses','Accommodation','Boarding / Hostel Fees','Mobile Reloads','Shopping','Entertainment','Healthcare','Utilities','Personal Care','Other']) n;
 return new;
end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();

create function balance() returns numeric language sql stable security invoker as $$ select coalesce(sum(case when type='income' then amount else -amount end),0) from transactions $$;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function balance() to authenticated;

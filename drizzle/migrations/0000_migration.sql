create type public.app_role as enum ('admin','user');
create type public.item_type as enum ('lost','found');
create type public.item_status as enum ('active','claim_pending','reunited','closed');
create type public.claim_status as enum ('pending','approved','rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "own profile update" on public.profiles for update to authenticated using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert to authenticated with check (auth.uid() = id);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles read" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create policy "admins read profiles" on public.profiles for select to authenticated using (public.has_role(auth.uid(),'admin'));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)), 80));
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  type item_type not null,
  title text not null check (char_length(title) between 2 and 100),
  category text not null,
  description text not null check (char_length(description) between 10 and 1000),
  event_date date not null,
  location text not null check (char_length(location) between 2 and 120),
  photo_url text,
  status item_status not null default 'active',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.items to anon;
grant select, insert, update, delete on public.items to authenticated;
grant all on public.items to service_role;
alter table public.items enable row level security;
create policy "public read items" on public.items for select to anon, authenticated using (true);
create policy "users create own items" on public.items for insert to authenticated with check (auth.uid() = user_id and is_demo = false and status = 'active');
create policy "owner or admin update" on public.items for update to authenticated using (auth.uid() = user_id or public.has_role(auth.uid(),'admin'));
create policy "owner or admin delete" on public.items for delete to authenticated using (auth.uid() = user_id or public.has_role(auth.uid(),'admin'));

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  claimant_id uuid not null,
  message text not null check (char_length(message) between 10 and 600),
  status claim_status not null default 'pending',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.claims to authenticated;
grant all on public.claims to service_role;
alter table public.claims enable row level security;
create policy "claimant creates" on public.claims for insert to authenticated with check (auth.uid() = claimant_id and status = 'pending');
create policy "claimant, owner, admin read" on public.claims for select to authenticated using (
  auth.uid() = claimant_id or public.has_role(auth.uid(),'admin')
  or exists (select 1 from public.items i where i.id = item_id and i.user_id = auth.uid()));
create policy "admin updates claims" on public.claims for update to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "claimant or admin delete" on public.claims for delete to authenticated using (auth.uid() = claimant_id or public.has_role(auth.uid(),'admin'));

create or replace function public.on_claim_change()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.items set status = 'claim_pending', updated_at = now() where id = new.item_id and status = 'active';
  elsif new.status = 'approved' and old.status <> 'approved' then
    update public.items set status = 'reunited', updated_at = now() where id = new.item_id;
  elsif new.status = 'rejected' then
    update public.items set status = 'active', updated_at = now() where id = new.item_id and status = 'claim_pending'
      and not exists (select 1 from public.claims c where c.item_id = new.item_id and c.status = 'pending' and c.id <> new.id);
  end if;
  return new;
end; $$;
create trigger claims_status_sync after insert or update on public.claims for each row execute function public.on_claim_change();

insert into public.items (type,title,category,description,event_date,location,status,is_demo) values
('lost','Black JBL Wireless Earbuds','Electronics','Black JBL Tune earbuds in a matte charging case with a small scratch on the lid. Lost after the morning lecture.', current_date - 2,'Main Library, 2nd Floor','active',true),
('found','Blue Hydro Flask Bottle','Personal','32oz navy Hydro Flask with a NASA sticker and a dent near the bottom. Left on a bench.', current_date - 1,'Sports Complex','active',true),
('lost','Student ID Card — Engineering','ID & Cards','Campus ID card in a transparent lanyard holder with a red strap. Name hidden for privacy.', current_date - 3,'Cafeteria Block B','claim_pending',true),
('found','Casio Scientific Calculator','Stationery','Casio fx-991EX found in Exam Hall 4 after the mid-semester exam. Initials scratched on back.', current_date - 4,'Exam Hall 4','active',true),
('lost','Grey North Face Backpack','Bags','Grey backpack containing notebooks and a charger. Has a keychain shaped like a guitar.', current_date - 5,'Bus Stop, Gate 2','active',true),
('found','Set of Keys with Red Tag','Keys','Three keys on a ring with a red plastic tag and a mini bottle-opener.', current_date - 6,'Parking Lot C','reunited',true),
('lost','MacBook Charger 67W','Electronics','White USB-C Apple charger with braided cable, wrapped with a blue velcro strap.', current_date - 1,'Computer Lab 3','active',true),
('found','Silver Analog Wristwatch','Accessories','Silver Titan watch with a leather strap, found near the washbasins.', current_date - 8,'Hostel A Common Room','closed',true);

insert into storage.objects (bucket_id, name) select 'x','y' where false;
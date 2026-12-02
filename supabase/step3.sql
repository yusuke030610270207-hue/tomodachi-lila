-- 高次元SNS リラ ステップ3: きせかえ・今日のきもち・星・リアクション・ともだち・星あつめ
-- Supabase の「SQL Editor」に全文を貼り付けて、Run を押します。
-- schema.sql と step2.sql を実行したあとに使います。何度実行しても大丈夫なように書いてあります。
-- 今あるデータ(メッセージ・投稿・部活など)は消えません。保存する場所を足すだけです。

-- ========== プロフィールに足すもの ==========

alter table public.profiles add column if not exists look jsonb not null default '{}'::jsonb;   -- きせかえ(はだの色・あたま・ふく・UFO・ひょうじょう・もちもの・せなか)
alter table public.profiles add column if not exists today jsonb not null default '{}'::jsonb;  -- 今日のきもち(日付・ひとこと・色・マーク・音)
alter table public.profiles add column if not exists intro text not null default '';            -- じこしょうかい
alter table public.profiles add column if not exists doing text not null default '';            -- いまやっていること
alter table public.profiles add column if not exists together text not null default '';         -- こんなことしたい
alter table public.profiles add column if not exists want_friend text not null default '';      -- こんな仲間を探している
alter table public.profiles add column if not exists fav_color text not null default '';        -- すきな色(プロフィールの背景)
alter table public.profiles add column if not exists fav_food text not null default '';         -- すきな食べもの
alter table public.profiles add column if not exists extras jsonb not null default '[]'::jsonb; -- 自分で増やした欄(名前と中身のならび)
-- (すきなこと は、ステップ2で作った likes をそのまま使う)

-- ========== 星(今の「部活」)に足すもの ==========

alter table public.clubs add column if not exists genre text not null default '';             -- ジャンル
alter table public.clubs add column if not exists about text not null default '';             -- 星のこと(テーマ・説明)
alter table public.clubs add column if not exists theme integer not null default 0;           -- 星の見た目(0 は自動)
alter table public.clubs add column if not exists bg text not null default '';                -- 星の中の背景
alter table public.clubs add column if not exists deco jsonb not null default '[]'::jsonb;    -- 星に置いたもの(かざり・どうぶつ・しょくぶつ)
alter table public.clubs add column if not exists questions jsonb not null default '[]'::jsonb; -- 星ごとのプロフィールのしつもん

alter table public.club_members add column if not exists role text not null default 'member'; -- owner=代表 / sub=副代表 / member
alter table public.club_members add column if not exists answers jsonb not null default '{}'::jsonb; -- しつもんへの答え

do $$
begin
  alter table public.club_members add constraint club_members_role_check check (role in ('owner', 'sub', 'member'));
exception
  when duplicate_object then null;
end;
$$;

-- 星を作った人を「代表」にする
update public.club_members m set role = 'owner'
  from public.clubs c
  where c.id = m.club_id and c.created_by = m.user_id and m.role <> 'owner';

-- 星のおはなし(星に入っている人みんなで話す)
create table if not exists public.club_messages (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'text' check (kind in ('text', 'image', 'voice', 'stamp')),
  body text check (body is null or char_length(body) <= 2000),
  file_path text,
  reply_to uuid references public.club_messages(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists club_messages_club_idx on public.club_messages (club_id, created_at desc);

-- けいじばん(アルバム・ばしょ・マップ)
create table if not exists public.club_board (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'place' check (kind in ('album', 'place', 'map')),
  title text not null default '' check (char_length(title) <= 80),
  body text not null default '' check (char_length(body) <= 2000),
  url text not null default '' check (char_length(url) <= 500),
  file_path text,
  created_at timestamptz not null default now()
);
create index if not exists club_board_club_idx on public.club_board (club_id, created_at desc);

-- みんなの木(星のみんなで進めること。「たね」をまいて育てる)
create table if not exists public.club_seeds (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists club_seeds_club_idx on public.club_seeds (club_id, created_at desc);

-- ========== おはなしに足すもの ==========

-- リラのスタンプ(絵の番号で送る)を送れるようにする
alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages add constraint messages_kind_check check (kind in ('text', 'image', 'file', 'voice', 'stamp'));
-- 返信
alter table public.messages add column if not exists reply_to uuid references public.messages(id) on delete set null;
-- 既読(どこまで読んだか)
alter table public.conversation_members add column if not exists last_read_at timestamptz;

-- つぶやき(ひろばの投稿)で送れる種類を増やす
alter table public.posts drop constraint if exists posts_kind_check;
alter table public.posts add constraint posts_kind_check check (kind in ('text', 'photo', 'aura', 'stamp', 'voice', 'draw', 'sticker'));

-- リアクション(おはなし・星のおはなし・つぶやきにつけるマーク)
create table if not exists public.reactions (
  target_type text not null check (target_type in ('message', 'club_message', 'post')),
  target_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  mark integer not null check (mark between 1 and 99),
  created_at timestamptz not null default now(),
  primary key (target_type, target_id, user_id, mark)
);
create index if not exists reactions_target_idx on public.reactions (target_type, target_id);

-- ========== ともだち ==========

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  note text not null default '' check (char_length(note) <= 200),   -- 申請にそえるひとこと
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  unique (from_id, to_id),
  check (from_id <> to_id)
);
create index if not exists friendships_to_idx on public.friendships (to_id);

-- ========== 星あつめ(レベルと称号) ==========
-- 何かをするたびに、ここに1行ずつ記録する。合計が「あつめた星」の数になる。
create table if not exists public.star_points (
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (char_length(kind) <= 30),   -- 何をしたか(today, join, friend, talk, send, react, post, stamp, board, seed, make)
  ref text not null check (char_length(ref) <= 80),      -- 同じことで2回もらわないための目じるし
  amount integer not null default 1 check (amount between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (user_id, kind, ref)
);

-- ========== 関数 ==========

-- 星の代表か副代表かどうか
create or replace function public.is_club_admin(cid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.club_members
    where club_id = cid and user_id = auth.uid() and role in ('owner', 'sub')
  );
$$;
revoke execute on function public.is_club_admin(uuid) from public, anon;
grant execute on function public.is_club_admin(uuid) to authenticated;

-- 役わり(代表・副代表)を変えられるのは、その星の代表だけ
create or replace function public.guard_club_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    if not exists (
      select 1 from public.club_members
      where club_id = old.club_id and user_id = auth.uid() and role = 'owner'
    ) then
      raise exception '役わりを変えられるのは、星の代表だけです';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists on_club_role_change on public.club_members;
create trigger on_club_role_change
  before update on public.club_members
  for each row execute function public.guard_club_role();

-- 星を作った人は、自動でメンバー(代表)になる
create or replace function public.handle_new_club()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.created_by is not null then
    insert into public.club_members (club_id, user_id, role) values (new.id, new.created_by, 'owner')
    on conflict (club_id, user_id) do update set role = 'owner';
  end if;
  return new;
end;
$$;

-- 自分で星に入るときは、かならず「メンバー」として入る
create or replace function public.guard_club_join()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and new.role <> 'member' then
    if not exists (select 1 from public.clubs where id = new.club_id and created_by = auth.uid()) then
      new.role := 'member';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists on_club_join on public.club_members;
create trigger on_club_join
  before insert on public.club_members
  for each row execute function public.guard_club_join();

-- ========== 見える範囲のルール(RLS) ==========

alter table public.club_messages enable row level security;
alter table public.club_board enable row level security;
alter table public.club_seeds enable row level security;
alter table public.reactions enable row level security;
alter table public.friendships enable row level security;
alter table public.star_points enable row level security;

-- 星の設定を変えられるのは、代表と副代表
drop policy if exists "clubs update own" on public.clubs;
drop policy if exists "clubs update admin" on public.clubs;
create policy "clubs update admin" on public.clubs
  for update to authenticated
  using (created_by = auth.uid() or public.is_club_admin(id))
  with check (created_by = auth.uid() or public.is_club_admin(id));

-- 自分の答えは自分で、役わりは代表が変える(役わりは上の関数でも守っている)
drop policy if exists "club members update" on public.club_members;
create policy "club members update" on public.club_members
  for update to authenticated
  using (user_id = auth.uid() or public.is_club_admin(club_id))
  with check (user_id = auth.uid() or public.is_club_admin(club_id));

-- 星のおはなし: 入っている人だけが読める・書ける
drop policy if exists "club messages read" on public.club_messages;
create policy "club messages read" on public.club_messages
  for select to authenticated using (public.is_club_member(club_id));
drop policy if exists "club messages insert" on public.club_messages;
create policy "club messages insert" on public.club_messages
  for insert to authenticated with check (sender_id = auth.uid() and public.is_club_member(club_id));
drop policy if exists "club messages delete own" on public.club_messages;
create policy "club messages delete own" on public.club_messages
  for delete to authenticated using (sender_id = auth.uid());

-- けいじばん: みんなが読める。はれるのは入っている人。消せるのは自分のものと、代表・副代表
drop policy if exists "club board read" on public.club_board;
create policy "club board read" on public.club_board
  for select to authenticated using (true);
drop policy if exists "club board insert" on public.club_board;
create policy "club board insert" on public.club_board
  for insert to authenticated with check (user_id = auth.uid() and public.is_club_member(club_id));
drop policy if exists "club board delete" on public.club_board;
create policy "club board delete" on public.club_board
  for delete to authenticated using (user_id = auth.uid() or public.is_club_admin(club_id));

-- みんなの木
drop policy if exists "club seeds read" on public.club_seeds;
create policy "club seeds read" on public.club_seeds
  for select to authenticated using (true);
drop policy if exists "club seeds insert" on public.club_seeds;
create policy "club seeds insert" on public.club_seeds
  for insert to authenticated with check (user_id = auth.uid() and public.is_club_member(club_id));
drop policy if exists "club seeds update" on public.club_seeds;
create policy "club seeds update" on public.club_seeds
  for update to authenticated using (public.is_club_member(club_id)) with check (public.is_club_member(club_id));
drop policy if exists "club seeds delete" on public.club_seeds;
create policy "club seeds delete" on public.club_seeds
  for delete to authenticated using (user_id = auth.uid() or public.is_club_admin(club_id));

-- 既読: 自分の行だけ変えられる
drop policy if exists "members update own" on public.conversation_members;
create policy "members update own" on public.conversation_members
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- リアクション: ログインしている身内は読める。つける・はずすのは自分の分だけ
drop policy if exists "reactions read" on public.reactions;
create policy "reactions read" on public.reactions
  for select to authenticated using (true);
drop policy if exists "reactions add" on public.reactions;
create policy "reactions add" on public.reactions
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "reactions remove" on public.reactions;
create policy "reactions remove" on public.reactions
  for delete to authenticated using (user_id = auth.uid());

-- ともだち: 見えるのは自分が関わるものだけ。申請は自分から。うけとるのは相手だけ
drop policy if exists "friendships read" on public.friendships;
create policy "friendships read" on public.friendships
  for select to authenticated using (from_id = auth.uid() or to_id = auth.uid());
drop policy if exists "friendships request" on public.friendships;
create policy "friendships request" on public.friendships
  for insert to authenticated with check (from_id = auth.uid() and status = 'pending');
drop policy if exists "friendships accept" on public.friendships;
create policy "friendships accept" on public.friendships
  for update to authenticated using (to_id = auth.uid()) with check (to_id = auth.uid());
drop policy if exists "friendships remove" on public.friendships;
create policy "friendships remove" on public.friendships
  for delete to authenticated using (from_id = auth.uid() or to_id = auth.uid());

-- 星あつめ: みんなのレベルが見えるように読める。記録できるのは自分の分だけ
drop policy if exists "star points read" on public.star_points;
create policy "star points read" on public.star_points
  for select to authenticated using (true);
drop policy if exists "star points add" on public.star_points;
create policy "star points add" on public.star_points
  for insert to authenticated with check (user_id = auth.uid());

-- ========== リアルタイム(新着をすぐ表示する) ==========

do $$
begin
  alter publication supabase_realtime add table public.club_messages;
exception
  when duplicate_object then null;
end;
$$;
do $$
begin
  alter publication supabase_realtime add table public.reactions;
exception
  when duplicate_object then null;
end;
$$;
do $$
begin
  alter publication supabase_realtime add table public.friendships;
exception
  when duplicate_object then null;
end;
$$;

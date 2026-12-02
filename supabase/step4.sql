-- 高次元SNS リラ ステップ4: 試作版と同じ画面にするための、小さな追加
-- step3.sql を実行したあとに使います。何度実行しても大丈夫です。今あるデータは消えません。

-- みんなの木の「たね」: ひとことメモ・いっしょにやる人・そだちぐあい(0=たね 1=め 2=つぼみ 3=はな)
alter table public.club_seeds add column if not exists note text not null default '';
alter table public.club_seeds add column if not exists joiners jsonb not null default '[]'::jsonb;
alter table public.club_seeds add column if not exists stage integer not null default 0;
do $$
begin
  alter table public.club_seeds add constraint club_seeds_stage_check check (stage between 0 and 3);
exception
  when duplicate_object then null;
end;
$$;

-- けいじばんの種類に「メモ」「おすすめ」「アルバム(photo)」を足す
alter table public.club_board drop constraint if exists club_board_kind_check;
alter table public.club_board add constraint club_board_kind_check check (kind in ('album', 'place', 'map', 'note', 'thing', 'photo'));

-- グループのおはなしをつくる(自分と、えらんだ人たち)
create or replace function public.create_group(title text, members uuid[])
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  cid uuid;
  m uuid;
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  if members is null or array_length(members, 1) is null or array_length(members, 1) > 30 then
    raise exception 'invalid members';
  end if;
  insert into public.conversations (kind, title) values ('group', left(coalesce(nullif(trim(title), ''), 'あたらしいグループ'), 40)) returning id into cid;
  insert into public.conversation_members (conversation_id, user_id) values (cid, me);
  foreach m in array members loop
    if m <> me and exists (select 1 from public.profiles where id = m) then
      insert into public.conversation_members (conversation_id, user_id) values (cid, m) on conflict do nothing;
    end if;
  end loop;
  return cid;
end;
$$;
revoke execute on function public.create_group(text, uuid[]) from public, anon;
grant execute on function public.create_group(text, uuid[]) to authenticated;

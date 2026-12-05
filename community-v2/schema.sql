-- Apply only to a dedicated project. Review and test before activation.
begin;
create table public.sky_admins(uid uuid primary key references auth.users(id) on delete cascade);
create table public.sky_blocks(uid uuid primary key, created_at timestamptz not null default now());
create table public.sky_posts(
 id uuid primary key default gen_random_uuid(), uid uuid not null references auth.users(id) on delete cascade,
 nickname text not null check(char_length(btrim(nickname)) between 1 and 24),
 category text not null check(category in ('공지','감상','질문','캐릭터','응원','자유')),
 title text not null check(char_length(btrim(title)) between 1 and 90),
 body text not null check(char_length(btrim(body)) between 1 and 2000),
 status text not null default 'pending' check(status in ('pending','approved','hidden')),
 created_at timestamptz not null default now()
);
create table public.sky_comments(
 id uuid primary key default gen_random_uuid(), post_id uuid not null references public.sky_posts(id) on delete cascade,
 uid uuid not null references auth.users(id) on delete cascade,
 nickname text not null check(char_length(btrim(nickname)) between 1 and 24),
 body text not null check(char_length(btrim(body)) between 1 and 1000),
 status text not null default 'pending' check(status in ('pending','approved','hidden')),
 created_at timestamptz not null default now()
);
alter table public.sky_admins enable row level security;
alter table public.sky_blocks enable row level security;
alter table public.sky_posts enable row level security;
alter table public.sky_comments enable row level security;
revoke all on public.sky_admins,public.sky_blocks,public.sky_posts,public.sky_comments from anon,authenticated;
grant select,insert,delete on public.sky_posts,public.sky_comments to authenticated;
grant update(status) on public.sky_posts,public.sky_comments to authenticated;
grant select,insert,delete on public.sky_blocks to authenticated;
create function public.sky_is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false
 and exists(select 1 from public.sky_admins where uid=auth.uid());
$$;
revoke all on function public.sky_is_admin() from public;
grant execute on function public.sky_is_admin() to authenticated;
create function public.sky_can_submit() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and not exists(select 1 from public.sky_blocks where uid=auth.uid());
$$;
revoke all on function public.sky_can_submit() from public;
grant execute on function public.sky_can_submit() to authenticated;
create function public.sky_post_visible(pid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.sky_posts where id=pid and status='approved');
$$;
revoke all on function public.sky_post_visible(uuid) from public;
grant execute on function public.sky_post_visible(uuid) to authenticated;
create policy sky_post_admin_read on public.sky_posts for select to authenticated using(public.sky_is_admin());
create policy sky_post_insert on public.sky_posts for insert to authenticated with check(uid=auth.uid() and created_at between now()-interval '5 seconds' and now()+interval '5 seconds' and (public.sky_is_admin() or public.sky_can_submit()) and ((category<>'공지' and status='pending') or (category='공지' and status='approved' and public.sky_is_admin())));
create policy sky_post_admin_update on public.sky_posts for update to authenticated using(public.sky_is_admin()) with check(public.sky_is_admin());
create policy sky_post_admin_delete on public.sky_posts for delete to authenticated using(public.sky_is_admin());
create policy sky_comment_admin_read on public.sky_comments for select to authenticated using(public.sky_is_admin());
create policy sky_comment_insert on public.sky_comments for insert to authenticated with check(uid=auth.uid() and status='pending' and created_at between now()-interval '5 seconds' and now()+interval '5 seconds' and (public.sky_is_admin() or public.sky_can_submit()) and public.sky_post_visible(post_id));
create policy sky_comment_admin_update on public.sky_comments for update to authenticated using(public.sky_is_admin()) with check(public.sky_is_admin());
create policy sky_comment_admin_delete on public.sky_comments for delete to authenticated using(public.sky_is_admin());
create policy sky_blocks_admin on public.sky_blocks for all to authenticated using(public.sky_is_admin()) with check(public.sky_is_admin());
-- Public RPCs intentionally expose no author UID, email, or unapproved material.
create function public.sky_public_posts() returns table(id uuid,nickname text,category text,title text,body text,created_at timestamptz) language sql stable security definer set search_path='' as $$
 select p.id,p.nickname,p.category,p.title,p.body,p.created_at from public.sky_posts p where p.status='approved' order by (p.category='공지') desc,p.created_at desc limit 100;
$$;
create function public.sky_public_comments(pid uuid) returns table(id uuid,nickname text,body text,created_at timestamptz) language sql stable security definer set search_path='' as $$
 select c.id,c.nickname,c.body,c.created_at from public.sky_comments c join public.sky_posts p on p.id=c.post_id where c.post_id=pid and c.status='approved' and p.status='approved' order by c.created_at asc limit 100;
$$;
revoke all on function public.sky_public_posts(),public.sky_public_comments(uuid) from public;
grant execute on function public.sky_public_posts(),public.sky_public_comments(uuid) to anon,authenticated;
create index sky_posts_status_date on public.sky_posts(status,created_at desc);
create index sky_comments_post_status_date on public.sky_comments(post_id,status,created_at);
-- Run as project owner after creating administrator account via Auth:
-- insert into public.sky_admins(uid) values ('<verified administrator auth UUID>');
commit;

-- MathOS v1: transactional learning aggregate + normalized query projections.
create table public.profiles(id uuid primary key references auth.users(id) on delete cascade,display_name text not null default '同学',is_admin boolean not null default false,created_at timestamptz not null default now());
create function public.on_signup() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into profiles(id,display_name) values(new.id,coalesce(nullif(left(new.raw_user_meta_data->>'display_name',40),''),'同学'));return new;end;$$;
create trigger mathos_signup after insert on auth.users for each row execute function public.on_signup();
create table public.chapters(id text primary key,title text not null,data jsonb not null);
create table public.knowledge_points(id text primary key,chapter_id text not null references chapters(id),title text not null,sort_order integer not null,data jsonb not null);
create table public.knowledge_dependencies(point_id text references knowledge_points(id),prerequisite_id text references knowledge_points(id),primary key(point_id,prerequisite_id),check(point_id<>prerequisite_id));
create table public.lessons(id text primary key,knowledge_point_id text not null unique references knowledge_points(id),title text not null);
create table public.lesson_blocks(id text primary key,lesson_id text not null references lessons(id) on delete cascade,sort_order integer not null,kind text not null check(kind in ('text','intuition','formula','warning','example','question','visualization','recall','summary')),data jsonb not null,unique(lesson_id,sort_order));
create table public.question_types(id text primary key,title text not null,data jsonb not null);
create table public.questions(id text primary key,knowledge_point_id text not null references knowledge_points(id),type_id text not null references question_types(id),level integer not null check(level between 1 and 7),prompt text not null,data jsonb not null);
create table public.question_options(question_id text references questions(id) on delete cascade,sort_order integer,value text not null,primary key(question_id,sort_order));
create table public.question_hints(question_id text references questions(id) on delete cascade,sort_order integer check(sort_order between 1 and 3),body text not null,primary key(question_id,sort_order));
create table public.question_solutions(question_id text primary key references questions(id) on delete cascade,data jsonb not null);
create table public.formulas(id text primary key,knowledge_point_id text references knowledge_points(id),name text not null,data jsonb not null);
create table public.content_catalog(id integer primary key check(id=1),payload jsonb not null,updated_at timestamptz not null default now());
create table public.learning_state(user_id uuid primary key references profiles(id) on delete cascade,version integer not null default 0,payload jsonb not null,updated_at timestamptz not null default now());
create table public.lesson_progress(user_id uuid references profiles(id) on delete cascade,lesson_id text references lessons(id),block_index integer not null,completed boolean not null,data jsonb not null,primary key(user_id,lesson_id));
create table public.question_attempts(id uuid primary key,user_id uuid not null references profiles(id) on delete cascade,question_id text not null references questions(id),correct boolean not null,reaction_correct boolean not null,hints integer not null check(hints between 0 and 3),mode text not null,attempted_at timestamptz not null,data jsonb not null);
create table public.mistakes(user_id uuid references profiles(id) on delete cascade,question_id text references questions(id),status text not null,error_count integer not null,error_type text not null,data jsonb not null,primary key(user_id,question_id));
create table public.mistake_reviews(id uuid primary key references question_attempts(id) on delete cascade,user_id uuid not null references profiles(id) on delete cascade,question_id text not null references questions(id),correct boolean not null,reviewed_at timestamptz not null);
create table public.mastery_scores(user_id uuid references profiles(id) on delete cascade,knowledge_point_id text references knowledge_points(id),score integer not null check(score between 0 and 100),updated_at timestamptz not null default now(),primary key(user_id,knowledge_point_id));
create table public.review_items(user_id uuid references profiles(id) on delete cascade,question_id text references questions(id),due_at timestamptz not null,stage integer not null,interval_days integer not null,data jsonb not null,primary key(user_id,question_id));
create table public.review_history(id uuid primary key references question_attempts(id) on delete cascade,user_id uuid not null references profiles(id) on delete cascade,question_id text not null references questions(id),correct boolean not null,reviewed_at timestamptz not null);
create table public.study_sessions(id uuid primary key,user_id uuid not null references profiles(id) on delete cascade,study_date date not null,seconds integer not null check(seconds>=1),unique(user_id,study_date));
create table public.study_plans(user_id uuid primary key references profiles(id) on delete cascade,days integer not null check(days between 7 and 365),daily_minutes integer not null check(daily_minutes between 10 and 240),start_date date not null);
create table public.daily_tasks(user_id uuid references profiles(id) on delete cascade,task_date date not null,data jsonb not null,primary key(user_id,task_date));
create table public.favorites(user_id uuid references profiles(id) on delete cascade,target_id text,primary key(user_id,target_id));
create table public.user_settings(user_id uuid primary key references profiles(id) on delete cascade,theme text not null check(theme in ('light','dark','system')),data jsonb not null);
create index attempts_user_time on question_attempts(user_id,attempted_at desc);
create index attempts_user_question on question_attempts(user_id,question_id);
create index review_user_due on review_items(user_id,due_at);
create index mistakes_user_status on mistakes(user_id,status);
create index questions_topic_level on questions(knowledge_point_id,level);
create index sessions_user_date on study_sessions(user_id,study_date);

alter table public.profiles enable row level security;
revoke all on public.profiles from anon,authenticated;
create policy own_profile_read on public.profiles for select to authenticated using(id=auth.uid());
create policy own_profile_name on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
grant select on public.profiles to authenticated;
grant update(display_name) on public.profiles to authenticated;
-- is_admin has no update grant: changing metadata or posting a profile cannot promote a user.
do $$ declare t text; begin
foreach t in array array['chapters','knowledge_points','knowledge_dependencies','lessons','lesson_blocks','question_types','questions','question_options','question_hints','question_solutions','formulas','content_catalog'] loop
execute format('revoke all on public.%I from anon,authenticated',t);
execute format('alter table public.%I enable row level security',t);
execute format('create policy content_read on public.%I for select to anon,authenticated using(true)',t);
execute format('grant select on public.%I to anon,authenticated',t);
end loop;
foreach t in array array['learning_state','lesson_progress','question_attempts','mistakes','mistake_reviews','mastery_scores','review_items','review_history','study_sessions','study_plans','daily_tasks','favorites','user_settings'] loop
execute format('revoke all on public.%I from anon,authenticated',t);
execute format('alter table public.%I enable row level security',t);
execute format('create policy own_data on public.%I for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid())',t);
execute format('grant select,insert,update,delete on public.%I to authenticated',t);
end loop;end;$$;

create function public.save_learning_state(p_payload jsonb,p_expected integer,p_scores jsonb,p_daily jsonb) returns void language plpgsql security invoker set search_path=public as $$
declare u uuid:=auth.uid();v integer;r record;a jsonb;
begin
if u is null then raise exception 'UNAUTHORIZED';end if;
insert into learning_state(user_id,version,payload) values(u,0,'{}') on conflict do nothing;
select version into v from learning_state where user_id=u for update;
if v<>p_expected then raise exception 'CONFLICT';end if;
if (p_payload->>'version')::integer not in (p_expected,p_expected+1) then raise exception 'INVALID_VERSION';end if;
update learning_state set payload=p_payload,version=(p_payload->>'version')::integer,updated_at=now() where user_id=u;
for r in select key,value from jsonb_each(p_payload->'lessons') loop insert into lesson_progress values(u,r.key,(r.value->>'block')::integer,(r.value->>'done')::boolean,r.value) on conflict(user_id,lesson_id) do update set block_index=excluded.block_index,completed=excluded.completed,data=excluded.data;end loop;
for a in select value from jsonb_array_elements(p_payload->'attempts') loop
insert into question_attempts values((a->>'id')::uuid,u,a->>'questionId',(a->>'correct')::boolean,(a->>'reactionCorrect')::boolean,(a->>'hints')::integer,a->>'mode',(a->>'at')::timestamptz,a) on conflict(id) do nothing;
if a->>'mode'='review' then
insert into review_history values((a->>'id')::uuid,u,a->>'questionId',(a->>'correct')::boolean,(a->>'at')::timestamptz) on conflict do nothing;
if (p_payload->'mistakes') ? (a->>'questionId') then insert into mistake_reviews values((a->>'id')::uuid,u,a->>'questionId',(a->>'correct')::boolean,(a->>'at')::timestamptz) on conflict do nothing;end if;
end if;end loop;
for r in select key,value from jsonb_each(p_payload->'mistakes') loop insert into mistakes values(u,r.key,r.value->>'status',(r.value->>'errors')::integer,r.value->>'errorType',r.value) on conflict(user_id,question_id) do update set status=excluded.status,error_count=excluded.error_count,error_type=excluded.error_type,data=excluded.data;end loop;
for r in select key,value from jsonb_each(p_payload->'reviews') loop insert into review_items values(u,r.key,(r.value->>'due')::timestamptz,(r.value->>'stage')::integer,(r.value->>'interval')::integer,r.value) on conflict(user_id,question_id) do update set due_at=excluded.due_at,stage=excluded.stage,interval_days=excluded.interval_days,data=excluded.data;end loop;
for r in select key,value from jsonb_each(p_scores) loop insert into mastery_scores values(u,r.key,(r.value::text)::integer,now()) on conflict(user_id,knowledge_point_id) do update set score=excluded.score,updated_at=now();end loop;
for a in select value from jsonb_array_elements(p_payload->'sessions') loop insert into study_sessions values((a->>'id')::uuid,u,(a->>'date')::date,(a->>'seconds')::integer) on conflict(user_id,study_date) do update set seconds=excluded.seconds;end loop;
insert into study_plans values(u,(p_payload->'plan'->>'days')::integer,(p_payload->'plan'->>'minutes')::integer,(p_payload->'plan'->>'start')::date) on conflict(user_id) do update set days=excluded.days,daily_minutes=excluded.daily_minutes,start_date=excluded.start_date;
insert into daily_tasks values(u,(now() at time zone 'Asia/Shanghai')::date,p_daily) on conflict(user_id,task_date) do update set data=excluded.data;
delete from favorites where user_id=u;insert into favorites select u,value from jsonb_array_elements_text(p_payload->'favorites');
insert into user_settings values(u,p_payload->'settings'->>'theme',p_payload->'settings') on conflict(user_id) do update set theme=excluded.theme,data=excluded.data;
update profiles set display_name=p_payload->'settings'->>'name' where id=u;
end;$$;
revoke all on function public.save_learning_state(jsonb,integer,jsonb,jsonb) from public;
grant execute on function public.save_learning_state(jsonb,integer,jsonb,jsonb) to authenticated;

-- Privileged catalog projection function. Only migrations and checked admin wrapper may call it.
create function public._apply_catalog(p jsonb) returns void language plpgsql security definer set search_path=public as $$
declare a jsonb;b jsonb;i integer;t text;
begin
for a in select value from jsonb_array_elements(p->'chapters') loop insert into chapters values(a->>'id',a->>'title',a) on conflict(id) do update set title=excluded.title,data=excluded.data;end loop;
for a in select value from jsonb_array_elements(p->'topics') loop insert into knowledge_points values(a->>'id',a->>'chapterId',a->>'title',(a->>'order')::integer,a) on conflict(id) do update set chapter_id=excluded.chapter_id,title=excluded.title,sort_order=excluded.sort_order,data=excluded.data;insert into lessons values(a->>'id',a->>'id',a->>'title') on conflict(id) do update set title=excluded.title;
delete from lesson_blocks where lesson_id=a->>'id';i:=0;for b in select value from jsonb_array_elements(a->'blocks') loop insert into lesson_blocks values(b->>'id',a->>'id',i,b->>'kind',b);i:=i+1;end loop;end loop;
delete from knowledge_dependencies;for a in select value from jsonb_array_elements(p->'topics') loop for t in select value from jsonb_array_elements_text(a->'prerequisites') loop insert into knowledge_dependencies values(a->>'id',t);end loop;end loop;
for a in select value from jsonb_array_elements(p->'patterns') loop insert into question_types values(a->>'id',a->>'title',a) on conflict(id) do update set title=excluded.title,data=excluded.data;end loop;
for a in select value from jsonb_array_elements(p->'questions') loop insert into questions values(a->>'id',a->>'topicId',a->>'typeId',(a->>'level')::integer,a->>'prompt',a) on conflict(id) do update set knowledge_point_id=excluded.knowledge_point_id,type_id=excluded.type_id,level=excluded.level,prompt=excluded.prompt,data=excluded.data;
delete from question_options where question_id=a->>'id';i:=0;for t in select value from jsonb_array_elements_text(coalesce(a->'options','[]')) loop insert into question_options values(a->>'id',i,t);i:=i+1;end loop;
delete from question_hints where question_id=a->>'id';i:=1;for t in select value from jsonb_array_elements_text(a->'hints') loop insert into question_hints values(a->>'id',i,t);i:=i+1;end loop;
insert into question_solutions values(a->>'id',a) on conflict(question_id) do update set data=excluded.data;end loop;
for a in select value from jsonb_array_elements(p->'formulas') loop insert into formulas values(a->>'id',a->>'topicId',a->>'name',a) on conflict(id) do update set knowledge_point_id=excluded.knowledge_point_id,name=excluded.name,data=excluded.data;end loop;
insert into content_catalog values(1,p,now()) on conflict(id) do update set payload=excluded.payload,updated_at=now();
end;$$;
revoke all on function public._apply_catalog(jsonb) from public,anon,authenticated;
create function public.save_content_catalog(p_payload jsonb) returns void language plpgsql security definer set search_path=public as $$ begin if not exists(select 1 from profiles where id=auth.uid() and is_admin) then raise exception 'FORBIDDEN';end if;perform public._apply_catalog(p_payload);end;$$;
revoke all on function public.save_content_catalog(jsonb) from public;
grant execute on function public.save_content_catalog(jsonb) to authenticated;
revoke all on function public.on_signup() from public,anon,authenticated;

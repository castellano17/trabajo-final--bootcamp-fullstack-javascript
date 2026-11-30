alter table public.reviews
  add column helpful_count integer not null default 0 check (helpful_count >= 0),
  add column comment_count integer not null default 0 check (comment_count >= 0);

drop trigger set_reviews_updated_at on public.reviews;

create trigger set_reviews_updated_at
  before update of rating, body on public.reviews
  for each row execute function private.set_updated_at();

drop trigger refresh_place_rating on public.reviews;

create trigger refresh_place_rating
  after insert or delete or update of rating, is_hidden, place_id on public.reviews
  for each row execute function private.refresh_place_rating();

update public.reviews
set
  helpful_count = (
    select count(*) from public.review_votes where review_votes.review_id = reviews.id
  ),
  comment_count = (
    select count(*) from public.comments where comments.review_id = reviews.id
  );

create function private.count_review_votes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.reviews
    set helpful_count = helpful_count + 1
    where id = new.review_id;
  else
    update public.reviews
    set helpful_count = helpful_count - 1
    where id = old.review_id;
  end if;

  return null;
end;
$$;

create trigger count_review_votes
  after insert or delete on public.review_votes
  for each row execute function private.count_review_votes();

create function private.count_review_comments()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.reviews
    set comment_count = comment_count + 1
    where id = new.review_id;
  else
    update public.reviews
    set comment_count = comment_count - 1
    where id = old.review_id;
  end if;

  return null;
end;
$$;

create trigger count_review_comments
  after insert or delete on public.comments
  for each row execute function private.count_review_comments();

create function public.profile_review_stats(target_user_id uuid)
returns table (
  review_count integer,
  helpful_count integer,
  photo_count integer,
  category_counts jsonb
)
language sql
stable
security invoker
set search_path = ''
as $$
  with visible_reviews as (
    select reviews.id, reviews.helpful_count, places.category
    from public.reviews
    join public.places on places.id = reviews.place_id
    where reviews.user_id = target_user_id
      and not reviews.is_hidden
  ),
  category_totals as (
    select visible_reviews.category, count(*)::integer as total
    from visible_reviews
    group by visible_reviews.category
  )
  select
    (select count(*)::integer from visible_reviews),
    (select coalesce(sum(visible_reviews.helpful_count), 0)::integer from visible_reviews),
    (
      select count(*)::integer
      from public.review_photos
      join visible_reviews on visible_reviews.id = review_photos.review_id
    ),
    (
      select coalesce(jsonb_object_agg(category_totals.category, category_totals.total), '{}'::jsonb)
      from category_totals
    )
$$;

create function public.top_reviewers(result_limit integer)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  review_count integer,
  helpful_count integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    profiles.id,
    profiles.display_name,
    profiles.avatar_url,
    count(*)::integer,
    sum(reviews.helpful_count)::integer
  from public.reviews
  join public.profiles on profiles.id = reviews.user_id
  where not reviews.is_hidden
  group by profiles.id, profiles.display_name, profiles.avatar_url
  having sum(reviews.helpful_count) > 0
  order by sum(reviews.helpful_count) desc, count(*) desc, profiles.display_name, profiles.id
  limit result_limit
$$;

revoke execute on function public.profile_review_stats(uuid) from public;
revoke execute on function public.top_reviewers(integer) from public;
grant execute on function public.profile_review_stats(uuid) to anon, authenticated;
grant execute on function public.top_reviewers(integer) to anon, authenticated;

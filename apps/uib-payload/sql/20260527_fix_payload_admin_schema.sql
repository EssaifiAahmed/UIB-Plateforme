-- Fix schema drift between the deployed Payload CMS config and the existing
-- Azure PostgreSQL payload schema. Safe to run more than once.

alter table payload.schools
  add column if not exists slug varchar;

create unique index if not exists schools_slug_idx
  on payload.schools using btree (slug);

alter table payload.news
  add column if not exists featured_in_hero boolean default false;

update payload.news
set featured_in_hero = false
where featured_in_hero is null;

alter table payload.site_configs
  add column if not exists announcement_bar_show boolean default false;

update payload.site_configs
set announcement_bar_show = false
where announcement_bar_show is null;

alter table payload.formations_rels
  add column if not exists sites_id integer;

create index if not exists formations_rels_sites_id_idx
  on payload.formations_rels using btree (sites_id);

do $$
begin
  alter table payload.formations_rels
    add constraint formations_rels_sites_fk
    foreign key (sites_id)
    references payload.sites(id)
    on delete cascade
    on update no action;
exception
  when duplicate_object then null;
end $$;

alter table payload.partners_rels
  add column if not exists sites_id integer;

create index if not exists partners_rels_sites_id_idx
  on payload.partners_rels using btree (sites_id);

do $$
begin
  alter table payload.partners_rels
    add constraint partners_rels_sites_fk
    foreign key (sites_id)
    references payload.sites(id)
    on delete cascade
    on update no action;
exception
  when duplicate_object then null;
end $$;

alter table payload.hero_slides
  drop constraint if exists hero_slides_site_id_schools_id_fk;

do $$
begin
  alter table payload.hero_slides
    add constraint hero_slides_site_id_sites_id_fk
    foreign key (site_id)
    references payload.sites(id)
    on delete set null
    on update no action;
exception
  when duplicate_object then null;
end $$;

alter table payload.notices
  drop constraint if exists notices_site_id_schools_id_fk;

do $$
begin
  alter table payload.notices
    add constraint notices_site_id_sites_id_fk
    foreign key (site_id)
    references payload.sites(id)
    on delete set null
    on update no action;
exception
  when duplicate_object then null;
end $$;

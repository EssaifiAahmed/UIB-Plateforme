begin;

-- Essaouira should only expose SupTech Sante.
-- Remove the SupTech Environnement campus links without touching Mohammedia
-- or SupTech Sante data.
with target_campus as (
  select id_campus
  from "Campus"
  where lower(coalesce(ville, '')) = 'essaouira'
     or lower(coalesce(nom, '')) like '%essaouira%'
),
env_school as (
  select id_ecole
  from "Ecole"
  where lower(nom) like '%environnement%'
     or lower(nom) like '%envi%'
),
env_departments as (
  select d.id_departement
  from "Departement" d
  join env_school e on e.id_ecole = d.ecole_id
)
delete from "DepartementCampus" dc
using target_campus c, env_departments d
where dc.campus_id = c.id_campus
  and dc.departement_id = d.id_departement;

with target_campus as (
  select id_campus
  from "Campus"
  where lower(coalesce(ville, '')) = 'essaouira'
     or lower(coalesce(nom, '')) like '%essaouira%'
),
env_school as (
  select id_ecole
  from "Ecole"
  where lower(nom) like '%environnement%'
     or lower(nom) like '%envi%'
)
delete from "EcoleCampus" ec
using target_campus c, env_school e
where ec.campus_id = c.id_campus
  and ec.ecole_id = e.id_ecole;

commit;

select
  c.ville as campus,
  e.nom as ecole,
  count(*) as departements_lies
from "DepartementCampus" dc
join "Campus" c on c.id_campus = dc.campus_id
join "Departement" d on d.id_departement = dc.departement_id
join "Ecole" e on e.id_ecole = d.ecole_id
where lower(coalesce(c.ville, '')) = 'essaouira'
   or lower(coalesce(c.nom, '')) like '%essaouira%'
group by c.ville, e.nom
order by e.nom;

/**
 * Seeds the `schools` and `formations` collections from the legacy static catalogue
 * that used to live in apps/UIB/src/data (formations.ts + formationDetails.ts).
 *
 * Idempotent:
 *   - schools are matched by `slug`, formations by `code`;
 *   - by default existing documents are only completed (empty fields are filled,
 *     school/site relations are merged) so edits made in the admin are never lost;
 *   - pass `--overwrite` to replace content fields with the legacy values.
 *
 * Usage (from apps/uib-payload):
 *   pnpm seed:formations
 *   pnpm seed:formations --overwrite
 *   pnpm seed:formations --dry-run
 */
import * as dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../../.env') })

import { getPayload, type Payload } from 'payload'

import type { School } from '../payload-types'

import { ecoles, type Ecole, type Formation as LegacyFormation } from '../seed/data/formations'
import { formationDetailsMap, type FormationDetails } from '../seed/data/formationDetails'

const OVERWRITE = process.argv.includes('--overwrite')
const DRY_RUN = process.argv.includes('--dry-run')

/** Site slugs that a school belongs to, based on its legacy slug prefix. */
const SCHOOL_SITE_BY_PREFIX: Array<[prefix: string, siteSlug: string]> = [
  ['sante-', 'suptech-sante'],
  ['info-', 'suptech-info'],
  ['envi-', 'suptech-environnement'],
]

/** The UIB portal site has been seeded under both slugs depending on the environment. */
const UIB_SITE_SLUGS = ['uib-website', 'uib']

/**
 * Schools already created in the admin use different slugs/names than the legacy catalogue.
 * They are matched (by slug, or by name + campus) so the seed reuses them instead of
 * creating duplicates.
 */
const SCHOOL_ALIASES: Record<string, { slugs: string[]; names: string[] }> = {
  'sante-mohammedia': { slugs: ['1'], names: ['Suptech Santé Mohammedia'] },
  'sante-essaouira': { slugs: ['STSESSA'], names: ['Suptech Santé Essaouira'] },
  'sante-sidi-bennour': { slugs: ['STSSIDIBENNOUR'], names: ['Suptech Santé Sidi Bennour'] },
  'envi-mohammedia': { slugs: ['STEMOHA'], names: ['Suptech Environnement Mohammedia'] },
  'envi-essaouira': { slugs: [], names: ['Suptech Environnement Essaouira'] },
  'info-mohammedia': {
    slugs: ['STIMOHA'],
    names: ['Suptech Sciences Informatiques Mohammedia', 'Suptech Informatique Mohammedia'],
  },
}

const normalizeName = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

type ID = number | string

const relationId = (value: unknown): ID | undefined => {
  if (value === null || value === undefined) return undefined
  if (typeof value === 'object') return (value as { id?: ID }).id
  return value as ID
}

const mergeIds = (existing: unknown, extra: ID[]): ID[] => {
  const current = (Array.isArray(existing) ? existing : [existing])
    .map(relationId)
    .filter((id): id is ID => id !== undefined)
  return Array.from(new Set([...current, ...extra].map(String))).map(
    (id) => current.find((c) => String(c) === id) ?? extra.find((e) => String(e) === id)!,
  )
}

const isEmpty = (value: unknown) =>
  value === null ||
  value === undefined ||
  value === '' ||
  (Array.isArray(value) && value.length === 0) ||
  (typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.values(value as Record<string, unknown>).every(
      (v) => v === null || v === undefined || v === '' || (typeof v === 'string' && v.length === 0),
    ))

/** Minimal Lexical editor state: one paragraph per non-empty line. */
const toLexical = (text: string) => ({
  root: {
    type: 'root',
    format: '' as const,
    indent: 0,
    version: 1,
    direction: 'ltr' as const,
    children: text
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({
        type: 'paragraph',
        format: '' as const,
        indent: 0,
        version: 1,
        direction: 'ltr' as const,
        textFormat: 0,
        textStyle: '',
        children: [{ type: 'text', text: line, detail: 0, format: 0, mode: 'normal', style: '', version: 1 }],
      })),
  },
})

const detailsToFields = (details?: FormationDetails) => {
  if (!details) return {}
  return {
    objectifs: details.objectifs ? toLexical(details.objectifs) : undefined,
    prerequis: details.prerequis.map((item) => ({ item })),
    debouches: details.debouches.map((item) => ({ item })),
    frais: { inscription: details.frais.inscription, scolarite: details.frais.scolarite },
    programme: details.programme.semestres.map((semestre) => ({
      nom: semestre.nom,
      modules: semestre.modules.map((nom) => ({ nom })),
    })),
  }
}

const loadSites = async (payload: Payload) => {
  const { docs } = await payload.find({ collection: 'sites', limit: 100, depth: 0, pagination: false })
  const bySlug = new Map(docs.map((site) => [site.slug, site.id as ID]))
  const uibSiteId = UIB_SITE_SLUGS.map((slug) => bySlug.get(slug)).find((id) => id !== undefined)

  if (uibSiteId === undefined) {
    throw new Error(
      `No UIB site found (expected one of: ${UIB_SITE_SLUGS.join(', ')}). Run the sites seed first.`,
    )
  }

  const sitesForSchool = (ecole: Ecole): { parent: ID; all: ID[] } => {
    const prefixMatch = SCHOOL_SITE_BY_PREFIX.find(([prefix]) => ecole.slug.startsWith(prefix))
    const schoolSiteId = prefixMatch ? bySlug.get(prefixMatch[1]) : undefined
    if (prefixMatch && schoolSiteId === undefined) {
      console.warn(`  ! Site "${prefixMatch[1]}" not found, ${ecole.slug} will only be attached to the UIB site.`)
    }
    const parent = schoolSiteId ?? uibSiteId
    return { parent, all: Array.from(new Set([parent, uibSiteId])) }
  }

  return { sitesForSchool }
}

const findExistingSchool = (schools: School[], ecole: Ecole): School | undefined => {
  const alias = SCHOOL_ALIASES[ecole.slug] ?? { slugs: [], names: [] }
  const slugs = new Set([ecole.slug, ...alias.slugs])
  const names = new Set([ecole.nom, ...alias.names].map(normalizeName))

  return (
    schools.find((school) => slugs.has(school.slug)) ??
    schools.find((school) => names.has(normalizeName(school.nom)) && school.campus === ecole.campus)
  )
}

const upsertSchool = async (
  payload: Payload,
  existingSchools: School[],
  ecole: Ecole,
  parentSite: ID,
): Promise<ID> => {
  const data = {
    nom: ecole.nom,
    slug: ecole.slug,
    type: 'school' as const,
    parentSite: parentSite as number,
    campus: ecole.campus,
    description: ecole.description,
    accentColor: ecole.accentColor,
    bgColor: ecole.bgColor,
    borderColor: ecole.borderColor,
  }

  const existing = findExistingSchool(existingSchools, ecole)

  if (!existing) {
    console.log(`  + school ${ecole.slug}`)
    if (DRY_RUN) return `dry-run:${ecole.slug}`
    const created = await payload.create({ collection: 'schools', data })
    return created.id
  }

  // Never rename an existing school (its slug/name may be referenced elsewhere); only fill content.
  const { nom: _nom, slug: _slug, ...content } = data
  const patch = OVERWRITE
    ? content
    : Object.fromEntries(
        Object.entries(content).filter(([key]) => isEmpty((existing as unknown as Record<string, unknown>)[key])),
      )

  const label = `${ecole.slug} -> existing "${existing.nom}" (slug ${existing.slug})`
  if (Object.keys(patch).length) {
    console.log(`  ~ school ${label} (${Object.keys(patch).join(', ')})`)
    if (!DRY_RUN) await payload.update({ collection: 'schools', id: existing.id, data: patch })
  } else {
    console.log(`  = school ${label}`)
  }
  return existing.id
}

type AggregatedFormation = {
  formation: LegacyFormation
  schoolIds: ID[]
  siteIds: ID[]
}

const upsertFormation = async (payload: Payload, { formation, schoolIds, siteIds }: AggregatedFormation) => {
  const content = {
    nom: formation.nom,
    code: formation.code,
    type: formation.type,
    modalite: formation.modalite ?? ('initiale' as const),
    duree: formation.duree,
    capacite: formation.capacite,
    departement: formation.departement,
    description: formation.description,
    ...detailsToFields(formationDetailsMap[formation.code]),
  }

  const { docs } = await payload.find({
    collection: 'formations',
    where: { code: { equals: formation.code } },
    limit: 1,
    depth: 0,
  })
  const existing = docs[0]

  if (!existing) {
    console.log(`  + formation ${formation.code}`)
    if (DRY_RUN) return 'created'
    await payload.create({
      collection: 'formations',
      data: { ...content, school: schoolIds as number[], site: siteIds as number[] },
    })
    return 'created'
  }

  const contentPatch = OVERWRITE
    ? content
    : Object.fromEntries(
        Object.entries(content).filter(
          ([key, value]) => value !== undefined && isEmpty((existing as unknown as Record<string, unknown>)[key]),
        ),
      )

  const mergedSchools = mergeIds(existing.school, schoolIds)
  const mergedSites = mergeIds(existing.site, siteIds)
  const relationsChanged =
    mergedSchools.length !== (existing.school?.length ?? 0) || mergedSites.length !== (existing.site?.length ?? 0)

  const patch: Record<string, unknown> = { ...contentPatch }
  if (relationsChanged) {
    patch.school = mergedSchools
    patch.site = mergedSites
  }

  if (!Object.keys(patch).length) {
    console.log(`  = formation ${formation.code}`)
    return 'unchanged'
  }

  console.log(`  ~ formation ${formation.code} (${Object.keys(patch).join(', ')})`)
  if (!DRY_RUN) await payload.update({ collection: 'formations', id: existing.id, data: patch })
  return 'updated'
}

const seed = async () => {
  let exitCode = 0
  try {
    const { default: config } = await import('../payload.config')
    const payload = await getPayload({ config })

    console.log(`Seeding schools & formations${OVERWRITE ? ' (overwrite)' : ''}${DRY_RUN ? ' (dry run)' : ''}...`)

    const { sitesForSchool } = await loadSites(payload)
    const { docs: existingSchools } = await payload.find({
      collection: 'schools',
      limit: 500,
      depth: 0,
      pagination: false,
    })

    // 1. Schools, and aggregate formations by code (same programme offered by several schools/campuses).
    const formationsByCode = new Map<string, AggregatedFormation>()

    for (const ecole of ecoles) {
      const sites = sitesForSchool(ecole)
      const schoolId = await upsertSchool(payload, existingSchools, ecole, sites.parent)

      for (const formation of ecole.formations) {
        const entry = formationsByCode.get(formation.code)
        if (entry) {
          entry.schoolIds = Array.from(new Set([...entry.schoolIds, schoolId]))
          entry.siteIds = Array.from(new Set([...entry.siteIds, ...sites.all]))
        } else {
          formationsByCode.set(formation.code, { formation, schoolIds: [schoolId], siteIds: sites.all })
        }
      }
    }

    // 2. Formations.
    const stats = { created: 0, updated: 0, unchanged: 0 }
    for (const entry of formationsByCode.values()) {
      stats[await upsertFormation(payload, entry)] += 1
    }

    const orphanDetails = Object.keys(formationDetailsMap).filter((code) => !formationsByCode.has(code))
    if (orphanDetails.length) {
      console.warn(`  ! Details without a matching formation (skipped): ${orphanDetails.join(', ')}`)
    }

    console.log(
      `Done. Formations: ${stats.created} created, ${stats.updated} updated, ${stats.unchanged} unchanged.`,
    )
  } catch (err) {
    console.error('Error seeding formations:', err)
    exitCode = 1
  }
  process.exit(exitCode)
}

seed()

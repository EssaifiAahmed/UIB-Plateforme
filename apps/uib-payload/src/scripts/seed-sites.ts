import * as dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../../.env') })

// Now import config and payload after env is loaded
import { getPayload } from 'payload'

const seed = async () => {
  try {
    const { default: config } = await import('../payload.config')
    const payload = await getPayload({ config })

    const sites = [
      { name: 'Suptech Santé', slug: 'suptech-sante', domain: 'localhost:5174' },
      { name: 'Suptech Info', slug: 'suptech-info', domain: 'localhost:5171' },
      { name: 'Suptech Environnement', slug: 'suptech-environnement', domain: 'localhost:5172' },
      { name: 'UIB', slug: 'uib', domain: 'localhost:5173' },
    ]

    console.log('Seeding sites...')

    for (const siteData of sites) {
      const existing = await payload.find({
        collection: 'sites',
        where: {
          domain: { equals: siteData.domain },
        },
      })

      if (existing.totalDocs === 0) {
        await payload.create({
          collection: 'sites',
          data: siteData,
        })
        console.log(`Created site: ${siteData.name} (${siteData.domain})`)
      } else {
        console.log(`Site already exists: ${siteData.name}`)
      }
    }

    console.log('Seeding completed.')
  } catch (err) {
    console.error('Error seeding sites:', err)
  }
  process.exit(0)
}

seed()

import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { News } from './collections/News'
import { Schools } from './collections/Schools'
import { Formations } from './collections/Formations'
import { Partners } from './collections/Partners'
import { HeroSlides } from './collections/HeroSlides'
import { Notices } from './collections/Notices'
import { Gallery } from './collections/Gallery'
import { SiteConfigs } from './collections/SiteConfigs'
import { Campuses } from './collections/Campuses'
import { Publications } from './collections/Publications'
import { LifeContent } from './collections/LifeContent'
import { Sites } from './collections/Sites'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Function to clean Prisma-specific query parameters from DATABASE_URL
// Payload's postgresAdapter doesn't like ?schema=... in the connection string
const getDatabaseUrl = () => {
  const url = process.env.DATABASE_URL || ''
  if (url.includes('?')) {
    const [base, query] = url.split('?')
    const params = new URLSearchParams(query)
    params.delete('schema')
    const cleanQuery = params.toString()
    return cleanQuery ? `${base}?${cleanQuery}` : base
  }
  return url
}

const shouldPush = () => {
  if (process.env.PAYLOAD_PUSH === 'true') return true
  if (process.env.PAYLOAD_PUSH === 'false') return false

  const url = process.env.DATABASE_URL || ''
  if (url.includes('erp_app_user')) {
    return false
  }
  return true
}

const getSchemaName = () => process.env.PAYLOAD_DB_SCHEMA || 'payload_v2'

const localAllowedOrigins = [
  'http://localhost:5171',
  'http://localhost:5172',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
  'http://localhost:5180',
  'http://127.0.0.1:5171',
  'http://127.0.0.1:5172',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5175',
  'http://127.0.0.1:5176',
  'http://127.0.0.1:5180',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]

const getAllowedOrigins = () => {
  const productionOrigins = (process.env.PAYLOAD_ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean)

  const deploymentOrigins = [
    process.env.PAYLOAD_PUBLIC_SERVER_URL,
    process.env.NEXT_PUBLIC_PAYLOAD_URL,
    process.env.WEBSITE_HOSTNAME ? `https://${process.env.WEBSITE_HOSTNAME}` : '',
  ]
    .map((origin) => origin?.trim().replace(/\/$/, ''))
    .filter((origin): origin is string => Boolean(origin))

  return Array.from(new Set([...localAllowedOrigins, ...productionOrigins, ...deploymentOrigins]))
}

const allowedOrigins = getAllowedOrigins()

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  cors: allowedOrigins,
  csrf: allowedOrigins,
  collections: [
    Users,
    Media,
    News,
    Schools,
    Formations,
    Partners,
    HeroSlides,
    Notices,
    Gallery,
    SiteConfigs,
    Campuses,
    Publications,
    LifeContent,
    Sites,
  ],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || 'YOUR_SECRET_HERE', // Fallback for dev, should be in .env
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: getDatabaseUrl(),
    },
    schemaName: getSchemaName(),
    push: shouldPush(),
  }),
  sharp,
  plugins: [],
})

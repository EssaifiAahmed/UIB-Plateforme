import type { CollectionConfig } from 'payload'

import { isAuthenticated, publicRead } from '../access/isAuthenticated'

export const Partners: CollectionConfig = {
  slug: 'partners',
  admin: {
    useAsTitle: 'name',
  },
  access: {
    read: publicRead,
    create: isAuthenticated,
    update: isAuthenticated,
    delete: isAuthenticated,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'site',
      type: 'relationship',
      relationTo: 'sites',
      required: true,
      hasMany: true,
      label: 'Site(s) / École(s) concernée(s)',
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'website',
      type: 'text',
      label: 'Site web du partenaire',
    },
    {
      name: 'category',
      type: 'select',
      options: [
        { label: 'Académique', value: 'academic' },
        { label: 'Industriel', value: 'industrial' },
        { label: 'Institutionnel', value: 'institutional' },
      ],
    },
  ],
}

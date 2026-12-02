import type { CollectionConfig } from 'payload'

import { isAuthenticated, publicRead } from '../access/isAuthenticated'

export const Gallery: CollectionConfig = {
  slug: 'gallery',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'updatedAt'],
  },
  access: {
    read: publicRead,
    create: isAuthenticated,
    update: isAuthenticated,
    delete: isAuthenticated,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'Titre de la photo',
    },
    {
      name: 'site',
      type: 'relationship',
      relationTo: 'schools',
      required: true,
      label: 'Site / École concernée',
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      required: true,
      label: 'Image',
    },
    {
      name: 'category',
      type: 'select',
      options: [
        { label: 'Campus', value: 'campus' },
        { label: 'Événements', value: 'evenements' },
        { label: 'Étudiants', value: 'etudiants' },
        { label: 'Infrastructures', value: 'infrastructures' },
      ],
      label: 'Catégorie',
    },
  ],
}

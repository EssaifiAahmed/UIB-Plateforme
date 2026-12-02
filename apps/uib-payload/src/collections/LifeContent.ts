import type { CollectionConfig } from 'payload'

import { isAuthenticated, publicRead } from '../access/isAuthenticated'

export const LifeContent: CollectionConfig = {
  slug: 'life-content',
  admin: {
    useAsTitle: 'title',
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
      label: 'Titre de la section',
    },
    {
      name: 'site',
      type: 'relationship',
      relationTo: 'sites',
      required: true,
      label: 'Rattacher au Site',
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: [
        { label: 'Vie Étudiante', value: 'student-life' },
        { label: 'Vie Académique', value: 'academic-life' },
        { label: 'Campus', value: 'campus' },
        { label: 'Infrastructure', value: 'infrastructure' },
      ],
      label: 'Type de contenu',
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: 'Image illustrative',
    },
    {
      name: 'content',
      type: 'richText',
      label: 'Contenu détaillé',
    },
    {
      name: 'features',
      type: 'array',
      label: 'Points clés / Services',
      fields: [
        {
          name: 'title',
          type: 'text',
        },
        {
          name: 'description',
          type: 'textarea',
        },
      ],
    },
  ],
}

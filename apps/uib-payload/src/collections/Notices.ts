import type { CollectionConfig } from 'payload'

import { isAuthenticated, publicRead } from '../access/isAuthenticated'

export const Notices: CollectionConfig = {
  slug: 'notices',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'type', 'date'],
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
      label: 'Titre de l\'avis',
    },
    {
      name: 'site',
      type: 'relationship',
      relationTo: 'sites',
      required: true,
      label: 'Site / École concernée',
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      label: 'Slug (URL personnalisée)',
      admin: {
        description: 'Identifiant unique pour l\'URL.',
      },
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      label: 'Type d\'avis',
      options: [
        { label: 'Urgent', value: 'Urgent' },
        { label: 'Information', value: 'Information' },
        { label: 'Santé', value: 'Santé' },
        { label: 'Académie', value: 'Académie' },
      ],
    },
    {
      name: 'date',
      type: 'date',
      required: true,
      label: 'Date de l\'avis',
      admin: {
        date: {
          pickerAppearance: 'dayOnly',
          displayFormat: 'dd MMMM yyyy',
        },
      },
    },
    {
      name: 'shortContent',
      type: 'textarea',
      required: true,
      label: 'Résumé court',
      maxLength: 200,
    },
    {
      name: 'content',
      type: 'richText',
      label: 'Contenu détaillé',
    },
  ],
}

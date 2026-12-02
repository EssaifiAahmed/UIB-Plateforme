import type { CollectionConfig } from 'payload'

import { isAuthenticated, publicRead } from '../access/isAuthenticated'

export const News: CollectionConfig = {
  slug: 'news',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'date', 'category'],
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
      label: 'Titre de l\'actualité',
    },
    {
      name: 'site',
      type: 'relationship',
      relationTo: 'sites',
      required: true,
      label: 'Publier sur le Site',
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      label: 'Slug (URL personnalisée, ex: signature-partenariat)',
      admin: {
        description: 'Ceci sera utilisé dans l\'adresse de la page (URL).',
      },
    },
    {
      name: 'date',
      type: 'date',
      required: true,
      label: 'Date de publication',
      admin: {
        date: {
          pickerAppearance: 'dayOnly',
          displayFormat: 'dd MMMM yyyy',
        },
      },
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      label: 'Catégorie',
      options: [
        { label: 'Partenariat', value: 'Partenariat' },
        { label: 'Campus', value: 'Campus' },
        { label: 'Vie Étudiante', value: 'Vie Étudiante' },
        { label: 'Événement', value: 'Événement' },
      ],
    },
    {
      name: 'featuredInHero',
      type: 'checkbox',
      label: 'Mettre à la une dans le carrousel principal (Hero)',
      defaultValue: false,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      required: true,
      label: 'Image de couverture',
    },
    {
      name: 'excerpt',
      type: 'textarea',
      required: true,
      label: 'Extrait / Résumé',
      maxLength: 300,
    },
    {
      name: 'content',
      type: 'richText',
      label: 'Contenu complet',
    },
  ],
}

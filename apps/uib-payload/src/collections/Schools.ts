import type { CollectionConfig } from 'payload'

import { isAuthenticated, publicRead } from '../access/isAuthenticated'

export const Schools: CollectionConfig = {
  slug: 'schools',
  admin: {
    useAsTitle: 'nom',
  },
  access: {
    read: publicRead,
    create: isAuthenticated,
    update: isAuthenticated,
    delete: isAuthenticated,
  },
  fields: [
    {
      name: 'nom',
      type: 'text',
      required: true,
      label: 'Nom de l\'entité (ex: Suptech Santé Mohammedia)',
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      label: 'Slug (URL personnalisée)',
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: [
        { label: 'Université', value: 'university' },
        { label: 'École', value: 'school' },
        { label: 'Institut', value: 'institute' },
      ],
      label: 'Type d\'entité',
    },
    {
      name: 'parentSite',
      type: 'relationship',
      relationTo: 'sites',
      required: true,
      label: 'Appartient au Site',
    },
    {
      name: 'campus',
      type: 'select',
      required: true,
      options: [
        { label: 'Mohammedia', value: 'Mohammedia' },
        { label: 'Essaouira', value: 'Essaouira' },
        { label: 'Sidi Bennour', value: 'Sidi Bennour' },
        { label: 'Rabat', value: 'Rabat' },
        { label: 'Casablanca', value: 'Casablanca' },
        { label: 'Fqih Ben Saleh', value: 'Fqih Ben Saleh' },
      ],
      label: 'Emplacement (Ville)',
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      label: 'Logo de l\'école',
    },
    {
      name: 'description',
      type: 'textarea',
      label: 'Description',
    },
    {
      name: 'externalUrl',
      type: 'text',
      label: 'URL du site externe (si applicable)',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'accentColor',
          type: 'text',
          label: 'Couleur Accent (ex: text-[#00599C])',
          defaultValue: 'text-[#00599C]',
        },
        {
          name: 'bgColor',
          type: 'text',
          label: 'Couleur Fond (ex: bg-blue-50)',
          defaultValue: 'bg-blue-50',
        },
        {
          name: 'borderColor',
          type: 'text',
          label: 'Couleur Bordure (ex: border-blue-200)',
          defaultValue: 'border-blue-200',
        },
      ],
    },
  ],
}

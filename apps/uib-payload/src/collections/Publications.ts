import type { CollectionConfig } from 'payload'

import { isAuthenticated, publicRead } from '../access/isAuthenticated'

export const Publications: CollectionConfig = {
  slug: 'publications',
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
      label: 'Titre de la publication',
    },
    {
      name: 'authors',
      type: 'text',
      required: true,
      label: 'Auteurs',
    },
    {
      name: 'journal',
      type: 'text',
      label: 'Journal / Revue',
    },
    {
      name: 'date',
      type: 'text',
      label: 'Date (ex: Novembre 2025)',
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      options: [
        { label: 'Santé & IA', value: 'Santé & IA' },
        { label: 'Environnement', value: 'Environnement' },
        { label: 'Ingénierie', value: 'Ingénierie' },
        { label: 'Informatique Médicale', value: 'Informatique Médicale' },
      ],
      label: 'Catégorie',
    },
    {
      name: 'excerpt',
      type: 'textarea',
      label: 'Résumé court',
    },
    {
      name: 'pdf',
      type: 'upload',
      relationTo: 'media',
      label: 'Fichier PDF',
    },
  ],
}

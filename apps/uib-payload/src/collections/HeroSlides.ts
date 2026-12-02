import type { CollectionConfig } from 'payload'

import { isAuthenticated, publicRead } from '../access/isAuthenticated'

export const HeroSlides: CollectionConfig = {
  slug: 'hero-slides',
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
    },
    {
      name: 'site',
      type: 'relationship',
      relationTo: 'sites',
      required: true,
      label: 'Site / École concernée',
    },
    {
      name: 'subtitle',
      type: 'textarea',
    },
    {
      name: 'backgroundImage',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'ctaText',
          type: 'text',
          label: 'Texte du bouton principal',
        },
        {
          name: 'ctaLink',
          type: 'text',
          label: 'Lien du bouton principal',
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'cta2Text',
          type: 'text',
          label: 'Texte du bouton secondaire',
        },
        {
          name: 'cta2Link',
          type: 'text',
          label: 'Lien du bouton secondaire',
        },
      ],
    },
    {
      name: 'order',
      type: 'number',
      admin: {
        position: 'sidebar',
      },
    },
  ],
}

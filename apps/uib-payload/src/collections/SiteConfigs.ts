import type { CollectionConfig } from 'payload'

import { isAuthenticated, publicRead } from '../access/isAuthenticated'

export const SiteConfigs: CollectionConfig = {
  slug: 'site-configs',
  admin: {
    useAsTitle: 'site',
    group: 'Configuration',
  },
  access: {
    read: publicRead,
    create: isAuthenticated,
    update: isAuthenticated,
    delete: isAuthenticated,
  },
  fields: [
    {
      name: 'site',
      type: 'relationship',
      relationTo: 'sites',
      required: true,
      unique: true,
      label: 'Plateforme / Site rattaché',
    },
    {
      name: 'announcementBar',
      type: 'group',
      label: 'Barre d\'annonce',
      fields: [
        {
          name: 'show',
          type: 'checkbox',
          label: 'Afficher la barre d\'annonce',
          defaultValue: true,
        },
        {
          name: 'text',
          type: 'text',
          label: 'Texte de l\'annonce',
        },
        {
          name: 'linkText',
          type: 'text',
          label: 'Texte du lien (optionnel)',
        },
        {
          name: 'linkUrl',
          type: 'text',
          label: 'URL du lien',
        },
      ],
    },
    {
      name: 'footer',
      type: 'group',
      label: 'Bas de page (Footer)',
      fields: [
        {
          name: 'address',
          type: 'textarea',
          label: 'Adresse',
        },
        {
          name: 'phone',
          type: 'text',
          label: 'Téléphone',
        },
        {
          name: 'email',
          type: 'text',
          label: 'Email de contact',
        },
        {
          name: 'socialLinks',
          type: 'array',
          label: 'Réseaux Sociaux',
          fields: [
            {
              name: 'platform',
              type: 'select',
              options: [
                { label: 'Facebook', value: 'facebook' },
                { label: 'Instagram', value: 'instagram' },
                { label: 'LinkedIn', value: 'linkedin' },
                { label: 'Twitter', value: 'twitter' },
              ],
            },
            {
              name: 'url',
              type: 'text',
              label: 'URL du profil',
            },
          ],
        },
      ],
    },
  ],
}

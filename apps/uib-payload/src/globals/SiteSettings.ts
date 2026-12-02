import type { GlobalConfig } from 'payload'

import { isAuthenticated, publicRead } from '../access/isAuthenticated'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  admin: {
    group: 'Configuration',
  },
  access: {
    read: publicRead,
    update: isAuthenticated,
  },
  fields: [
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
  ],
}

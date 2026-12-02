import type { CollectionConfig } from 'payload'

import { isAuthenticated, publicRead } from '../access/isAuthenticated'

export const Campuses: CollectionConfig = {
  slug: 'campuses',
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
      label: 'Nom du Campus',
    },
    {
      name: 'city',
      type: 'text',
      required: true,
      label: 'Ville',
    },
    {
      name: 'description',
      type: 'textarea',
      required: true,
      label: 'Description du Campus',
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      required: true,
      label: 'Image du Campus',
    },
    {
      name: 'features',
      type: 'array',
      label: 'Points forts / Infrastructures',
      fields: [
        {
          name: 'item',
          type: 'text',
        },
      ],
    },
    {
      name: 'mapLink',
      type: 'text',
      label: 'Lien Google Maps (Itinéraire)',
    },
    {
      name: 'locationCoords',
      type: 'group',
      label: 'Coordonnées sur la carte (Maroc)',
      fields: [
        {
          name: 'top',
          type: 'text',
          label: 'Position Top (ex: 140px)',
        },
        {
          name: 'left',
          type: 'text',
          label: 'Position Left (ex: 215px)',
        },
      ],
    },
  ],
}

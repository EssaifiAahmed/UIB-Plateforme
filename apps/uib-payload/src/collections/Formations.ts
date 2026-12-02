import type { CollectionConfig } from 'payload'

import { isAuthenticated, publicRead } from '../access/isAuthenticated'

export const Formations: CollectionConfig = {
  slug: 'formations',
  admin: {
    useAsTitle: 'nom',
    defaultColumns: ['nom', 'code', 'type', 'school'],
  },
  access: {
    read: publicRead,
    create: isAuthenticated,
    update: isAuthenticated,
    delete: isAuthenticated,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Informations Générales',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'nom',
                  type: 'text',
                  required: true,
                  label: 'Nom de la formation',
                },
                {
                  name: 'code',
                  type: 'text',
                  required: true,
                  unique: true,
                  label: 'Code unique (ex: ING-GBM)',
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'type',
                  type: 'select',
                  required: true,
                  options: [
                    { label: 'Licence', value: 'LICENCE' },
                    { label: 'Master', value: 'MASTER' },
                    { label: 'Cycle Ingénieur', value: 'CYCLE_INGENIEUR' },
                    { label: 'Classe Prépa', value: 'CLASSE_PREPA' },
                  ],
                },
                {
                  name: 'modalite',
                  type: 'select',
                  defaultValue: 'initiale',
                  options: [
                    { label: 'Initiale', value: 'initiale' },
                    { label: 'Continue', value: 'continue' },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'duree', type: 'number', label: 'Durée (années)' },
                { name: 'capacite', type: 'number', label: 'Capacité' },
              ],
            },
            {
              name: 'school',
              type: 'relationship',
              relationTo: 'schools',
              required: true,
              hasMany: true,
              label: 'École(s) / Entité(s) rattachée(s)',
            },
            {
              name: 'site',
              type: 'relationship',
              relationTo: 'sites',
              required: true,
              hasMany: true,
              label: 'Visible sur le(s) site(s)',
            },
            {
              name: 'departement',
              type: 'text',
              label: 'Département',
            },
            {
              name: 'description',
              type: 'textarea',
              label: 'Description courte (liste)',
            },
          ],
        },
        {
          label: 'Détails de la Formation',
          fields: [
            {
              name: 'objectifs',
              type: 'richText',
              label: 'Objectifs de la formation',
            },
            {
              name: 'prerequis',
              type: 'array',
              label: 'Prérequis',
              fields: [{ name: 'item', type: 'text' }],
            },
            {
              name: 'debouches',
              type: 'array',
              label: 'Débouchés professionnels',
              fields: [{ name: 'item', type: 'text' }],
            },
            {
              name: 'frais',
              type: 'group',
              label: 'Frais de scolarité',
              fields: [
                { name: 'inscription', type: 'text', label: 'Frais d\'inscription' },
                { name: 'scolarite', type: 'text', label: 'Frais de scolarité' },
              ],
            },
          ],
        },
        {
          label: 'Programme / Semestres',
          fields: [
            {
              name: 'programme',
              type: 'array',
              label: 'Semestres',
              fields: [
                { name: 'nom', type: 'text', label: 'Nom du semestre (ex: Semestre 1)' },
                {
                  name: 'modules',
                  type: 'array',
                  label: 'Modules',
                  fields: [{ name: 'nom', type: 'text' }],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}

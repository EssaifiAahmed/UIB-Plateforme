// Programs have been moved to Payload CMS

export const stats = [
  { value: 17, suffix: '+', label: 'Préfectures au Maroc' },
  { value: 50, suffix: '+', label: 'Partenaires' },
  { value: 100, suffix: '+', label: 'Experts' },
  { value: 8, suffix: '', label: 'Filières' },
];

export const navLinks = [
  { name: 'Accueil', path: '/' },
  {
    name: 'Formations',
    path: '/formations',
    submenu: [
      { name: 'Formation Initiale', items: [
        { name: 'Classes Préparatoires', path: '/formations/classes-preparatoires' },
        { name: 'Génie Informatique – SI', path: '/formations/genie-informatique-si' },
        { name: 'Cybersécurité & Cyberdéfense', path: '/formations/genie-informatique-cybersecurite' },
        { name: 'Licence TD & IA', path: '/formations/licence-transformation-digitale-ia' },
        { name: 'Licence MIAGE', path: '/formations/licence-miage' },
        { name: 'Licence Cybersécurité', path: '/formations/licence-cybersecurite' },
        { name: 'Master IA & Data Science', path: '/formations/master-ia-data-science' },
        { name: 'Master Cybersécurité', path: '/formations/master-cybersecurite' },
      ]},
      { name: 'Formation Continue', items: [
        { name: 'Programmes sur mesure', path: '/formations' },
        { name: 'Contactez-nous', path: '/contact' },
      ]},
    ]
  },
  { name: 'À Propos', path: '/a-propos' },
  { name: 'Pré-inscription', href: 'http://localhost:5173/inscription' },
  { name: 'Vie Étudiante', path: '/vie-etudiante' },
  { name: 'Actualités', path: '/actualites' },
  { name: 'Contact', path: '/contact' },
];

// News items have been moved to Payload CMS

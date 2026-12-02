// Programs and News items have been moved to the Payload CMS

export const stats = [
  { value: 17, suffix: '+', label: 'Préfectures au Maroc' },
  { value: 50, suffix: '+', label: 'Partenaires' },
  { value: 100, suffix: '+', label: 'Experts' },
  { value: 11, suffix: '', label: 'Filières' },
];

export const navLinks = [
  { name: 'Accueil', path: '/' },
  {
    name: 'Formations',
    path: '/formations',
    submenu: [
      { name: 'Formation Initiale', items: [
        { name: 'Classes Préparatoires 1ère Année', path: '/formations/classes-preparatoires-1' },
        { name: 'Classes Préparatoires 2ème Année', path: '/formations/classes-preparatoires-2' },
        { name: 'GASTE', path: '/formations/gaste' },
        { name: 'QHSE', path: '/formations/qhse' },
        { name: 'Énergies Renouvelables', path: '/formations/ter' },
        { name: 'Gestion du Littoral', path: '/formations/gilvh' },
        { name: 'Plongée Sous-Marine', path: '/formations/mspms' },
        { name: 'Ingénieur GEE', path: '/formations/ci-gee' },
        { name: 'Ingénieur GDSE', path: '/formations/ci-gdse' },
        { name: 'Master GEAAH', path: '/formations/geaah' },
        { name: 'Master IMSI', path: '/formations/imsi' },
      ]},
      { name: 'Formation Continue', items: [
        { name: 'GASTE (Bac+3)', path: '/formations/gaste' },
        { name: 'QHSE (Bac+3)', path: '/formations/qhse' },
        { name: 'TER (Bac+3)', path: '/formations/ter' },
        { name: 'GEAAH (Bac+5)', path: '/formations/geaah' },
      ]},
    ],
  },
  { name: 'À Propos', path: '/a-propos' },
  { name: 'Pré-inscription', href: 'http://localhost:5173/inscription' },
  { name: 'Campus', path: '/campus' },
  { name: 'Vie Académique', path: '/vie-academique' },
  { name: 'Actualités', path: '/actualites' },
  { name: 'Contact', path: '/contact' },
];

// News items have been moved to Payload CMS

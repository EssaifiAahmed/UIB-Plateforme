import { motion } from 'framer-motion';
import { GraduationCap, Sparkles, Zap, Star } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { fetchNotices } from '../lib/api';

export default function AnnouncementBar() {
  const { data: notices = [], isLoading } = useQuery({
    queryKey: ['notices'],
    queryFn: fetchNotices
  });

  const defaultItems = [
    { icon: GraduationCap, text: 'Inscriptions ouvertes 2025–2026' },
    { icon: Sparkles, text: 'Bourses jusqu\'à 100%' },
    { icon: Zap, text: 'IA · Cybersécurité · Transformation Digitale' },
    { icon: Star, text: '17+ préfectures au Maroc' },
    { icon: GraduationCap, text: 'Diplôme d\'ingénieur d\'État' },
    { icon: Sparkles, text: '50+ partenaires industriels' },
  ];

  const getIconForType = (type) => {
    switch (type) {
      case 'Urgent': return Zap;
      case 'Académie': return GraduationCap;
      case 'Santé': return Star;
      default: return Sparkles;
    }
  };

  const items = notices.length > 0 
    ? notices.map(notice => ({
        icon: getIconForType(notice.type),
        text: notice.title
      }))
    : defaultItems;

  // Clone items multiple times to ensure smooth infinite scroll
  const marqueeContent = [...items, ...items, ...items, ...items, ...items];

  return (
    <div className="relative overflow-hidden py-3 bg-gradient-to-r from-surface-950 via-primary-900 to-surface-950">
      {/* Glassmorphism overlays */}
      <div className="absolute inset-0 bg-gradient-to-r from-surface-950 via-transparent to-surface-950 z-10 pointer-events-none" />
      <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-surface-950 to-transparent z-20 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-surface-950 to-transparent z-20 pointer-events-none" />
      
      {/* Glow effect */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-1/2 left-1/4 w-32 h-8 bg-accent-500/40 rounded-full blur-2xl -translate-y-1/2" />
        <div className="absolute top-1/2 right-1/3 w-24 h-6 bg-primary-400/30 rounded-full blur-xl -translate-y-1/2" />
      </div>

      <motion.div
        className="flex items-center gap-12 whitespace-nowrap"
        animate={{ x: ['0%', '-33.333%'] }}
        transition={{
          x: {
            repeat: Infinity,
            repeatType: 'loop',
            duration: 40,
            ease: 'linear',
          },
        }}
      >
        {marqueeContent.map((item, index) => (
          <div key={index} className="flex items-center gap-3 px-2">
            <div className="w-6 h-6 rounded-md bg-white/10 flex items-center justify-center backdrop-blur-sm">
              <item.icon className="w-3.5 h-3.5 text-accent-400" />
            </div>
            <span className="text-xs sm:text-sm font-medium text-white/80 tracking-wide">
              {item.text}
            </span>
            <span className="w-1 h-1 rounded-full bg-accent-500/60 ml-6" />
          </div>
        ))}
      </motion.div>
    </div>
  );
}

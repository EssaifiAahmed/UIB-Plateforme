import { motion } from 'framer-motion';
import { Award, Users, BookOpen } from 'lucide-react';

const images = {
  main: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80',
  secondary: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=800&q=80',
  accent: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=600&q=80',
};

export default function HeroImages() {
  return (
    <div className="relative w-full h-[380px] sm:h-[440px] lg:h-[480px]">
      {/* Main image - large, editorial */}
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, delay: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="absolute top-0 right-0 w-[75%] h-[75%] z-10"
      >
        <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-2xl shadow-black/30 group">
          <img
            src={images.main}
            alt="Étudiants en ingénierie collaborant sur un projet"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="eager"
          />
          {/* Subtle gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-primary-900/40 via-transparent to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-primary-900/20 to-transparent" />

          {/* Floating badge */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 1 }}
            className="absolute top-5 right-5 bg-white/90 backdrop-blur-md rounded-xl px-4 py-2.5 shadow-lg border border-white/50"
          >
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center">
                <Award className="w-4 h-4 text-primary-600" />
              </div>
              <div>
                <p className="text-xs font-bold text-surface-900 leading-none">Diplôme</p>
                <p className="text-[10px] text-surface-500">Ingénieur d'État</p>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Secondary image - overlapping bottom-left */}
      <motion.div
        initial={{ opacity: 0, y: 40, x: -20 }}
        animate={{ opacity: 1, y: 0, x: 0 }}
        transition={{ duration: 0.8, delay: 0.55, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="absolute bottom-0 left-0 w-[55%] h-[55%] z-20"
      >
        <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-2xl shadow-black/25 group border-4 border-white/10">
          <img
            src={images.secondary}
            alt="Étudiante travaillant dans un laboratoire d'innovation technologique"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface-900/30 to-transparent" />

          {/* Stats mini-badge */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 1.2 }}
            className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-md rounded-xl p-3 shadow-lg border border-white/50"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-accent-500" />
                <span className="text-xs font-semibold text-surface-800">100+ Experts</span>
              </div>
              <div className="w-px h-4 bg-surface-200" />
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary-500" />
                <span className="text-xs font-semibold text-surface-800">8 Filières</span>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Accent image - small, floating top-left */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, delay: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="absolute top-[10%] left-[5%] w-[30%] h-[30%] z-5"
      >
        <div className="relative w-full h-full rounded-xl overflow-hidden shadow-xl shadow-black/15 group border-2 border-white/10">
          <img
            src={images.accent}
            alt="Programmation et développement logiciel"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-primary-900/10" />
        </div>
      </motion.div>

      {/* Decorative elements */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.3 }}
      >
        {/* Dot grid pattern */}
        <div className="absolute -top-4 -right-4 w-20 h-20 z-0 opacity-30"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '8px 8px',
          }}
        />
        {/* Accent line */}
        <div className="absolute top-[35%] -left-3 w-8 h-1 bg-accent-500 rounded-full z-30" />
        <div className="absolute top-[37%] -left-3 w-5 h-1 bg-primary-400 rounded-full z-30" />
      </motion.div>
    </div>
  );
}

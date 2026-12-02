import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import AnnouncementBar from './AnnouncementBar';
import HeroImages from './HeroCards';

export default function Hero() {
  return (
    <section className="relative min-h-screen flex flex-col overflow-hidden" id="hero">
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-surface-950 via-primary-900 to-primary-950" />
        {/* Soft ambient glow */}
        <div className="absolute top-1/3 left-1/4 w-[500px] h-[500px] bg-primary-500/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/3 w-[400px] h-[400px] bg-accent-500/8 rounded-full blur-[100px]" />
        {/* Subtle dot pattern */}
        <div className="absolute inset-0 bg-hero-pattern opacity-30" />
        {/* Bottom fade to white */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white to-transparent" />
      </div>

      {/* Announcement Bar */}
      <div className="relative z-20 pt-20">
        <AnnouncementBar />
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 flex items-center">
        <div className="container-custom section-padding w-full py-16 lg:py-0">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left: Text */}
            <div className="max-w-xl">
              {/* Overline */}
              <motion.p
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-sm font-semibold uppercase tracking-widest text-accent-400 mb-5"
              >
                École d'Ingénieurs — Maroc
              </motion.p>

              {/* Heading */}
              <motion.h1
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.1 }}
                className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-white leading-[1.08] mb-7"
              >
                Formez-vous aux{' '}
                <span className="relative inline-block">
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-accent-400 to-accent-300">
                    métiers du futur
                  </span>
                </span>
              </motion.h1>

              {/* Description */}
              <motion.p
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.25 }}
                className="text-base sm:text-lg text-white/60 leading-relaxed mb-10 max-w-lg"
              >
                Intelligence Artificielle, Cybersécurité et Transformation Digitale.
                Diplômes d'ingénieur d'État, de Master et de Licence.
              </motion.p>

              {/* CTAs */}
              <motion.div
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.4 }}
                className="flex flex-wrap gap-4 mb-14"
              >
                <Link
                  to="/formations"
                  className="btn-accent flex items-center gap-2 text-base !px-9 !py-4"
                  id="hero-cta-formations"
                >
                  Nos Formations
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link
                  to="/a-propos"
                  className="inline-flex items-center gap-2 px-9 py-4 rounded-xl bg-white/8 border border-white/15 text-white font-semibold text-base hover:bg-white/15 transition-all duration-300"
                  id="hero-cta-about"
                >
                  Découvrir SupTech
                </Link>
              </motion.div>

              {/* Trust indicators */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.7, delay: 0.6 }}
                className="flex items-center gap-8 pt-8 border-t border-white/10"
              >
                {[
                  { value: '17+', label: 'Préfectures' },
                  { value: '50+', label: 'Partenaires' },
                  { value: '100+', label: 'Experts' },
                ].map((item) => (
                  <div key={item.label}>
                    <p className="font-display text-2xl font-bold text-white">{item.value}</p>
                    <p className="text-xs text-white/40 mt-0.5">{item.label}</p>
                  </div>
                ))}
              </motion.div>
            </div>

            {/* Right: Editorial Image Composition */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.3 }}
              className="hidden lg:block"
            >
              <HeroImages />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10"
      >
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-6 h-10 rounded-full border-2 border-white/20 flex justify-center pt-2"
        >
          <div className="w-1 h-2 rounded-full bg-white/40" />
        </motion.div>
      </motion.div>
    </section>
  );
}

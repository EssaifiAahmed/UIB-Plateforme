import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

export default function ProgramCard({ program, index = 0 }) {
  const Icon = program.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
    >
      <Link
        to={`/formations/${program.id}`}
        className="group block card-base p-0 hover-lift h-full"
        id={`program-card-${program.id}`}
      >
        {/* Image */}
        <div className="relative h-44 overflow-hidden">
          {program.image ? (
            <img
              src={program.image}
              alt={program.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              loading="lazy"
            />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${program.color}`} />
          )}
          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
          {/* Cycle badge */}
          <span className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg bg-white/90 backdrop-blur-sm text-surface-700">
            {program.cycle}
          </span>
          {/* Icon */}
          <div className={`absolute bottom-3 right-3 w-10 h-10 rounded-xl ${program.bgColor} flex items-center justify-center shadow-lg`}>
            <Icon className={`w-5 h-5 ${program.textColor}`} />
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          <h3 className="font-display text-lg font-bold text-surface-900 mb-2 group-hover:text-primary-600 transition-colors duration-300 leading-tight">
            {program.title}
          </h3>
          <p className="text-sm text-surface-500 leading-relaxed mb-4 line-clamp-2">
            {program.description}
          </p>
          <div className="flex items-center justify-between pt-4 border-t border-surface-100">
            <span className="text-xs font-medium text-surface-400">
              Durée: {program.duration}
            </span>
            <span className="flex items-center gap-1.5 text-sm font-semibold text-primary-500 group-hover:text-primary-600 transition-colors">
              Découvrir
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

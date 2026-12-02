import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, ArrowRight } from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';
import { useQuery } from '@tanstack/react-query';
import { fetchNews, getImageUrl } from '../lib/api';

const categoryColors = {
  'Inscription': 'bg-blue-50 text-blue-600',
  'Partenariat': 'bg-green-50 text-green-600',
  'Événement': 'bg-purple-50 text-purple-600',
  'Bourse': 'bg-amber-50 text-amber-600',
};

export default function News() {
  const { data: newsItems = [], isLoading } = useQuery({
    queryKey: ['news'],
    queryFn: fetchNews
  });

  const getCategoryFromType = (type) => {
    switch(type) {
      case 'Urgent': return 'Inscription';
      case 'Information': return 'Événement';
      case 'Santé': return 'Santé';
      case 'Académie': return 'Partenariat';
      default: return 'Information';
    }
  };

  const mappedNews = newsItems.map(item => ({
    ...item,
    id: item.id,
    title: item.title,
    excerpt: item.excerpt || item.description || item.shortContent,
    date: item.date,
    category: item.category || getCategoryFromType(item.type),
    image: getImageUrl(item.image) || "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800"
  }));

  return (
    <main>
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 gradient-bg" />
        <div className="absolute inset-0 bg-hero-pattern opacity-30" />
        <div className="container-custom section-padding relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-300 mb-4">Actualités</span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6">Actualités & <span className="text-primary-300">Événements</span></h1>
            <p className="text-lg text-white/70 max-w-2xl">Restez informé des dernières nouvelles de SupTech Environnement.</p>
          </motion.div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
      </section>

      <section className="py-24 bg-white">
        <div className="container-custom section-padding">
          <div className="grid md:grid-cols-2 gap-8">
            {isLoading ? (
                <div className="col-span-full text-center py-12 text-surface-500 font-medium">Chargement des actualités...</div>
            ) : mappedNews.length === 0 ? (
                <div className="col-span-full text-center py-12 text-surface-500 font-medium">Aucune actualité trouvée.</div>
            ) : mappedNews.map((item, i) => (
              <ScrollReveal key={item.id} delay={i * 0.1}>
                <Link to={`/actualites/${item.slug}`} className="block card-base overflow-hidden hover-lift group h-full flex flex-col">
                  <div className="h-56 overflow-hidden relative">
                    <img src={item.image} alt={item.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-60" />
                    <div className="absolute top-4 right-4">
                      <span className={`text-xs font-bold px-3 py-1.5 rounded-lg backdrop-blur-md bg-white/90 shadow-sm ${categoryColors[item.category] || ''}`}>{item.category}</span>
                    </div>
                  </div>
                  <div className="p-7 flex flex-col flex-1">
                    <span className="text-xs text-surface-400 flex items-center gap-1.5 font-medium mb-4">
                      <Calendar className="w-3.5 h-3.5 text-primary-500" />
                      {new Date(item.date).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </span>
                    <h3 className="font-display text-xl font-bold text-surface-900 mb-3 group-hover:text-primary-600 transition-colors">{item.title}</h3>
                    <p className="text-surface-500 text-sm leading-relaxed mb-5 flex-1">{item.excerpt}</p>
                    <div className="flex items-center text-sm font-semibold text-primary-500 group-hover:text-primary-600 mt-auto">
                      Lire la suite <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

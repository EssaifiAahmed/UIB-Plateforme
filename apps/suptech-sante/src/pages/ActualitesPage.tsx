import { Link } from 'react-router-dom'
import { Calendar, ArrowRight, Loader2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { fetchNews, getImageUrl } from '@/lib/api'
import AnimatedReveal from '../components/AnimatedReveal'
import SuptechPageShell from '../components/SuptechPageShell'

export default function ActualitesPage() {
  const { data: newsItems, isLoading, error } = useQuery({
    queryKey: ['news-page'],
    queryFn: fetchNews
  });

  return (
    <SuptechPageShell>
      <section className="bg-slate-900 pt-32 pb-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=2000')] bg-cover bg-center opacity-10" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent" />
        <div className="container mx-auto px-6 max-w-7xl relative z-10">
          <AnimatedReveal>
            <div className="text-center max-w-3xl mx-auto">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/10 text-primary-400 font-bold text-xs uppercase tracking-widest mb-6 border border-primary-500/20">
                <Calendar className="w-4 h-4" /> Actualités
              </span>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white mb-6 leading-tight">
                Actualités & <span className="text-primary-500">Événements</span>
              </h1>
              <p className="text-lg text-slate-400 leading-relaxed">
                Restez informé des dernières nouvelles, découvertes et événements de Suptech Santé.
              </p>
            </div>
          </AnimatedReveal>
        </div>
      </section>

      <section className="py-24 bg-slate-50 min-h-[50vh]">
        <div className="container mx-auto px-6 max-w-7xl">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-12 h-12 animate-spin text-primary-500 mb-4" />
              <p className="text-slate-500 font-medium">Chargement des actualités...</p>
            </div>
          ) : error ? (
            <div className="text-center text-red-500 py-10 font-medium bg-red-50 rounded-2xl p-6 border border-red-100">
              Erreur lors du chargement des actualités. Vérifiez que votre serveur Payload est lancé.
            </div>
          ) : !newsItems || newsItems.length === 0 ? (
            <div className="text-center text-slate-500 py-20 font-medium bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              Aucune actualité trouvée pour le moment.
            </div>
          ) : (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {newsItems.map((item: any, i: number) => (
                <AnimatedReveal key={item.id} delay={i * 0.1}>
                  <Link to={`/actualites/${item.slug}`} className="group block h-full">
                    <div className="flex flex-col h-full overflow-hidden rounded-[2rem] bg-white border border-slate-100 shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-2">
                      <div className="relative h-56 overflow-hidden">
                        <img
                          src={getImageUrl(item.image) || "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=800"}
                          alt={item.title}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
                        <div className="absolute bottom-4 left-4 flex items-center gap-3">
                          <span className="px-3 py-1.5 bg-white/90 backdrop-blur-md rounded-lg text-xs font-bold text-primary-600 shadow-sm">
                            {item.category || 'Actualité'}
                          </span>
                        </div>
                      </div>
                      <div className="p-8 flex flex-col flex-1">
                        <p className="text-xs font-bold text-slate-400 mb-3 flex items-center gap-2 uppercase tracking-wider">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(item.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </p>
                        <h3 className="text-xl font-black text-slate-900 mb-4 group-hover:text-primary-600 transition-colors leading-tight line-clamp-2">
                          {item.title}
                        </h3>
                        <p className="text-sm text-slate-500 leading-relaxed flex-1 line-clamp-3 mb-6">
                          {item.excerpt || item.shortContent || item.description}
                        </p>
                        <div className="flex items-center gap-2 text-primary-600 font-bold text-sm group-hover:gap-3 transition-all mt-auto">
                          Lire la suite <ArrowRight className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  </Link>
                </AnimatedReveal>
              ))}
            </div>
          )}
        </div>
      </section>
    </SuptechPageShell>
  )
}

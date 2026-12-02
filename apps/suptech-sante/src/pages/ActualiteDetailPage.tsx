import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Calendar, User, LayoutGrid, Loader2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { fetchNewsBySlug, getImageUrl } from '@/lib/api'
import AnimatedReveal from '../components/AnimatedReveal'
import SuptechPageShell from '../components/SuptechPageShell'

export default function ActualiteDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()

  const { data: news, isLoading, isError } = useQuery({
    queryKey: ['news', slug],
    queryFn: () => fetchNewsBySlug(slug as string),
    enabled: !!slug
  })

  const extractTextFromRichText = (richTextNode: any): string[] | null => {
    if (!richTextNode) return null;
    if (typeof richTextNode === 'string') {
      const stripped = richTextNode.replace(/<[^>]+>/g, '').trim();
      return stripped ? [stripped] : null;
    }

    const lines: string[] = [];
    const extractTextUniversally = (node: any): string => {
      let text = '';
      if (!node) return '';
      if (typeof node.text === 'string') text += node.text;

      if (node.children && Array.isArray(node.children)) {
        node.children.forEach(child => { text += extractTextUniversally(child); });
      }
      return text;
    };

    let nodes: any[] = [];
    if (richTextNode.root && Array.isArray(richTextNode.root.children)) {
      nodes = richTextNode.root.children;
    } else if (Array.isArray(richTextNode)) {
      nodes = richTextNode;
    } else {
      const rawText = extractTextUniversally(richTextNode);
      if (rawText.trim()) return [rawText.trim()];
      return null;
    }

    nodes.forEach(node => {
      if ((node.type === 'list' || node.type === 'ul' || node.type === 'ol') && Array.isArray(node.children)) {
         node.children.forEach((li: any) => {
            const text = extractTextUniversally(li);
            if (text.trim()) lines.push(`• ${text.trim()}`);
         });
      } else {
        const text = extractTextUniversally(node);
        if (text.trim()) lines.push(text.trim());
      }
    });

    return lines.length > 0 ? lines : null;
  };

  if (isLoading) {
    return (
      <SuptechPageShell>
        <div className="min-h-[70vh] flex flex-col items-center justify-center bg-slate-50 pt-20">
          <Loader2 className="w-12 h-12 animate-spin text-primary-500 mb-4" />
          <p className="text-xl font-medium text-slate-500">Chargement de l'actualité...</p>
        </div>
      </SuptechPageShell>
    )
  }

  if (isError || !news) {
    return (
      <SuptechPageShell>
        <div className="min-h-[70vh] flex flex-col items-center justify-center bg-slate-50 pt-20 px-6 text-center">
          <p className="text-3xl font-black text-slate-900 mb-4">Actualité introuvable</p>
          <p className="text-slate-500 mb-8 max-w-md">L'actualité que vous recherchez n'existe pas ou a été supprimée.</p>
          <button
            onClick={() => navigate('/actualites')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary-600 text-white font-bold hover:bg-primary-500 transition-colors shadow-lg shadow-primary-500/20"
          >
            <ArrowLeft className="w-5 h-5" /> Retour aux actualités
          </button>
        </div>
      </SuptechPageShell>
    )
  }

  const contentLines = extractTextFromRichText(news.content)

  return (
    <SuptechPageShell>
      <main className="bg-slate-50 min-h-screen pt-32 pb-24">
        <article className="container mx-auto px-6 max-w-4xl">
          <AnimatedReveal>
            <button
              onClick={() => navigate('/actualites')}
              className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition-colors hover:text-primary-600"
            >
              <ArrowLeft className="h-4 w-4" /> Retour aux actualités
            </button>

            <div className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-sm border border-slate-200">
              {/* Header Article */}
              <header className="mb-10 border-b border-slate-100 pb-10">
                <div className="flex flex-wrap items-center gap-4 mb-6">
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-bold text-xs uppercase tracking-wider bg-primary-50 text-primary-600 border border-primary-100">
                    <LayoutGrid className="h-4 w-4" /> {news.category || 'Actualité'}
                  </span>
                  <span className="flex items-center gap-2 text-slate-500 font-medium text-sm">
                    <Calendar className="h-4 w-4" />
                    {new Date(news.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                </div>

                <h1 className="text-3xl md:text-5xl font-black text-slate-900 leading-tight mb-6">
                  {news.title}
                </h1>

                <div className="flex items-center gap-3 text-slate-600 font-medium">
                  <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center">
                    <User className="h-5 w-5 text-slate-400" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase tracking-wider font-bold">Publié par</p>
                    <p className="text-sm">{news.author || "Direction Suptech Santé"}</p>
                  </div>
                </div>
              </header>

              {/* Image */}
              {news.image && (
                <div className="mb-12 rounded-3xl overflow-hidden aspect-[2/1] relative shadow-lg">
                  <img
                    src={getImageUrl(news.image)}
                    alt={news.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Content */}
              <div className="prose prose-slate max-w-none prose-p:leading-relaxed prose-p:text-slate-600 prose-p:text-lg prose-headings:text-slate-900 prose-li:text-slate-600">
                {contentLines ? (
                  contentLines.map((line, idx) => (
                    <p key={idx} className="mb-6">{line}</p>
                  ))
                ) : (
                  <p className="whitespace-pre-line mb-6 text-slate-600 text-lg leading-relaxed">
                    {news.excerpt || news.shortContent || news.description}
                  </p>
                )}
              </div>
            </div>
          </AnimatedReveal>
        </article>
      </main>
    </SuptechPageShell>
  )
}

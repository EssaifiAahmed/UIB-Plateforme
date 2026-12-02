import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, User, LayoutGrid, Loader2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { fetchNewsBySlug, getImageUrl } from '../lib/api';
import { motion } from 'framer-motion';
import ScrollReveal from '../components/ScrollReveal';

export default function NewsDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const { data: news, isLoading, isError } = useQuery({
    queryKey: ['news', slug],
    queryFn: () => fetchNewsBySlug(slug),
    enabled: !!slug
  });

  const extractTextFromRichText = (richTextNode) => {
    if (!richTextNode) return null;
    if (typeof richTextNode === 'string') {
      const stripped = richTextNode.replace(/<[^>]+>/g, '').trim();
      return stripped ? [stripped] : null;
    }

    const lines = [];
    const extractTextUniversally = (node) => {
      let text = '';
      if (!node) return '';
      if (typeof node.text === 'string') text += node.text;

      if (node.children && Array.isArray(node.children)) {
        node.children.forEach(child => { text += extractTextUniversally(child); });
      }
      return text;
    };

    let nodes = [];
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
         node.children.forEach((li) => {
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
      <main className="min-h-screen pt-32 pb-24 flex items-center justify-center bg-surface-50">
        <div className="flex flex-col items-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary-500 mb-4" />
          <p className="text-xl font-medium text-surface-500">Chargement de l'actualité...</p>
        </div>
      </main>
    );
  }

  if (isError || !news) {
    return (
      <main className="min-h-screen pt-32 pb-24 flex items-center justify-center bg-surface-50">
        <div className="flex flex-col items-center text-center px-6">
          <p className="text-3xl font-bold text-surface-900 mb-4">Actualité introuvable</p>
          <p className="text-surface-500 mb-8 max-w-md">L'actualité que vous recherchez n'existe pas ou a été supprimée.</p>
          <button
            onClick={() => navigate('/actualites')}
            className="btn-primary inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-5 h-5" /> Retour aux actualités
          </button>
        </div>
      </main>
    );
  }

  const contentLines = extractTextFromRichText(news.content);

  return (
    <main className="bg-surface-50 min-h-screen pt-32 pb-24">
      <article className="container-custom max-w-4xl">
        <ScrollReveal>
          <button
            onClick={() => navigate('/actualites')}
            className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-surface-500 transition-colors hover:text-primary-600"
          >
            <ArrowLeft className="h-4 w-4" /> Retour aux actualités
          </button>

          <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-surface-200">
            {/* Header Article */}
            <header className="mb-10 border-b border-surface-100 pb-10">
              <div className="flex flex-wrap items-center gap-4 mb-6">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-bold text-xs uppercase tracking-wider bg-primary-50 text-primary-600 border border-primary-100">
                  <LayoutGrid className="h-4 w-4" /> {news.category || 'Actualité'}
                </span>
                <span className="flex items-center gap-2 text-surface-500 font-medium text-sm">
                  <Calendar className="h-4 w-4" />
                  {new Date(news.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>

              <h1 className="font-display text-3xl md:text-5xl font-bold text-surface-900 leading-tight mb-6">
                {news.title}
              </h1>

              <div className="flex items-center gap-3 text-surface-600 font-medium">
                <div className="h-10 w-10 rounded-full bg-surface-100 flex items-center justify-center">
                  <User className="h-5 w-5 text-surface-400" />
                </div>
                <div>
                  <p className="text-xs text-surface-400 uppercase tracking-wider font-bold">Publié par</p>
                  <p className="text-sm">{news.author || "Département Communication"}</p>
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
            <div className="prose prose-slate max-w-none prose-p:leading-relaxed prose-p:text-surface-600 prose-p:text-lg prose-headings:text-surface-900 prose-li:text-surface-600">
              {contentLines ? (
                contentLines.map((line, idx) => (
                  <p key={idx} className="mb-6">{line}</p>
                ))
              ) : (
                <p className="whitespace-pre-line mb-6 text-surface-600 text-lg leading-relaxed">
                  {news.excerpt || news.shortContent || news.description}
                </p>
              )}
            </div>
          </div>
        </ScrollReveal>
      </article>
    </main>
  );
}

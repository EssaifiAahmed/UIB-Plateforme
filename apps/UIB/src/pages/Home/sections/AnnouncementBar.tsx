import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchSiteConfig } from '@/lib/api';

export default function AnnouncementBar() {
  const { data: configs, isLoading } = useQuery({
    queryKey: ['site-configs'],
    queryFn: fetchSiteConfig
  });

  if (isLoading || !configs?.announcementBar?.show) {
    return null;
  }

  const { text, linkText, linkUrl } = configs.announcementBar;

  return (
    <section className="bg-[#00599C] text-white overflow-hidden">
      <div className="container mx-auto px-6 py-3">
        <div className="whitespace-nowrap animate-marquee text-lg font-medium inline-block w-full">
          {text}{" "}
          {linkUrl && (
            <Link
              to={linkUrl}
              className="underline hover:text-blue-200 transition-colors ml-4"
            >
              {linkText || "Plus d'informations"}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

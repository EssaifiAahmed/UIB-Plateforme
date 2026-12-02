import { useEffect, useState } from "react";
import { Image as ImageIcon } from "lucide-react";
import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import AnimatedReveal from "@/components/AnimatedReveal";
import { fetchGallery, getImageUrl } from "@/lib/api";

const fallbackImages = [
    { title: "Campus UIB", image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=600" },
    { title: "Vie de campus", image: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=600" },
    { title: "Sport universitaire", image: "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&q=80&w=600" },
    { title: "Activités étudiantes", image: "https://images.unsplash.com/photo-1541534741688-6078c64b555e?auto=format&fit=crop&q=80&w=600" },
    { title: "Clubs et associations", image: "https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&q=80&w=600" },
    { title: "Infrastructure", image: "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&q=80&w=600" },
];

type GalleryItem = {
    id?: string | number;
    title?: string;
    image: unknown;
};

export default function Galerie() {
    const [items, setItems] = useState<GalleryItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;

        const loadGallery = async () => {
            try {
                const docs = await fetchGallery();
                const galleryItems = docs
                    .map((doc: any) => ({
                        id: doc.id,
                        title: doc.title,
                        image: doc.image,
                    }))
                    .filter((item: GalleryItem) => getImageUrl(item.image));

                if (mounted) setItems(galleryItems.length ? galleryItems : fallbackImages);
            } catch (error) {
                console.warn("Unable to fetch gallery photos from CMS. Using fallback images.", error);
                if (mounted) setItems(fallbackImages);
            } finally {
                if (mounted) setLoading(false);
            }
        };

        loadGallery();

        return () => {
            mounted = false;
        };
    }, []);

    return (
        <div className="min-h-screen bg-white">
            <Header />
            <main className="pt-32 pb-24">
                <div className="container mx-auto px-6 max-w-7xl">
                    <AnimatedReveal>
                        <div className="text-center mb-16">
                            <span className="text-[#009B4D] font-bold uppercase tracking-widest text-sm flex justify-center items-center gap-2 mb-3">
                                <ImageIcon size={18} /> Médias
                            </span>
                            <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-6">Galerie</h1>
                            <p className="text-slate-600 text-lg max-w-2xl mx-auto">
                                Plongez dans la vie de campus de l'UIB à travers notre sélection de photos.
                            </p>
                        </div>
                    </AnimatedReveal>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                        {loading ? Array.from({ length: 6 }).map((_, index) => (
                            <div key={index} className="rounded-2xl overflow-hidden aspect-[4/3] bg-slate-100 shadow-md animate-pulse" />
                        )) : items.map((item, index) => (
                            <AnimatedReveal key={item.id || index} delay={index * 0.1}>
                                <div className="group relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-100 shadow-md">
                                    <img
                                        src={getImageUrl(item.image)}
                                        alt={item.title || `Galerie ${index + 1}`}
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                    />
                                    <div className="absolute inset-0 bg-[#00599C]/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                                        <span className="text-white font-bold tracking-wider uppercase text-sm text-center px-4">
                                            {item.title || "Voir l'image"}
                                        </span>
                                    </div>
                                </div>
                            </AnimatedReveal>
                        ))}
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}

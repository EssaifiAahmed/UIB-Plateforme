import { Button } from "@/components/ui/button";

export default function InscriptionsOuvertesCta() {
    return (
        <section className="bg-[#009B4D] py-12">
            <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-8 text-white">
                <div className="max-w-2xl text-center md:text-left">
                    <h2 className="text-3xl font-bold mb-2">Les inscriptions sont ouvertes pour 2026-2027</h2>
                    <p className="text-lg opacity-90">
                        Rejoignez la nouvelle génération de leaders et d'innovateurs à l'Université Internationale Bleu.
                    </p>
                </div>
                <Button size="lg" className="bg-white text-[#009B4D] hover:bg-white/90 px-10 py-6 text-xl font-bold shadow-lg">
                    Inscrivez-vous ici
                </Button>
            </div>
        </section>
    );
}

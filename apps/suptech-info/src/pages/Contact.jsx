import { motion } from 'framer-motion';
import { MapPin, Globe, MessageCircle } from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';
import ContactForm from '../components/ContactForm';

export default function Contact() {
  return (
    <main className="pt-24 lg:pt-32">
      {/* Contact Form + Sidebar */}
      <section className="py-24 bg-surface-50" id="contact-form-section">
        <div className="container-custom section-padding">
          <div className="grid lg:grid-cols-5 gap-12">
            <div className="lg:col-span-3">
              <ScrollReveal>
                <h2 className="section-title mb-4">Envoyez-nous un <span className="gradient-text">message</span></h2>
                <p className="section-subtitle mb-10">Remplissez le formulaire et nous vous répondrons rapidement.</p>
              </ScrollReveal>
              <ScrollReveal delay={0.15}>
                <div className="card-base p-8"><ContactForm /></div>
              </ScrollReveal>
            </div>
            <div className="lg:col-span-2">
              <div className="sticky top-28 space-y-6">
                <ScrollReveal direction="right">
                  <div className="card-base overflow-hidden">
                    <div className="bg-gradient-to-br from-primary-500 to-primary-700 p-6 text-white">
                      <div className="flex items-center gap-3 mb-4">
                        <MessageCircle className="w-6 h-6 text-accent-400" />
                        <h3 className="font-display text-lg font-bold">Information</h3>
                      </div>
                      <p className="text-white/80 text-sm leading-relaxed">
                        École Supérieure des Sciences Informatiques et des Technologies Digitales. L'excellence académique pour les leaders de demain.
                      </p>
                    </div>
                    <div className="p-6 space-y-4">
                      <div className="flex items-start gap-3">
                        <Globe className="w-5 h-5 text-primary-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-surface-800">Fondation</p>
                          <p className="text-xs text-surface-500">Fondation de Recherche de Développement et d'Innovation en Sciences et Ingénierie</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <MapPin className="w-5 h-5 text-primary-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-surface-800">Présence nationale</p>
                          <p className="text-xs text-surface-500">Plus de 17 préfectures au Maroc</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Google Maps Section */}
      <section className="py-24 bg-white" id="map-section">
        <div className="container-custom section-padding">
          <ScrollReveal className="text-center mb-12">
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-500 mb-4">
              Localisation
            </span>
            <h2 className="section-title">Notre <span className="gradient-text">campus</span></h2>
          </ScrollReveal>
          <ScrollReveal delay={0.15}>
            <div className="relative rounded-3xl overflow-hidden shadow-premium border border-surface-200 group">
              {/* Decorative corners */}
              <div className="absolute top-0 left-0 w-20 h-20 border-t-4 border-l-4 border-primary-500 rounded-tl-3xl z-10 pointer-events-none" />
              <div className="absolute bottom-0 right-0 w-20 h-20 border-b-4 border-r-4 border-accent-500 rounded-br-3xl z-10 pointer-events-none" />
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3325.2!2d-7.408819!3d33.662091!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xda7b5069c6c244b%3A0xa9f93862b206b273!2sSUPTECH%20SANT%C3%89!5e0!3m2!1sfr!2sma!4v1700000000000!5m2!1sfr!2sma"
                width="100%"
                height="450"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="SUPTECH SANTÉ Location"
                className="w-full transition-all duration-700 group-hover:scale-[1.01]"
              />
              {/* Bottom info overlay */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-surface-900/90 via-surface-900/60 to-transparent p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                      <MapPin className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">SUPTECH SANTÉ</p>
                      <p className="text-white/60 text-xs">Casablanca, Maroc</p>
                    </div>
                  </div>
                  <a
                    href="https://www.google.com/maps/place/SUPTECH+SANTE/@33.662091,-7.408819,17z"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 text-white text-sm font-medium hover:bg-white/25 transition-all"
                  >
                    Ouvrir dans Google Maps
                  </a>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </main>
  );
}

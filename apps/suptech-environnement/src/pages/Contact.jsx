import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, Clock, Send, Globe, MessageCircle } from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';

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
                <div className="card-base p-8 lg:p-10">
                  <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
                    <div className="grid sm:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-semibold text-surface-700 mb-2">Nom complet</label>
                        <input type="text" className="w-full px-4 py-3 rounded-xl border border-surface-200 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition-all text-sm" placeholder="Votre nom" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-surface-700 mb-2">Email</label>
                        <input type="email" className="w-full px-4 py-3 rounded-xl border border-surface-200 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition-all text-sm" placeholder="votre@email.com" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-surface-700 mb-2">Sujet</label>
                      <select className="w-full px-4 py-3 rounded-xl border border-surface-200 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition-all text-sm text-surface-600">
                        <option>Informations générales</option>
                        <option>Pré-inscription</option>
                        <option>Formation Initiale</option>
                        <option>Formation Continue</option>
                        <option>Bourse</option>
                        <option>Autre</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-surface-700 mb-2">Message</label>
                      <textarea rows="5" className="w-full px-4 py-3 rounded-xl border border-surface-200 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition-all text-sm resize-none" placeholder="Votre message..." />
                    </div>
                    <button type="submit" className="btn-primary w-full sm:w-auto">
                      <Send className="w-4 h-4 mr-2" /> Envoyer le message
                    </button>
                  </form>
                </div>
              </ScrollReveal>
            </div>
            <div className="lg:col-span-2">
              <div className="sticky top-28 space-y-6">
                <ScrollReveal direction="right">
                  <div className="card-base overflow-hidden">
                    <div className="bg-gradient-to-br from-primary-500 to-primary-700 p-6 text-white">
                      <div className="flex items-center gap-3 mb-4">
                        <MessageCircle className="w-6 h-6 text-primary-300" />
                        <h3 className="font-display text-lg font-bold">Information</h3>
                      </div>
                      <p className="text-white/80 text-sm leading-relaxed">
                        École Supérieure de Technologie de l'Eau, de l'Énergie et de Développement Durable. L'excellence au service de l'environnement.
                      </p>
                    </div>
                    <div className="p-6 space-y-4">
                      {[
                        { icon: Mail, title: 'Email', info: 'contact@suptech-environnement.ma' },
                        { icon: Phone, title: 'Téléphone', info: '+212 5XX-XXXXXX' },
                        { icon: Globe, title: 'Présence', info: 'Maroc — 17+ préfectures' },
                        { icon: Clock, title: 'Horaires', info: 'Lun - Ven : 8h30 - 17h00' },
                      ].map((item) => (
                        <div key={item.title} className="flex items-start gap-3">
                          <item.icon className="w-5 h-5 text-primary-500 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-surface-800">{item.title}</p>
                            <p className="text-xs text-surface-500">{item.info}</p>
                          </div>
                        </div>
                      ))}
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
            <div className="relative rounded-3xl overflow-hidden shadow-premium border border-surface-200 group h-[450px]">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3323.8!2d-7.6!3d33.5!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMzPCsDMw!5e0!3m2!1sfr!2sma!4v1"
                width="100%" height="100%" style={{ border: 0 }} allowFullScreen="" loading="lazy" title="Location"
                className="w-full transition-all duration-700 group-hover:scale-[1.01]"
              />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-surface-900/90 via-surface-900/60 to-transparent p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                      <MapPin className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">SUPTECH ENVIRONNEMENT</p>
                      <p className="text-white/60 text-xs">Maroc</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </main>
  );
}

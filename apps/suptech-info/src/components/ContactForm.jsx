import { useState } from 'react';
import { motion } from 'framer-motion';
import { Send, User, Mail, Phone, MessageSquare, CheckCircle } from 'lucide-react';

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', subject: '', message: ''
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 4000);
    setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center py-16 text-center"
      >
        <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mb-6">
          <CheckCircle className="w-10 h-10 text-green-500" />
        </div>
        <h3 className="font-display text-2xl font-bold text-surface-900 mb-3">
          Message envoyé !
        </h3>
        <p className="text-surface-500 max-w-md">
          Merci pour votre message. Notre équipe vous répondra dans les plus brefs délais.
        </p>
      </motion.div>
    );
  }

  const inputClasses = "w-full px-4 py-3.5 bg-surface-50 border border-surface-200 rounded-xl text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-400/50 focus:border-primary-400 transition-all duration-300";

  return (
    <form onSubmit={handleSubmit} className="space-y-5" id="contact-form">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-2" htmlFor="contact-name">
            Nom complet
          </label>
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
            <input
              type="text"
              id="contact-name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Votre nom"
              required
              className={`${inputClasses} pl-11`}
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-2" htmlFor="contact-email">
            Email
          </label>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
            <input
              type="email"
              id="contact-email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="votre@email.com"
              required
              className={`${inputClasses} pl-11`}
            />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-2" htmlFor="contact-phone">
            Téléphone
          </label>
          <div className="relative">
            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
            <input
              type="tel"
              id="contact-phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+212 6XX XXX XXX"
              className={`${inputClasses} pl-11`}
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-2" htmlFor="contact-subject">
            Sujet
          </label>
          <select
            id="contact-subject"
            name="subject"
            value={formData.subject}
            onChange={handleChange}
            required
            className={inputClasses}
          >
            <option value="">Sélectionnez un sujet</option>
            <option value="inscription">Inscription</option>
            <option value="bourse">Demande de bourse</option>
            <option value="information">Demande d'information</option>
            <option value="partenariat">Partenariat</option>
            <option value="autre">Autre</option>
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-surface-700 mb-2" htmlFor="contact-message">
          Message
        </label>
        <div className="relative">
          <MessageSquare className="absolute left-4 top-4 w-4 h-4 text-surface-400" />
          <textarea
            id="contact-message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            placeholder="Votre message..."
            rows={5}
            required
            className={`${inputClasses} pl-11 resize-none`}
          />
        </div>
      </div>
      <button
        type="submit"
        className="btn-primary w-full sm:w-auto flex items-center justify-center gap-2"
        id="contact-submit"
      >
        Envoyer le message
        <Send className="w-4 h-4" />
      </button>
    </form>
  );
}

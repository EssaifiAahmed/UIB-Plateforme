import { useState } from "react";
import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2 } from "lucide-react";

const campusInfo = [
    { name: "Campus Mohammédia", address: "MH6V+RGJ, Mohammédia, Maroc", phones: ["+212 5 23 31 42 00", "+212 661 625 586"], email: "contact@uib.ma" },
    { name: "Campus Essaouira", address: "Essaouira, Maroc", phones: ["+212 666 405 885"], email: "contact@uib.ma" },
    { name: "Campus Sidi Bennour", address: "Sidi Bennour, Maroc", phones: ["+212 5 23 00 00 00"], email: "contact@uib.ma" },
];

export default function ContactPage() {
    const [submitted, setSubmitted] = useState(false);
    const [form, setForm] = useState({ nom: "", email: "", sujet: "", message: "" });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitted(true);
    };

    return (
        <div className="min-h-screen bg-white">
            <Header />
            <main>
                <section className="bg-[#00599C] py-20">
                    <div className="container mx-auto px-6 max-w-7xl">
                        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">Contactez-nous</h1>
                        <p className="text-white/80 text-lg max-w-2xl">
                            Une question sur nos formations, nos campus ou le processus d'admission ? Notre équipe est à votre écoute.
                        </p>
                    </div>
                </section>

                <section className="py-20 bg-slate-50">
                    <div className="container mx-auto px-6 max-w-7xl">
                        <div className="grid lg:grid-cols-5 gap-12">
                            <div className="lg:col-span-2 space-y-8">
                                <div>
                                    <h2 className="text-2xl font-bold text-slate-900 mb-6">Nos Campus</h2>
                                    <div className="space-y-6">
                                        {campusInfo.map((c) => (
                                            <div key={c.name} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
                                                <h3 className="font-bold text-[#00599C] mb-3">{c.name}</h3>
                                                <div className="space-y-2 text-sm text-slate-600">
                                                    <div className="flex items-center gap-2"><MapPin size={14} className="text-[#009B4D]" />{c.address}</div>
                                                    {c.phones.map((phone) => (
                                                        <div key={phone} className="flex items-center gap-2"><Phone size={14} className="text-[#009B4D]" />{phone}</div>
                                                    ))}
                                                    <div className="flex items-center gap-2"><Mail size={14} className="text-[#009B4D]" />{c.email}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
                                    <div className="flex items-center gap-2 mb-3">
                                        <Clock size={16} className="text-[#009B4D]" />
                                        <h3 className="font-bold text-slate-900">Horaires d'ouverture</h3>
                                    </div>
                                    <p className="text-sm text-slate-600">Lundi - Vendredi : 08h30 - 17h00</p>
                                    <p className="text-sm text-slate-600">Samedi : 09h00 - 13h00</p>
                                </div>
                            </div>

                            <div className="lg:col-span-3">
                                {submitted ? (
                                    <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-14 text-center">
                                        <CheckCircle2 className="h-16 w-16 text-[#009B4D] mx-auto mb-6" />
                                        <h2 className="text-3xl font-bold text-slate-900 mb-4">Message envoyé !</h2>
                                        <p className="text-slate-500">Nous vous répondrons dans les plus brefs délais.</p>
                                    </div>
                                ) : (
                                    <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-xl border border-slate-100 p-10 md:p-14 space-y-6">
                                        <h2 className="text-2xl font-bold text-slate-900 mb-2">Envoyez-nous un message</h2>
                                        <div className="grid md:grid-cols-2 gap-6">
                                            <div>
                                                <label className="block text-sm font-bold text-slate-700 mb-2">Nom complet *</label>
                                                <input name="nom" value={form.nom} onChange={handleChange} required
                                                    className="w-full px-5 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#00599C] focus:border-transparent outline-none transition-all" />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-slate-700 mb-2">Email *</label>
                                                <input type="email" name="email" value={form.email} onChange={handleChange} required
                                                    className="w-full px-5 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#00599C] focus:border-transparent outline-none transition-all" />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 mb-2">Sujet *</label>
                                            <select name="sujet" value={form.sujet} onChange={handleChange} required
                                                className="w-full px-5 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#00599C] focus:border-transparent outline-none transition-all bg-white">
                                                <option value="">Sélectionnez...</option>
                                                <option value="inscription">Inscription & Admission</option>
                                                <option value="formation">Informations sur les formations</option>
                                                <option value="campus">Visite de campus</option>
                                                <option value="partenariat">Partenariat</option>
                                                <option value="autre">Autre</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 mb-2">Message *</label>
                                            <textarea name="message" value={form.message} onChange={handleChange} required rows={5}
                                                className="w-full px-5 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#00599C] focus:border-transparent outline-none transition-all resize-none" />
                                        </div>
                                        <button type="submit"
                                            className="w-full flex items-center justify-center gap-3 bg-[#00599C] hover:bg-[#004a82] text-white font-bold py-4 px-8 rounded-xl transition-all text-lg">
                                            <Send className="h-5 w-5" /> Envoyer
                                        </button>
                                    </form>
                                )}
                            </div>
                        </div>

                        <div className="mt-16 rounded-3xl overflow-hidden border border-slate-100 shadow-sm">
                            <iframe
                                title="Suptech Santé Mohammédia"
                                src="https://www.google.com/maps?q=Suptech%20Sant%C3%A9%20Mohammedia%20MH6V%2BRGJ&output=embed"
                                width="100%" height="400" style={{ border: 0 }} allowFullScreen loading="lazy"
                            />
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </div>
    );
}

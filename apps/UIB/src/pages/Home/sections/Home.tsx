import "./Home.module.css"
import Header from "@/reusable_sections/Header"
import HeroSlider from "./HeroSlider"
import AvisImportant from "./AvisImportant"
import FormationsSearch from "./FormationsSearch"
import LUm6SsEnChiffres from "./LUm6SsEnChiffres"
import VieEstudiantine from "./VieEstudiantine"
import Actualits from "./Actualits"
import Partenaires from "./Partenaires"
import AnnouncementBar from "./AnnouncementBar"
import Footer from "@/reusable_sections/Footer"

export default function HomePage() {
    return (
        <div className="min-h-screen bg-white">
            <Header />
            <AnnouncementBar />
            <main style={{ fontFamily: "'Montserrat', sans-serif" }}>
                <HeroSlider />
                <AvisImportant />
                <Actualits />
                <FormationsSearch />
                <VieEstudiantine />
                <LUm6SsEnChiffres />
                <Partenaires />
            </main>
            <Footer />
        </div>
    )
}
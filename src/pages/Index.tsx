import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import TrustedBy from "@/components/TrustedBy";
import PricingTiers from "@/components/PricingTiers";
import Services from "@/components/Services";
import Gallery from "@/components/Gallery";
import SubscriptionPlan from "@/components/SubscriptionPlan";
import RecruitingWorldwide from "@/components/RecruitingWorldwide";
import Testimonials from "@/components/Testimonials";
import About from "@/components/About";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import FloatingActions from "@/components/FloatingActions";
import BackgroundMusic from "@/components/BackgroundMusic";
import InstallBanner from "@/components/InstallBanner";
import PushNotificationPrompt from "@/components/PushNotificationPrompt";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <BackgroundMusic />
      <Navbar />
      <Hero />
      <TrustedBy />
      <PricingTiers />
      <Services />
      <Gallery />
      <SubscriptionPlan />
      <RecruitingWorldwide />
      <Testimonials />
      <About />
      <Contact />
      <Footer />
      <FloatingActions />
      <InstallBanner />
      {/* Floating push notification prompt */}
      <div data-testid="push-prompt" className="fixed bottom-24 right-6 z-40 max-w-xs">
        <PushNotificationPrompt compact />
      </div>
    </div>
  );
};

export default Index;


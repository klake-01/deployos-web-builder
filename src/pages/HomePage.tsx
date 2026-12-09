import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { HeroSection } from '../components/landing/HeroSection';
import { PositioningSection } from '../components/landing/PositioningSection';
import { CoreOutcomesSection } from '../components/landing/CoreOutcomesSection';
import { AiWorkflowSection } from '../components/landing/AiWorkflowSection';
import { PeaceOfMindSection } from '../components/landing/PeaceOfMindSection';
import { AudienceSection } from '../components/landing/AudienceSection';
import { QuickstartSection } from '../components/landing/QuickstartSection';
import { RoadmapCtaSection } from '../components/landing/RoadmapCtaSection';

interface HomePageProps {
  onRequestAccess: () => void;
}

export function HomePage({ onRequestAccess }: HomePageProps) {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [hash]);

  return (
    <main>
      <HeroSection onRequestAccess={onRequestAccess} />
      <PositioningSection />
      <CoreOutcomesSection />
      <AiWorkflowSection />
      <PeaceOfMindSection />
      <AudienceSection />
      <QuickstartSection onRequestAccess={onRequestAccess} />
      <RoadmapCtaSection />
    </main>
  );
}

'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/db';

type SiteSettings = {
  siteName: string;
  logoUrl: string;
  heroTitle: string;
  heroDescription: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  mapEmbedUrl: string;
  primaryColor: string;
  aboutText: string;
  missionText: string;
  visionText: string;
  footerText: string;
  instagramUrl: string;
  facebookUrl: string;
  twitterUrl: string;
};

type SiteSettingsContextType = {
  settings: SiteSettings | null;
  loading: boolean;
};

const defaultSettings: SiteSettings = {
  siteName: 'Vitrin55',
  logoUrl: '',
  heroTitle: 'Hayalinizdeki Evi Bulun',
  heroDescription: "Samsun'un en seçkin emlak portföyü ile aradığınız yaşam alanına hemen ulaşın.",
  phone: '',
  whatsapp: '',
  email: '',
  address: '',
  mapEmbedUrl: '',
  primaryColor: '#2563eb',
  aboutText: '',
  missionText: '',
  visionText: '',
  footerText: "Samsun'un en güvenilir ve güncel dijital emlak vitrini. Aradığınız evi veya iş yerini kolayca bulun.",
  instagramUrl: '',
  facebookUrl: '',
  twitterUrl: ''
};

const SiteSettingsContext = createContext<SiteSettingsContextType>({
  settings: null,
  loading: true,
});

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docSnap = await getDoc(doc(db, COLLECTIONS.SITE_SETTINGS, 'main'));
        if (docSnap.exists()) {
          setSettings({ ...defaultSettings, ...docSnap.data() } as SiteSettings);
        } else {
          setSettings(defaultSettings);
        }
      } catch (err) {
        console.error("SiteSettingsProvider error:", err);
        setSettings(defaultSettings);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  return (
    <SiteSettingsContext.Provider value={{ settings, loading }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export const useSiteSettings = () => useContext(SiteSettingsContext);

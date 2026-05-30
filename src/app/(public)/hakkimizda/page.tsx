'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/db';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';

export default function AboutPage() {
  const { settings, loading: settingsLoading } = useSiteSettings();
  const [stats, setStats] = useState({
    activeListings: 0,
    activeRealtors: 0,
    featuredListings: 0,
    totalViews: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAboutData = async () => {
      try {
        // 1. Istatistikleri Hesapla
        // Aktif emlakcilar
        const realtorsQ = query(collection(db, COLLECTIONS.USERS), where('role', '==', 'realtor'), where('status', '==', 'active'));
        const realtorsSnap = await getDocs(realtorsQ);
        
        // Aktif ilanlar
        const listingsQ = query(collection(db, COLLECTIONS.LISTINGS), where('status', '==', 'active'));
        const listingsSnap = await getDocs(listingsQ);

        let featuredCount = 0;
        let totalViewCount = 0;
        
        listingsSnap.forEach(d => {
          const data = d.data();
          if (data.isFeatured) featuredCount++;
          if (data.viewCount) totalViewCount += data.viewCount;
        });

        setStats({
          activeListings: listingsSnap.size,
          activeRealtors: realtorsSnap.size,
          featuredListings: featuredCount,
          totalViews: totalViewCount
        });

      } catch (err) {
        console.error("Hakkimizda verileri cekilemedi", err);
      } finally {
        setLoading(false);
      }
    };
    fetchAboutData();
  }, []);

  if (loading || settingsLoading) {
    return <div className="min-h-screen flex justify-center items-center"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div></div>;
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* HERO */}
      <div className="bg-blue-600 py-20 text-white text-center">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-4xl md:text-5xl font-extrabold mb-6">Hakkımızda</h1>
          <p className="text-xl text-blue-100 max-w-2xl mx-auto">
            {settings?.siteName || 'Vitrin55'} ile gayrimenkul dünyasında güven ve profesyonelliği yeniden tanımlıyoruz.
          </p>
        </div>
      </div>

      {/* STATS */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 mb-16">
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-extrabold text-blue-600 mb-2">{stats.activeListings}</div>
              <div className="text-sm text-gray-500 font-semibold uppercase tracking-wide">Aktif İlan</div>
            </div>
            <div>
              <div className="text-4xl font-extrabold text-blue-600 mb-2">{stats.activeRealtors}</div>
              <div className="text-sm text-gray-500 font-semibold uppercase tracking-wide">Profesyonel Danışman</div>
            </div>
            <div>
              <div className="text-4xl font-extrabold text-blue-600 mb-2">{stats.featuredListings}</div>
              <div className="text-sm text-gray-500 font-semibold uppercase tracking-wide">Öne Çıkan Fırsat</div>
            </div>
            <div>
              <div className="text-4xl font-extrabold text-blue-600 mb-2">{stats.totalViews}</div>
              <div className="text-sm text-gray-500 font-semibold uppercase tracking-wide">Toplam Görüntülenme</div>
            </div>
          </div>
        </div>
      </div>

      {/* CONTENT SECTIONS */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 space-y-16">
        
        {/* Hakkımızda */}
        <section>
          <div className="flex items-center mb-6">
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center mr-4">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
            </div>
            <h2 className="text-3xl font-bold text-gray-900">Biz Kimiz?</h2>
          </div>
          <div className="prose prose-blue max-w-none text-gray-600 text-lg leading-relaxed whitespace-pre-wrap bg-white p-8 rounded-xl shadow-sm border border-gray-100">
            {settings?.aboutText || 'Hakkımızda bilgisi henüz girilmemiş.'}
          </div>
        </section>

        {/* Misyon & Vizyon */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <section className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center mb-4">
              <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center mr-3">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-900">Misyonumuz</h3>
            </div>
            <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">
              {settings?.missionText || 'Misyon bilgisi henüz girilmemiş.'}
            </p>
          </section>

          <section className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center mb-4">
              <div className="w-10 h-10 bg-teal-100 text-teal-600 rounded-lg flex items-center justify-center mr-3">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-900">Vizyonumuz</h3>
            </div>
            <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">
              {settings?.visionText || 'Vizyon bilgisi henüz girilmemiş.'}
            </p>
          </section>
        </div>

      </div>
    </div>
  );
}

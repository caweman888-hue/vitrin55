'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/db';
import ListingCard from '@/components/ListingCard';
import Link from 'next/link';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';

export default function HomePage() {
  const [featuredListings, setFeaturedListings] = useState<any[]>([]);
  const [recentListings, setRecentListings] = useState<any[]>([]);
  const [realtors, setRealtors] = useState<Record<string, { name: string, logo: string | null }>>({});
  const { settings, loading: settingsLoading } = useSiteSettings();
  const [loading, setLoading] = useState(true);

  // Arama state'i
  const [searchDistrict, setSearchDistrict] = useState('');
  const [searchType, setSearchType] = useState('satılık');

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Emlakcilari Cek (Card icinde ofis adi gostermek icin)
        const realtorsSnap = await getDocs(collection(db, COLLECTIONS.REALTOR_PROFILES));
        const realtorMap: Record<string, { name: string, logo: string | null }> = {};
        realtorsSnap.forEach(doc => {
          realtorMap[doc.data().userId] = {
            name: doc.data().officeName || 'Bağımsız Emlakçı',
            logo: doc.data().logoUrl || null
          };
        });
        setRealtors(realtorMap);

        // One cikanlar (Firestore'da index gerekebilir ama biz simdilik clientta veya query ile yapacagiz)
        // Eger hata verirse composite index lazim demektir.
        const listingsRef = collection(db, COLLECTIONS.LISTINGS);
        
        // Öne çıkan ilanlar sorgusu
        const featuredQ = query(listingsRef, where('status', '==', 'active'), where('isFeatured', '==', true), limit(6));
        const featuredSnap = await getDocs(featuredQ);
        const fData: any[] = [];
        featuredSnap.forEach(doc => fData.push(doc.data()));
        setFeaturedListings(fData);

        // Son eklenenler (Eger hata verirse composite index gerekir: status ASC, createdAt DESC)
        // Index olusturmak gerektigi icin, query'de sadece status='active' alip JS ile siralayacagiz.
        const recentQ = query(listingsRef, where('status', '==', 'active'));
        const recentSnap = await getDocs(recentQ);
        const rData: any[] = [];
        recentSnap.forEach(doc => rData.push(doc.data()));
        
        // Js tarafinda sirala ve son 6'yi al
        rData.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
        setRecentListings(rData.slice(0, 6));

      } catch (error) {
        console.error("Ana sayfa verileri cekilemedi:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div>
      {/* HERO SECTION */}
      <div className="relative bg-gray-900 h-[500px]">
        <div className="absolute inset-0">
          <img 
            className="w-full h-full object-cover opacity-40"
            src="https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&q=80&w=2000" 
            alt="Real Estate Hero" 
          />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-center items-center text-center">
          {settingsLoading ? (
            <div className="flex flex-col items-center space-y-4 mb-4">
              <div className="w-64 sm:w-96 h-12 md:h-16 bg-gray-700/50 animate-pulse rounded-lg"></div>
              <div className="w-80 sm:w-[500px] h-6 bg-gray-700/50 animate-pulse rounded-lg"></div>
            </div>
          ) : (
            <>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight mb-4 drop-shadow-md">
                {settings?.heroTitle}
              </h1>
              <p className="mt-4 text-xl text-gray-200 max-w-2xl drop-shadow">
                {settings?.heroDescription}
              </p>
            </>
          )}
          
          {/* ARAMA ÇUBUĞU */}
          <div className="mt-10 w-full max-w-3xl bg-white p-2 rounded-lg shadow-xl flex flex-col sm:flex-row gap-2">
            <select 
              value={searchType}
              onChange={(e) => setSearchType(e.target.value)}
              className="flex-1 p-3 border-none bg-gray-50 rounded-md focus:ring-0 text-gray-700 font-medium"
            >
              <option value="satılık">Satılık</option>
              <option value="kiralık">Kiralık</option>
            </select>
            <input 
              type="text" 
              placeholder="İlçe veya Mahalle..." 
              value={searchDistrict}
              onChange={(e) => setSearchDistrict(e.target.value)}
              className="flex-2 p-3 border-none bg-gray-50 rounded-md focus:ring-0 w-full text-gray-700" 
            />
            <Link 
              href={`/ilanlar?type=${searchType}&q=${searchDistrict}`}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-md font-bold transition-colors flex items-center justify-center whitespace-nowrap"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              İlan Ara
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        
        {/* ÖNE ÇIKAN İLANLAR */}
        <div className="mb-16">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 tracking-tight">Öne Çıkan İlanlar</h2>
              <p className="text-gray-500 mt-2">Vitrinimizde bu hafta sizin için seçtiklerimiz.</p>
            </div>
            <Link href="/ilanlar" className="hidden sm:block text-blue-600 font-semibold hover:text-blue-800 transition-colors">
              Tümünü Gör &rarr;
            </Link>
          </div>
          
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map(i => (
                <div key={i} className="animate-pulse bg-gray-200 rounded-xl aspect-[4/3] w-full"></div>
              ))}
            </div>
          ) : featuredListings.length === 0 ? (
            <div className="bg-gray-50 rounded-xl p-10 text-center text-gray-500 border border-gray-100">
              Şu an için öne çıkan ilan bulunmuyor.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {featuredListings.map(listing => {
                const realtor = realtors[listing.realtorId] || { name: 'Bilinmeyen Ofis', logo: null };
                return <ListingCard key={listing.id} listing={listing} realtorName={realtor.name} realtorLogo={realtor.logo} />;
              })}
            </div>
          )}
        </div>

        {/* SON EKLENEN İLANLAR */}
        <div className="mb-16">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 tracking-tight">En Yeni İlanlar</h2>
              <p className="text-gray-500 mt-2">Platformumuza eklenen en son portföyler.</p>
            </div>
          </div>
          
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map(i => (
                <div key={i} className="animate-pulse bg-gray-200 rounded-xl aspect-[4/3] w-full"></div>
              ))}
            </div>
          ) : recentListings.length === 0 ? (
            <div className="bg-gray-50 rounded-xl p-10 text-center text-gray-500 border border-gray-100">
              Henüz ilan eklenmemiş.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {recentListings.map(listing => {
                const realtor = realtors[listing.realtorId] || { name: 'Bilinmeyen Ofis', logo: null };
                return <ListingCard key={listing.id} listing={listing} realtorName={realtor.name} realtorLogo={realtor.logo} />;
              })}
            </div>
          )}
          
          <div className="mt-10 text-center">
            <Link href="/ilanlar" className="inline-block bg-white border-2 border-gray-900 text-gray-900 hover:bg-gray-900 hover:text-white px-8 py-3 rounded-lg font-bold transition-all duration-300">
              Tüm İlanları Keşfet
            </Link>
          </div>
        </div>

        {/* EMLAKÇI BAŞVURU CTA */}
        <div className="bg-blue-600 rounded-2xl overflow-hidden shadow-2xl relative">
          <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
          <div className="relative p-10 sm:p-16 flex flex-col md:flex-row items-center justify-between text-center md:text-left">
            <div className="md:w-2/3 mb-8 md:mb-0">
              <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mb-4">
                Profesyonel Emlakçı mısınız?
              </h2>
              <p className="text-blue-100 text-lg">
                Vitrin55'e katılın, portföyünüzü binlerce potansiyel alıcıya ulaştırın. 
                Gelişmiş yönetim paneli ile ilanlarınızı kolayca kontrol edin.
              </p>
            </div>
            <div>
              <Link href="/emlakci-basvuru" className="inline-block bg-white text-blue-600 px-8 py-4 rounded-xl font-bold text-lg hover:bg-gray-100 transition-colors shadow-lg hover:shadow-xl transform hover:-translate-y-1">
                Hemen Başvuru Yapın
              </Link>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

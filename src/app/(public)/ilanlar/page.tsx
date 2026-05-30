'use client';

import { useEffect, useState, useMemo, Suspense } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/db';
import ListingCard from '@/components/ListingCard';
import { useSearchParams } from 'next/navigation';

function ListingsPageContent() {
  const searchParams = useSearchParams();
  const defaultType = searchParams.get('type') || '';
  const defaultQ = searchParams.get('q') || '';
  const defaultCategory = searchParams.get('category') || '';

  const [allListings, setAllListings] = useState<any[]>([]);
  const [realtors, setRealtors] = useState<Record<string, { name: string, logo: string | null }>>({});
  const [loading, setLoading] = useState(true);

  // Filters State
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    keyword: defaultQ,
    type: defaultType,
    category: defaultCategory,
    district: '',
    minPrice: '',
    maxPrice: '',
    minSqm: '',
    rooms: '',
    balcony: false,
    furnished: false,
    eligibleForCredit: false,
    sortBy: 'newest' // newest, priceAsc, priceDesc
  });

  const [districts, setDistricts] = useState<string[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Emlakçılar
        const realtorsSnap = await getDocs(collection(db, COLLECTIONS.REALTOR_PROFILES));
        const realtorMap: Record<string, { name: string, logo: string | null }> = {};
        realtorsSnap.forEach(doc => {
          realtorMap[doc.data().userId] = {
            name: doc.data().officeName || 'Bağımsız Emlakçı',
            logo: doc.data().logoUrl || null
          };
        });
        setRealtors(realtorMap);

        // İlanlar (Sadece aktif olanlar)
        const q = query(collection(db, COLLECTIONS.LISTINGS), where('status', '==', 'active'));
        const listingsSnap = await getDocs(q);
        const lData: any[] = [];
        const dists = new Set<string>();
        
        listingsSnap.forEach(doc => {
          const data = doc.data();
          lData.push(data);
          if (data.district) dists.add(data.district);
        });
        
        setAllListings(lData);
        setDistricts(Array.from(dists).sort());

      } catch (err) {
        console.error("İlanlar çekilemedi", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFilters(prev => ({ ...prev, [name]: checked }));
    } else {
      setFilters(prev => ({ ...prev, [name]: value }));
    }
  };

  const clearFilters = () => {
    setFilters({
      keyword: '',
      type: '',
      category: '',
      district: '',
      minPrice: '',
      maxPrice: '',
      minSqm: '',
      rooms: '',
      balcony: false,
      furnished: false,
      eligibleForCredit: false,
      sortBy: 'newest'
    });
  };

  // Client-Side Filtering
  const filteredListings = useMemo(() => {
    let result = [...allListings];

    if (filters.keyword) {
      const kw = filters.keyword.toLowerCase();
      result = result.filter(l => 
        l.title?.toLowerCase().includes(kw) || 
        l.neighborhood?.toLowerCase().includes(kw) || 
        l.district?.toLowerCase().includes(kw) ||
        l.listingNo?.toLowerCase().includes(kw)
      );
    }
    if (filters.type) {
      result = result.filter(l => l.type === filters.type);
    }
    if (filters.category) {
      result = result.filter(l => l.category === filters.category);
    }
    if (filters.district) {
      result = result.filter(l => l.district === filters.district);
    }
    if (filters.minPrice) {
      result = result.filter(l => (l.price || 0) >= Number(filters.minPrice));
    }
    if (filters.maxPrice) {
      result = result.filter(l => (l.price || 0) <= Number(filters.maxPrice));
    }
    if (filters.minSqm) {
      result = result.filter(l => (l.grossSqm || 0) >= Number(filters.minSqm));
    }
    if (filters.rooms) {
      result = result.filter(l => l.rooms === filters.rooms);
    }
    if (filters.balcony) {
      result = result.filter(l => l.balcony === true);
    }
    if (filters.furnished) {
      result = result.filter(l => l.furnished === true);
    }
    if (filters.eligibleForCredit) {
      result = result.filter(l => l.eligibleForCredit === true);
    }

    // Sort
    if (filters.sortBy === 'newest') {
      result.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
    } else if (filters.sortBy === 'priceAsc') {
      result.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (filters.sortBy === 'priceDesc') {
      result.sort((a, b) => (b.price || 0) - (a.price || 0));
    }

    return result;
  }, [allListings, filters]);

  return (
    <div className="bg-gray-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Emlak İlanları</h1>
            <p className="text-gray-500 text-sm mt-1">{filteredListings.length} ilan bulundu.</p>
          </div>
          
          <div className="w-full md:w-auto flex flex-col sm:flex-row gap-3">
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className="md:hidden flex-1 bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-md font-medium text-sm flex items-center justify-center"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"></path></svg>
              Filtreler {showFilters ? '(Gizle)' : '(Göster)'}
            </button>
            
            <select 
              name="sortBy"
              value={filters.sortBy}
              onChange={handleChange}
              className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-md font-medium text-sm focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="newest">En Yeni Eklenenler</option>
              <option value="priceAsc">Fiyat (Düşükten Yükseğe)</option>
              <option value="priceDesc">Fiyat (Yüksekten Düşüğe)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-8">
          
          {/* FILTERS PANEL */}
          <div className={`w-full md:w-1/4 flex-shrink-0 ${showFilters ? 'block' : 'hidden md:block'}`}>
            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 sticky top-24">
              <div className="flex justify-between items-center mb-4 border-b pb-4">
                <h3 className="font-bold text-gray-900">Filtrele</h3>
                <button onClick={clearFilters} className="text-sm text-blue-600 hover:text-blue-800">Temizle</button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Kelime / Bölge Ara</label>
                  <input type="text" name="keyword" value={filters.keyword} onChange={handleChange} placeholder="Örn: Atakum, Deniz manzaralı..." className="w-full border-gray-300 rounded-md text-sm p-2 bg-gray-50 focus:bg-white" />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">İlçe</label>
                  <select name="district" value={filters.district} onChange={handleChange} className="w-full border-gray-300 rounded-md text-sm p-2 bg-gray-50 focus:bg-white">
                    <option value="">Tümü</option>
                    {districts.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">İlan Tipi</label>
                  <select name="type" value={filters.type} onChange={handleChange} className="w-full border-gray-300 rounded-md text-sm p-2 bg-gray-50 focus:bg-white">
                    <option value="">Tümü</option>
                    <option value="satılık">Satılık</option>
                    <option value="kiralık">Kiralık</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Kategori</label>
                  <select name="category" value={filters.category} onChange={handleChange} className="w-full border-gray-300 rounded-md text-sm p-2 bg-gray-50 focus:bg-white">
                    <option value="">Tümü</option>
                    <option value="daire">Daire</option>
                    <option value="villa">Villa</option>
                    <option value="müstakil ev">Müstakil Ev</option>
                    <option value="arsa">Arsa</option>
                    <option value="işyeri">İşyeri</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Fiyat (TL)</label>
                  <div className="flex gap-2">
                    <input type="number" name="minPrice" value={filters.minPrice} onChange={handleChange} placeholder="Min" className="w-1/2 border-gray-300 rounded-md text-sm p-2 bg-gray-50 focus:bg-white" />
                    <input type="number" name="maxPrice" value={filters.maxPrice} onChange={handleChange} placeholder="Max" className="w-1/2 border-gray-300 rounded-md text-sm p-2 bg-gray-50 focus:bg-white" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Min. Metrekare</label>
                  <input type="number" name="minSqm" value={filters.minSqm} onChange={handleChange} placeholder="Örn: 100" className="w-full border-gray-300 rounded-md text-sm p-2 bg-gray-50 focus:bg-white" />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Oda Sayısı</label>
                  <select name="rooms" value={filters.rooms} onChange={handleChange} className="w-full border-gray-300 rounded-md text-sm p-2 bg-gray-50 focus:bg-white">
                    <option value="">Tümü</option>
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                    <option value="4">4</option>
                    <option value="5">5</option>
                    <option value="6+">6+</option>
                  </select>
                </div>

                <div className="border-t pt-4 space-y-2">
                  <label className="flex items-center">
                    <input type="checkbox" name="balcony" checked={filters.balcony} onChange={handleChange} className="rounded text-blue-600" />
                    <span className="ml-2 text-sm text-gray-700">Balkonlu</span>
                  </label>
                  <label className="flex items-center">
                    <input type="checkbox" name="furnished" checked={filters.furnished} onChange={handleChange} className="rounded text-blue-600" />
                    <span className="ml-2 text-sm text-gray-700">Eşyalı</span>
                  </label>
                  <label className="flex items-center">
                    <input type="checkbox" name="eligibleForCredit" checked={filters.eligibleForCredit} onChange={handleChange} className="rounded text-blue-600" />
                    <span className="ml-2 text-sm text-gray-700">Krediye Uygun</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* LISTINGS GRID */}
          <div className="w-full md:w-3/4">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} className="animate-pulse bg-white border border-gray-100 rounded-xl aspect-[4/5] w-full"></div>
                ))}
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="bg-white rounded-xl p-16 text-center border border-gray-100 shadow-sm flex flex-col items-center">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                  <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Sonuç Bulunamadı</h3>
                <p className="text-gray-500 max-w-md mx-auto">
                  Seçtiğiniz kriterlere uygun ilan bulunmuyor. Filtreleri değiştirerek veya temizleyerek yeniden aramayı deneyin.
                </p>
                <button onClick={clearFilters} className="mt-6 text-blue-600 font-medium hover:text-blue-800">
                  Filtreleri Temizle
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredListings.map(listing => {
                  const realtor = realtors[listing.realtorId] || { name: 'Bilinmeyen Ofis', logo: null };
                  return <ListingCard key={listing.id} listing={listing} realtorName={realtor.name} realtorLogo={realtor.logo} />;
                })}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

export default function ListingsPage() {
  return (
    <Suspense fallback={<div className="p-20 text-center">İlanlar yükleniyor...</div>}>
      <ListingsPageContent />
    </Suspense>
  );
}

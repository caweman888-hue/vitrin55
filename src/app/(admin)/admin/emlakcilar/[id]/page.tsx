'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { doc, getDoc, collection, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { COLLECTIONS, UserStatus, User, RealtorProfile, Listing } from '@/lib/db';

export default function AdminRealtorDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const realtorId = params.id;

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Partial<RealtorProfile>>({});
  const [listings, setListings] = useState<Listing[]>([]);
  
  const [actionLoading, setActionLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchData();
  }, [realtorId]);

  const fetchData = async () => {
    setLoading(true);
    setNotFound(false);
    try {
      // Fetch user doc
      const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, realtorId));
      if (!userDoc.exists() || userDoc.data().role !== 'realtor') {
        setNotFound(true);
        return;
      }
      setUser({ id: userDoc.id, ...userDoc.data() } as User);

      // Fetch profile
      const profileDoc = await getDoc(doc(db, COLLECTIONS.REALTOR_PROFILES, realtorId));
      if (profileDoc.exists()) {
        setProfile(profileDoc.data() as RealtorProfile);
      } else {
        // Fallback for missing profile
        setProfile({});
      }

      // Fetch listings
      const listingsQ = query(collection(db, COLLECTIONS.LISTINGS), where('realtorId', '==', realtorId));
      const listingsSnap = await getDocs(listingsQ);
      const listingsData: Listing[] = [];
      listingsSnap.forEach(d => {
        listingsData.push({ id: d.id, ...d.data() } as Listing);
      });
      
      // Sort by creation date
      listingsData.sort((a, b) => {
        const bTime = (b.createdAt as any)?.toMillis?.() || (b.createdAt as any)?.getTime?.() || 0;
        const aTime = (a.createdAt as any)?.toMillis?.() || (a.createdAt as any)?.getTime?.() || 0;
        return bTime - aTime;
      });
      setListings(listingsData);

    } catch (error) {
      console.error("Error fetching realtor details:", error);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  // Stats
  const totalListings = listings.length;
  const activeListings = listings.filter(l => l.status === 'active').length;
  const pendingListings = listings.filter(l => l.status === 'pending').length;
  const passiveListings = listings.filter(l => l.status === 'passive').length;
  const soldRentedListings = listings.filter(l => l.status === 'sold' || l.status === 'rented').length;
  const totalViews = listings.reduce((sum, l) => sum + (l.viewCount || 0), 0);

  const handleStatusUpdate = async (newStatus: UserStatus) => {
    if (!user) return;
    setActionLoading(true);
    try {
      await updateDoc(doc(db, COLLECTIONS.USERS, user.id), {
        status: newStatus,
        updatedAt: new Date()
      });
      setUser({ ...user, status: newStatus });
      setMessage({ type: 'success', text: 'Durum başarıyla güncellendi.' });
    } catch (error) {
      console.error("Error updating status:", error);
      setMessage({ type: 'error', text: 'Durum güncellenirken hata oluştu.' });
    } finally {
      setActionLoading(false);
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const profileRef = doc(db, COLLECTIONS.REALTOR_PROFILES, user.id);
      
      await updateDoc(profileRef, {
        officeName: profile.officeName || '',
        authorizedPerson: profile.authorizedPerson || '',
        phone: profile.phone || '',
        whatsapp: profile.whatsapp || '',
        city: profile.city || '',
        district: profile.district || '',
        neighborhood: profile.neighborhood || '',
        address: profile.address || '',
        description: profile.description || '',
        updatedAt: new Date()
      });
      
      setMessage({ type: 'success', text: 'Bilgiler başarıyla güncellendi.' });
    } catch (error) {
      console.error("Error saving profile:", error);
      setMessage({ type: 'error', text: 'Bilgiler kaydedilirken hata oluştu.' });
    } finally {
      setSaving(false);
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  if (loading) {
    return <div className="p-10 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>;
  }

  if (notFound || !user) {
    return (
      <div className="p-10 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Emlakçı Bulunamadı</h2>
        <p className="text-gray-600 mb-6">Aradığınız emlakçı mevcut değil veya silinmiş olabilir.</p>
        <Link href="/admin/emlakcilar" className="text-blue-600 hover:underline">← Emlakçılar listesine dön</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER & BACK BUTTON */}
      <div>
        <Link href="/admin/emlakcilar" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4">
          ← Emlakçılar listesine dön
        </Link>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{profile.officeName || 'İsimsiz Ofis'}</h1>
            <p className="mt-1 text-sm text-gray-500">Yetkili: {profile.authorizedPerson || '-'} | E-posta: {user.email}</p>
          </div>
          <div className="mt-4 sm:mt-0 flex items-center gap-3">
            <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full 
              ${user.status === 'active' ? 'bg-green-100 text-green-800' : 
                user.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 
                user.status === 'rejected' ? 'bg-red-100 text-red-800' : 
                'bg-gray-100 text-gray-800'}`}>
              Durum: {user.status === 'active' ? 'Aktif' : 
               user.status === 'pending' ? 'Bekliyor' : 
               user.status === 'rejected' ? 'Reddedildi' : 'Pasif'}
            </span>
          </div>
        </div>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-lg shadow border border-gray-100 text-center">
          <div className="text-2xl font-bold text-gray-900">{totalListings}</div>
          <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Toplam İlan</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border border-gray-100 text-center">
          <div className="text-2xl font-bold text-green-600">{activeListings}</div>
          <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Aktif İlan</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border border-gray-100 text-center">
          <div className="text-2xl font-bold text-yellow-600">{pendingListings}</div>
          <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Onay Bekleyen</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border border-gray-100 text-center">
          <div className="text-2xl font-bold text-gray-600">{passiveListings}</div>
          <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Pasif İlan</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border border-gray-100 text-center">
          <div className="text-2xl font-bold text-blue-600">{soldRentedListings}</div>
          <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Satıldı/Kira</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border border-gray-100 text-center">
          <div className="text-2xl font-bold text-purple-600">{totalViews}</div>
          <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Görüntülenme</div>
        </div>
      </div>

      {/* MESSAGES */}
      {message.text && (
        <div className={`p-4 rounded-md ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {message.text}
        </div>
      )}

      {/* FORM & ACTIONS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* PROFILE EDIT FORM */}
        <div className="lg:col-span-2 bg-white shadow rounded-lg border border-gray-200">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Ofis Bilgileri</h3>
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Ofis Adı</label>
                  <input type="text" value={profile.officeName || ''} onChange={(e) => setProfile({...profile, officeName: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Yetkili Kişi</label>
                  <input type="text" value={profile.authorizedPerson || ''} onChange={(e) => setProfile({...profile, authorizedPerson: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Telefon</label>
                  <input type="text" value={profile.phone || ''} onChange={(e) => setProfile({...profile, phone: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">WhatsApp</label>
                  <input type="text" value={profile.whatsapp || ''} onChange={(e) => setProfile({...profile, whatsapp: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">İl</label>
                  <input type="text" value={profile.city || ''} onChange={(e) => setProfile({...profile, city: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">İlçe</label>
                  <input type="text" value={profile.district || ''} onChange={(e) => setProfile({...profile, district: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mahalle</label>
                  <input type="text" value={profile.neighborhood || ''} onChange={(e) => setProfile({...profile, neighborhood: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Açık Adres</label>
                  <textarea rows={2} value={profile.address || ''} onChange={(e) => setProfile({...profile, address: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Açıklama</label>
                  <textarea rows={4} value={profile.description || ''} onChange={(e) => setProfile({...profile, description: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                </div>
              </div>
              <div className="flex justify-end pt-4">
                <button type="submit" disabled={saving} className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-300 flex items-center">
                  {saving ? 'Kaydediliyor...' : 'Bilgileri Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* STATUS ACTIONS & INFO */}
        <div className="bg-white shadow rounded-lg border border-gray-200">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Durum İşlemleri</h3>
            
            <div className="space-y-3">
              {user.status === 'pending' && (
                <>
                  <button disabled={actionLoading} onClick={() => handleStatusUpdate('active')} className="w-full text-center text-green-700 bg-green-100 hover:bg-green-200 px-4 py-2 rounded-md font-medium disabled:opacity-50">
                    {actionLoading ? 'İşleniyor...' : 'Hesabı Onayla'}
                  </button>
                  <button disabled={actionLoading} onClick={() => handleStatusUpdate('rejected')} className="w-full text-center text-red-700 bg-red-100 hover:bg-red-200 px-4 py-2 rounded-md font-medium disabled:opacity-50">
                    {actionLoading ? 'İşleniyor...' : 'Başvuruyu Reddet'}
                  </button>
                </>
              )}
              {user.status === 'active' && (
                <button disabled={actionLoading} onClick={() => handleStatusUpdate('passive')} className="w-full text-center text-gray-700 bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-md font-medium disabled:opacity-50">
                  {actionLoading ? 'İşleniyor...' : 'Hesabı Pasife Al'}
                </button>
              )}
              {(user.status === 'passive' || user.status === 'rejected') && (
                <button disabled={actionLoading} onClick={() => handleStatusUpdate('active')} className="w-full text-center text-blue-700 bg-blue-100 hover:bg-blue-200 px-4 py-2 rounded-md font-medium disabled:opacity-50">
                  {actionLoading ? 'İşleniyor...' : 'Hesabı Aktif Et'}
                </button>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-gray-200">
              <h4 className="text-sm font-medium text-gray-500 mb-2">Kayıt Tarihi</h4>
              <p className="text-sm text-gray-900">
                {user.createdAt && (user.createdAt as any).toDate ? (user.createdAt as any).toDate().toLocaleString('tr-TR') : '-'}
              </p>
              
              {profile.logoUrl && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-gray-500 mb-2">Ofis Logosu</h4>
                  <img src={profile.logoUrl} alt="Logo" className="h-16 object-contain rounded border p-1" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* LISTINGS TABLE */}
      <div className="bg-white shadow rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-4 py-5 border-b border-gray-200 sm:px-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">Emlakçının İlanları</h3>
        </div>
        
        {listings.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            Bu emlakçının henüz bir ilanı bulunmuyor.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fotoğraf</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">İlan No / Başlık</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fiyat</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Durum</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tarih</th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">İşlem</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {listings.map((listing) => (
                  <tr key={listing.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      {listing.images && listing.images.length > 0 ? (
                        <img src={listing.images.find(img => img.isCover)?.url || listing.images[0].url} alt="" className="h-10 w-10 rounded object-cover border" />
                      ) : (
                        <div className="h-10 w-10 rounded bg-gray-200 flex items-center justify-center">
                          <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-500 font-mono">{listing.listingNo}</div>
                      <div className="text-sm font-medium text-gray-900 truncate max-w-xs">{listing.title}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-gray-900">
                        {listing.price.toLocaleString('tr-TR')} {listing.currency}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                        ${listing.status === 'active' ? 'bg-green-100 text-green-800' : 
                          listing.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 
                          (listing.status === 'sold' || listing.status === 'rented') ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'}`}>
                        {listing.status === 'active' ? 'Aktif' :
                         listing.status === 'pending' ? 'Onay Bekliyor' :
                         listing.status === 'passive' ? 'Pasif' :
                         listing.status === 'rejected' ? 'Reddedildi' :
                         listing.status === 'sold' ? 'Satıldı' :
                         listing.status === 'rented' ? 'Kiralandı' : listing.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {listing.createdAt && (listing.createdAt as any).toDate ? (listing.createdAt as any).toDate().toLocaleDateString('tr-TR') : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <Link href={`/admin/ilanlar/${listing.id}`} className="inline-block text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded">
                        İlan Detayı
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}

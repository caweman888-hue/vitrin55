'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/db';
import { useAuth } from '@/components/providers/AuthProvider';
import Link from 'next/link';

export default function MyListingsPage() {
  const { user } = useAuth();
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchListings();
  }, [user]);

  const fetchListings = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const q = query(collection(db, COLLECTIONS.LISTINGS), where('realtorId', '==', user.uid));
      const snapshot = await getDocs(q);
      const data: any[] = [];
      snapshot.forEach(doc => {
        data.push(doc.data());
      });
      // Siralama (yeni eklenenler uste)
      data.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
      setListings(data);
    } catch (error) {
      console.error("İlanlar çekilemedi:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (listingId: string, images: any[]) => {
    if (!confirm('Bu ilanı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.')) return;
    
    try {
      // 1. Resimleri Storage'dan sil
      for (const img of images) {
        if (img.path) {
          try {
            const imgRef = ref(storage, img.path);
            await deleteObject(imgRef);
          } catch (e) {
            console.warn("Resim silinemedi (zaten silinmiş olabilir):", e);
          }
        }
      }

      // 2. Firestore'dan dokümanı sil
      await deleteDoc(doc(db, COLLECTIONS.LISTINGS, listingId));
      
      // State'i güncelle
      setListings(prev => prev.filter(l => l.id !== listingId));
      
      alert('İlan başarıyla silindi.');
    } catch (error) {
      console.error("Silme hatası:", error);
      alert("İlan silinirken bir hata oluştu.");
    }
  };

  const handleStatusChange = async (listingId: string, currentStatus: string) => {
    let newStatus = '';
    if (currentStatus === 'active') newStatus = 'passive';
    else if (currentStatus === 'passive' || currentStatus === 'rejected') newStatus = 'pending'; // Yeniden onaya gonder
    
    if (!newStatus) return;

    try {
      await updateDoc(doc(db, COLLECTIONS.LISTINGS, listingId), {
        status: newStatus,
        updatedAt: new Date()
      });
      setListings(prev => prev.map(l => l.id === listingId ? { ...l, status: newStatus } : l));
    } catch (error) {
      console.error("Durum güncellenemedi:", error);
      alert("Durum güncellenirken hata oluştu.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">İlanlarım</h1>
          <p className="mt-2 text-sm text-gray-600">Eklediğiniz ilanları görüntüleyin, düzenleyin veya silin.</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <Link href="/realtor/ilan-ekle" className="inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700">
            Yeni İlan Ekle
          </Link>
        </div>
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        {loading ? (
          <div className="p-10 flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : listings.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            Henüz hiç ilanınız bulunmuyor.
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {listings.map((listing) => {
              const coverImg = listing.images?.find((img: any) => img.isCover)?.url || listing.images?.[0]?.url || '/placeholder-home.jpg';
              
              return (
                <li key={listing.id}>
                  <div className="px-4 py-4 sm:px-6 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 w-24 h-24 relative rounded-md overflow-hidden bg-gray-100">
                        <img src={coverImg} alt={listing.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="ml-4 flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-lg font-medium text-blue-600 truncate">{listing.title}</p>
                          <div className="ml-2 flex-shrink-0 flex">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                              ${listing.status === 'active' ? 'bg-green-100 text-green-800' : 
                                listing.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 
                                listing.status === 'rejected' ? 'bg-red-100 text-red-800' : 
                                'bg-gray-100 text-gray-800'}`}>
                              {listing.status === 'active' ? 'Aktif' : 
                               listing.status === 'pending' ? 'Onay Bekliyor' : 
                               listing.status === 'rejected' ? 'Reddedildi' : 'Pasif'}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 sm:flex sm:justify-between">
                          <div className="sm:flex flex-col text-sm text-gray-500">
                            <p className="flex items-center text-gray-900 font-semibold mb-1">
                              {listing.price?.toLocaleString('tr-TR')} {listing.currency}
                            </p>
                            <p className="flex items-center">
                              {listing.listingNo} • {listing.category} ({listing.type}) • {listing.district}, {listing.neighborhood}
                            </p>
                            <p className="mt-1 flex items-center text-xs text-gray-400">
                              Oluşturulma: {listing.createdAt?.toDate ? listing.createdAt.toDate().toLocaleDateString('tr-TR') : '-'}
                            </p>
                          </div>
                          <div className="mt-2 flex items-center text-sm sm:mt-0 space-x-2">
                            {listing.status === 'active' && (
                              <button onClick={() => handleStatusChange(listing.id, 'active')} className="text-gray-600 hover:text-gray-900 bg-gray-100 px-3 py-1 rounded border">Pasife Al</button>
                            )}
                            {(listing.status === 'passive' || listing.status === 'rejected') && (
                              <button onClick={() => handleStatusChange(listing.id, listing.status)} className="text-blue-600 hover:text-blue-900 bg-blue-50 px-3 py-1 rounded border border-blue-200">Onaya Gönder</button>
                            )}
                            <Link href={`/realtor/ilanlarim/${listing.id}/duzenle`} className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 px-3 py-1 rounded border border-indigo-200">
                              Düzenle
                            </Link>
                            <button onClick={() => handleDelete(listing.id, listing.images || [])} className="text-red-600 hover:text-red-900 bg-red-50 px-3 py-1 rounded border border-red-200">
                              Sil
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

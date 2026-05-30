'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/db';
import Link from 'next/link';
import ConfirmModal from '@/components/ConfirmModal';

export default function AdminListingsPage() {
  const [listings, setListings] = useState<any[]>([]);
  const [realtors, setRealtors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [listingToDelete, setListingToDelete] = useState<any>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Emlakçıları Çek ve Map oluştur
      const realtorsSnap = await getDocs(collection(db, COLLECTIONS.REALTOR_PROFILES));
      const realtorMap: Record<string, string> = {};
      realtorsSnap.forEach(doc => {
        realtorMap[doc.data().userId] = doc.data().officeName || 'Bilinmeyen Ofis';
      });
      setRealtors(realtorMap);

      // 2. İlanları Çek
      const listingsSnap = await getDocs(collection(db, COLLECTIONS.LISTINGS));
      const listingsData: any[] = [];
      listingsSnap.forEach(doc => {
        listingsData.push(doc.data());
      });
      
      // Sıralama (yeni eklenenler üstte)
      listingsData.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
      setListings(listingsData);
    } catch (error) {
      console.error("Veriler çekilemedi:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (listingId: string, newStatus: string) => {
    setActionLoading(listingId);
    try {
      await updateDoc(doc(db, COLLECTIONS.LISTINGS, listingId), {
        status: newStatus,
        updatedAt: new Date()
      });
      setListings(prev => prev.map(l => l.id === listingId ? { ...l, status: newStatus } : l));
    } catch (error) {
      console.error("Durum güncellenemedi:", error);
      alert("Durum güncellenirken hata oluştu.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleFeatured = async (listingId: string, currentStatus: boolean) => {
    setActionLoading(listingId);
    try {
      await updateDoc(doc(db, COLLECTIONS.LISTINGS, listingId), {
        isFeatured: !currentStatus,
        updatedAt: new Date()
      });
      setListings(prev => prev.map(l => l.id === listingId ? { ...l, isFeatured: !currentStatus } : l));
    } catch (error) {
      console.error("Öne çıkarma güncellenemedi:", error);
      alert("İşlem sırasında hata oluştu.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!listingToDelete) return;
    
    setActionLoading(listingToDelete.id);
    try {
      // 1. Resimleri Storage'dan sil
      if (listingToDelete.images && Array.isArray(listingToDelete.images)) {
        for (const img of listingToDelete.images) {
          if (img.path) {
            try {
              const imgRef = ref(storage, img.path);
              await deleteObject(imgRef);
            } catch (e) {
              console.warn("Resim silinemedi (zaten silinmiş olabilir):", e);
            }
          }
        }
      }

      // 2. Firestore'dan dokümanı sil
      await deleteDoc(doc(db, COLLECTIONS.LISTINGS, listingToDelete.id));
      
      setListings(prev => prev.filter(l => l.id !== listingToDelete.id));
    } catch (error) {
      console.error("Silme hatası:", error);
      alert("İlan silinirken bir hata oluştu.");
    } finally {
      setActionLoading(null);
      setListingToDelete(null);
    }
  };

  const openDeleteModal = (listing: any) => {
    setListingToDelete(listing);
    setIsDeleteModalOpen(true);
  };

  const getFilteredListings = () => {
    if (filter === 'all') return listings;
    if (filter === 'featured') return listings.filter(l => l.isFeatured);
    return listings.filter(l => l.status === filter);
  };

  const filteredListings = getFilteredListings();

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">İlan Yönetimi</h1>
          <p className="mt-2 text-sm text-gray-600">Sistemdeki tüm ilanları onaylayın, düzenleyin veya silin.</p>
        </div>
        
        <div className="mt-4 sm:mt-0">
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md shadow-sm border"
          >
            <option value="all">Tümü</option>
            <option value="pending">Onay Bekleyenler</option>
            <option value="active">Aktif Olanlar</option>
            <option value="passive">Pasif Olanlar</option>
            <option value="rejected">Reddedilenler</option>
            <option value="sold">Satıldı Olanlar</option>
            <option value="rented">Kiralandı Olanlar</option>
            <option value="featured">Öne Çıkanlar</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col">
        <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
            <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg bg-white">
              {loading ? (
                <div className="p-10 flex justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : filteredListings.length === 0 ? (
                <div className="p-10 text-center text-gray-500">Bu filtreye uygun ilan bulunamadı.</div>
              ) : (
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">İlan Detayı</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Emlakçı / Ofis</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Durum</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tarih</th>
                      <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredListings.map((listing) => {
                      const coverImg = listing.images?.find((img: any) => img.isCover)?.url || listing.images?.[0]?.url || '/placeholder-home.jpg';
                      
                      return (
                        <tr key={listing.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="flex-shrink-0 h-10 w-10">
                                <img className="h-10 w-10 rounded-md object-cover" src={coverImg} alt="" />
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900 truncate max-w-xs">{listing.title}</div>
                                <div className="text-sm text-gray-500">
                                  {listing.listingNo} • {listing.price?.toLocaleString('tr-TR')} {listing.currency}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">{realtors[listing.realtorId] || 'Bilinmeyen'}</div>
                            <div className="text-xs text-gray-500">{listing.district}, {listing.neighborhood}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap space-y-1 flex flex-col items-start">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                              ${listing.status === 'active' ? 'bg-green-100 text-green-800' : 
                                listing.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 
                                listing.status === 'rejected' ? 'bg-red-100 text-red-800' : 
                                listing.status === 'sold' || listing.status === 'rented' ? 'bg-indigo-100 text-indigo-800' :
                                'bg-gray-100 text-gray-800'}`}>
                              {listing.status === 'active' ? 'Aktif' : 
                               listing.status === 'pending' ? 'Bekliyor' : 
                               listing.status === 'rejected' ? 'Reddedildi' : 
                               listing.status === 'sold' ? 'Satıldı' :
                               listing.status === 'rented' ? 'Kiralandı' : 'Pasif'}
                            </span>
                            {listing.isFeatured && (
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-pink-100 text-pink-800">
                                Öne Çıkan
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {listing.createdAt?.toDate ? listing.createdAt.toDate().toLocaleDateString('tr-TR') : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            {actionLoading === listing.id ? (
                              <span className="text-gray-400">İşleniyor...</span>
                            ) : (
                              <div className="flex flex-col items-end space-y-2">
                                <div className="space-x-2">
                                  {listing.status === 'pending' && (
                                    <>
                                      <button onClick={() => handleStatusUpdate(listing.id, 'active')} className="text-green-600 hover:text-green-900">Onayla</button>
                                      <button onClick={() => handleStatusUpdate(listing.id, 'rejected')} className="text-red-600 hover:text-red-900">Reddet</button>
                                    </>
                                  )}
                                  {listing.status === 'active' && (
                                    <>
                                      <button onClick={() => handleStatusUpdate(listing.id, 'passive')} className="text-gray-600 hover:text-gray-900">Pasife Al</button>
                                      <button onClick={() => handleStatusUpdate(listing.id, 'sold')} className="text-indigo-600 hover:text-indigo-900">Satıldı</button>
                                      <button onClick={() => handleStatusUpdate(listing.id, 'rented')} className="text-indigo-600 hover:text-indigo-900">Kiralandı</button>
                                    </>
                                  )}
                                  {(listing.status === 'passive' || listing.status === 'rejected') && (
                                    <button onClick={() => handleStatusUpdate(listing.id, 'active')} className="text-green-600 hover:text-green-900">Aktif Yap</button>
                                  )}
                                </div>
                                <div className="space-x-2">
                                  <button onClick={() => handleToggleFeatured(listing.id, !!listing.isFeatured)} className={`${listing.isFeatured ? 'text-pink-600' : 'text-gray-500'} hover:text-pink-900`}>
                                    {listing.isFeatured ? 'Öne Çıkarmayı Kaldır' : 'Öne Çıkar'}
                                  </button>
                                  <span className="text-gray-300">|</span>
                                  <Link href={`/admin/ilanlar/${listing.id}`} className="text-blue-600 hover:text-blue-900">Düzenle</Link>
                                  <button onClick={() => openDeleteModal(listing)} className="text-red-600 hover:text-red-900">Sil</button>
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal 
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="İlanı silmek istiyor musunuz?"
        description="Bu işlem geri alınamaz. İlan ve bağlı fotoğraflar kalıcı olarak silinecek."
        confirmText="Evet, Sil"
        cancelText="Vazgeç"
      />
    </div>
  );
}

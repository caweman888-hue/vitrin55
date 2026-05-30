'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, query, where, getDocs, doc, updateDoc, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { COLLECTIONS, UserStatus } from '@/lib/db';

interface RealtorData {
  id: string;
  email: string;
  status: UserStatus;
  createdAt: any;
  officeName?: string;
  authorizedPerson?: string;
  phone?: string;
}

export default function AdminRealtorsPage() {
  const [realtors, setRealtors] = useState<RealtorData[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<UserStatus | 'all'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchRealtors();
  }, []);

  const fetchRealtors = async () => {
    setLoading(true);
    try {
      // 1. users koleksiyonundan role=realtor olanları çek
      const usersRef = collection(db, COLLECTIONS.USERS);
      const q = query(usersRef, where('role', '==', 'realtor'));
      const snapshot = await getDocs(q);
      
      const realtorsData: RealtorData[] = [];
      
      for (const userDoc of snapshot.docs) {
        const userData = userDoc.data();
        
        // 2. Her kullanıcı için realtor_profiles'dan ofis bilgilerini çek
        // (Not: Gerçek projelerde bu tür JOIN işlemlerini denormalizasyon ile users tablosunda da tutabilir veya sunucu tarafında birleştirebiliriz. Ancak az veri için bu şekil uygundur.)
        const profileRef = doc(db, COLLECTIONS.REALTOR_PROFILES, userDoc.id);
        const profileSnap = await getDocs(query(collection(db, COLLECTIONS.REALTOR_PROFILES), where('userId', '==', userDoc.id)));
        
        let profileData = {};
        if (!profileSnap.empty) {
          profileData = profileSnap.docs[0].data();
        }

        realtorsData.push({
          id: userDoc.id,
          email: userData.email,
          status: userData.status as UserStatus,
          createdAt: userData.createdAt,
          ...profileData
        });
      }

      // Sort descending by date (basic manual sort since we didn't index queries yet)
      realtorsData.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
      
      setRealtors(realtorsData);
    } catch (error) {
      console.error("Error fetching realtors:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (userId: string, newStatus: UserStatus) => {
    setActionLoading(userId);
    try {
      const userRef = doc(db, COLLECTIONS.USERS, userId);
      await updateDoc(userRef, {
        status: newStatus,
        updatedAt: new Date()
      });
      
      // Update local state
      setRealtors(prev => prev.map(r => r.id === userId ? { ...r, status: newStatus } : r));
    } catch (error) {
      console.error("Error updating status:", error);
      alert("Durum güncellenirken bir hata oluştu.");
    } finally {
      setActionLoading(null);
    }
  };

  const filteredRealtors = filter === 'all' ? realtors : realtors.filter(r => r.status === filter);

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Emlakçılar</h1>
          <p className="mt-2 text-sm text-gray-600">Sisteme kayıtlı emlakçıların listesi ve başvuru onay yönetimi.</p>
        </div>
        
        <div className="mt-4 sm:mt-0">
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md shadow-sm border"
          >
            <option value="all">Tümü</option>
            <option value="pending">Onay Bekleyenler</option>
            <option value="active">Aktif Olanlar</option>
            <option value="passive">Pasif Olanlar</option>
            <option value="rejected">Reddedilenler</option>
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
              ) : filteredRealtors.length === 0 ? (
                <div className="p-10 text-center text-gray-500">Bu filtreye uygun emlakçı bulunamadı.</div>
              ) : (
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ofis / Yetkili</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">İletişim</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Durum</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tarih</th>
                      <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredRealtors.map((realtor) => (
                      <tr key={realtor.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{realtor.officeName || '-'}</div>
                          <div className="text-sm text-gray-500">{realtor.authorizedPerson || '-'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{realtor.email}</div>
                          <div className="text-sm text-gray-500">{realtor.phone || '-'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                            ${realtor.status === 'active' ? 'bg-green-100 text-green-800' : 
                              realtor.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 
                              realtor.status === 'rejected' ? 'bg-red-100 text-red-800' : 
                              'bg-gray-100 text-gray-800'}`}>
                            {realtor.status === 'active' ? 'Aktif' : 
                             realtor.status === 'pending' ? 'Bekliyor' : 
                             realtor.status === 'rejected' ? 'Reddedildi' : 'Pasif'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {realtor.createdAt?.toDate ? realtor.createdAt.toDate().toLocaleDateString('tr-TR') : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                          {actionLoading === realtor.id ? (
                            <span className="text-gray-400">İşleniyor...</span>
                          ) : (
                            <>
                              {realtor.status === 'pending' && (
                                <>
                                  <button onClick={() => handleStatusUpdate(realtor.id, 'active')} className="text-green-600 hover:text-green-900 bg-green-50 px-3 py-1 rounded">Onayla</button>
                                  <button onClick={() => handleStatusUpdate(realtor.id, 'rejected')} className="text-red-600 hover:text-red-900 bg-red-50 px-3 py-1 rounded">Reddet</button>
                                </>
                              )}
                              {realtor.status === 'active' && (
                                <button onClick={() => handleStatusUpdate(realtor.id, 'passive')} className="text-gray-600 hover:text-gray-900 bg-gray-100 px-3 py-1 rounded">Pasife Al</button>
                              )}
                              {(realtor.status === 'passive' || realtor.status === 'rejected') && (
                                <button onClick={() => handleStatusUpdate(realtor.id, 'active')} className="text-blue-600 hover:text-blue-900 bg-blue-50 px-3 py-1 rounded">Aktif Et</button>
                              )}
                            </>
                          )}
                          <Link href={`/admin/emlakcilar/${realtor.id}`} className="inline-block text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded ml-2">
                            Detay
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

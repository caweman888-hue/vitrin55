'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/db';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalRealtors: 0,
    pendingRealtors: 0,
    activeRealtors: 0,
    totalListings: 0,
    pendingListings: 0,
    activeListings: 0,
    featuredListings: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Emlakçılar
        const usersRef = collection(db, COLLECTIONS.USERS);
        const realtorsQuery = query(usersRef, where('role', '==', 'realtor'));
        const realtorsSnapshot = await getDocs(realtorsQuery);
        
        let totalRealtors = 0;
        let pendingRealtors = 0;
        let activeRealtors = 0;

        realtorsSnapshot.forEach((doc) => {
          totalRealtors++;
          const data = doc.data();
          if (data.status === 'pending') pendingRealtors++;
          if (data.status === 'active') activeRealtors++;
        });

        // İlanlar
        const listingsRef = collection(db, COLLECTIONS.LISTINGS);
        const listingsSnapshot = await getDocs(listingsRef);
        
        let totalListings = 0;
        let pendingListings = 0;
        let activeListings = 0;
        let featuredListings = 0;

        listingsSnapshot.forEach((doc) => {
          totalListings++;
          const data = doc.data();
          if (data.status === 'pending') pendingListings++;
          if (data.status === 'active') activeListings++;
          if (data.isFeatured) featuredListings++;
        });

        setStats({
          totalRealtors,
          pendingRealtors,
          activeRealtors,
          totalListings,
          pendingListings,
          activeListings,
          featuredListings,
        });
      } catch (error) {
        console.error("Error fetching admin stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="mt-2 text-sm text-gray-600">Sistemdeki genel istatistikleri ve özet bilgileri görüntüleyin.</p>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          
          {/* Toplam Emlakçı */}
          <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0 bg-blue-100 rounded-md p-3">
                  <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Toplam Emlakçı</dt>
                    <dd className="text-2xl font-semibold text-gray-900">{stats.totalRealtors}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          {/* Onay Bekleyen Emlakçı */}
          <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0 bg-yellow-100 rounded-md p-3">
                  <svg className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Bekleyen Emlakçı</dt>
                    <dd className="text-2xl font-semibold text-gray-900">{stats.pendingRealtors}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          {/* Aktif Emlakçı */}
          <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0 bg-green-100 rounded-md p-3">
                  <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Aktif Emlakçı</dt>
                    <dd className="text-2xl font-semibold text-gray-900">{stats.activeRealtors}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
          
          {/* Toplam İlan */}
          <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0 bg-indigo-100 rounded-md p-3">
                  <svg className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Toplam İlan</dt>
                    <dd className="text-2xl font-semibold text-gray-900">{stats.totalListings}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          {/* Onay Bekleyen İlan */}
          <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0 bg-orange-100 rounded-md p-3">
                  <svg className="h-6 w-6 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Bekleyen İlan</dt>
                    <dd className="text-2xl font-semibold text-gray-900">{stats.pendingListings}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          {/* Aktif İlan */}
          <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0 bg-teal-100 rounded-md p-3">
                  <svg className="h-6 w-6 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Aktif İlan</dt>
                    <dd className="text-2xl font-semibold text-gray-900">{stats.activeListings}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          {/* Öne Çıkan İlan */}
          <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0 bg-pink-100 rounded-md p-3">
                  <svg className="h-6 w-6 text-pink-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Öne Çıkan İlan</dt>
                    <dd className="text-2xl font-semibold text-gray-900">{stats.featuredListings}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}

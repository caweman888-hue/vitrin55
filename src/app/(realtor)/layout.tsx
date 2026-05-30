'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

export default function RealtorLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/giris');
  };

  const menuItems = [
    { label: 'Dashboard', href: '/realtor/dashboard' },
    { label: 'İlanlarım', href: '/realtor/ilanlarim' },
    { label: 'Yeni İlan Ekle', href: '/realtor/ilan-ekle' },
    { label: 'Profil Ayarları', href: '/realtor/profil' },
  ];

  return (
    <ProtectedRoute allowedRoles={['realtor']}>
      <div className="flex h-screen bg-gray-100">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r flex flex-col shadow-lg z-10">
          <div className="p-5 text-xl font-bold border-b text-blue-600 flex items-center justify-center">
            Emlakçı Paneli
          </div>
          <nav className="flex-1 p-4 space-y-2">
            {menuItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block p-3 rounded-lg transition-colors duration-200 ${
                    isActive ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="p-4 border-t">
            <button 
              onClick={handleLogout} 
              className="w-full p-3 text-left text-red-600 hover:bg-red-50 transition-colors duration-200 rounded-lg flex items-center"
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
              Çıkış Yap
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-auto bg-gray-50">
          <div className="p-8 max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}

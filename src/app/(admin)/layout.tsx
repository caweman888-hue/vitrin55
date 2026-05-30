'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/giris');
  };

  const menuItems = [
    { label: 'Dashboard', href: '/admin/dashboard' },
    { label: 'Emlakçılar', href: '/admin/emlakcilar' },
    { label: 'İlanlar', href: '/admin/ilanlar' },
    { label: 'Mesajlar', href: '/admin/mesajlar' },
    { label: 'Site Ayarları', href: '/admin/site-ayarlari' },
  ];

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <div className="flex h-screen bg-gray-100">
        {/* Sidebar */}
        <aside className="w-64 bg-gray-900 text-white flex flex-col shadow-xl z-10">
          <div className="p-5 text-2xl font-bold border-b border-gray-800 flex items-center justify-center">
            <span className="text-blue-400">Vitrin</span>55 Admin
          </div>
          <nav className="flex-1 p-4 space-y-2">
            {menuItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block p-3 rounded-lg transition-colors duration-200 ${
                    isActive ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-gray-800 text-gray-300'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="p-4 border-t border-gray-800">
            <button 
              onClick={handleLogout} 
              className="w-full p-3 text-left text-red-400 hover:bg-gray-800 hover:text-red-300 transition-colors duration-200 rounded-lg flex items-center"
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

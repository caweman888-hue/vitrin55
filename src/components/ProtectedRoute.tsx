'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from './providers/AuthProvider';
import { UserRole } from '@/lib/db';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, role, status, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push('/giris');
        return;
      }

      if (role && !allowedRoles.includes(role)) {
        // Kullanıcının rolü bu sayfaya yetmiyorsa ana sayfaya at
        router.push('/');
        return;
      }

      if (status !== 'active') {
        // Active değilse duruma göre yönlendir
        if (role === 'realtor' && status === 'pending' && pathname !== '/realtor/bekleyen') {
          router.push('/realtor/bekleyen');
        } else if (status !== 'pending' || role !== 'realtor') {
          // Admin pasifse veya emlakçı red/pasifse girişe at
          router.push('/giris');
        }
      } else {
        // Active ise, ve bekleyen sayfasındaysa dashboard'a at
        if (pathname === '/realtor/bekleyen') {
          router.push('/realtor/dashboard');
        }
      }
    }
  }, [user, role, status, loading, allowedRoles, router, pathname]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!user || (role && !allowedRoles.includes(role))) {
    return null; // Yönlendirme gerçekleşene kadar boş dön
  }

  if (status !== 'active' && !(role === 'realtor' && status === 'pending' && pathname === '/realtor/bekleyen')) {
      return null;
  }

  return <>{children}</>;
}

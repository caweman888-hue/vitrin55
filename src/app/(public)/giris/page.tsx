'use client';

import { useState, useEffect } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const router = useRouter();
  const { user, role, status, loading: authLoading } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      // Başarılı girişten sonra onAuthStateChanged tetiklenecek ve router push yönlendirmesini role göre yapabiliriz.
      // Ya da burada basitçe bekleyip useEffect ile role gelince yönlendirebiliriz.
      // ProtectedRoute yapısı auth state'i bekler ve yetkisizse buraya atar,
      // O yüzden role ve status geldiğinde yönlendirme yapacağız.
    } catch (err: any) {
      setError('Geçersiz e-posta veya şifre.');
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user || !role) return;

    if (role === 'admin') {
      router.replace('/admin/dashboard');
      return;
    }

    if (role === 'realtor') {
      if (status === 'pending') {
        router.replace('/realtor/bekleyen');
        return;
      }
      
      if (status === 'active') {
        router.replace('/realtor/dashboard');
        return;
      }
    }
  }, [user, role, status, authLoading, router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center text-gray-900">Vitrin55 Giriş</h2>
        
        {error && (
          <div className="p-3 text-sm text-red-500 bg-red-100 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">E-posta</label>
            <input
              type="email"
              required
              className="w-full px-3 py-2 mt-1 border rounded-md focus:ring-blue-500 focus:border-blue-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Şifre</label>
            <input
              type="password"
              required
              className="w-full px-3 py-2 mt-1 border rounded-md focus:ring-blue-500 focus:border-blue-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={loading || authLoading}
            className="w-full px-4 py-2 text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-blue-400"
          >
            {loading || (user && role) ? 'Yönlendiriliyor...' : 'Giriş Yap'}
          </button>
        </form>
      </div>
    </div>
  );
}

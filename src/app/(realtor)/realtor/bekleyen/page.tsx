'use client';

import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

export default function PendingPage() {
  const router = useRouter();

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/giris');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow p-8 text-center space-y-6">
        <h1 className="text-2xl font-bold text-yellow-600">Hesabınız Onay Bekliyor</h1>
        <p className="text-gray-600">
          Emlakçı başvurunuz başarıyla alınmıştır. Sistem yöneticilerimiz tarafından incelendikten sonra hesabınız aktif edilecektir. 
          Lütfen daha sonra tekrar kontrol ediniz.
        </p>
        <button 
          onClick={handleLogout}
          className="px-6 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
        >
          Çıkış Yap
        </button>
      </div>
    </div>
  );
}

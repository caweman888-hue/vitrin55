'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, writeBatch } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/db';

export default function EmlakciBasvuruPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    officeName: '',
    authorizedPerson: '',
    email: '',
    phone: '',
    whatsapp: '',
    password: '',
    passwordConfirm: '',
    city: 'Samsun',
    district: '',
    neighborhood: '',
    address: '',
    description: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.passwordConfirm) {
      setError('Şifreler eşleşmiyor.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır.');
      return;
    }

    setLoading(true);

    try {
      // 1. Firebase Auth'da kullanıcı oluştur
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const uid = userCredential.user.uid;

      // 2. Batch işlemi ile Firestore koleksiyonlarına yaz
      const batch = writeBatch(db);

      // users koleksiyonu
      const userRef = doc(db, COLLECTIONS.USERS, uid);
      batch.set(userRef, {
        id: uid,
        email: formData.email,
        displayName: formData.authorizedPerson,
        phone: formData.phone,
        role: 'realtor',
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // realtor_profiles koleksiyonu
      const profileRef = doc(db, COLLECTIONS.REALTOR_PROFILES, uid);
      batch.set(profileRef, {
        userId: uid,
        officeName: formData.officeName,
        authorizedPerson: formData.authorizedPerson,
        phone: formData.phone,
        whatsapp: formData.whatsapp,
        city: formData.city,
        district: formData.district,
        neighborhood: formData.neighborhood,
        address: formData.address,
        description: formData.description,
        logoUrl: null,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      await batch.commit();

      // 3. Başarılı olunca yönlendir
      router.push('/realtor/bekleyen');

    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError('Bu e-posta adresi ile zaten bir kayıt mevcut.');
      } else {
        setError('Kayıt işlemi başarısız oldu. Lütfen tekrar deneyin. (' + err.message + ')');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-md overflow-hidden">
        <div className="bg-blue-600 px-6 py-4">
          <h2 className="text-2xl font-bold text-white text-center">Emlakçı Başvurusu</h2>
          <p className="text-blue-100 text-center mt-1">Sisteme emlakçı olarak katılmak için formu doldurun</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-md border border-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Hesap Bilgileri</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">E-posta</label>
                <input type="email" name="email" required value={formData.email} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Şifre</label>
                <input type="password" name="password" required value={formData.password} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Şifre Tekrar</label>
                <input type="password" name="passwordConfirm" required value={formData.passwordConfirm} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900 border-b pb-2">İletişim Bilgileri</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Yetkili Kişi Adı</label>
                <input type="text" name="authorizedPerson" required value={formData.authorizedPerson} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Telefon</label>
                <input type="tel" name="phone" required value={formData.phone} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">WhatsApp Numarası (İsteğe bağlı)</label>
                <input type="tel" name="whatsapp" value={formData.whatsapp} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4">
            <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Ofis Bilgileri</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700">Ofis Adı / Unvanı</label>
              <input type="text" name="officeName" required value={formData.officeName} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">İl</label>
                <input type="text" name="city" required value={formData.city} readOnly className="mt-1 block w-full rounded-md border-gray-300 border p-2 bg-gray-100" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">İlçe</label>
                <input type="text" name="district" required value={formData.district} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Mahalle</label>
                <input type="text" name="neighborhood" required value={formData.neighborhood} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Açık Adres</label>
              <textarea name="address" rows={2} required value={formData.address} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500"></textarea>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Firma Hakkında Kısa Açıklama</label>
              <textarea name="description" rows={3} value={formData.description} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500"></textarea>
            </div>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-400"
            >
              {loading ? 'Başvurunuz İşleniyor...' : 'Başvuruyu Tamamla'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

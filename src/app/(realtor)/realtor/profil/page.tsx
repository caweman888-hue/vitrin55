'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { COLLECTIONS, RealtorProfile } from '@/lib/db';
import { useRouter } from 'next/navigation';

export default function RealtorProfilePage() {
  const { user, role, status, loading: authLoading } = useAuth();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<Partial<RealtorProfile>>({});
  
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (authLoading) return;
    
    if (!user || role !== 'realtor' || status !== 'active') {
      router.replace('/giris');
      return;
    }

    const fetchProfile = async () => {
      try {
        const docRef = doc(db, COLLECTIONS.REALTOR_PROFILES, user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as RealtorProfile;
          setProfile(data);
          if (data.logoUrl) {
            setLogoPreview(data.logoUrl);
          }
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user, role, status, authLoading, router]);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // Type validation
      const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        setMessage({ type: 'error', text: 'Sadece JPG, PNG veya WEBP formatında görsel yükleyebilirsiniz.' });
        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
        return;
      }
      
      // Size validation (3MB)
      if (file.size > 3 * 1024 * 1024) {
        setMessage({ type: 'error', text: 'Logo boyutu 3MB\'dan küçük olmalıdır.' });
        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
        return;
      }

      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      let finalLogoUrl = profile.logoUrl || null;
      let finalLogoPath = profile.logoPath || null;

      // Handle logo upload
      if (logoFile) {
        // Delete old logo if exists
        if (profile.logoPath) {
          try {
            const oldLogoRef = ref(storage, profile.logoPath);
            await deleteObject(oldLogoRef);
          } catch (delError) {
            console.error("Eski logo silinirken hata:", delError);
            // We ignore deletion error and proceed.
          }
        }

        const ext = logoFile.name.split('.').pop();
        const filename = `${Date.now()}_logo.${ext}`;
        const newPath = `realtor-logos/${user.uid}/${filename}`;
        const storageRef = ref(storage, newPath);
        
        await uploadBytesResumable(storageRef, logoFile);
        finalLogoUrl = await getDownloadURL(storageRef);
        finalLogoPath = newPath;
      }

      const profileData = {
        userId: user.uid,
        officeName: profile.officeName || '',
        authorizedPerson: profile.authorizedPerson || '',
        phone: profile.phone || '',
        whatsapp: profile.whatsapp || '',
        city: profile.city || '',
        district: profile.district || '',
        neighborhood: profile.neighborhood || '',
        address: profile.address || '',
        description: profile.description || '',
        logoUrl: finalLogoUrl,
        logoPath: finalLogoPath,
        updatedAt: new Date(),
      };

      const docRef = doc(db, COLLECTIONS.REALTOR_PROFILES, user.uid);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
         await setDoc(docRef, { ...profileData, createdAt: new Date() });
      } else {
         await updateDoc(docRef, profileData);
      }
      
      // Update local state so next save works nicely
      setProfile({ ...profile, ...profileData });
      setLogoFile(null); // Clear file after successful upload
      setMessage({ type: 'success', text: 'Profiliniz başarıyla kaydedildi.' });

    } catch (error) {
      console.error("Error saving profile:", error);
      setMessage({ type: 'error', text: 'Kaydetme işlemi sırasında bir hata oluştu.' });
    } finally {
      setSaving(false);
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  if (authLoading || loading) {
    return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Profil Ayarları</h1>
        <p className="mt-2 text-sm text-gray-600">Ofis bilgilerinizi ve iletişim bilgilerinizi buradan güncelleyebilirsiniz.</p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-md ${message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      <div className="bg-white shadow rounded-lg border border-gray-200">
        <form onSubmit={handleSave} className="px-4 py-5 sm:p-6 space-y-6">
          
          {/* Logo Section */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Ofis Logosu</label>
            <div className="flex items-center space-x-6">
              <div className="flex-shrink-0 w-24 h-24 border rounded-full overflow-hidden bg-gray-50 flex items-center justify-center">
                {logoPreview ? (
                  <img src={logoPreview} alt="Logo Önizleme" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-gray-400 text-3xl font-bold">{profile.officeName ? profile.officeName.charAt(0).toUpperCase() : 'O'}</span>
                )}
              </div>
              <div>
                <label className="cursor-pointer bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                  <span>Logo Seç</span>
                  <input type="file" className="sr-only" accept="image/jpeg, image/png, image/webp" onChange={handleLogoChange} />
                </label>
                <p className="mt-2 text-xs text-gray-500">JPG, PNG, WEBP (Max. 3MB)</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Ofis Adı</label>
              <input type="text" required value={profile.officeName || ''} onChange={(e) => setProfile({...profile, officeName: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Yetkili Kişi</label>
              <input type="text" required value={profile.authorizedPerson || ''} onChange={(e) => setProfile({...profile, authorizedPerson: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Telefon</label>
              <input type="text" value={profile.phone || ''} onChange={(e) => setProfile({...profile, phone: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" placeholder="05XX XXX XX XX" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">WhatsApp</label>
              <input type="text" value={profile.whatsapp || ''} onChange={(e) => setProfile({...profile, whatsapp: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" placeholder="05XX XXX XX XX" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">İl</label>
              <input type="text" value={profile.city || ''} onChange={(e) => setProfile({...profile, city: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">İlçe</label>
              <input type="text" value={profile.district || ''} onChange={(e) => setProfile({...profile, district: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Mahalle</label>
              <input type="text" value={profile.neighborhood || ''} onChange={(e) => setProfile({...profile, neighborhood: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Açık Adres</label>
            <textarea rows={2} value={profile.address || ''} onChange={(e) => setProfile({...profile, address: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Ofis Açıklaması</label>
            <textarea rows={4} value={profile.description || ''} onChange={(e) => setProfile({...profile, description: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" placeholder="Müşterilerinize ofisiniz hakkında bilgi verin..." />
          </div>

          <div className="flex justify-end pt-4 border-t">
            <button 
              type="submit" 
              disabled={saving} 
              className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-400 font-medium transition-colors"
            >
              {saving ? 'Kaydediliyor...' : 'Profili Kaydet'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

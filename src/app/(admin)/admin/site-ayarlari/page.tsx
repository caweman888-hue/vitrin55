'use client';

import { useState, useEffect, useRef } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/db';
import imageCompression from 'browser-image-compression';

export default function AdminSiteSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uploadText, setUploadText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    siteName: 'Vitrin55',
    logoUrl: '',
    logoPath: '',
    heroTitle: 'Hayalinizdeki Evi Bulun',
    heroDescription: "Samsun'un en seçkin emlak portföyü ile aradığınız yaşam alanına hemen ulaşın.",
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    mapEmbedUrl: '',
    primaryColor: '#2563eb',
    aboutText: '',
    missionText: '',
    visionText: '',
    footerText: "Samsun'un en güvenilir ve güncel dijital emlak vitrini.",
    instagramUrl: '',
    facebookUrl: '',
    twitterUrl: ''
  });

  const [newLogo, setNewLogo] = useState<File | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docSnap = await getDoc(doc(db, COLLECTIONS.SITE_SETTINGS, 'main'));
        if (docSnap.exists()) {
          setFormData(prev => ({ ...prev, ...docSnap.data() }));
        }
      } catch (err) {
        console.error("Ayarlar cekilemedi", err);
        setError("Ayarlar yüklenemedi.");
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setNewLogo(e.target.files[0]);
    }
  };

  const removeNewLogo = () => {
    setNewLogo(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    setUploadText('');

    try {
      let finalLogoUrl = formData.logoUrl;
      let finalLogoPath = formData.logoPath;

      if (newLogo) {
        setUploadText('Logo yükleniyor...');
        const compressionOptions = { maxSizeMB: 0.5, maxWidthOrHeight: 800, useWebWorker: true };
        const compressedFile = await imageCompression(newLogo, compressionOptions);
        
        const timestamp = Date.now();
        const extension = newLogo.name.split('.').pop();
        const path = `site/logo/${timestamp}_logo.${extension}`;
        const storageRef = ref(storage, path);

        // Eski logoyu sil
        if (formData.logoPath) {
          try {
            await deleteObject(ref(storage, formData.logoPath));
          } catch (delErr) {
            console.warn("Eski logo silinemedi:", delErr);
          }
        }

        await uploadBytesResumable(storageRef, compressedFile);
        finalLogoUrl = await getDownloadURL(storageRef);
        finalLogoPath = path;
      }

      setUploadText('Ayarlar kaydediliyor...');

      const finalData = {
        ...formData,
        logoUrl: finalLogoUrl,
        logoPath: finalLogoPath,
        updatedAt: new Date()
      };

      await setDoc(doc(db, COLLECTIONS.SITE_SETTINGS, 'main'), finalData);
      
      setFormData(finalData);
      setNewLogo(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      
      setSuccess('Site ayarları başarıyla kaydedildi.');
      
      // Bildirim kaybolsun
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      console.error("Kaydetme hatasi", err);
      setError("Ayarlar kaydedilirken hata oluştu: " + err.message);
    } finally {
      setSaving(false);
      setUploadText('');
    }
  };

  if (loading) {
    return <div className="p-10 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Site Ayarları</h1>
        <p className="mt-2 text-sm text-gray-600">Web sitenizin genel bilgilerini, logosunu ve kurumsal metinlerini yönetin.</p>
      </div>

      {error && <div className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-md">{error}</div>}
      {success && <div className="p-4 bg-green-50 text-green-700 border border-green-200 rounded-md">{success}</div>}

      <form onSubmit={handleSave} className="space-y-8">
        
        {/* TEMEL AYARLAR */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-2">Temel Ayarlar</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Site Adı</label>
              <input type="text" name="siteName" required value={formData.siteName} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
            
            {/* Logo Yükleme */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Site Logosu</label>
              <div className="flex items-center space-x-6">
                <div className="shrink-0">
                  {newLogo ? (
                    <img className="h-16 w-16 object-contain rounded border p-1" src={URL.createObjectURL(newLogo)} alt="Yeni Logo" />
                  ) : formData.logoUrl ? (
                    <img className="h-16 w-16 object-contain rounded border p-1" src={formData.logoUrl} alt="Mevcut Logo" />
                  ) : (
                    <div className="h-16 w-16 rounded border-dashed border-2 flex items-center justify-center text-gray-400">Logo Yok</div>
                  )}
                </div>
                <label className="block">
                  <span className="sr-only">Logo Seç</span>
                  <input type="file" ref={fileInputRef} accept="image/*" onChange={handleLogoChange} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
                </label>
                {newLogo && (
                  <button type="button" onClick={removeNewLogo} className="text-sm text-red-600 hover:text-red-800">İptal Et</button>
                )}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700">Ana Sayfa Hero Başlığı</label>
              <input type="text" name="heroTitle" required value={formData.heroTitle} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
            
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700">Ana Sayfa Hero Açıklaması</label>
              <input type="text" name="heroDescription" required value={formData.heroDescription} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
          </div>
        </div>

        {/* İLETİŞİM VE SOSYAL MEDYA */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-2">İletişim & Sosyal Medya</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Telefon</label>
              <input type="text" name="phone" value={formData.phone} onChange={handleChange} placeholder="0555 123 45 67" className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">WhatsApp Numarası</label>
              <input type="text" name="whatsapp" value={formData.whatsapp} onChange={handleChange} placeholder="0555 123 45 67" className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">E-posta</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="info@vitrin55.com" className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700">Adres</label>
              <textarea name="address" value={formData.address} onChange={handleChange} rows={2} className="mt-1 block w-full rounded-md border-gray-300 border p-2"></textarea>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700">Google Maps Embed URL / Iframe src</label>
              <input type="text" name="mapEmbedUrl" value={formData.mapEmbedUrl} onChange={handleChange} placeholder="https://www.google.com/maps/embed?..." className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Instagram URL</label>
              <input type="url" name="instagramUrl" value={formData.instagramUrl} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Facebook URL</label>
              <input type="url" name="facebookUrl" value={formData.facebookUrl} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Twitter (X) URL</label>
              <input type="url" name="twitterUrl" value={formData.twitterUrl} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
          </div>
        </div>

        {/* KURUMSAL METİNLER */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-2">Kurumsal Metinler (Hakkımızda)</h2>
          <div className="grid grid-cols-1 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Hakkımızda Metni</label>
              <textarea name="aboutText" value={formData.aboutText} onChange={handleChange} rows={5} className="mt-1 block w-full rounded-md border-gray-300 border p-2"></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Misyon</label>
              <textarea name="missionText" value={formData.missionText} onChange={handleChange} rows={3} className="mt-1 block w-full rounded-md border-gray-300 border p-2"></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Vizyon</label>
              <textarea name="visionText" value={formData.visionText} onChange={handleChange} rows={3} className="mt-1 block w-full rounded-md border-gray-300 border p-2"></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Footer Kısa Açıklaması</label>
              <input type="text" name="footerText" value={formData.footerText} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
          </div>
        </div>

        {/* KAYDET BUTONU */}
        <div className="flex justify-end pt-4">
          <button 
            type="submit" 
            disabled={saving} 
            className="flex items-center bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-md font-bold shadow-md transition-all disabled:bg-blue-400"
          >
            {saving ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {uploadText || 'Kaydediliyor...'}
              </>
            ) : (
              'Ayarları Kaydet'
            )}
          </button>
        </div>

      </form>
    </div>
  );
}

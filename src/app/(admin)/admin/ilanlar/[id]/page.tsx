'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { doc, getDoc, updateDoc, collection, getDocs } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/db';
import imageCompression from 'browser-image-compression';
import dynamic from 'next/dynamic';

const MapPicker = dynamic(() => import('@/components/MapPicker'), { ssr: false });

export default function AdminEditListingPage() {
  const router = useRouter();
  const params = useParams();
  const listingId = params.id as string;
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStateText, setUploadStateText] = useState('');
  
  const [existingImages, setExistingImages] = useState<any[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [districts, setDistricts] = useState<{id: string, name: string}[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<{id: string, name: string, districtId: string}[]>([]);
  const [filteredNeighborhoods, setFilteredNeighborhoods] = useState<{id: string, name: string}[]>([]);
  const [realtorUid, setRealtorUid] = useState(''); // Resim upload pathi icin lazim

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    currency: 'TRY',
    type: 'satılık',
    category: 'daire',
    city: 'Samsun',
    district: '',
    neighborhood: '',
    address: '',
    latitude: '',
    longitude: '',
    grossSqm: '',
    netSqm: '',
    rooms: '',
    livingRooms: '',
    buildingAge: '',
    floor: '',
    totalFloors: '',
    heating: '',
    bathrooms: '',
    balcony: false,
    furnished: false,
    inComplex: false,
    dues: '',
    eligibleForCredit: false,
    deedStatus: '',
    exchangeable: false,
    status: 'pending',
    isFeatured: false,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const dSnap = await getDocs(collection(db, COLLECTIONS.DISTRICTS));
        const dList: any[] = [];
        dSnap.forEach(d => dList.push({ id: d.id, name: d.data().name }));
        setDistricts(dList);

        const nSnap = await getDocs(collection(db, COLLECTIONS.NEIGHBORHOODS));
        const nList: any[] = [];
        nSnap.forEach(n => nList.push({ id: n.id, name: n.data().name, districtId: n.data().districtId }));
        setNeighborhoods(nList);

        const docRef = doc(db, COLLECTIONS.LISTINGS, listingId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          setRealtorUid(data.realtorId);
          
          setFormData({
            title: data.title || '',
            description: data.description || '',
            price: data.price?.toString() || '',
            currency: data.currency || 'TRY',
            type: data.type || 'satılık',
            category: data.category || 'daire',
            city: data.city || 'Samsun',
            district: data.district || '',
            neighborhood: data.neighborhood || '',
            address: data.address || '',
            latitude: data.latitude || '',
            longitude: data.longitude || '',
            grossSqm: data.grossSqm?.toString() || '',
            netSqm: data.netSqm?.toString() || '',
            rooms: data.rooms || '',
            livingRooms: data.livingRooms || '',
            buildingAge: data.buildingAge || '',
            floor: data.floor || '',
            totalFloors: data.totalFloors || '',
            heating: data.heating || '',
            bathrooms: data.bathrooms || '',
            balcony: data.balcony || false,
            furnished: data.furnished || false,
            inComplex: data.inComplex || false,
            dues: data.dues || '',
            eligibleForCredit: data.eligibleForCredit || false,
            deedStatus: data.deedStatus || '',
            exchangeable: data.exchangeable || false,
            status: data.status || 'pending',
            isFeatured: data.isFeatured || false,
          });

          if (data.images) {
            setExistingImages(data.images);
          }

          const selectedDistrict = dList.find(d => d.name === data.district);
          if (selectedDistrict) {
            setFilteredNeighborhoods(nList.filter(n => n.districtId === selectedDistrict.id));
          }
        } else {
          setError('İlan bulunamadı.');
        }
      } catch (err) {
        console.error("Veri çekilemedi:", err);
        setError('Veriler yüklenirken hata oluştu.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [listingId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }

    if (name === 'district') {
      const selectedDistrict = districts.find(d => d.name === value);
      if (selectedDistrict) {
        setFilteredNeighborhoods(neighborhoods.filter(n => n.districtId === selectedDistrict.id));
      } else {
        setFilteredNeighborhoods([]);
      }
      setFormData(prev => ({ ...prev, neighborhood: '' }));
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setNewImages(prev => [...prev, ...files]);
    }
  };

  const removeExistingImage = async (index: number) => {
    if (!confirm('Bu resmi silmek istediğinize emin misiniz?')) return;
    
    const imgToRemove = existingImages[index];
    const newExisting = existingImages.filter((_, i) => i !== index);
    setExistingImages(newExisting);

    if (imgToRemove.path) {
      try {
        await deleteObject(ref(storage, imgToRemove.path));
      } catch (e) {
        console.error("Resim storage'dan silinemedi", e);
      }
    }
  };

  const removeNewImage = (index: number) => {
    setNewImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const uploadedImages = [...existingImages];
      const compressionOptions = { maxSizeMB: 1, maxWidthOrHeight: 1920, useWebWorker: true };

      for (let i = 0; i < newImages.length; i++) {
        const file = newImages[i];
        setUploadStateText(`Yeni fotoğraf yükleniyor... (${i + 1}/${newImages.length})`);
        const compressedFile = await imageCompression(file, compressionOptions);
        
        const timestamp = Date.now();
        const extension = file.name.split('.').pop();
        const path = `listings/${realtorUid}/${listingId}/${timestamp}_${i}.${extension}`;
        const storageRef = ref(storage, path);
        
        await uploadBytesResumable(storageRef, compressedFile);
        const downloadUrl = await getDownloadURL(storageRef);
        
        uploadedImages.push({
          url: downloadUrl,
          path: path,
          order: uploadedImages.length,
          isCover: uploadedImages.length === 0 
        });
        
        setUploadProgress(Math.round(((i + 1) / newImages.length) * 100));
      }

      if (uploadedImages.length > 0) {
        uploadedImages.forEach(img => img.isCover = false);
        uploadedImages[0].isCover = true;
      }

      setUploadStateText('Değişiklikler kaydediliyor...');

      const docRef = doc(db, COLLECTIONS.LISTINGS, listingId);
      await updateDoc(docRef, {
        ...formData,
        images: uploadedImages,
        updatedAt: new Date(),
        price: Number(formData.price),
        grossSqm: Number(formData.grossSqm),
        netSqm: Number(formData.netSqm),
      });

      router.push('/admin/ilanlar');
    } catch (err: any) {
      console.error("Ilan guncelleme hatasi:", err);
      setError('İlan güncellenirken hata oluştu: ' + err.message);
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-20"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div></div>;
  }

  return (
    <div className="bg-white shadow rounded-lg p-6 max-w-5xl mx-auto">
      <div className="mb-8 border-b pb-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">İlan Detayı ve Düzenleme (Admin)</h1>
          <p className="text-gray-500 mt-1">İlan bilgilerini, durumunu ve fotoğraflarını yönetin.</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-700 border border-red-200 rounded-md">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Admin Kontrolleri */}
        <div className="bg-gray-50 p-6 rounded-lg border">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
            Admin Kontrolleri
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">İlan Durumu</label>
              <select name="status" value={formData.status} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500 font-semibold bg-white">
                <option value="pending">Onay Bekliyor</option>
                <option value="active">Aktif (Yayında)</option>
                <option value="passive">Pasif (Gizli)</option>
                <option value="rejected">Reddedildi</option>
                <option value="sold">Satıldı</option>
                <option value="rented">Kiralandı</option>
              </select>
            </div>
            <div className="flex items-center mt-6">
              <label className="flex items-center cursor-pointer">
                <input type="checkbox" name="isFeatured" checked={formData.isFeatured} onChange={handleChange} className="rounded text-pink-600 focus:ring-pink-500 h-5 w-5" />
                <span className="ml-3 text-sm font-medium text-gray-900">Öne Çıkan İlan Olarak İşaretle</span>
              </label>
            </div>
          </div>
        </div>

        {/* Temel Bilgiler */}
        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Temel Bilgiler</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700">İlan Başlığı</label>
              <input type="text" name="title" required value={formData.title} onChange={handleChange} maxLength={100} className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700">Açıklama</label>
              <textarea name="description" required value={formData.description} onChange={handleChange} rows={5} className="mt-1 block w-full rounded-md border-gray-300 border p-2"></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Fiyat</label>
              <div className="mt-1 relative rounded-md shadow-sm flex">
                <input type="number" name="price" required min="0" value={formData.price} onChange={handleChange} className="flex-1 block w-full rounded-l-md border-gray-300 border p-2" />
                <select name="currency" value={formData.currency} onChange={handleChange} className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-gray-300 bg-gray-50 text-gray-500 sm:text-sm">
                  <option value="TRY">TRY</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">İlan Tipi</label>
              <select name="type" required value={formData.type} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2">
                <option value="satılık">Satılık</option>
                <option value="kiralık">Kiralık</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Kategori</label>
              <select name="category" required value={formData.category} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2">
                <option value="daire">Daire</option>
                <option value="villa">Villa</option>
                <option value="müstakil ev">Müstakil Ev</option>
                <option value="arsa">Arsa</option>
                <option value="tarla">Tarla</option>
                <option value="işyeri">İşyeri</option>
                <option value="ticari">Ticari</option>
              </select>
            </div>
          </div>
        </div>

        {/* Konum Bilgileri */}
        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Konum Bilgileri</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">İl</label>
              <input type="text" name="city" value={formData.city} readOnly className="mt-1 block w-full rounded-md border-gray-300 border p-2 bg-gray-100" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">İlçe</label>
              <select name="district" required value={formData.district} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2">
                <option value="">İlçe Seçin</option>
                {districts.map(d => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Mahalle</label>
              <select name="neighborhood" required value={formData.neighborhood} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2">
                <option value="">Mahalle Seçin</option>
                {filteredNeighborhoods.map(n => (
                  <option key={n.id} value={n.name}>{n.name}</option>
                ))}
              </select>
            </div>
            <div className="col-span-1 md:col-span-3">
              <label className="block text-sm font-medium text-gray-700">Açık Adres</label>
              <textarea name="address" required value={formData.address} onChange={handleChange} rows={2} className="mt-1 block w-full rounded-md border-gray-300 border p-2"></textarea>
            </div>
            
            {/* Harita ve Koordinatlar */}
            <div className="col-span-1 md:col-span-3 mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Haritadan Konum Seçin</label>
              <MapPicker 
                initialLat={formData.latitude} 
                initialLng={formData.longitude} 
                onLocationSelect={(lat, lng, address) => {
                  setFormData(prev => ({
                    ...prev,
                    latitude: lat,
                    longitude: lng,
                    ...(address ? { address } : {})
                  }));
                }} 
              />
            </div>
            
            <div className="col-span-1 md:col-span-1">
              <label className="block text-sm font-medium text-gray-700">Enlem (Latitude)</label>
              <input type="text" name="latitude" value={formData.latitude} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
            <div className="col-span-1 md:col-span-1">
              <label className="block text-sm font-medium text-gray-700">Boylam (Longitude)</label>
              <input type="text" name="longitude" value={formData.longitude} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2" />
            </div>
          </div>
        </div>

        {/* Mevcut Fotoğraflar */}
        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Mevcut Fotoğraflar</h2>
          {existingImages.length === 0 ? (
            <p className="text-sm text-gray-500">Kayıtlı fotoğraf yok.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {existingImages.map((img, idx) => (
                <div key={idx} className="relative group rounded-lg overflow-hidden border border-gray-200 shadow-sm">
                  <img src={img.url} alt={`existing-${idx}`} className="w-full h-32 object-cover" />
                  {idx === 0 && (
                    <span className="absolute top-1 left-1 bg-blue-600 text-white text-xs px-2 py-1 rounded shadow">Kapak</span>
                  )}
                  <div className="absolute inset-0 bg-black bg-opacity-60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-center items-center">
                    <button type="button" onClick={() => removeExistingImage(idx)} className="text-white bg-red-600 hover:bg-red-700 px-3 py-1 rounded text-sm font-medium shadow">Kalıcı Olarak Sil</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Yeni Fotoğraf Ekle */}
        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Yeni Fotoğraf Ekle</h2>
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md bg-gray-50">
            <div className="space-y-1 text-center">
              <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div className="flex text-sm text-gray-600 justify-center mt-2">
                <label className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none px-3 py-2 border shadow-sm">
                  <span>Fotoğraf Seçin</span>
                  <input type="file" multiple accept="image/*" className="sr-only" onChange={handleImageChange} ref={fileInputRef} />
                </label>
              </div>
            </div>
          </div>
          
          {newImages.length > 0 && (
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
              {newImages.map((img, idx) => (
                <div key={idx} className="relative group rounded-lg overflow-hidden border">
                  <img src={URL.createObjectURL(img)} alt={`new-${idx}`} className="w-full h-32 object-cover" />
                  <button type="button" onClick={() => removeNewImage(idx)} className="absolute inset-0 m-auto h-8 w-16 bg-red-600 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity font-medium">Sil</button>
                </div>
              ))}
            </div>
          )}
        </div>

        {saving && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-3"></div>
              <span className="text-blue-700 font-medium">{uploadStateText}</span>
            </div>
            {newImages.length > 0 && uploadStateText.includes('yükleniyor') && (
              <div className="w-full bg-gray-200 rounded-full h-2.5 mt-3">
                <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
              </div>
            )}
          </div>
        )}

        <div className="pt-6 border-t flex justify-end space-x-3">
          <button type="button" onClick={() => router.back()} className="px-6 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">İptal</button>
          <button type="submit" disabled={saving} className="px-6 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-400">
            Değişiklikleri Kaydet
          </button>
        </div>
      </form>
    </div>
  );
}

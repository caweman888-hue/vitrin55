'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { doc, collection, runTransaction, getDocs } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/db';
import { useAuth } from '@/components/providers/AuthProvider';
import imageCompression from 'browser-image-compression';
import dynamic from 'next/dynamic';

const MapPicker = dynamic(() => import('@/components/MapPicker'), { ssr: false });

export default function AddListingPage() {
  const { user } = useAuth();
  const router = useRouter();
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStateText, setUploadStateText] = useState('');
  
  const [images, setImages] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [districts, setDistricts] = useState<{id: string, name: string}[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<{id: string, name: string, districtId: string}[]>([]);
  const [filteredNeighborhoods, setFilteredNeighborhoods] = useState<{id: string, name: string}[]>([]);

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
  });

  useEffect(() => {
    // İlçe ve Mahalleleri Firestore'dan çek
    const fetchLocations = async () => {
      try {
        const dSnap = await getDocs(collection(db, COLLECTIONS.DISTRICTS));
        const dList: any[] = [];
        dSnap.forEach(d => dList.push({ id: d.id, name: d.data().name }));
        setDistricts(dList);

        const nSnap = await getDocs(collection(db, COLLECTIONS.NEIGHBORHOODS));
        const nList: any[] = [];
        nSnap.forEach(n => nList.push({ id: n.id, name: n.data().name, districtId: n.data().districtId }));
        setNeighborhoods(nList);
      } catch (err) {
        console.error("Konum verileri çekilemedi:", err);
      }
    };
    fetchLocations();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }

    if (name === 'district') {
      // İlçe değiştiğinde mahalleyi filtrele
      const selectedDistrict = districts.find(d => d.name === value);
      if (selectedDistrict) {
        setFilteredNeighborhoods(neighborhoods.filter(n => n.districtId === selectedDistrict.id));
      } else {
        setFilteredNeighborhoods([]);
      }
      setFormData(prev => ({ ...prev, neighborhood: '' })); // mahalleyi sıfırla
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setImages(prev => [...prev, ...newFiles]);
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const moveImage = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index > 0) {
      const newImages = [...images];
      const temp = newImages[index];
      newImages[index] = newImages[index - 1];
      newImages[index - 1] = temp;
      setImages(newImages);
    } else if (direction === 'down' && index < images.length - 1) {
      const newImages = [...images];
      const temp = newImages[index];
      newImages[index] = newImages[index + 1];
      newImages[index + 1] = temp;
      setImages(newImages);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setError('');
    setLoading(true);

    try {
      // 1. Generate Firestore Doc ID early so we can use it in Storage path
      const newListingRef = doc(collection(db, COLLECTIONS.LISTINGS));
      const docId = newListingRef.id;

      // 2. Process and Upload Images
      const uploadedImages: any[] = [];
      
      const compressionOptions = {
        maxSizeMB: 1,
        maxWidthOrHeight: 1920,
        useWebWorker: true
      };

      for (let i = 0; i < images.length; i++) {
        const file = images[i];
        setUploadStateText(`Fotoğraf yükleniyor... (${i + 1}/${images.length})`);
        
        // Compress
        const compressedFile = await imageCompression(file, compressionOptions);
        
        // Upload
        const timestamp = Date.now();
        const extension = file.name.split('.').pop();
        const path = `listings/${user.uid}/${docId}/${timestamp}_${i}.${extension}`;
        const storageRef = ref(storage, path);
        
        await uploadBytesResumable(storageRef, compressedFile);
        const downloadUrl = await getDownloadURL(storageRef);
        
        uploadedImages.push({
          url: downloadUrl,
          path: path,
          order: i,
          isCover: i === 0 // İlk resim kapak
        });
        
        setUploadProgress(Math.round(((i + 1) / images.length) * 100));
      }

      setUploadStateText('İlan veritabanına kaydediliyor...');

      // 3. Firestore Transaction for Counter and Listing Creation
      await runTransaction(db, async (transaction) => {
        const counterRef = doc(db, 'counters', 'listings');
        const counterDoc = await transaction.get(counterRef);
        
        let newCurrent = 100000;
        if (!counterDoc.exists()) {
          transaction.set(counterRef, { current: 100001, updatedAt: new Date() });
          newCurrent = 100001;
        } else {
          newCurrent = counterDoc.data().current + 1;
          transaction.update(counterRef, { current: newCurrent, updatedAt: new Date() });
        }

        const listingNo = `VTR-${newCurrent}`;

        transaction.set(newListingRef, {
          id: docId,
          listingNo,
          realtorId: user.uid,
          status: 'pending', // Emlakçı eklediği için varsayılan pending
          images: uploadedImages,
          viewCount: 0,
          isFeatured: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...formData,
          // Sayısal değerleri çevir
          price: Number(formData.price),
          grossSqm: Number(formData.grossSqm),
          netSqm: Number(formData.netSqm),
        });
      });

      // 4. Success -> Redirect
      router.push('/realtor/ilanlarim');

    } catch (err: any) {
      console.error("Ilan ekleme hatasi:", err);
      setError('İlan eklenirken bir hata oluştu: ' + err.message);
      setLoading(false);
    }
  };

  return (
    <div className="bg-white shadow rounded-lg p-6 max-w-4xl mx-auto">
      <div className="mb-8 border-b pb-4">
        <h1 className="text-2xl font-bold text-gray-900">Yeni İlan Ekle</h1>
        <p className="text-gray-500 mt-1">İlan detaylarını ve fotoğrafları eksiksiz doldurun.</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-700 border border-red-200 rounded-md">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Temel Bilgiler */}
        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Temel Bilgiler</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700">İlan Başlığı</label>
              <input type="text" name="title" required value={formData.title} onChange={handleChange} maxLength={100} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700">Açıklama</label>
              <textarea name="description" required value={formData.description} onChange={handleChange} rows={5} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500"></textarea>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Fiyat</label>
              <div className="mt-1 relative rounded-md shadow-sm flex">
                <input type="number" name="price" required min="0" value={formData.price} onChange={handleChange} className="flex-1 block w-full rounded-l-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
                <select name="currency" value={formData.currency} onChange={handleChange} className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-gray-300 bg-gray-50 text-gray-500 sm:text-sm">
                  <option value="TRY">TRY (₺)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">İlan Tipi</label>
              <select name="type" required value={formData.type} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500">
                <option value="satılık">Satılık</option>
                <option value="kiralık">Kiralık</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Kategori</label>
              <select name="category" required value={formData.category} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500">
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
              <select name="district" required value={formData.district} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500">
                <option value="">İlçe Seçin</option>
                {districts.map(d => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Mahalle</label>
              <select name="neighborhood" required value={formData.neighborhood} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500">
                <option value="">Mahalle Seçin</option>
                {filteredNeighborhoods.map(n => (
                  <option key={n.id} value={n.name}>{n.name}</option>
                ))}
              </select>
            </div>
            
            
            <div className="col-span-1 md:col-span-3">
              <label className="block text-sm font-medium text-gray-700">Açık Adres</label>
              <textarea name="address" required value={formData.address} onChange={handleChange} rows={2} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500"></textarea>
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
                    ...(address ? { address } : {}) // Sadece adres döndüyse açık adresi güncelle
                  }));
                }} 
              />
            </div>
            
            <div className="col-span-1 md:col-span-1">
              <label className="block text-sm font-medium text-gray-700">Enlem (Latitude)</label>
              <input type="text" name="latitude" value={formData.latitude} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div className="col-span-1 md:col-span-1">
              <label className="block text-sm font-medium text-gray-700">Boylam (Longitude)</label>
              <input type="text" name="longitude" value={formData.longitude} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
          </div>
        </div>

        {/* Detay Bilgiler */}
        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Detay Bilgiler</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Brüt m²</label>
              <input type="number" name="grossSqm" required value={formData.grossSqm} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Net m²</label>
              <input type="number" name="netSqm" required value={formData.netSqm} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Oda Sayısı</label>
              <select name="rooms" required value={formData.rooms} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500">
                <option value="">Seçiniz</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
                <option value="6+">6+</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Salon Sayısı</label>
              <select name="livingRooms" required value={formData.livingRooms} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500">
                <option value="">Seçiniz</option>
                <option value="0">0</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3+">3+</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Bina Yaşı</label>
              <input type="number" name="buildingAge" required value={formData.buildingAge} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Bulunduğu Kat</label>
              <input type="text" name="floor" value={formData.floor} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Toplam Kat</label>
              <input type="number" name="totalFloors" value={formData.totalFloors} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Banyo Sayısı</label>
              <input type="number" name="bathrooms" value={formData.bathrooms} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700">Isıtma</label>
              <select name="heating" value={formData.heating} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500">
                <option value="">Seçiniz</option>
                <option value="Doğalgaz (Kombi)">Doğalgaz (Kombi)</option>
                <option value="Merkezi Sistem">Merkezi Sistem</option>
                <option value="Yerden Isıtma">Yerden Isıtma</option>
                <option value="Klima">Klima</option>
                <option value="Soba">Soba</option>
                <option value="Yok">Yok</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700">Aidat (TRY)</label>
              <input type="number" name="dues" value={formData.dues} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 border p-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
          </div>
          
          {/* Checkbox Grubu */}
          <div className="mt-6 flex flex-wrap gap-6">
            <label className="flex items-center">
              <input type="checkbox" name="balcony" checked={formData.balcony} onChange={handleChange} className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4" />
              <span className="ml-2 text-sm text-gray-700">Balkon Var</span>
            </label>
            <label className="flex items-center">
              <input type="checkbox" name="furnished" checked={formData.furnished} onChange={handleChange} className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4" />
              <span className="ml-2 text-sm text-gray-700">Eşyalı</span>
            </label>
            <label className="flex items-center">
              <input type="checkbox" name="inComplex" checked={formData.inComplex} onChange={handleChange} className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4" />
              <span className="ml-2 text-sm text-gray-700">Site İçerisinde</span>
            </label>
            <label className="flex items-center">
              <input type="checkbox" name="eligibleForCredit" checked={formData.eligibleForCredit} onChange={handleChange} className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4" />
              <span className="ml-2 text-sm text-gray-700">Krediye Uygun</span>
            </label>
            <label className="flex items-center">
              <input type="checkbox" name="exchangeable" checked={formData.exchangeable} onChange={handleChange} className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4" />
              <span className="ml-2 text-sm text-gray-700">Takasa Uygun</span>
            </label>
          </div>
        </div>

        {/* Fotoğraflar */}
        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Fotoğraflar</h2>
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
            <div className="space-y-1 text-center">
              <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div className="flex text-sm text-gray-600 justify-center">
                <label className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none">
                  <span>Fotoğraf Seçin</span>
                  <input type="file" multiple accept="image/*" className="sr-only" onChange={handleImageChange} ref={fileInputRef} />
                </label>
              </div>
              <p className="text-xs text-gray-500">PNG, JPG, JPEG (Max 10MB)</p>
            </div>
          </div>
          
          {images.length > 0 && (
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {images.map((img, idx) => (
                <div key={idx} className="relative group rounded-lg overflow-hidden border">
                  <img src={URL.createObjectURL(img)} alt={`preview-${idx}`} className="w-full h-32 object-cover" />
                  {idx === 0 && (
                    <span className="absolute top-1 left-1 bg-blue-600 text-white text-xs px-2 py-1 rounded">Kapak</span>
                  )}
                  <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-center items-center space-y-2">
                    <button type="button" onClick={() => removeImage(idx)} className="text-white bg-red-600 px-2 py-1 rounded text-xs">Sil</button>
                    <div className="flex space-x-2">
                      <button type="button" onClick={() => moveImage(idx, 'up')} disabled={idx === 0} className="text-white bg-gray-700 px-2 py-1 rounded text-xs disabled:opacity-50">Sol</button>
                      <button type="button" onClick={() => moveImage(idx, 'down')} disabled={idx === images.length - 1} className="text-white bg-gray-700 px-2 py-1 rounded text-xs disabled:opacity-50">Sağ</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {loading && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-3"></div>
              <span className="text-blue-700 font-medium">{uploadStateText}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5 mt-3">
              <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
            </div>
          </div>
        )}

        <div className="pt-4 border-t flex justify-end space-x-3">
          <button type="button" onClick={() => router.back()} className="px-6 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">İptal</button>
          <button type="submit" disabled={loading || images.length === 0} className="px-6 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-400">
            İlanı Kaydet (Onaya Gönder)
          </button>
        </div>
      </form>
    </div>
  );
}

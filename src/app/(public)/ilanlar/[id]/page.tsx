'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/db';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const MapPicker = dynamic(() => import('@/components/MapPicker'), { ssr: false });

export default function ListingDetailPage() {
  const params = useParams();
  const listingId = params.id as string;
  
  const [listing, setListing] = useState<any>(null);
  const [realtor, setRealtor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeImage, setActiveImage] = useState<string>('');

  useEffect(() => {
    const fetchListing = async () => {
      try {
        const docRef = doc(db, COLLECTIONS.LISTINGS, listingId);
        const docSnap = await getDoc(docRef);
        
        if (!docSnap.exists() || docSnap.data().status !== 'active') {
          setNotFound(true);
          return;
        }

        const data = docSnap.data();
        setListing(data);
        
        // Kapak fotografini ayarla
        const cover = data.images?.find((img: any) => img.isCover)?.url || data.images?.[0]?.url || '/placeholder-home.jpg';
        setActiveImage(cover);

        // View Count'u artir
        // Firebase rules izin vermeyebilir public write'a, o yuzden catch icine alalim
        try {
          await updateDoc(docRef, {
            viewCount: increment(1)
          });
        } catch (e) {
          console.warn("View count guncellenemedi (Rules kaynakli olabilir)");
        }

        // Emlakci bilgisini cek
        if (data.realtorId) {
          const rDoc = await getDoc(doc(db, COLLECTIONS.REALTOR_PROFILES, data.realtorId));
          if (rDoc.exists()) {
            setRealtor(rDoc.data());
          }
        }
      } catch (err) {
        console.error("Ilan cekilemedi:", err);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };

    fetchListing();
  }, [listingId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center px-4">
        <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mb-6">
          <svg className="w-12 h-12 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">İlan Bulunamadı</h1>
        <p className="text-gray-500 mb-8 text-center max-w-md">Bu ilan yayından kaldırılmış, pasife alınmış veya hiç var olmamış olabilir.</p>
        <Link href="/ilanlar" className="bg-blue-600 text-white px-6 py-3 rounded-md font-medium hover:bg-blue-700">
          Tüm İlanlara Dön
        </Link>
      </div>
    );
  }

  const cleanPhone = (phone: string) => phone?.replace(/\D/g, '');

  const whatsappMessage = encodeURIComponent(`Merhaba, ${listing.listingNo} ilan numaralı ${listing.title} başlıklı ilanınız hakkında bilgi almak istiyorum.`);
  const whatsappUrl = realtor?.whatsapp ? `https://wa.me/90${cleanPhone(realtor.whatsapp)}?text=${whatsappMessage}` : '#';

  return (
    <div className="bg-gray-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* BREADCRUMB & HEADER */}
        <div className="mb-6">
          <nav className="flex text-sm text-gray-500 mb-4 space-x-2">
            <Link href="/" className="hover:text-blue-600">Ana Sayfa</Link>
            <span>/</span>
            <Link href="/ilanlar" className="hover:text-blue-600">İlanlar</Link>
            <span>/</span>
            <span className="text-gray-900 font-medium truncate">{listing.title}</span>
          </nav>
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">{listing.title}</h1>
              <div className="flex items-center text-gray-500 mt-2 text-sm md:text-base">
                <svg className="w-5 h-5 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                {listing.district}, {listing.neighborhood}
              </div>
            </div>
            <div className="flex flex-col items-start md:items-end">
              <span className="text-3xl font-extrabold text-blue-600">{listing.price?.toLocaleString('tr-TR')} {listing.currency}</span>
              <span className="text-sm text-gray-500 mt-1 font-medium bg-gray-200 px-2 py-0.5 rounded">İlan No: {listing.listingNo}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT: GALLERY & DETAILS */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* GALLERY */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="aspect-[16/9] bg-gray-900 relative">
                <img src={activeImage} alt="Main" className="w-full h-full object-contain" />
              </div>
              {listing.images && listing.images.length > 1 && (
                <div className="flex overflow-x-auto p-4 gap-4 bg-gray-50 border-t">
                  {listing.images.map((img: any, idx: number) => (
                    <button 
                      key={idx} 
                      onClick={() => setActiveImage(img.url)}
                      className={`flex-shrink-0 w-24 h-20 rounded-md overflow-hidden border-2 transition-all ${activeImage === img.url ? 'border-blue-600 opacity-100' : 'border-transparent opacity-60 hover:opacity-100'}`}
                    >
                      <img src={img.url} className="w-full h-full object-cover" alt={`thumb-${idx}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* AÇIKLAMA */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-4">İlan Açıklaması</h2>
              <div className="prose max-w-none text-gray-700 whitespace-pre-wrap">
                {listing.description}
              </div>
            </div>

            {/* OZELLIKLER */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-4">İlan Özellikleri</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8">
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">İlan Tipi</span><span className="font-semibold text-gray-900 capitalize">{listing.type}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Kategori</span><span className="font-semibold text-gray-900 capitalize">{listing.category}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Brüt M²</span><span className="font-semibold text-gray-900">{listing.grossSqm}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Net M²</span><span className="font-semibold text-gray-900">{listing.netSqm}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Oda Sayısı</span><span className="font-semibold text-gray-900">{listing.rooms}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Bina Yaşı</span><span className="font-semibold text-gray-900">{listing.buildingAge || '-'}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Bulunduğu Kat</span><span className="font-semibold text-gray-900">{listing.floor || '-'}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Kat Sayısı</span><span className="font-semibold text-gray-900">{listing.totalFloors || '-'}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Isıtma</span><span className="font-semibold text-gray-900">{listing.heating || '-'}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Banyo Sayısı</span><span className="font-semibold text-gray-900">{listing.bathrooms || '-'}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Balkon</span><span className="font-semibold text-gray-900">{listing.balcony ? 'Var' : 'Yok'}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Eşyalı</span><span className="font-semibold text-gray-900">{listing.furnished ? 'Evet' : 'Hayır'}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Site İçerisinde</span><span className="font-semibold text-gray-900">{listing.inComplex ? 'Evet' : 'Hayır'}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Krediye Uygun</span><span className="font-semibold text-gray-900">{listing.eligibleForCredit ? 'Evet' : 'Hayır'}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Takas</span><span className="font-semibold text-gray-900">{listing.exchangeable ? 'Evet' : 'Hayır'}</span></div>
                <div className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Aidat</span><span className="font-semibold text-gray-900">{listing.dues ? `${listing.dues} TL` : '-'}</span></div>
              </div>
            </div>
            
            {/* HARITA */}
            {listing.latitude && listing.longitude && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">
                <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-4">Konum</h2>
                <MapPicker initialLat={listing.latitude} initialLng={listing.longitude} readOnly={true} />
              </div>
            )}
            
          </div>

          {/* RIGHT: REALTOR CARD */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 sticky top-28">
              <h3 className="text-lg font-bold text-gray-900 mb-6 border-b pb-3">İlan Sahibi</h3>
              
              {realtor ? (
                <div>
                  <div className="flex items-center mb-6">
                    {realtor.logoUrl ? (
                      <img src={realtor.logoUrl} alt={realtor.officeName} className="w-16 h-16 rounded-full object-cover border mr-4" />
                    ) : (
                      <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-2xl font-bold uppercase mr-4">
                        {realtor.officeName?.charAt(0) || 'O'}
                      </div>
                    )}
                    <div>
                      <div className="font-bold text-lg text-gray-900">{realtor.officeName}</div>
                      <div className="text-sm text-gray-500">{realtor.authorizedPerson}</div>
                    </div>
                  </div>

                  <div className="space-y-4 mb-8">
                    {realtor.phone && (
                      <a href={`tel:${cleanPhone(realtor.phone)}`} className="flex items-center justify-center w-full bg-gray-900 text-white px-4 py-3 rounded-lg font-semibold hover:bg-gray-800 transition-colors shadow-sm">
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
                        {realtor.phone}
                      </a>
                    )}
                    {realtor.whatsapp && (
                      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center w-full bg-green-500 text-white px-4 py-3 rounded-lg font-semibold hover:bg-green-600 transition-colors shadow-sm">
                        <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                        WhatsApp
                      </a>
                    )}
                  </div>
                  
                  <div className="pt-6 border-t">
                    <p className="text-sm text-gray-500 flex items-center justify-center">
                      <svg className="w-4 h-4 mr-1 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
                      Vitrin55 Güvencesiyle
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center text-gray-500 py-6">
                  Emlakçı bilgileri yüklenemedi.
                </div>
              )}
            </div>
            
            {/* Güvenlik Uyarısı */}
            <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="text-sm font-bold text-yellow-800 mb-1">Güvenlik Uyarısı</h4>
              <p className="text-xs text-yellow-700">Vitrin55 üzerinden yapacağınız işlemlerde kapora ödemeden evi/arsa yerini görmeniz tavsiye edilir. Hiçbir zaman tanımadığınız kişilere ön ödeme yapmayın.</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

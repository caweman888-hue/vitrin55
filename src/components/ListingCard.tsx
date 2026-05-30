import Link from 'next/link';

interface ListingCardProps {
  listing: any;
  realtorName: string;
  realtorLogo?: string | null;
}

export default function ListingCard({ listing, realtorName, realtorLogo }: ListingCardProps) {
  const coverImg = listing.images?.find((img: any) => img.isCover)?.url || listing.images?.[0]?.url || '/placeholder-home.jpg';

  return (
    <Link href={`/ilanlar/${listing.id}`} className="group flex flex-col bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-xl transition-all duration-300">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
        <img 
          src={coverImg} 
          alt={listing.title} 
          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500" 
        />
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {listing.isFeatured && (
            <span className="bg-pink-600 text-white text-xs font-bold px-2 py-1 rounded shadow-sm">ÖNE ÇIKAN</span>
          )}
          <span className="bg-white/90 text-gray-900 text-xs font-semibold px-2 py-1 rounded shadow-sm capitalize backdrop-blur-sm">
            {listing.type}
          </span>
        </div>
        <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end">
          <span className="bg-blue-600 text-white text-sm font-bold px-3 py-1.5 rounded-lg shadow-md">
            {listing.price?.toLocaleString('tr-TR')} {listing.currency}
          </span>
        </div>
      </div>
      
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-semibold text-gray-900 line-clamp-1 mb-1 group-hover:text-blue-600 transition-colors">
          {listing.title}
        </h3>
        
        <div className="flex items-center text-sm text-gray-500 mb-3">
          <svg className="w-4 h-4 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
          <span className="truncate">{listing.district}, {listing.neighborhood}</span>
        </div>
        
        <div className="grid grid-cols-3 gap-2 border-t border-b border-gray-100 py-3 mb-3 text-center">
          <div className="flex flex-col">
            <span className="text-xs text-gray-400 font-medium">Oda Sayısı</span>
            <span className="text-sm font-semibold text-gray-700">{listing.rooms}</span>
          </div>
          <div className="flex flex-col border-l border-gray-100">
            <span className="text-xs text-gray-400 font-medium">Brüt M²</span>
            <span className="text-sm font-semibold text-gray-700">{listing.grossSqm}</span>
          </div>
          <div className="flex flex-col border-l border-gray-100">
            <span className="text-xs text-gray-400 font-medium">Bina Yaşı</span>
            <span className="text-sm font-semibold text-gray-700">{listing.buildingAge || '-'}</span>
          </div>
        </div>
        
        <div className="mt-auto flex justify-between items-center text-xs text-gray-500">
          <div className="flex items-center truncate pr-2">
            {realtorLogo ? (
              <img src={realtorLogo} alt={realtorName} className="w-6 h-6 rounded-full object-cover border mr-2 flex-shrink-0" />
            ) : (
              <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-2 font-bold uppercase flex-shrink-0">
                {realtorName.charAt(0)}
              </div>
            )}
            <span className="truncate">{realtorName}</span>
          </div>
          <span className="flex-shrink-0">{listing.createdAt?.toDate ? listing.createdAt.toDate().toLocaleDateString('tr-TR') : ''}</span>
        </div>
      </div>
    </Link>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icon in leaflet with webpack
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface MapPickerProps {
  initialLat?: string;
  initialLng?: string;
  onLocationSelect?: (lat: string, lng: string, address: string) => void;
  readOnly?: boolean;
}

// Haritanın merkeze uçması için helper component
function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    if (center[0] && center[1]) {
      map.flyTo(center, 15);
    }
  }, [center, map]);
  return null;
}

// Click eventlerini yakalayacak helper
function MapEvents({ onClick, readOnly }: { onClick: (lat: number, lng: number) => void, readOnly?: boolean }) {
  useMapEvents({
    click(e) {
      if (!readOnly) {
        onClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export default function MapPicker({ initialLat, initialLng, onLocationSelect, readOnly }: MapPickerProps) {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Default to Turkey center
  const defaultCenter: [number, number] = [39.92077, 32.85411]; // Ankara

  useEffect(() => {
    if (initialLat && initialLng && !isNaN(Number(initialLat)) && !isNaN(Number(initialLng))) {
      setPosition([Number(initialLat), Number(initialLng)]);
    }
  }, [initialLat, initialLng]);

  // Debounce logic for Nominatim search
  useEffect(() => {
    if (searchQuery.length < 3) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setIsSearching(true);
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=tr&q=${encodeURIComponent(searchQuery)}`);
        const data = await response.json();
        setSearchResults(data);
        setShowDropdown(true);
      } catch (error) {
        console.error('Error fetching location data:', error);
      } finally {
        setIsSearching(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const handleResultSelect = (result: any) => {
    const lat = Number(result.lat);
    const lon = Number(result.lon);
    setPosition([lat, lon]);
    setSearchQuery(result.display_name);
    setShowDropdown(false);
    if (onLocationSelect) {
      onLocationSelect(lat.toString(), lon.toString(), result.display_name);
    }
  };

  const handleMapClick = (lat: number, lng: number) => {
    setPosition([lat, lng]);
    if (onLocationSelect) {
      onLocationSelect(lat.toString(), lng.toString(), '');
    }
  };

  return (
    <div className="w-full flex flex-col space-y-2">
      {!readOnly && (
        <div className="relative z-20">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => { if (searchResults.length > 0) setShowDropdown(true); }}
            placeholder="Adres, ilçe, mahalle vb. arayın (örn: Kadıköy, İstanbul)"
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 shadow-sm"
          />
          {isSearching && (
            <div className="absolute right-3 top-2.5">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
            </div>
          )}
          {showDropdown && searchResults.length > 0 && (
            <ul className="absolute z-30 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
              {searchResults.map((result, idx) => (
                <li
                  key={idx}
                  onClick={() => handleResultSelect(result)}
                  className="p-3 hover:bg-blue-50 cursor-pointer text-sm border-b last:border-b-0 text-gray-700"
                >
                  {result.display_name}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="h-[400px] w-full rounded-md overflow-hidden border border-gray-300 relative z-10 shadow-sm">
        <MapContainer
          center={position || defaultCenter}
          zoom={position ? 15 : 6}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {position && (
            <>
              <Marker position={position} />
              <MapController center={position} />
            </>
          )}
          <MapEvents onClick={handleMapClick} readOnly={readOnly} />
        </MapContainer>
      </div>
    </div>
  );
}

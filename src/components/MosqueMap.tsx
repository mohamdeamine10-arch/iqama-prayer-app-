import React, { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, Marker, NavigationControl, Popup, LngLatBounds, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Mosque } from '../types';

setWorkerUrl(workerUrl);
interface MosqueMapProps { mosques: Mosque[]; currentLat: number; currentLng: number; showUserLocation: boolean; }
const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export const MosqueMap: React.FC<MosqueMapProps> = ({ mosques, currentLat, currentLng, showUserLocation }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const map = new MapLibreMap({ container: containerRef.current, style: MAP_STYLE, center: [currentLng, currentLat], zoom: 14, attributionControl: true, cooperativeGestures: true });
    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: false }), 'top-left');
    map.on('load', () => { setMapError(null); map.resize(); });
    map.on('error', (event) => {
      if (!map.isStyleLoaded()) setMapError(event.error?.message || 'تعذر تحميل الخريطة. تحقق من اتصال الإنترنت.');
    });
    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];
    const bounds = new LngLatBounds();
    let hasBounds = false;

    if (showUserLocation) {
      const element = document.createElement('div');
      element.className = 'iqama-map-user-marker';
      element.setAttribute('aria-label', 'موقعك الحالي');
      const marker = new Marker({ element, anchor: 'center' }).setLngLat([currentLng, currentLat]).setPopup(new Popup({ offset: 18 }).setText('موقعك الحالي')).addTo(map);
      markersRef.current.push(marker); bounds.extend([currentLng, currentLat]); hasBounds = true;
    }

    mosques.forEach((mosque) => {
      if (!Number.isFinite(mosque.lat) || !Number.isFinite(mosque.lng)) return;
      const element = document.createElement('button');
      element.type = 'button'; element.className = 'iqama-map-mosque-marker';
      element.setAttribute('aria-label', mosque.nameAr); element.title = mosque.nameAr;
      const popup = new Popup({ offset: 18, closeButton: true, maxWidth: '240px' }).setText(mosque.nameAr);
      const marker = new Marker({ element, anchor: 'bottom' }).setLngLat([mosque.lng, mosque.lat]).setPopup(popup).addTo(map);
      markersRef.current.push(marker); bounds.extend([mosque.lng, mosque.lat]); hasBounds = true;
    });

    if (hasBounds) {
      if (showUserLocation && mosques.length === 0) map.flyTo({ center: [currentLng, currentLat], zoom: 15, duration: 500 });
      else map.fitBounds(bounds, { padding: 42, maxZoom: 15, duration: 500 });
    } else { map.setCenter([currentLng, currentLat]); map.setZoom(13); }
  }, [mosques, currentLat, currentLng, showUserLocation]);

  return (
    <section className="overflow-hidden rounded-2xl border border-[#1F4536] bg-[#0D221A]" aria-label="خريطة المساجد القريبة">
      <div className="flex items-center justify-between px-3 py-2">
        <span className="text-xs font-bold text-[#E5C358]">خريطة المساجد القريبة</span>
        <span className="text-[10px] text-[#D9CCA7]/60">OpenStreetMap</span>
      </div>
      <div className="relative">
        <div ref={containerRef} className="iqama-mosque-map h-[280px] w-full" />
        {mapError && <div className="absolute inset-x-3 bottom-3 rounded-xl border border-amber-500/40 bg-[#07130F]/95 px-3 py-2 text-center text-[11px] text-amber-200">{mapError}</div>}
        {!showUserLocation && <div className="absolute inset-x-3 top-3 rounded-lg bg-[#07130F]/90 px-2 py-1 text-center text-[10px] text-[#D9CCA7]">فعّل إذن الموقع لإظهار موقعك والمساجد الأقرب إليك</div>}
      </div>
    </section>
  );
};

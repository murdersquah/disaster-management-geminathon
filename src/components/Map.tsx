import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Circle, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { RiskZone, EvacuationRoute, Shelter, RiskLevel, Signal } from '../types';

// Fix for default marker icons in Leaflet with Vite
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapProps {
  riskZones: RiskZone[];
  routes: EvacuationRoute[];
  shelters: Shelter[];
  signals?: Signal[];
  center?: { lat: number; lng: number };
  isMinimized?: boolean;
}

const defaultCenter: [number, number] = [13.0827, 80.2707]; // Default to Chennai

const RISK_COLORS = {
  [RiskLevel.HIGH]: '#ef4444', // red-500
  [RiskLevel.MEDIUM]: '#f59e0b', // amber-500
  [RiskLevel.LOW]: '#22c55e' // green-500
};

const getSignalIcon = (score: number) => {
  const color = score <= 40 ? '#ef4444' : score <= 70 ? '#f59e0b' : '#10b981';
  return L.divIcon({
    className: 'custom-signal-icon',
    html: `<div style="background-color: ${color}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px rgba(0,0,0,0.5);"></div>`,
    iconSize: [12, 12],
    iconAnchor: [6, 6]
  });
};

// Component to handle map centering when center prop changes
function ChangeView({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

// Component to handle map resizing
function ResizeHandler() {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 300); // Wait for animation to finish
    return () => clearTimeout(timer);
  }, [map]);
  return null;
}

export const Map: React.FC<MapProps> = ({ riskZones, routes, shelters, signals = [], center, isMinimized }) => {
  const mapCenter: [number, number] = center ? [center.lat, center.lng] : defaultCenter;

  return (
    <div className="w-full h-full relative bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
      {isMinimized && (
        <div className="absolute inset-0 z-[1000] bg-zinc-900 flex items-center px-4">
          <div className="flex items-center gap-2 text-zinc-400">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-widest">Map Tab (Minimized)</span>
          </div>
        </div>
      )}
      
      <MapContainer
        center={mapCenter}
        zoom={12}
        scrollWheelZoom={true}
        className="w-full h-full"
        style={{ background: '#18181b' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        
        <ChangeView center={mapCenter} />
        <ResizeHandler />

        {/* Signals */}
        {signals.filter(s => s.location).map((signal) => (
          <Marker
            key={signal.id}
            position={[signal.location!.lat, signal.location!.lng]}
            icon={getSignalIcon(signal.credibilityScore)}
          >
            <Popup>
              <div className="p-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold uppercase text-zinc-500">{signal.sourceType}</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase ${
                    signal.credibilityScore <= 40 ? 'bg-red-500/20 text-red-400' :
                    signal.credibilityScore <= 70 ? 'bg-amber-500/20 text-amber-400' :
                    'bg-emerald-500/20 text-emerald-400'
                  }`}>
                    {signal.credibilityScore}% Trust
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-tight mb-1">"{signal.content.substring(0, 60)}..."</p>
                <p className="text-[10px] text-zinc-500 italic">{signal.explanation}</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Risk Zones */}
        {riskZones.map((zone) => (
          <Circle
            key={zone.id}
            center={[zone.center.lat, zone.center.lng]}
            radius={zone.radius}
            pathOptions={{
              fillColor: RISK_COLORS[zone.risk],
              fillOpacity: 0.35,
              color: RISK_COLORS[zone.risk],
              opacity: 0.8,
              weight: 2,
            }}
          >
            <Popup>
              <div className="p-1">
                <h3 className="font-bold text-sm mb-1">{zone.name}</h3>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    zone.risk === RiskLevel.HIGH ? 'bg-red-500/20 text-red-400' :
                    zone.risk === RiskLevel.MEDIUM ? 'bg-amber-500/20 text-amber-400' :
                    'bg-green-500/20 text-green-400'
                  }`}>
                    {zone.risk} Risk
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-zinc-300">{zone.reason}</p>
              </div>
            </Popup>
          </Circle>
        ))}

        {/* Evacuation Routes */}
        {routes.map((route) => (
          <Polyline
            key={route.id}
            positions={route.path.map(p => [p.lat, p.lng] as [number, number])}
            pathOptions={{
              color: route.type === 'safe' ? '#10b981' : (route.status === 'blocked' || route.type === 'dangerous' ? '#ef4444' : '#3b82f6'),
              opacity: 0.8,
              weight: route.type === 'safe' ? 6 : 4,
              dashArray: route.type === 'safe' ? undefined : (route.status === 'open' ? '10, 10' : undefined)
            }}
          >
            <Popup>
              <div className="p-1">
                <h3 className="font-bold text-sm mb-1">{route.name}</h3>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    route.type === 'safe' ? 'bg-emerald-500/20 text-emerald-400' :
                    (route.status === 'blocked' || route.type === 'dangerous' ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400')
                  }`}>
                    {route.type === 'safe' ? 'Verified Safe Route' : route.status}
                  </span>
                </div>
                {route.reason && <p className="text-xs leading-relaxed text-zinc-300 italic mb-2">"{route.reason}"</p>}
                {route.historicalContext && (
                  <div className="mt-2 pt-2 border-t border-zinc-700/50">
                    <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest block mb-1">Historical Resilience</span>
                    <p className="text-[10px] text-zinc-400 leading-tight">{route.historicalContext}</p>
                  </div>
                )}
              </div>
            </Popup>
          </Polyline>
        ))}

        {/* Shelters */}
        {shelters.map((shelter) => (
          <Marker
            key={shelter.id}
            position={[shelter.location.lat, shelter.location.lng]}
          >
            <Popup>
              <div className="p-1">
                <h3 className="font-bold text-sm mb-1">{shelter.name}</h3>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    shelter.status === 'safe' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                  }`}>
                    {shelter.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-zinc-400">
                  <span>Capacity</span>
                  <span className="font-mono">{shelter.currentOccupancy}/{shelter.capacity}</span>
                </div>
                <div className="w-full h-1 bg-zinc-800 rounded-full mt-1 overflow-hidden">
                  <div 
                    className={`h-full transition-all ${
                      (shelter.currentOccupancy / shelter.capacity) > 0.9 ? 'bg-red-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, (shelter.currentOccupancy / shelter.capacity) * 100)}%` }}
                  />
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      
      {/* Custom Map Overlay for Dark Mode styling of Leaflet controls */}
      <style>{`
        .leaflet-container {
          background: #18181b !important;
        }
        .leaflet-control-zoom-in, .leaflet-control-zoom-out {
          background-color: #27272a !important;
          color: #f4f4f5 !important;
          border-color: #3f3f46 !important;
        }
        .leaflet-control-attribution {
          background-color: rgba(24, 24, 27, 0.8) !important;
          color: #71717a !important;
        }
        .leaflet-control-attribution a {
          color: #a1a1aa !important;
        }
        .leaflet-popup-content-wrapper {
          background-color: #18181b !important;
          color: #f4f4f5 !important;
          border: 1px solid #3f3f46;
        }
        .leaflet-popup-tip {
          background-color: #18181b !important;
        }
      `}</style>
    </div>
  );
};

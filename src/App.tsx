import React, { useState, useCallback, useEffect } from 'react';
import { Chat } from './components/Chat';
import { Map } from './components/Map';
import { ResourcePanel } from './components/ResourcePanel';
import { AgentAnalysisPanel } from './components/AgentAnalysisPanel';
import { SignalIntelligence } from './components/SignalIntelligence';
import { MeshMode } from './components/MeshMode';
import { runMultiAgentSimulation } from './services/geminiService';
import { runRuleBasedSimulation } from './services/ruleEngine';
import { logEvent, getAllSignals, seedInitialData } from './services/offlineService';
import { Scenario, DisasterPlan, Resource, ViewType, ConnectivityMode, Signal } from './types';
import { 
  Shield, 
  Info, 
  AlertTriangle, 
  Home, 
  BarChart3, 
  Brain,
  Map as MapIcon,
  ChevronRight,
  Radio,
  Activity,
  Wifi,
  WifiOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [activeView, setActiveView] = useState<ViewType>('home');
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [plan, setPlan] = useState<DisasterPlan | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showExplainable, setShowExplainable] = useState(true);
  const [connectivity, setConnectivity] = useState<ConnectivityMode>('online');
  const [signals, setSignals] = useState<Signal[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Load signals and geolocation on mount
  useEffect(() => {
    const load = async () => {
      await seedInitialData();
      const all = await getAllSignals();
      setSignals(all);
    };
    load();

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error("Geolocation error:", error);
          setLocationError("Location permission denied. Using fallback manual location.");
          // Fallback location (e.g., Chennai center)
          setUserLocation({ lat: 13.0827, lng: 80.2707 });
        }
      );
    } else {
      setLocationError("Geolocation not supported. Using fallback manual location.");
      setUserLocation({ lat: 13.0827, lng: 80.2707 });
    }
  }, []);

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => setConnectivity('online');
    const handleOffline = () => setConnectivity('offline');
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleAnalyze = useCallback(async (description: string, image: string | undefined, resources: Resource[]) => {
    setIsLoading(true);
    const newScenario: Scenario = {
      description,
      image,
      resources,
      userLocation: userLocation || undefined
    };
    setScenario(newScenario);

    try {
      let result: DisasterPlan;
      if (connectivity === 'offline') {
        result = runRuleBasedSimulation(newScenario);
        await logEvent('fallback_simulation_run', newScenario);
      } else {
        result = await runMultiAgentSimulation(newScenario);
        await logEvent('ai_simulation_run', newScenario);
      }
      setPlan(result);
      setActiveView('map');
    } catch (error) {
      console.error("Simulation failed:", error);
      // Fallback if AI fails even when online
      const fallbackResult = runRuleBasedSimulation(newScenario);
      setPlan(fallbackResult);
      setActiveView('map');
      alert("AI Simulation failed. Switched to rule-based fallback.");
    } finally {
      setIsLoading(false);
    }
  }, [connectivity, userLocation]);

  const navItems = [
    { id: 'home', label: 'Home', icon: Home, description: 'Disaster Input' },
    { id: 'map', label: 'Map View', icon: MapIcon, description: 'Tactical Visualization' },
    { id: 'signals', label: 'Signal Intel', icon: Activity, description: 'Trust Engine' },
    { id: 'analysis', label: 'Agent Insights', icon: Brain, description: 'AI Reasoning' },
    { id: 'mesh', label: 'Mesh Mode', icon: Radio, description: 'P2P Sync' },
    { id: 'resources', label: 'Resources', icon: BarChart3, description: 'Planning & Allocation' },
  ];

  const renderActiveView = () => {
    switch (activeView) {
      case 'home':
        return <Chat onAnalyze={handleAnalyze} isLoading={isLoading} isOffline={connectivity === 'offline'} userLocation={userLocation} />;
      case 'map':
        return (
          <Map 
            riskZones={plan?.riskZones || []} 
            routes={plan?.evacuationRoutes || []} 
            shelters={plan?.shelters || []}
            signals={signals}
            center={plan?.riskZones?.[0]?.center || userLocation || undefined}
          />
        );
      case 'signals':
        return <SignalIntelligence />;
      case 'analysis':
        return (
          <AgentAnalysisPanel 
            analyses={plan?.agentAnalyses || []} 
            showExplainable={showExplainable} 
          />
        );
      case 'mesh':
        return <MeshMode connectivity={connectivity} />;
      case 'resources':
        return (
          <ResourcePanel 
            resources={scenario?.resources || []} 
            recommendations={plan?.resourceRecommendations || []}
            allocations={plan?.resourceAllocations || []} 
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 overflow-hidden font-sans">
      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-zinc-800 bg-zinc-900/50 flex flex-col shrink-0">
        <div className="p-6 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
              <Shield className="text-emerald-500" size={20} />
            </div>
            <h1 className="font-bold text-sm tracking-tight uppercase">Command Center</h1>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id as ViewType)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all group ${
                activeView === item.id 
                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' 
                  : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300 border border-transparent'
              }`}
            >
              <item.icon size={20} className={activeView === item.id ? 'text-emerald-400' : 'text-zinc-500 group-hover:text-zinc-300'} />
              <div className="text-left">
                <div className="text-sm font-bold">{item.label}</div>
                <div className="text-[10px] opacity-60 font-medium">{item.description}</div>
              </div>
              {activeView === item.id && (
                <ChevronRight size={14} className="ml-auto text-emerald-500" />
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-zinc-800">
          <button
            onClick={() => setShowExplainable(!showExplainable)}
            className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-all ${
              showExplainable 
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <Info size={14} />
              Explainable AI
            </div>
            <span className="uppercase text-[10px]">{showExplainable ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* Header */}
        <header className="h-16 border-b border-zinc-800 bg-zinc-900/20 backdrop-blur-sm flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
            <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
              {navItems.find(n => n.id === activeView)?.label}
            </h2>
            <div className="flex items-center gap-2">
              {plan && (
                <div className="flex items-center gap-2 text-[10px] text-zinc-500 bg-zinc-900/50 px-3 py-1 rounded-full border border-zinc-800">
                  <span className="flex items-center gap-1">
                    <div className={`w-1.5 h-1.5 rounded-full ${plan.isFallback ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`} /> 
                    {plan.isFallback ? 'Fallback Engine' : 'Live Analysis'}
                  </span>
                  <span>•</span>
                  <span>Updated: {new Date(plan.timestamp).toLocaleTimeString()}</span>
                </div>
              )}
              
              {/* Location Status */}
              <div className={`flex items-center gap-2 text-[10px] font-bold uppercase px-3 py-1 rounded-full border transition-all ${
                locationError 
                  ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' 
                  : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
              }`}>
                <MapIcon size={12} />
                {userLocation ? `${userLocation.lat.toFixed(2)}, ${userLocation.lng.toFixed(2)}` : 'Locating...'}
              </div>

              {locationError && (
                <div className="flex items-center gap-2">
                  <input 
                    type="number" 
                    placeholder="Lat"
                    className="w-16 bg-zinc-800 border border-zinc-700 rounded px-2 py-0.5 text-[10px]"
                    onChange={(e) => setUserLocation(prev => ({ lat: parseFloat(e.target.value) || 0, lng: prev?.lng || 0 }))}
                  />
                  <input 
                    type="number" 
                    placeholder="Lng"
                    className="w-16 bg-zinc-800 border border-zinc-700 rounded px-2 py-0.5 text-[10px]"
                    onChange={(e) => setUserLocation(prev => ({ lat: prev?.lat || 0, lng: parseFloat(e.target.value) || 0 }))}
                  />
                </div>
              )}

              {/* Connectivity Toggle (Demo) */}
              <button
                onClick={() => setConnectivity(prev => prev === 'online' ? 'offline' : 'online')}
                className={`flex items-center gap-2 text-[10px] font-bold uppercase px-3 py-1 rounded-full border transition-all ${
                  connectivity === 'online' 
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                    : 'bg-red-500/10 border-red-500/20 text-red-500'
                }`}
              >
                {connectivity === 'online' ? <Wifi size={12} /> : <WifiOff size={12} />}
                {connectivity}
              </button>
            </div>
          </div>

          {plan && (
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-amber-500/10 rounded-lg border border-amber-500/20">
                <AlertTriangle className="text-amber-500" size={14} />
              </div>
              <span className="text-xs font-medium text-zinc-400 truncate max-w-md">
                {plan.summary.substring(0, 100)}...
              </span>
            </div>
          )}
        </header>

        {/* View Content */}
        <div className="flex-1 p-8 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full w-full"
            >
              {renderActiveView()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

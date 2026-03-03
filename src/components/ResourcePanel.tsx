import React, { useState, useEffect } from 'react';
import { Resource, ResourceRecommendation } from '../types';
import { Package, CheckCircle2, AlertTriangle, Brain, User, ArrowRight, ShieldAlert, Plus, Minus } from 'lucide-react';

interface ResourcePanelProps {
  resources: Resource[];
  recommendations: ResourceRecommendation[];
  allocations: { resourceId: string; amount: number; target: string }[];
}

export const ResourcePanel: React.FC<ResourcePanelProps> = ({ resources, recommendations, allocations }) => {
  const [mode, setMode] = useState<'ai' | 'user'>('ai');
  const [localCounts, setLocalCounts] = useState<Record<string, number>>({});

  // Initialize localCounts from resources prop and ensure common types are present
  useEffect(() => {
    const initialCounts: Record<string, number> = {};
    
    // Start with 0 for common types as requested (initial value empty or zero)
    const commonTypes = ['Ambulances', 'Fire trucks', 'Rescue boats', 'Medical teams', 'Supply trucks'];
    commonTypes.forEach(t => initialCounts[t] = 0);

    // Override with any resources passed from the scenario
    resources.forEach(r => {
      initialCounts[r.type] = r.total;
    });

    // Also ensure any recommended types are in the counts
    recommendations.forEach(rec => {
      if (initialCounts[rec.type] === undefined) {
        initialCounts[rec.type] = 0;
      }
    });

    setLocalCounts(initialCounts);
  }, [resources, recommendations]);

  const handleUpdateCount = (type: string, delta: number) => {
    setLocalCounts(prev => ({
      ...prev,
      [type]: Math.max(0, (prev[type] || 0) + delta)
    }));
  };

  const handleSetCount = (type: string, value: number) => {
    setLocalCounts(prev => ({
      ...prev,
      [type]: Math.max(0, value)
    }));
  };

  const renderAIRecommendations = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recommendations.map((rec, idx) => (
          <div key={idx} className="bg-zinc-800 border border-zinc-700 rounded-xl p-4 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Package size={18} className="text-emerald-400" />
                <span className="font-bold text-sm uppercase tracking-wider">{rec.type}</span>
              </div>
              <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                rec.priority === 'High' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                rec.priority === 'Medium' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' :
                'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
              }`}>
                {rec.priority} Priority
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-mono font-bold text-zinc-100">{rec.requiredCount}</span>
                <span className="text-[10px] text-zinc-500 uppercase font-bold">Units Required</span>
              </div>
              
              <div className="bg-zinc-900/50 rounded-lg p-3 border border-zinc-800">
                <div className="text-[10px] text-zinc-500 uppercase font-bold mb-1 flex items-center gap-1">
                  <ArrowRight size={10} /> Deployment Plan
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{rec.deploymentPlan}</p>
              </div>

              <div className="bg-red-500/5 rounded-lg p-3 border border-red-500/10">
                <div className="text-[10px] text-red-400 uppercase font-bold mb-1 flex items-center gap-1">
                  <ShieldAlert size={10} /> Shortfall Analysis
                </div>
                <p className="text-xs text-red-300/80 leading-relaxed italic">{rec.shortfallAnalysis}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      {recommendations.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
          <Brain size={48} className="mb-4 opacity-20" />
          <p className="text-sm italic">No AI recommendations available. Please run a disaster analysis first.</p>
        </div>
      )}
    </div>
  );

  const renderUserComparison = () => {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4">
          {recommendations.map((rec, idx) => {
            // Find the best match in localCounts
            const available = localCounts[rec.type] ?? 0;
            const diff = available - rec.requiredCount;
            const isShortage = diff < 0;

            return (
              <div key={idx} className="bg-zinc-800 border border-zinc-700 rounded-xl p-5 shadow-lg">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                      <Package size={18} className="text-emerald-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-zinc-100 uppercase tracking-widest text-sm">
                        {rec.type}
                      </h3>
                      <div className="text-[10px] text-zinc-500 font-bold uppercase mt-0.5">Tactical Resource</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 bg-zinc-900/50 p-2 rounded-xl border border-zinc-800">
                    <div className="text-[10px] text-zinc-500 uppercase font-black px-2">Adjust Available</div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleUpdateCount(rec.type, -1)}
                        className="w-8 h-8 flex items-center justify-center bg-zinc-800 hover:bg-zinc-700 text-zinc-400 rounded-lg border border-zinc-700 transition-colors"
                      >
                        <Minus size={14} />
                      </button>
                      <input 
                        type="number"
                        value={available}
                        onChange={(e) => handleSetCount(rec.type, parseInt(e.target.value) || 0)}
                        className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg py-1 text-center font-mono text-sm font-bold text-emerald-400 focus:outline-none focus:border-emerald-500/50"
                        min="0"
                      />
                      <button 
                        onClick={() => handleUpdateCount(rec.type, 1)}
                        className="w-8 h-8 flex items-center justify-center bg-zinc-800 hover:bg-zinc-700 text-zinc-400 rounded-lg border border-zinc-700 transition-colors"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>

                  {isShortage ? (
                    <div className="flex items-center gap-2 text-red-400 bg-red-400/10 px-3 py-1.5 rounded-full border border-red-400/20 text-[10px] font-bold uppercase">
                      <AlertTriangle size={14} /> Critical Shortage
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-emerald-400 bg-emerald-400/10 px-3 py-1.5 rounded-full border border-emerald-400/20 text-[10px] font-bold uppercase">
                      <CheckCircle2 size={14} /> Sufficient
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-6">
                  <div className="space-y-1 bg-zinc-900/30 p-3 rounded-xl border border-zinc-800/50">
                    <div className="text-[10px] text-zinc-500 uppercase font-bold">Required</div>
                    <div className="text-2xl font-mono font-bold text-zinc-100">{rec.requiredCount}</div>
                  </div>
                  <div className="space-y-1 bg-zinc-900/30 p-3 rounded-xl border border-zinc-800/50">
                    <div className="text-[10px] text-zinc-500 uppercase font-bold">Available</div>
                    <div className="text-2xl font-mono font-bold text-zinc-300">{available}</div>
                  </div>
                  <div className="space-y-1 bg-zinc-900/30 p-3 rounded-xl border border-zinc-800/50">
                    <div className="text-[10px] text-zinc-500 uppercase font-bold">Gap</div>
                    <div className={`text-2xl font-mono font-bold ${isShortage ? 'text-red-500' : 'text-emerald-500'}`}>
                      {isShortage ? diff : `+${diff}`}
                    </div>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-zinc-900/80 rounded-xl border border-zinc-800 relative overflow-hidden">
                  <div className={`absolute left-0 top-0 bottom-0 w-1 ${isShortage ? 'bg-red-500' : 'bg-emerald-500'}`} />
                  <h4 className={`text-[10px] uppercase font-black mb-2 ${isShortage ? 'text-red-400' : 'text-emerald-400'}`}>
                    Optimized Allocation Strategy
                  </h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {isShortage 
                      ? `Prioritizing ${available} units to highest-risk zones. ${Math.abs(diff)} units must be requested from neighboring regions immediately.`
                      : `Fully meeting requirements. Surplus of ${diff} units held in reserve for secondary waves or unexpected escalations.`
                    }
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        {recommendations.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
            <User size={48} className="mb-4 opacity-20" />
            <p className="text-sm italic">No scenario data to compare. Define a disaster scenario and available resources first.</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-6 overflow-hidden flex flex-col h-full shadow-2xl">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-black text-xl text-zinc-100 uppercase tracking-tighter">Operational Intelligence</h2>
          <p className="text-xs text-zinc-500 font-medium uppercase tracking-widest mt-1">Resource Planning & Tactical Allocation</p>
        </div>
        
        <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800">
          <button
            onClick={() => setMode('ai')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-bold uppercase transition-all ${
              mode === 'ai' ? 'bg-emerald-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Brain size={14} /> AI Recommendation
          </button>
          <button
            onClick={() => setMode('user')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-bold uppercase transition-all ${
              mode === 'user' ? 'bg-emerald-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <User size={14} /> User Input Mode
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
        {mode === 'ai' ? renderAIRecommendations() : renderUserComparison()}
      </div>
    </div>
  );
};

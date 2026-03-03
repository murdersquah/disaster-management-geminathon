import React, { useState, useEffect } from 'react';
import { Signal, RiskLevel } from '../types';
import { getAllSignals } from '../services/offlineService';
import { AlertCircle, CheckCircle2, Info, Search, Filter, ArrowUpDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const SignalIntelligence: React.FC = () => {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [sortField, setSortField] = useState<keyof Signal>('credibilityScore');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedSignal, setSelectedSignal] = useState<Signal | null>(null);

  useEffect(() => {
    const load = async () => {
      const all = await getAllSignals();
      setSignals(all);
    };
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  const filteredSignals = signals
    .filter(s => filter === 'all' || s.disasterType.toLowerCase().includes(filter.toLowerCase()))
    .filter(s => s.content.toLowerCase().includes(search.toLowerCase()) || s.sourceType.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return 0;
    });

  const getScoreColor = (score: number) => {
    if (score <= 40) return 'text-red-400 bg-red-500/10 border-red-500/20';
    if (score <= 70) return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
      <div className="p-6 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
        <div>
          <h2 className="font-bold text-lg text-zinc-100 tracking-tight">Signal Intelligence</h2>
          <p className="text-xs text-zinc-500 uppercase tracking-widest font-medium">Misinformation Filtering & Analysis</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={14} />
            <input
              type="text"
              placeholder="Search signals..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 bg-zinc-800 border border-zinc-700 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/50 w-64"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/50"
          >
            <option value="all">All Disasters</option>
            <option value="flood">Flood</option>
            <option value="fire">Fire</option>
            <option value="earthquake">Earthquake</option>
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex">
        <div className="flex-1 overflow-y-auto p-6">
          <table className="w-full text-left border-separate border-spacing-y-2">
            <thead>
              <tr className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">
                <th className="px-4 py-2">Source</th>
                <th className="px-4 py-2">Disaster</th>
                <th className="px-4 py-2">Content</th>
                <th className="px-4 py-2 cursor-pointer hover:text-zinc-300" onClick={() => {
                  setSortField('credibilityScore');
                  setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                }}>
                  <div className="flex items-center gap-1">
                    Credibility <ArrowUpDown size={10} />
                  </div>
                </th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredSignals.map((signal) => (
                <tr
                  key={signal.id}
                  onClick={() => setSelectedSignal(signal)}
                  className={`group cursor-pointer transition-all hover:bg-zinc-800/50 ${selectedSignal?.id === signal.id ? 'bg-zinc-800/80' : ''}`}
                >
                  <td className="px-4 py-4 first:rounded-l-xl border-y border-l border-zinc-800 group-hover:border-zinc-700">
                    <span className="text-[10px] font-bold uppercase px-2 py-1 bg-zinc-800 rounded-lg text-zinc-400 border border-zinc-700">
                      {signal.sourceType}
                    </span>
                  </td>
                  <td className="px-4 py-4 border-y border-zinc-800 group-hover:border-zinc-700">
                    <span className="text-xs font-medium text-zinc-300 capitalize">{signal.disasterType}</span>
                  </td>
                  <td className="px-4 py-4 border-y border-zinc-800 group-hover:border-zinc-700 max-w-xs">
                    <p className="text-xs text-zinc-400 truncate">{signal.content}</p>
                  </td>
                  <td className="px-4 py-4 border-y border-zinc-800 group-hover:border-zinc-700">
                    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold ${getScoreColor(signal.credibilityScore)}`}>
                      {signal.credibilityScore}%
                    </div>
                  </td>
                  <td className="px-4 py-4 last:rounded-r-xl border-y border-r border-zinc-800 group-hover:border-zinc-700">
                    {signal.usedByAI ? (
                      <div className="flex items-center gap-1.5 text-emerald-500 text-[10px] font-bold uppercase">
                        <CheckCircle2 size={12} /> Verified
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-zinc-500 text-[10px] font-bold uppercase">
                        <AlertCircle size={12} /> Filtered
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <AnimatePresence>
          {selectedSignal && (
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className="w-96 border-l border-zinc-800 bg-zinc-900/80 backdrop-blur-md p-6 overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-sm uppercase tracking-widest">Signal Details</h3>
                <button onClick={() => setSelectedSignal(null)} className="text-zinc-500 hover:text-zinc-300">
                  <AlertCircle size={18} className="rotate-45" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Raw Content</label>
                  <div className="p-4 bg-zinc-800/50 rounded-xl border border-zinc-700/50 text-xs text-zinc-300 leading-relaxed italic">
                    "{selectedSignal.content}"
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">AI Explanation</label>
                  <div className="p-4 bg-emerald-500/5 rounded-xl border border-emerald-500/10 text-xs text-zinc-300 leading-relaxed">
                    {selectedSignal.explanation}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-zinc-800/50 rounded-xl border border-zinc-700/50">
                    <div className="text-[10px] font-bold text-zinc-500 uppercase mb-1">Contradictions</div>
                    <div className={`text-xs font-bold ${selectedSignal.contradictionFlag ? 'text-red-400' : 'text-emerald-400'}`}>
                      {selectedSignal.contradictionFlag ? 'Detected' : 'None Found'}
                    </div>
                  </div>
                  <div className="p-3 bg-zinc-800/50 rounded-xl border border-zinc-700/50">
                    <div className="text-[10px] font-bold text-zinc-500 uppercase mb-1">Duplicate Cluster</div>
                    <div className="text-xs font-mono text-zinc-400">
                      {selectedSignal.duplicateClusterId || 'Unique'}
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-zinc-800/50 rounded-xl border border-zinc-700/50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Info size={14} className="text-zinc-500" />
                    <span className="text-[10px] font-bold text-zinc-500 uppercase">Used by AI Agents</span>
                  </div>
                  <div className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${selectedSignal.usedByAI ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-zinc-700 text-zinc-500'}`}>
                    {selectedSignal.usedByAI ? 'Active' : 'Ignored'}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

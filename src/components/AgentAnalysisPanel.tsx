import React from 'react';
import { AgentAnalysis } from '../types';
import { Brain, ShieldCheck, AlertCircle, Info, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';

interface AgentAnalysisPanelProps {
  analyses: AgentAnalysis[];
  showExplainable: boolean;
}

export const AgentAnalysisPanel: React.FC<AgentAnalysisPanelProps> = ({ analyses, showExplainable }) => {
  return (
    <div className="h-full flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h2 className="text-2xl font-black text-zinc-100 uppercase tracking-tighter">Multi-Agent Intelligence</h2>
          <p className="text-xs text-zinc-500 font-medium uppercase tracking-widest mt-1">Cross-Domain Tactical Reasoning</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {analyses.map((analysis, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                  <Brain size={20} className="text-emerald-500" />
                </div>
                <div>
                  <h3 className="font-bold text-zinc-100 uppercase tracking-wider text-sm">{analysis.role}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="w-24 h-1 bg-zinc-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emerald-500" 
                        style={{ width: `${analysis.confidence}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500">{analysis.confidence}% Confidence</span>
                  </div>
                </div>
              </div>
              <ShieldCheck size={18} className="text-emerald-500/50" />
            </div>

            <div className="bg-zinc-950/50 rounded-2xl p-4 border border-zinc-800/50">
              <p className="text-xs text-zinc-300 leading-relaxed italic">
                "{analysis.analysis}"
              </p>
            </div>

            <div className="space-y-3">
              <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest flex items-center gap-2">
                <ChevronRight size={12} className="text-emerald-500" /> Tactical Recommendations
              </div>
              <div className="grid grid-cols-1 gap-2">
                {analysis.recommendations.map((rec, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-zinc-400 bg-zinc-800/30 p-2 rounded-lg border border-zinc-700/30">
                    <div className="mt-1 w-1 h-1 rounded-full bg-emerald-500 shrink-0" />
                    {rec}
                  </div>
                ))}
              </div>
            </div>

            {showExplainable && (
              <div className="mt-auto pt-4 border-t border-zinc-800/50">
                <div className="flex items-center gap-2 text-[10px] text-zinc-500 uppercase font-bold mb-2">
                  <Info size={12} /> Model Assumptions
                </div>
                <div className="flex flex-wrap gap-2">
                  {analysis.assumptions.map((assumption, i) => (
                    <span key={i} className="px-2 py-1 bg-zinc-950 text-[9px] text-zinc-500 rounded-md border border-zinc-800">
                      {assumption}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {analyses.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-zinc-600">
          <AlertCircle size={48} className="mb-4 opacity-20" />
          <p className="text-sm italic">No agent analysis data available. Run a simulation to generate insights.</p>
        </div>
      )}
    </div>
  );
};

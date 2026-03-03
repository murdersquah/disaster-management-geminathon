import React, { useState, useEffect } from 'react';
import { MeshMessage, ConnectivityMode } from '../types';
import { saveMeshMessage, getUnsyncedMeshMessages, markMeshMessageSynced } from '../services/offlineService';
import { processSignal } from '../services/signalTrustEngine';
import { Wifi, WifiOff, Send, Share2, Database, RefreshCw, Radio, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface MeshModeProps {
  connectivity: ConnectivityMode;
}

export const MeshMode: React.FC<MeshModeProps> = ({ connectivity }) => {
  const [messages, setMessages] = useState<MeshMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [nodes, setNodes] = useState<{ id: string; x: number; y: number }[]>([]);

  useEffect(() => {
    const load = async () => {
      const unsynced = await getUnsyncedMeshMessages();
      setMessages(unsynced);
    };
    load();
    const interval = setInterval(load, 3000);
    
    // Generate some random nodes for the graph
    const newNodes = Array.from({ length: 6 }).map((_, i) => ({
      id: `Node-${i + 1}`,
      x: 20 + Math.random() * 60,
      y: 20 + Math.random() * 60
    }));
    setNodes(newNodes);

    return () => clearInterval(interval);
  }, []);

  const handleSend = async () => {
    if (!input.trim()) return;
    const msg: MeshMessage = {
      id: Math.random().toString(36).substring(7),
      senderNodeId: 'Local-Node',
      content: input,
      timestamp: new Date().toISOString(),
      synced: false,
      location: { lat: 13.11, lng: 80.15 } // Mock local location
    };
    await saveMeshMessage(msg);
    setMessages(prev => [...prev, msg]);
    setInput('');
  };

  const handleSync = async () => {
    if (connectivity === 'offline' || isSyncing) return;
    setIsSyncing(true);
    const unsynced = await getUnsyncedMeshMessages();
    
    for (const msg of unsynced) {
      try {
        // In a real app, this would send to a server. Here we pass it through SignalTrustEngine
        await processSignal(msg.content, 'mesh', msg.location);
        await markMeshMessageSynced(msg.id);
      } catch (e) {
        console.error('Sync failed for message', msg.id, e);
      }
    }
    
    const remaining = await getUnsyncedMeshMessages();
    setMessages(remaining);
    setIsSyncing(false);
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
      <div className="p-6 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg border transition-all ${connectivity === 'offline' ? 'bg-red-500/10 border-red-500/20 text-red-500' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'}`}>
            {connectivity === 'offline' ? <WifiOff size={20} /> : <Wifi size={20} />}
          </div>
          <div>
            <h2 className="font-bold text-lg text-zinc-100 tracking-tight">Mesh Network Mode</h2>
            <p className="text-xs text-zinc-500 uppercase tracking-widest font-medium">Offline P2P Synchronization</p>
          </div>
        </div>
        <button
          onClick={handleSync}
          disabled={connectivity === 'offline' || isSyncing}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-600 rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-900/20"
        >
          <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
          {isSyncing ? 'Syncing...' : 'Sync to Cloud'}
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Mesh Graph Visualization */}
        <div className="flex-1 relative bg-zinc-950/50 overflow-hidden border-r border-zinc-800">
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="w-full h-full" style={{ backgroundImage: 'radial-gradient(circle, #3f3f46 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
          </div>
          
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {nodes.map((node, i) => (
              nodes.slice(i + 1).map((other, j) => (
                <line
                  key={`${i}-${j}`}
                  x1={`${node.x}%`}
                  y1={`${node.y}%`}
                  x2={`${other.x}%`}
                  y2={`${other.y}%`}
                  stroke="rgba(16, 185, 129, 0.1)"
                  strokeWidth="1"
                />
              ))
            ))}
          </svg>

          {nodes.map((node) => (
            <motion.div
              key={node.id}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
            >
              <div className="w-3 h-3 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse" />
              <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">{node.id}</span>
            </motion.div>
          ))}

          <div className="absolute bottom-6 left-6 flex items-center gap-4 bg-zinc-900/80 backdrop-blur-md p-3 rounded-xl border border-zinc-800">
            <div className="flex items-center gap-2">
              <Radio size={14} className="text-emerald-500" />
              <span className="text-[10px] font-bold uppercase text-zinc-400">Nodes Active: {nodes.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <Activity size={14} className="text-emerald-500" />
              <span className="text-[10px] font-bold uppercase text-zinc-400">Signal Strength: 84%</span>
            </div>
          </div>
        </div>

        {/* Message Queue */}
        <div className="w-96 flex flex-col bg-zinc-900/50">
          <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Outgoing Queue</h3>
            <span className="text-[10px] font-mono text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              {messages.length} Pending
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <AnimatePresence>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -20, opacity: 0 }}
                  className="p-3 bg-zinc-800/50 rounded-xl border border-zinc-700/50 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase">{msg.senderNodeId}</span>
                    <span className="text-[8px] font-mono text-zinc-600">{new Date(msg.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed italic">"{msg.content}"</p>
                  <div className="flex items-center gap-1 text-[8px] font-bold uppercase text-zinc-500">
                    <Database size={10} /> Queued locally
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-zinc-600 opacity-20">
                <Share2 size={48} className="mb-2" />
                <p className="text-[10px] font-bold uppercase tracking-widest">No pending messages</p>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-zinc-800 bg-zinc-900/50">
            <div className="relative">
              <input
                type="text"
                placeholder="Broadcast mesh message..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                className="w-full pl-4 pr-12 py-3 bg-zinc-800 border border-zinc-700 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/50"
              />
              <button
                onClick={handleSend}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-white transition-all"
              >
                <Send size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

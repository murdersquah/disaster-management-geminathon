import React, { useState, useRef } from 'react';
import { Send, Image as ImageIcon, Plus, X, Loader2, Mic } from 'lucide-react';
import { Resource } from '../types';
import { VoiceInput } from './VoiceInput';

interface ChatProps {
  onAnalyze: (description: string, image: string | undefined, resources: Resource[]) => void;
  isLoading: boolean;
  isOffline?: boolean;
  userLocation?: { lat: number; lng: number } | null;
}

export const Chat: React.FC<ChatProps> = ({ onAnalyze, isLoading, isOffline = false, userLocation }) => {
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<string | undefined>();
  const [resources, setResources] = useState<Resource[]>([]);
  const [newResourceType, setNewResourceType] = useState('');
  const [newResourceTotal, setNewResourceTotal] = useState(0);
  const [showVoice, setShowVoice] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleVoiceTranscript = (text: string) => {
    setDescription(prev => {
      const newText = prev ? `${prev} ${text}` : text;
      
      // Auto-deploy if user says "deploy" or "start analysis"
      const lowerText = text.toLowerCase();
      if (lowerText.includes('deploy') || lowerText.includes('start analysis') || lowerText.includes('run simulation')) {
        const cleanedText = newText.replace(/deploy|start analysis|run simulation/gi, '').trim();
        if (cleanedText) {
          onAnalyze(cleanedText, image, resources);
        }
      }
      
      return newText;
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const addResource = () => {
    if (newResourceType && newResourceTotal > 0) {
      setResources([...resources, {
        id: Math.random().toString(36).substr(2, 9),
        type: newResourceType,
        total: newResourceTotal,
        assigned: 0
      }]);
      setNewResourceType('');
      setNewResourceTotal(0);
    }
  };

  const removeResource = (id: string) => {
    setResources(resources.filter(r => r.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (description.trim()) {
      onAnalyze(description, image, resources);
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
      <div className="p-4 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
        <h2 className="font-bold text-sm text-zinc-100 uppercase tracking-widest">Disaster Input</h2>
        {userLocation && (
          <div className="flex items-center gap-1.5 text-[10px] text-emerald-500 font-bold uppercase">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            Location Aware
          </div>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Disaster Scenario</label>
            <button
              onClick={() => setShowVoice(!showVoice)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                showVoice ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:bg-zinc-700'
              }`}
            >
              <Mic size={12} />
              {showVoice ? 'Hide Voice' : 'Voice Input'}
            </button>
          </div>
          
          {showVoice && (
            <div className="mb-4">
              <VoiceInput onTranscript={handleVoiceTranscript} isOffline={isOffline} compact />
            </div>
          )}

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the disaster situation (e.g., 'Major flooding in downtown area after dam breach...')"
            className="w-full h-32 bg-zinc-800 border border-zinc-700 rounded-lg p-3 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none resize-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Visual Context</label>
          <div className="flex items-center gap-4">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm hover:bg-zinc-700 transition-colors"
            >
              <ImageIcon size={16} />
              {image ? 'Change Image' : 'Upload Image'}
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*"
              className="hidden"
            />
            {image && (
              <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-zinc-700">
                <img src={image} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                <button
                  onClick={() => setImage(undefined)}
                  className="absolute top-0 right-0 p-1 bg-red-500 text-white rounded-bl-lg hover:bg-red-600"
                >
                  <X size={10} />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Available Resources</label>
          <div className="space-y-2">
            {resources.map((r) => (
              <div key={r.id} className="flex items-center justify-between bg-zinc-800/50 p-2 rounded-lg border border-zinc-700/50">
                <span className="text-sm">{r.type}</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono bg-zinc-700 px-2 py-1 rounded">{r.total}</span>
                  <button onClick={() => removeResource(r.id)} className="text-zinc-500 hover:text-red-400">
                    <X size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newResourceType}
              onChange={(e) => setNewResourceType(e.target.value)}
              placeholder="Resource type"
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none"
            />
            <input
              type="number"
              value={newResourceTotal}
              onChange={(e) => setNewResourceTotal(parseInt(e.target.value) || 0)}
              placeholder="Qty"
              className="w-16 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none"
            />
            <button
              onClick={addResource}
              className="p-2 bg-emerald-600 rounded-lg hover:bg-emerald-500 transition-colors"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
      </div>

      <button
        onClick={handleSubmit}
        disabled={isLoading || !description.trim()}
        className="mt-6 w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-700 disabled:cursor-not-allowed rounded-xl font-semibold transition-all shadow-lg shadow-emerald-900/20"
      >
        {isLoading ? (
          <>
            <Loader2 className="animate-spin" size={18} />
            Analyzing Situation...
          </>
        ) : (
          <>
            <Send size={18} />
            Deploy Multi-Agent AI
          </>
        )}
      </button>
    </div>
  );
};

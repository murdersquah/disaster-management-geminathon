import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Activity, Send, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface VoiceInputProps {
  onTranscript: (text: string) => void;
  isOffline: boolean;
  compact?: boolean;
}

export const VoiceInput: React.FC<VoiceInputProps> = ({ onTranscript, isOffline, compact = false }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            const text = event.results[i][0].transcript;
            setTranscript(prev => prev + ' ' + text);
            onTranscript(text);
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        if (event.error === 'not-allowed') {
          setError('Microphone access denied. Please enable microphone permissions in your browser settings and ensure the app has permission.');
        } else {
          setError(`STT Error: ${event.error}`);
        }
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    } else {
      setError('Speech recognition not supported in this browser.');
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [onTranscript]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setTranscript('');
      setError(null);
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (e) {
        console.error('Failed to start recognition', e);
        setError('Failed to start microphone.');
      }
    }
  };

  return (
    <div className={`flex flex-col gap-4 ${compact ? 'p-4' : 'p-6'} bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl transition-all`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg border ${isListening ? 'bg-red-500/10 border-red-500/20 text-red-500 animate-pulse' : 'bg-zinc-800 border-zinc-700 text-zinc-500'}`}>
            {isListening ? <Mic size={compact ? 16 : 20} /> : <MicOff size={compact ? 16 : 20} />}
          </div>
          <div>
            <h3 className={`font-bold ${compact ? 'text-xs' : 'text-sm'} text-zinc-100 uppercase tracking-widest`}>Local Voice Command</h3>
            {!compact && (
              <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-widest">
                {isOffline ? 'Offline STT Engine Active' : 'Hybrid Voice Processing'}
              </p>
            )}
          </div>
        </div>
        <button
          onClick={toggleListening}
          className={`${compact ? 'px-4 py-1.5' : 'px-6 py-2'} rounded-xl text-xs font-bold transition-all shadow-lg ${isListening ? 'bg-red-600 hover:bg-red-500 shadow-red-900/20' : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20'}`}
        >
          {isListening ? 'Stop' : 'Start'}
        </button>
      </div>

      <div className={`relative ${compact ? 'h-20' : 'h-32'} bg-zinc-950/50 rounded-xl border border-zinc-800 p-4 overflow-y-auto`}>
        <AnimatePresence>
          {isListening && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute top-4 right-4 flex items-center gap-1"
            >
              <Activity size={12} className="text-emerald-500 animate-pulse" />
              <span className="text-[8px] font-bold text-emerald-500 uppercase tracking-widest">Processing...</span>
            </motion.div>
          )}
        </AnimatePresence>

        {transcript ? (
          <p className="text-xs text-zinc-300 leading-relaxed italic">"{transcript.trim()}"</p>
        ) : (
          <p className="text-xs text-zinc-600 italic">No voice input detected. Try saying "Flood here" or "Need medical help".</p>
        )}

        {error && (
          <div className="mt-4 flex items-center gap-2 text-red-400 text-[10px] font-bold uppercase">
            <AlertCircle size={12} /> {error}
          </div>
        )}
      </div>

      {!compact && (
        <div className="flex items-center gap-4 text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            Low Latency
          </div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            Privacy First
          </div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            Offline Ready
          </div>
        </div>
      )}
    </div>
  );
};

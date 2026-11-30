'use client';

import React from 'react';
import { Brain, Trash2, CheckCircle2, Mic, Sparkles, TrendingUp, RefreshCw } from 'lucide-react';
import { voiceLedgerML, MLModelStats, MLTrainingSample } from '../utils/voiceLedgerML';

interface VoiceAIMemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMemoryReset?: () => void;
}

export default function VoiceAIMemoryModal({
  isOpen,
  onClose,
  onMemoryReset,
}: VoiceAIMemoryModalProps) {
  if (!isOpen) return null;

  const stats: MLModelStats = voiceLedgerML.getStats();
  const aliases = voiceLedgerML.getLearnedAliases();
  const samples = voiceLedgerML.getTrainingSamples();

  const handleDeleteAlias = (key: string) => {
    voiceLedgerML.deleteLearnedAlias(key);
    if (onMemoryReset) onMemoryReset();
  };

  const handleClearAll = () => {
    if (confirm('क्या आप AI मॉडल की सभी सीखी गई बातें और ट्रेनिंग डेटा रीसेट करना चाहते हैं?')) {
      voiceLedgerML.clearAllMemory();
      if (onMemoryReset) onMemoryReset();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-2xl w-full shadow-2xl border border-purple-200 space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-purple-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 shadow-xs">
              <Brain className="w-6 h-6 text-purple-700" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-slate-900 text-base sm:text-lg">
                  🧠 AI मॉडल मेमोरी व लर्निंग स्टूडियो
                </h3>
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Active Learning
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                दुकानदार द्वारा किए गए सुधारों से AI मॉडल खुद को ट्रेन करता है ताकि रश-ऑवर में ज़ीरो टाइपिंग हो सके
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center font-bold text-xs transition"
          >
            ✕
          </button>
        </div>

        {/* Real-Time Machine Learning Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 text-center space-y-0.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-purple-700">ट्रेनिंग सैंपल्स</span>
            <div className="text-xl font-black text-purple-950">{stats.totalTrainingSamples}</div>
            <span className="text-[10px] text-purple-600 font-semibold">Supervised Inputs</span>
          </div>

          <div className="p-3 bg-indigo-50 rounded-2xl border border-indigo-200 text-center space-y-0.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700">सीखे गए नाम</span>
            <div className="text-xl font-black text-indigo-950">{stats.learnedAliasesCount}</div>
            <span className="text-[10px] text-indigo-600 font-semibold">Phonetic Aliases</span>
          </div>

          <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 text-center space-y-0.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">मॉडल एक्यूरेसी</span>
            <div className="text-xl font-black text-emerald-950">{stats.modelAccuracyScore}%</div>
            <span className="text-[10px] text-emerald-600 font-semibold flex items-center justify-center gap-0.5">
              <TrendingUp className="w-2.5 h-2.5" /> High Precision
            </span>
          </div>

          <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-center space-y-0.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-700">लर्निंग लूप</span>
            <div className="text-xl font-black text-amber-950">Active</div>
            <span className="text-[10px] text-amber-600 font-semibold">Online Feedback</span>
          </div>
        </div>

        {/* Section 1: Learned Customer Aliases */}
        <div className="space-y-2">
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              <span>सीखे गए ग्राहक नाम सुधार (Learned Name Aliases)</span>
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              कुल: {Object.keys(aliases).length}
            </span>
          </h4>

          {Object.keys(aliases).length === 0 ? (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs text-center leading-relaxed">
              अभी कोई नया ग्राहक नाम सुधार सेव नहीं है। जब भी आप किसी वॉयस एंट्री में ग्राहक का नाम एडिट करेंगे, मॉडल उसे यहाँ याद रख लेगा।
            </div>
          ) : (
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {Object.entries(aliases).map(([misheard, canonical]) => (
                <div
                  key={misheard}
                  className="flex items-center justify-between p-2.5 bg-purple-50/70 rounded-xl border border-purple-200 text-xs"
                >
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-rose-600 line-through text-[11px]">&quot;{misheard}&quot;</span>
                    <span className="text-slate-400">➔</span>
                    <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-purple-300">
                      {canonical}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAlias(misheard)}
                    title="यह नियम हटाएं"
                    className="p-1 text-slate-400 hover:text-rose-600 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 2: Recent Supervised Training History */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>हालिया सीखे गए सुधार (Training Log)</span>
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              {samples.length} सैंपल्स
            </span>
          </h4>

          {samples.length === 0 ? (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-500 text-xs text-center">
              कोई ट्रेनिंग सैंपल उपलब्ध नहीं है। जब आप &apos;गलती सुधारें&apos; पर क्लिक करेंगे, वह यहाँ दर्ज होगा।
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {samples.slice(0, 8).map(s => (
                <div key={s.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      {s.correctedEntity} &bull; <strong className={s.correctedType === 'DEBIT' ? 'text-rose-600' : 'text-emerald-600'}>
                        {s.correctedType === 'DEBIT' ? 'उधार (-)' : 'जमा (+)'} ₹{s.correctedAmount}
                      </strong>
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {new Date(s.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 font-mono">
                    सुना: &quot;{s.rawTranscript}&quot;
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={handleClearAll}
            className="text-xs font-bold text-rose-600 hover:text-rose-800 transition flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" />
            <span>मेमोरी रीसेट करें (Clear AI Memory)</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-black shadow-md transition active:scale-95"
          >
            समझ गया (Close)
          </button>
        </div>
      </div>
    </div>
  );
}

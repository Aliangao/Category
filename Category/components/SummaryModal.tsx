import React from 'react';
import { X, Sparkles, Target, Hash, Camera } from 'lucide-react';
import { DatasetAnalysis } from '../types';

interface SummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  analysis: DatasetAnalysis | null;
  isLoading: boolean;
  category: string;
}

const SummaryModal: React.FC<SummaryModalProps> = ({ 
  isOpen, 
  onClose, 
  analysis, 
  isLoading,
  category
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-800 border border-slate-700 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl relative animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="sticky top-0 bg-slate-800/95 backdrop-blur border-b border-slate-700 p-6 flex items-center justify-between z-10">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-400" />
              Dataset Insights
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              AI Analysis for Category: <span className="text-white font-medium">{category}</span>
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-700 rounded-full transition-colors text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 animate-pulse">Analyzing dataset patterns...</p>
            </div>
          ) : analysis ? (
            <div className="space-y-8">
              
              {/* Patterns */}
              <div className="bg-slate-900/50 rounded-lg p-5 border border-slate-700/50">
                <h3 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Hash className="w-4 h-4" />
                  Naming Patterns
                </h3>
                <ul className="space-y-3">
                  {analysis.patterns.map((pattern, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-slate-300">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-medium text-slate-500">
                        {idx + 1}
                      </span>
                      <span>{pattern}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Keywords & Visual Style Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Keywords */}
                <div className="bg-slate-900/50 rounded-lg p-5 border border-slate-700/50">
                  <h3 className="text-sm font-semibold text-green-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Target className="w-4 h-4" />
                    Top Keywords
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {analysis.keywords.map((kw, idx) => (
                      <span key={idx} className="px-3 py-1 bg-green-500/10 border border-green-500/20 text-green-300 rounded-full text-sm">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Audience */}
                <div className="bg-slate-900/50 rounded-lg p-5 border border-slate-700/50">
                   <h3 className="text-sm font-semibold text-purple-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Target className="w-4 h-4" />
                    Target Audience
                  </h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    {analysis.audience}
                  </p>
                </div>
              </div>

              {/* Visual Style */}
              <div className="bg-slate-900/50 rounded-lg p-5 border border-slate-700/50">
                <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Camera className="w-4 h-4" />
                  Recommended Visual Style
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed bg-slate-800/50 p-4 rounded-lg border border-slate-700/30 italic">
                  "{analysis.visualStyle}"
                </p>
              </div>

            </div>
          ) : (
            <div className="text-center text-slate-500 py-10">
              No analysis available.
            </div>
          )}
        </div>
        
        <div className="p-6 border-t border-slate-700 bg-slate-800/50">
            <button 
                onClick={onClose}
                className="w-full py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors"
            >
                Close Insights
            </button>
        </div>

      </div>
    </div>
  );
};

export default SummaryModal;

import React from 'react';
import { GeneratedSample } from '../types';
import { Loader2, AlertCircle, Download, CheckCircle2 } from 'lucide-react';

interface ResultsGridProps {
  items: GeneratedSample[];
  onExport: () => void;
}

const ResultsGrid: React.FC<ResultsGridProps> = ({ items, onExport }) => {
  if (items.length === 0) return null;

  const completedCount = items.filter(i => i.status === 'completed').length;
  const isGenerating = items.some(i => i.status !== 'completed' && i.status !== 'failed');

  return (
    <div className="mt-12 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            Generated Samples
            <span className="text-sm font-normal text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
              {completedCount} / {items.length} Ready
            </span>
          </h2>
        </div>
        <button
          onClick={onExport}
          disabled={isGenerating || completedCount === 0}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
            isGenerating || completedCount === 0
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
              : 'bg-green-600 hover:bg-green-500 text-white shadow-lg shadow-green-900/20'
          }`}
        >
          <Download className="w-4 h-4" />
          Export Single Excel (with Images)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {items.map((item) => (
          <div 
            key={item.id} 
            className={`group relative bg-slate-800 rounded-xl border overflow-hidden transition-all ${
              item.status === 'completed' ? 'border-slate-700 hover:border-blue-500/50' : 'border-slate-700'
            }`}
          >
            {/* Image Area */}
            <div className="aspect-square bg-slate-900 relative flex items-center justify-center">
              {item.imageUrl ? (
                <img 
                  src={item.imageUrl} 
                  alt={item.title} 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-slate-500">
                  {item.status === 'pending' && <span className="text-xs">Waiting...</span>}
                  {item.status === 'generating_image' && (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
                      <span className="text-xs text-blue-400 animate-pulse">Rendering...</span>
                    </>
                  )}
                  {item.status === 'failed' && (
                     <div className="flex flex-col items-center text-red-400 px-4 text-center">
                        <AlertCircle className="w-6 h-6 mb-1" />
                        <span className="text-xs">Generation Failed</span>
                     </div>
                  )}
                </div>
              )}
              
              {/* Category Badge */}
              <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 backdrop-blur-sm rounded text-[10px] font-medium text-white border border-white/10">
                {item.category}
              </div>
            </div>

            {/* Content Area */}
            <div className="p-3">
              <h3 className="text-sm font-medium text-slate-200 line-clamp-2 min-h-[2.5em]" title={item.title}>
                {item.title}
              </h3>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                  {item.id.split('-')[0]}
                </span>
                {item.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-green-500" />}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ResultsGrid;

import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { Database, Sparkles, RefreshCw, Layers, Loader2, Lightbulb, Camera } from 'lucide-react';
import ApiKeyGuard from './components/ApiKeyGuard';
import FileUpload from './components/FileUpload';
import ResultsGrid from './components/ResultsGrid';
import SummaryModal from './components/SummaryModal';
import { ExcelRow, GeneratedSample, DatasetAnalysis } from './types';
import { generateSyntheticTitles, generateProductImage, analyzeDataset, extractVisualStyle } from './services/geminiService';
import { downloadAsSingleFileExcel } from './utils/excelHelper';

const App: React.FC = () => {
  const [data, setData] = useState<ExcelRow[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [generatedItems, setGeneratedItems] = useState<GeneratedSample[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState<string>('');
  
  // Summary/Analysis State
  const [showSummary, setShowSummary] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<DatasetAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Extract unique categories from uploaded data
  const categories = useMemo(() => {
    const cats = new Set(data.map(row => row.Category).filter(Boolean));
    return Array.from(cats).sort();
  }, [data]);

  const handleDataLoaded = (loadedData: ExcelRow[]) => {
    setData(loadedData);
    if (loadedData.length > 0) {
      // Auto-select first category if available
      const firstCat = loadedData.find(r => r.Category)?.Category;
      if (firstCat) setSelectedCategory(firstCat);
      
      // Reset analysis when new data loads
      setAnalysisResult(null);
    }
  };

  const handleViewSummary = async () => {
    setShowSummary(true);
    if (!selectedCategory) return;
    
    if (analysisResult) return; 

    setIsAnalyzing(true);
    try {
      const examples = data
        .filter(row => row.Category === selectedCategory)
        .map(row => row.Title);
      
      const result = await analyzeDataset(selectedCategory, examples);
      setAnalysisResult(result);
    } catch (error) {
      console.error("Analysis failed", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Reset analysis when category changes
  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setAnalysisResult(null);
  };

  const handleReset = () => {
    setData([]);
    setGeneratedItems([]);
    setSelectedCategory('');
    setAnalysisResult(null);
    setProcessingStage('');
  };

  const handleGenerate = async () => {
    if (!selectedCategory) return;
    
    setIsProcessing(true);
    setProcessingStage('Initializing...');
    setGeneratedItems([]); // Clear previous

    try {
      const categoryRows = data.filter(row => row.Category === selectedCategory);
      
      // 1. Prepare Inputs
      const examples = categoryRows.map(row => row.Title);
      const imageUrls = categoryRows.map(row => row.ImageURL).filter((url): url is string => !!url);

      setProcessingStage('Learning visual style & patterns...');
      
      // 2. Parallel Execution: Generate Titles + Learn Visual Style
      // This saves time compared to sequential execution
      const [newTitles, styleDescription] = await Promise.all([
        generateSyntheticTitles(selectedCategory, examples, 10),
        imageUrls.length > 0 ? extractVisualStyle(imageUrls) : Promise.resolve("")
      ]);
      
      if (styleDescription) {
        console.log("Extracted Style:", styleDescription);
      } else {
        console.log("No style extracted, using default.");
      }

      // Initialize placeholders in UI
      const initialItems: GeneratedSample[] = newTitles.map((title, index) => ({
        id: `gen-${Date.now()}-${index}`,
        category: selectedCategory,
        title: title,
        imageUrl: null,
        status: 'pending'
      }));
      setGeneratedItems(initialItems);
      setProcessingStage('Generating high-fidelity images...');

      // 3. Generate Images (Image Model) - Process in parallel
      const updatedItems = [...initialItems];
      
      const updateItemState = (id: string, updates: Partial<GeneratedSample>) => {
        setGeneratedItems(prev => prev.map(item => 
          item.id === id ? { ...item, ...updates } : item
        ));
      };

      // Process promises
      const imagePromises = initialItems.map(async (item, index) => {
        try {
          // Small delay to prevent immediate burst
          await new Promise(resolve => setTimeout(resolve, index * 200)); 
          
          updateItemState(item.id, { status: 'generating_image' });
          
          // Pass the learned style description here
          const imageUrl = await generateProductImage(selectedCategory, item.title, styleDescription);
          
          updateItemState(item.id, { 
            status: 'completed', 
            imageUrl: imageUrl 
          });
        } catch (error) {
          console.error(`Failed generation for ${item.title}`, error);
          updateItemState(item.id, { 
            status: 'failed', 
            error: 'Generation failed' 
          });
        }
      });

      await Promise.all(imagePromises);

    } catch (error) {
      console.error("Main generation loop failed", error);
      alert("An error occurred during generation. Please check console.");
    } finally {
      setIsProcessing(false);
      setProcessingStage('');
    }
  };

  const handleExport = () => {
    if (generatedItems.filter(i => i.status === 'completed').length === 0) return;
    downloadAsSingleFileExcel(generatedItems, selectedCategory || 'export');
  };

  return (
    <ApiKeyGuard>
      <div className="min-h-screen bg-slate-900 text-slate-200 pb-20">
        {/* Header */}
        <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Database className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-lg text-white tracking-tight">SynthoData Gen</span>
            </div>
            <div className="text-sm text-slate-500 font-mono">
              Powered by Gemini 3 Pro
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-6 py-10">
          
          {/* Section 1: Upload */}
          {data.length === 0 ? (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="text-center mb-10">
                <h1 className="text-4xl font-bold text-white mb-4">Train Better Models with Synthetic Data</h1>
                <p className="text-lg text-slate-400 max-w-2xl mx-auto">
                  Upload your sparse dataset. We'll learn the patterns and generate high-fidelity samples (Titles + Images) to augment your restricted category training sets.
                </p>
              </div>
              <FileUpload onDataLoaded={handleDataLoaded} />
            </div>
          ) : (
            <div className="space-y-8 animate-in fade-in duration-500">
              
              {/* Controls Section */}
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
                    <Layers className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium">Dataset Loaded</h3>
                    <p className="text-sm text-slate-400">{data.length} samples found across {categories.length} categories</p>
                  </div>
                  
                  {/* Summary Button */}
                  <button 
                    onClick={handleViewSummary}
                    className="ml-2 flex items-center gap-2 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-full text-xs font-medium text-slate-300 hover:text-white transition-colors border border-slate-600"
                  >
                    <Lightbulb className="w-3 h-3" />
                    View Insights
                  </button>
                </div>

                <div className="flex items-center gap-4 w-full md:w-auto">
                  <div className="flex flex-col gap-1 w-full md:w-64">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Target Category</label>
                    <select
                      value={selectedCategory}
                      onChange={(e) => handleCategoryChange(e.target.value)}
                      disabled={isProcessing}
                      className="bg-slate-900 border border-slate-700 text-white text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5"
                    >
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={handleGenerate}
                    disabled={isProcessing || !selectedCategory}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-white shadow-lg transition-all ${
                      isProcessing 
                        ? 'bg-indigo-600/50 cursor-not-allowed'
                        : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-indigo-500/20 hover:scale-[1.02]'
                    }`}
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        Generate 10 Samples
                      </>
                    )}
                  </button>
                  
                  <button 
                    onClick={handleReset}
                    disabled={isProcessing}
                    className="text-sm text-slate-500 hover:text-white underline decoration-slate-700 underline-offset-4"
                  >
                    Reset
                  </button>
                </div>
              </div>

              {/* Visualization / Feedback */}
              {isProcessing && generatedItems.length === 0 && (
                <div className="py-20 text-center animate-pulse">
                  <div className="relative w-16 h-16 mx-auto mb-6">
                     <div className="absolute inset-0 bg-blue-500/20 rounded-full animate-ping"></div>
                     <div className="relative z-10 w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center border border-blue-500/30">
                        {processingStage.includes('style') ? <Camera className="w-8 h-8 text-blue-400" /> : <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />}
                     </div>
                  </div>
                  <h3 className="text-xl text-white font-medium mb-2">{processingStage}</h3>
                  <p className="text-slate-400 text-sm max-w-md mx-auto">
                    {processingStage.includes('style') 
                      ? "Analyzing your dataset's images to ensure the new samples match your brand's look and feel."
                      : "Learning from your samples to create new concepts."}
                  </p>
                </div>
              )}

              {/* Results */}
              <ResultsGrid items={generatedItems} onExport={handleExport} />

            </div>
          )}
        </main>

        <SummaryModal 
          isOpen={showSummary}
          onClose={() => setShowSummary(false)}
          analysis={analysisResult}
          isLoading={isAnalyzing}
          category={selectedCategory}
        />
      </div>
    </ApiKeyGuard>
  );
};

export default App;
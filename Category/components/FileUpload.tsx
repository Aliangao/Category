import React, { useCallback } from 'react';
import { UploadCloud, FileSpreadsheet } from 'lucide-react';
import { parseExcelFile } from '../utils/excelHelper';
import { ExcelRow } from '../types';

interface FileUploadProps {
  onDataLoaded: (data: ExcelRow[]) => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ onDataLoaded }) => {
  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (file) {
      try {
        const data = await parseExcelFile(file);
        onDataLoaded(data);
      } catch (error) {
        console.error("Error parsing file", error);
        alert("Failed to parse Excel file. Please ensure it has 'Category' and 'Title' columns.");
      } finally {
        // Reset input value to allow selecting the same file again
        input.value = '';
      }
    }
  }, [onDataLoaded]);

  return (
    <div className="w-full max-w-2xl mx-auto">
      <label className="relative flex flex-col items-center justify-center w-full h-64 border-2 border-slate-700 border-dashed rounded-2xl cursor-pointer bg-slate-800/50 hover:bg-slate-800 transition-all group">
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <div className="w-16 h-16 mb-4 rounded-full bg-slate-700/50 flex items-center justify-center group-hover:scale-110 transition-transform">
            <UploadCloud className="w-8 h-8 text-blue-400" />
          </div>
          <p className="mb-2 text-lg text-slate-200 font-medium">Click to upload training data</p>
          <p className="text-sm text-slate-400">Supported format: .xlsx</p>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 bg-slate-900/50 px-3 py-1.5 rounded-full border border-slate-700">
            <FileSpreadsheet className="w-3 h-3" />
            <span>Requires columns: Category, Title</span>
          </div>
        </div>
        <input 
          type="file" 
          className="hidden" 
          accept=".xlsx, .xls"
          onChange={handleFileChange}
        />
      </label>
    </div>
  );
};

export default FileUpload;
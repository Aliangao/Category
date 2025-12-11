import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import { ExcelRow, GeneratedSample } from '../types';

export const parseExcelFile = (file: File): Promise<ExcelRow[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Convert to JSON
        const rawData = XLSX.utils.sheet_to_json(worksheet) as any[];
        
        // Normalize keys (handle case sensitivity)
        const normalizedData: ExcelRow[] = rawData.map(row => {
          const newRow: any = {};
          Object.keys(row).forEach(key => {
            const lowerKey = key.toLowerCase().trim();
            if (lowerKey.includes('category') || lowerKey.includes('类目')) {
              newRow.Category = row[key];
            } else if (lowerKey.includes('title') || lowerKey.includes('标题')) {
              newRow.Title = row[key];
            } else if (lowerKey.includes('url') || lowerKey.includes('image') || lowerKey.includes('图片')) {
              newRow.ImageURL = row[key];
            } else {
              newRow[key] = row[key];
            }
          });
          return newRow as ExcelRow;
        }).filter(row => row.Category && row.Title); // Filter invalid rows

        resolve(normalizedData);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
};

// Generates a real .xlsx file with embedded images using ExcelJS
export const downloadAsSingleFileExcel = async (items: GeneratedSample[], category: string) => {
  const completedItems = items.filter(i => i.status === 'completed' && i.imageUrl);
  if (completedItems.length === 0) return;

  const safeCategory = category.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  
  // Initialize Workbook
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Synthetic Data');

  // Define Columns
  sheet.columns = [
    { header: 'ID', key: 'id', width: 25 },
    { header: 'Category', key: 'category', width: 25 },
    { header: 'Title', key: 'title', width: 60 },
    { header: 'Image', key: 'image', width: 20 }, // Placeholder column for image
  ];

  // Apply basic header styling
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE0E0E0' }
  };
  headerRow.commit();

  // Add Data
  for (let i = 0; i < completedItems.length; i++) {
    const item = completedItems[i];
    
    // Add text data
    const row = sheet.addRow({
      id: item.id,
      category: item.category,
      title: item.title,
      image: '' // Empty text for image column
    });

    // Set row height (ExcelJS uses points, 150px is roughly 115 points)
    row.height = 115;

    // Embed Image
    if (item.imageUrl) {
      // Remove data URL header to get raw base64
      const base64Data = item.imageUrl.split(',')[1];
      
      const imageId = workbook.addImage({
        base64: base64Data,
        extension: 'png',
      });

      // Position the image in the 4th column (index 3)
      // tl: top-left, br: bottom-right
      sheet.addImage(imageId, {
        tl: { col: 3, row: row.number - 1 }, // row.number is 1-based, we need 0-based for coordinates
        ext: { width: 150, height: 150 },
        editAs: 'oneCell' // Moves with cells
      });
    }
  }

  // Write and Download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = window.URL.createObjectURL(blob);
  
  const a = document.createElement("a");
  a.href = url;
  a.download = `syntho_dataset_${safeCategory}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
};
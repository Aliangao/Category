export interface ExcelRow {
  Category: string;
  Title: string;
  ImageURL?: string;
  [key: string]: any;
}

export interface GeneratedSample {
  id: string;
  category: string;
  title: string;
  imageUrl: string | null;
  status: 'pending' | 'generating_image' | 'completed' | 'failed';
  error?: string;
}

export interface GenerationConfig {
  targetCategory: string;
  batchSize: number;
}

export interface DatasetAnalysis {
  patterns: string[];
  keywords: string[];
  visualStyle: string;
  audience: string;
}

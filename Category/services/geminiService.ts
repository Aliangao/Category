import { GoogleGenAI, Type } from "@google/genai";
import { DatasetAnalysis } from "../types";

// We create a fresh instance every time to ensure we capture the latest selected API key
const getAiClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// Helper to fetch image and convert to base64
const fetchImageAsBase64 = async (url: string): Promise<{ data: string; mimeType: string } | null> => {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve({
          data: base64String,
          mimeType: blob.type || 'image/jpeg'
        });
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.warn(`Failed to fetch image from ${url} (likely CORS restricted):`, error);
    return null;
  }
};

/**
 * Extracts visual style description from a list of image URLs.
 */
export const extractVisualStyle = async (imageUrls: string[]): Promise<string> => {
  const ai = getAiClient();
  
  // Try to get up to 5 valid images (Increased from 3)
  const candidates = imageUrls.slice(0, 10); 
  const imageParts: any[] = [];
  
  for (const url of candidates) {
    if (imageParts.length >= 5) break; // INCREASED LIMIT TO 5
    if (!url) continue;
    const imgData = await fetchImageAsBase64(url);
    if (imgData) {
      imageParts.push({
        inlineData: imgData
      });
    }
  }

  if (imageParts.length === 0) {
    console.log("No accessible images found for style extraction. Using default.");
    return "";
  }

  // Refined prompt to capture PHYSICAL FORM FACTOR to avoid "Tickets -> Boxes" issues
  const prompt = `
    You are a Senior Art Director for a top-tier e-commerce platform.
    Analyze the provided reference images to reverse-engineer the "Winning Visual Formula" for this category.
    
    CRITICAL: You must identify the PHYSICAL NATURE of the product.
    
    Structure your analysis into a set of strict guidelines:
    1. PHYSICAL FORM FACTOR: What is the object? (e.g. "Rectangular Paper Ticket/Voucher", "Cylindrical Plastic Bottle", "Cardboard Box", "Textile/Clothing on Hanger", "Digital Screen"). BE SPECIFIC.
    2. FORMAT TYPE: Is this a "Clean White Background Catalog Shot", a "Solid Color Studio Shot", or a "Lifestyle In-Context Shot"?
    3. BACKGROUND SPECIFICS: Is the background plain? Is it textured? Are there shadows? (e.g. "Pure white #FFFFFF", "Light grey gradient", "Wooden table").
    4. COMPOSITION RULES: Where is the product placed? (e.g., "Always centered", "Off-center with negative space", "Tilted 45 degrees").
    5. CAMERA ANGLE: (e.g., "Straight-on eye level", "High angle flat lay", "Low hero angle").
    6. LIGHTING: (e.g., "Clinical studio lighting", "Warm cozy sunlight", "Hard shadows").
    
    Output a concise but strict "Style Guide" paragraph.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [...imageParts, { text: prompt }]
      }
    });
    return response.text || "";
  } catch (error) {
    console.error("Style extraction failed", error);
    return "";
  }
};

/**
 * Generates new product titles based on a list of existing examples.
 * Uses a fast text model (Flash).
 */
export const generateSyntheticTitles = async (
  category: string,
  existingTitles: string[],
  count: number = 10
): Promise<string[]> => {
  const ai = getAiClient();
  
  // Shuffle and take a subset of examples to fit in context window if necessary
  const examples = existingTitles.slice(0, 50).join("\n- ");

  const prompt = `
    You are an expert synthetic data generator for e-commerce model training.
    
    Target Category: "${category}"
    
    Here are samples of existing data (DO NOT COPY THESE):
    - ${examples}
    
    Task: Generate ${count} NEW, UNIQUE, and HIGHLY REALISTIC product titles for the "${category}" category.
    
    CRITICAL INSTRUCTIONS FOR GENERALIZATION:
    1. DIVERGE FROM EXAMPLES: Do not simply swap one word. Invent plausible new product variations, different specifications (volumes, sizes, materials), or reasonable sub-niches within this category.
    2. REALISM: The titles must look exactly like they belong on a top-tier e-commerce site.
    3. VARIETY: Mix short, punchy titles with longer, SEO-keyword-rich titles.
    4. NO HALLUCINATIONS: Do not invent fake luxury brands (like "Gucci" if not in dataset), use generic or plausible synthetic brand names if needed.
    
    Return ONLY a JSON array of strings.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.STRING
        }
      }
    }
  });

  const jsonStr = response.text || "[]";
  try {
    return JSON.parse(jsonStr) as string[];
  } catch (e) {
    console.error("Failed to parse JSON titles", e);
    return [];
  }
};

/**
 * Generates a high-quality product image for a specific title.
 * Uses the Pro Image model (Nano Banana Pro).
 */
export const generateProductImage = async (
  category: string,
  title: string,
  referenceStyle?: string
): Promise<string> => {
  const ai = getAiClient();

  // If we have a reference style, we rely on it heavily.
  // We removed forced "random vibes" to respect the reference images (which might be simple white bg).
  const styleInstruction = referenceStyle 
    ? `VISUAL IDENTITY CORE (STRICTLY FOLLOW THIS):
       "${referenceStyle}"
       
       ADAPTATION INSTRUCTION:
       1. **PHYSICAL FORM CONSISTENCY (CRITICAL)**: You MUST generate the exact same TYPE of object described in the Visual Identity above. 
          - If the Identity describes a "Paper Ticket", generate a FLAT PAPER TICKET. Do NOT generate a box.
          - If the Identity describes a "Bottle", generate a BOTTLE.
          - If the Identity describes a "Box", generate a BOX.
          - Do NOT default to a generic box if the category implies otherwise.
       2. **BACKGROUND CONSISTENCY**: 
          - If the Visual Identity specifies a "Clean White Background" or "Solid Color", USE IT. Do not add complex scenes.
          - If the Visual Identity specifies a "Lifestyle/Context" shot, USE IT.
          - Mirror the lighting and composition of the reference.
       3. FOCUS: Use f/16 aperture (Deep Depth of Field). The object must be sharp.` 
    : `STYLE: Premium commercial photography for category "${category}". Object: Appropriate physical form for ${category}. Setting: Professional E-commerce Studio Light. Sharp focus.`;

  const prompt = `
    Role: Senior E-commerce Visual Designer.
    Goal: Create a "High-Conversion" product image for a sales listing.
    
    Product Metadata:
    - Category: "${category}"
    - Full Title: "${title}"
    
    ${styleInstruction}
    
    DESIGN EXECUTION RULES:
    1. BRANDING & TEXT:
       - The Full Title is too long. INTELLIGENTLY EXTRACT a short "Brand" or "Key Feature" (1-3 words max) from the title.
       - PRINT this short text clearly on the MAIN SURFACE of the object.
       - Font style should match the visual identity (e.g. bold and modern vs. elegant and serif).
       
    2. GENERALIZATION vs CONSISTENCY:
       - CONSISTENCY: The Physical Form Factor (Shape, Type) and BACKGROUND STYLE MUST match the Reference Style.
       - GENERALIZATION: The specific design details (color of item, specific text, specific pattern on item) should change to fit the new Title.
       
    3. QUALITY:
       - 8k resolution, sharp focus on the product.
       - Commercial appeal: The product must look trustworthy and ready to buy.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: "1K"
        }
      }
    });

    // Extract image from response
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    
    throw new Error("No image data found in response");
  } catch (error) {
    console.error("Image generation failed", error);
    throw error;
  }
};

/**
 * Analyzes the uploaded dataset to provide insights.
 */
export const analyzeDataset = async (
  category: string,
  existingTitles: string[]
): Promise<DatasetAnalysis> => {
  const ai = getAiClient();
  const examples = existingTitles.slice(0, 20).join("\n- ");

  const prompt = `
    Analyze these e-commerce product titles for the category "${category}".
    
    Examples:
    - ${examples}
    
    Provide a structured summary containing:
    1. 3 common naming patterns observed (e.g., "Brand + Product + Specification").
    2. 5 most frequent high-value keywords used.
    3. A recommended visual style for product photography suitable for this category.
    4. An inference of the target audience.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          patterns: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "List of 3 naming patterns"
          },
          keywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "List of 5 common keywords"
          },
          visualStyle: {
            type: Type.STRING,
            description: "Recommended visual style description"
          },
          audience: {
            type: Type.STRING,
            description: "Inferred target audience"
          }
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || "{}") as DatasetAnalysis;
  } catch (e) {
    console.error("Failed to parse analysis", e);
    return {
      patterns: [],
      keywords: [],
      visualStyle: "Standard e-commerce photography",
      audience: "General consumers"
    };
  }
};

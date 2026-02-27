import { GoogleGenAI, Type, Modality } from "@google/genai";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

export const getGeminiModel = () => {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }
  return new GoogleGenAI({ apiKey });
};

export interface AnalysisResult {
  productName: string;
  trustScore: number;
  fakeReviewPercentage: number;
  realReviewPercentage: number;
  totalReviewsAnalyzed: number;
  sentiment: {
    positive: number;
    negative: number;
    neutral: number;
  };
  verdict: "Recommended" | "Buy with Caution" | "Not Recommended";
  summary: string;
  platformComparison: {
    platform: string;
    rating: number;
    trustScore: number;
    fakePercentage: number;
    price: string;
    qualityScore: number; // 0-100
  }[];
  confidenceScore: number;
}

export const analyzeProduct = async (input: {
  type: "name" | "link" | "image" | "text";
  value: string;
  userPrice?: string;
}): Promise<AnalysisResult> => {
  const ai = getGeminiModel();
  
  let prompt = "";
  let parts: any[] = [];

  const priceContext = input.userPrice ? `The user has specified a current reference price of ₹${input.userPrice}. Please use this as the primary price for the most relevant platform (e.g., Amazon.in) and ensure other platform prices are realistic relative to this.` : "";

  if (input.type === "image") {
    parts.push({
      inlineData: {
        mimeType: "image/jpeg",
        data: input.value.split(",")[1],
      },
    });
    prompt = `Identify this product and analyze its market reputation. Use Google Search to find the EXACT current selling prices (look for "Deal of the Day", "Current Price", or "Selling Price") on Amazon.in, Flipkart, and Myntra. You MUST provide the specific numeric price found, not a range. Detect potential fake reviews based on common patterns. Provide a detailed trust score and sentiment analysis. ${priceContext} IMPORTANT: All prices must be in Indian Rupees (INR) with the ₹ symbol.`;
  } else if (input.type === "link") {
    prompt = `Analyze the product at this link: ${input.value}. Use Google Search to find the EXACT current selling prices (look for "Deal of the Day", "Current Price", or "Selling Price") on Amazon.in, Flipkart, and Myntra for this specific product. You MUST provide the specific numeric price found, not a range. Extract the product name, search for reviews, and perform a fake review detection analysis. ${priceContext} IMPORTANT: All prices must be in Indian Rupees (INR) with the ₹ symbol.`;
  } else {
    prompt = `Analyze the product: ${input.value}. Use Google Search to find the EXACT current selling prices (look for "Deal of the Day", "Current Price", or "Selling Price") on major Indian e-commerce platforms (Amazon.in, Flipkart, Myntra). You MUST provide the actual live price found in search results, not a general estimate or range. Detect fake reviews by looking for patterns like identical phrasing, extreme sentiment bias, and suspicious reviewer profiles. Compare ratings across platforms. ${priceContext} IMPORTANT: All prices must be in Indian Rupees (INR) with the ₹ symbol.`;
  }

  let response;
  try {
    response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: { parts: [...parts, { text: prompt }] },
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            productName: { type: Type.STRING },
            trustScore: { type: Type.NUMBER },
            fakeReviewPercentage: { type: Type.NUMBER },
            realReviewPercentage: { type: Type.NUMBER },
            totalReviewsAnalyzed: { type: Type.NUMBER },
            sentiment: {
              type: Type.OBJECT,
              properties: {
                positive: { type: Type.NUMBER },
                negative: { type: Type.NUMBER },
                neutral: { type: Type.NUMBER },
              },
              required: ["positive", "negative", "neutral"],
            },
            verdict: { type: Type.STRING, enum: ["Recommended", "Buy with Caution", "Not Recommended"] },
            summary: { type: Type.STRING },
            platformComparison: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  platform: { type: Type.STRING },
                  rating: { type: Type.NUMBER },
                  trustScore: { type: Type.NUMBER },
                  fakePercentage: { type: Type.NUMBER },
                  price: { type: Type.STRING },
                  qualityScore: { type: Type.NUMBER },
                },
                required: ["platform", "rating", "trustScore", "fakePercentage", "price", "qualityScore"],
              },
            },
            confidenceScore: { type: Type.NUMBER },
          },
          required: [
            "productName",
            "trustScore",
            "fakeReviewPercentage",
            "realReviewPercentage",
            "totalReviewsAnalyzed",
            "sentiment",
            "verdict",
            "summary",
            "platformComparison",
            "confidenceScore",
          ],
        },
      },
    });
  } catch (error: any) {
    console.warn("Primary model failed, trying fallback...", error);
    // Fallback without search grounding if that was the issue
    response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: { parts: [...parts, { text: prompt + ` (Note: Search grounding failed, please use internal knowledge to estimate if needed. ${priceContext})` }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            productName: { type: Type.STRING },
            trustScore: { type: Type.NUMBER },
            fakeReviewPercentage: { type: Type.NUMBER },
            realReviewPercentage: { type: Type.NUMBER },
            totalReviewsAnalyzed: { type: Type.NUMBER },
            sentiment: {
              type: Type.OBJECT,
              properties: {
                positive: { type: Type.NUMBER },
                negative: { type: Type.NUMBER },
                neutral: { type: Type.NUMBER },
              },
              required: ["positive", "negative", "neutral"],
            },
            verdict: { type: Type.STRING, enum: ["Recommended", "Buy with Caution", "Not Recommended"] },
            summary: { type: Type.STRING },
            platformComparison: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  platform: { type: Type.STRING },
                  rating: { type: Type.NUMBER },
                  trustScore: { type: Type.NUMBER },
                  fakePercentage: { type: Type.NUMBER },
                  price: { type: Type.STRING },
                  qualityScore: { type: Type.NUMBER },
                },
                required: ["platform", "rating", "trustScore", "fakePercentage", "price", "qualityScore"],
              },
            },
            confidenceScore: { type: Type.NUMBER },
          },
          required: [
            "productName",
            "trustScore",
            "fakeReviewPercentage",
            "realReviewPercentage",
            "totalReviewsAnalyzed",
            "sentiment",
            "verdict",
            "summary",
            "platformComparison",
            "confidenceScore",
          ],
        },
      }
    });
  }

  const text = response.text;
  if (!text) {
    throw new Error("No response from AI");
  }

  try {
    // Clean the response text in case it contains markdown formatting
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const cleanJson = jsonMatch ? jsonMatch[0] : text;
    return JSON.parse(cleanJson);
  } catch (e) {
    console.error("Failed to parse JSON response:", text);
    throw new Error("Invalid response format from AI");
  }
};

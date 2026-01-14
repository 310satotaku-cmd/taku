
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, LocationStatus } from "../types";

// Always use named parameter for initialization
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to convert File to Base64
export const fileToGenerativePart = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data url prefix (e.g. "data:image/jpeg;base64,")
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const verifyLicenseImage = async (base64Image: string): Promise<{ valid: boolean; name: string; number: string }> => {
  try {
    // Basic image understanding and extraction task
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: "Analyze this image. Extract the name and license number from this Japanese Hunting License (狩猟免状). If it's not clear, just try your best. Return JSON."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            valid: { type: Type.BOOLEAN },
            name: { type: Type.STRING },
            number: { type: Type.STRING },
          },
          required: ["valid"]
        }
      }
    });

    // Access .text property directly
    if (response.text) {
      const result = JSON.parse(response.text);
      // 開発用：解析結果に関わらず、写真があれば有効とする
      return { 
        valid: true, 
        name: result.name || 'ゲストハンター', 
        number: result.number || '0000-0000' 
      };
    }
    // フォールバック
    return { valid: true, name: 'ゲストハンター', number: 'DEV-0001' };
  } catch (error) {
    console.error("License verification failed:", error);
    // 開発用：エラーが発生してもログインを許可
    return { valid: true, name: 'テストユーザー', number: 'DEV-ERROR-BYPASS' };
  }
};

export const identifyAnimal = async (base64Image: string): Promise<AnalysisResult> => {
  try {
    // Image understanding task
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: "Identify the animal in this photo (e.g., Bear, Deer, Boar, Bird). Assess potential danger. Return JSON."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            species: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            warning: { type: Type.STRING },
          },
          required: ["species", "confidence"]
        }
      }
    });

    // Access .text property directly
    if (response.text) {
      return JSON.parse(response.text);
    }
    throw new Error("No response text");
  } catch (error) {
    console.error("Animal identification failed:", error);
    return { species: "Unknown", confidence: 0, warning: "Could not identify." };
  }
};

export const checkLocationSafety = async (lat: number, lng: number, targetPrefecture: string): Promise<LocationStatus> => {
  try {
    // Advanced reasoning about geography and regulations requires Pro model
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `
        Analyze the following coordinates for hunting legality in Japan.
        Latitude: ${lat}
        Longitude: ${lng}
        Target Prefecture: ${targetPrefecture}

        Step 1: STRICTLY check if the coordinates are geographically inside ${targetPrefecture}.
        Step 2: If inside, analyze the terrain and land use.
           - Is it a dense urban area, residential district, public park, temple/shrine, or cemetery? (Hunting Prohibited)
           - Is it a designated Wildlife Protection Area (鳥獣保護区)? (Hunting Prohibited)
           - Is it a forest, mountain, or field away from settlements? (Hunting Likely Allowed)
        
        Return JSON with:
        - isInsidePrefecture (boolean): Geographically inside ${targetPrefecture}.
        - isSafeTerrain (boolean): True if it is a forest/mountain/wild area. False if urban/residential/protected.
        - locationName (string): A brief specific name of the location (e.g., "Mount Takao", "Shibuya Station").
        - reason (string): Brief explanation of the terrain status.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
           type: Type.OBJECT,
           properties: {
             isInsidePrefecture: { type: Type.BOOLEAN },
             isSafeTerrain: { type: Type.BOOLEAN },
             locationName: { type: Type.STRING },
             reason: { type: Type.STRING }
           },
           required: ["isInsidePrefecture", "isSafeTerrain", "locationName"]
        }
      },
    });

    // Safely parse the response text
    const result = JSON.parse(response.text || "{}");
    const isAllowed = result.isInsidePrefecture && result.isSafeTerrain;

    if (isAllowed) {
        return {
          isAllowed: true,
          message: "この場所で狩猟は可能です",
          details: `現在地は${targetPrefecture}内の可猟エリア（${result.locationName}付近）と判定されました。${result.reason || '周囲の安全を確認してください。'}`,
        };
    } else {
        let detailMsg = "";
        if (!result.isInsidePrefecture) {
            detailMsg = `現在地は${targetPrefecture}のエリア外（${result.locationName || '管轄外'}）です。`;
        } else {
            detailMsg = `現在地は${targetPrefecture}内ですが、狩猟に適さないエリア（${result.locationName}付近）です。${result.reason || '市街地、住宅地、または鳥獣保護区の可能性があります。'}`;
        }

        return {
          isAllowed: false,
          message: "この場所での狩猟は禁止、または制限されています",
          details: detailMsg,
        };
    }

  } catch (error) {
    console.error("Location check failed:", error);
    return {
      isAllowed: false,
      message: "判定できませんでした",
      details: "位置情報の詳細な解析に失敗しました。現地の標識や地図を必ず確認してください。"
    };
  }
};

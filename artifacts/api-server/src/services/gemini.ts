import { GoogleGenerativeAI } from "@google/generative-ai";
import { logger } from "../lib/logger";

interface InsightData {
  totalCo2Kg: number;
  deltaPercent: number;
  deltaDirection: "up" | "down" | "flat";
  breakdown: Record<string, number>;
  goalKg: number;
  topCategory: string;
}

interface GeminiInsightResult {
  insight_text: string;
  primary_driver: string;
  suggested_action: string;
  projected_annual_saving_kg: number;
}

const FALLBACK_INSIGHT: GeminiInsightResult = {
  insight_text: "You're tracking your carbon footprint — that's a great first step toward sustainable living. Keep logging activities to get personalized insights.",
  primary_driver: "Overall lifestyle",
  suggested_action: "Log at least 5 activities this week to unlock a personalized AI insight based on your real data.",
  projected_annual_saving_kg: 0,
};

export async function generateCarbonInsight(data: InsightData): Promise<GeminiInsightResult> {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) {
    logger.warn("GEMINI_API_KEY not set, returning fallback insight");
    return FALLBACK_INSIGHT;
  }

  const breakdownText = Object.entries(data.breakdown)
    .map(([cat, kg]) => `${cat}: ${kg.toFixed(2)} kgCO2e`)
    .join(", ");

  const systemPrompt = `You are a carbon footprint analyst. Respond ONLY with valid JSON matching this exact schema:
{"insight_text": string (max 80 words, specific to user data), "primary_driver": string (category name), "suggested_action": string (max 60 words, actionable), "projected_annual_saving_kg": number}`;

  const userPrompt = `User data for this week:
Total CO2e: ${data.totalCo2Kg.toFixed(2)} kg
vs last week: ${Math.abs(data.deltaPercent).toFixed(1)}% ${data.deltaDirection}
Category breakdown: ${breakdownText}
Weekly goal: ${data.goalKg} kg
Top category: ${data.topCategory}
Generate a personalized, actionable carbon insight.`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const result = await model.generateContent([systemPrompt, userPrompt]);
    const text = result.response.text().trim();

    // Extract JSON from response (may be wrapped in ```json blocks)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in response");
    const parsed = JSON.parse(jsonMatch[0]) as GeminiInsightResult;

    // Validate required fields
    if (!parsed.insight_text || !parsed.primary_driver || !parsed.suggested_action) {
      throw new Error("Missing required fields");
    }

    return parsed;
  } catch (err) {
    logger.error({ err }, "Gemini insight generation failed, using fallback");
    return FALLBACK_INSIGHT;
  }
}

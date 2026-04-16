import { generateText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { BrandProfile, ContentBriefing, GeneratedContent } from "./types";
import { buildSystemPrompt, buildUserPrompt } from "./prompts";

export async function generateContent(
  brand: BrandProfile,
  briefing: ContentBriefing
): Promise<GeneratedContent> {
  const { text } = await generateText({
    model: anthropic("claude-sonnet-4-5"),
    system: buildSystemPrompt(brand),
    prompt: buildUserPrompt(briefing),
    maxTokens: 8000,
  });

  // Strip possible markdown fences
  const clean = text.replace(/^```(?:json)?\n?|\n?```$/g, "").trim();

  // Extract JSON — handle cases where model adds text before/after
  const jsonMatch = clean.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(
      `Geen JSON gevonden in response. Begin: ${clean.slice(0, 200)}`
    );
  }

  return JSON.parse(jsonMatch[0]) as GeneratedContent;
}

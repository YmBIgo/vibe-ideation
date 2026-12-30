import OpenAI from "openai";
import Anthropic from '@anthropic-ai/sdk';

export type LLMType = 'openai' | 'anthropic'
export const openAIModel = "gpt-6.1-terra";
export const anthropicModel = "claude-opus-4-8";
const MAX_RETRY = 3;
const DECISION_PROBABILITY_THRESHOLD = 0.8;

export const getLLMResponse = async (
  llmType: LLMType,
  prompt: string,
  systemPrompt: string,
  retry: number = 0,
  isWebSearch: boolean = false,
  isJSON: boolean = false,
): Promise<string> => {
  if (retry > MAX_RETRY) {
    throw new Error("Maximum retry attempts reached");
  }
  try {
    switch (llmType) {
      case 'openai':
        const openAiClient = new OpenAI({
          apiKey: process.env.OPENAI_API_KEY || '',
        });
        const response = await openAiClient.responses.create({
          model: openAIModel,
          input: prompt,
          instructions: systemPrompt,
          tools: isWebSearch ? [{type: "web_search"}] : []
        });
        const text = response.output_text.replace(/```json/, "").replace(/```/, "").replace(/出力/, "");
        if (isJSON) {
          JSON.parse(text);
        }
        return text;
      case 'anthropic':
        const anthropicClient = new Anthropic({
          apiKey: process.env['ANTHROPIC_API_KEY'], // This is the default and can be omitted
        });
        const response2 = await anthropicClient.messages.create({
          model: anthropicModel,
          system: systemPrompt,
          messages: [
            { role: "user", content: prompt }
          ],
          max_tokens: 8096
        });
        const contents = response2.content;
        const textContent = contents.find((c: any) => c.type === "text");
        if (!textContent) {
          console.error("Unexpected response format from Anthropic API:", response2.content);
          throw new Error("Unexpected response format from Anthropic API");
        }
        if (textContent?.type === "text") {
          return textContent.text.replace(/```json/, "").replace(/```/g, "").replace(/^\s*出力/, "");
        }
      default:
        throw new Error(`Unsupported LLM type: ${llmType}`);
    }
  } catch (error) {
    console.error(`Error occurred while getting LLM response: ${error}`);
    return getLLMResponse(llmType, prompt, systemPrompt, retry + 1);
  }
};

export const getLLMDicisionPredicateResponse = async(
  llmType: LLMType,
  questions: string[],
  ids: string[],
  prompt: string,
  retry: number = 0
): Promise<any[]> => {
  if (retry > MAX_RETRY) {
    throw new Error("Maximum retry attempts reached");
  }
  try {
    const openAiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || '',
    });
    const decision = await openAiClient.decisions.create({
      model: "gpt-6-luna",
      input: prompt,
      questions: questions.map((q, i) => ({
        type: "predicate",
        name: ids[i] ?? `question_${i}`,
        instructions: q
      }))
    });
    const answer = decision.answers
      .filter((d) => d.type === "predicate")
      .filter((d) => d.probability > DECISION_PROBABILITY_THRESHOLD);
    return answer;
  } catch (error) {
    console.error(`Error occurred while getting LLM decision response: ${error}`);
    return getLLMDicisionPredicateResponse(llmType, questions, ids, prompt, retry + 1);
  }
}

type DecisionScore = {
  id: string;
  score: number;
  confidence: number;
};

export const getLLMDecisionScoreResponse = async (
  llmType: LLMType,
  questions: string[],
  ids: string[],
  prompt: string,
  retry: number = 0,
  model: string = "gpt-6-luna"
): Promise<DecisionScore[]> => {
  if (retry > MAX_RETRY) {
    throw new Error("Maximum retry attempts reached");
  }

  if (questions.length === 0) return [];

  try {
    const openAiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || "",
    });

    const decision = await openAiClient.decisions.create({
      model: model,
      input: prompt,
      questions: questions.map((q, i) => ({
        type: "score" as const,
        name: ids[i] ?? `question_${i}`,
        instructions: q,
        levels: [
          {
            label: "Very Low",
            description: "評価基準をほとんど満たさない",
          },
          {
            label: "Low",
            description: "評価基準を部分的に満たす",
          },
          {
            label: "Medium",
            description: "評価基準を一定程度満たす",
          },
          {
            label: "High",
            description: "評価基準を十分に満たす",
          },
          {
            label: "Very High",
            description: "評価基準を極めて高い水準で満たす",
          },
        ],
      })),
    });

    return decision.answers.map((d, i) => {
      if (d.type !== "score") {
        throw new Error(`Scoring failed: ${ids[i]}`);
      }

      return {
        id: ids[i] ?? `question_${i}`,
        score: d.score / 4,
        confidence: d.confidence,
      };
    });

  } catch (error) {
    console.error(
      `Error occurred while getting LLM decision response: ${error}`
    );

    return getLLMDecisionScoreResponse(
      llmType,
      questions,
      ids,
      prompt,
      retry + 1,
      model
    );
  }
};
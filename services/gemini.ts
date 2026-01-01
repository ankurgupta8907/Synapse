import { GoogleGenAI, Type, Content } from "@google/genai";
import { GeminiResponse, LearningNode, SearchSource } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Construct the conversation history for a specific node path
export const buildHistory = (nodes: LearningNode[], targetNodeId: string | null): Content[] => {
  const history: Content[] = [];
  
  if (!targetNodeId) return history;

  // Trace back from target to root
  let currentId: string | null = targetNodeId;
  const path: LearningNode[] = [];

  while (currentId) {
    const node = nodes.find(n => n.id === currentId);
    if (node) {
      path.unshift(node); // Add to front to maintain chronological order
      currentId = node.parentId;
    } else {
      break;
    }
  }

  // Convert path to Gemini content format
  path.forEach(node => {
    history.push({
      role: 'user',
      parts: [{ text: node.userQuery }]
    });
    history.push({
      role: 'model',
      parts: [{ text: node.aiResponse }] 
    });
  });

  return history;
};

export const generateNodeResponse = async (
  query: string, 
  history: Content[] = []
): Promise<GeminiResponse> => {
  
  try {
    // Step 1: Generate Content with Search and Thinking (Gemini Pro)
    // We use thinkingConfig to mimic the "Guided Learning" reasoning capabilities.
    const searchResponse = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: [
        ...history,
        { role: 'user', parts: [{ text: query }] }
      ],
      config: {
        tools: [{ googleSearch: {} }],
        // Maximize thinking budget for deep reasoning (Limit for Gemini 3 Pro is 32768)
        thinkingConfig: { thinkingBudget: 32768 },
        systemInstruction: "You are an expert guided learning assistant designed to help users build a mental model of a topic. Structure your answer to facilitate deep understanding, connecting concepts logically. Use Google Search to verify facts if necessary. Use Markdown for formatting.",
      }
    });

    const markdownAnswer = searchResponse.text || "No response generated.";

    // Extract grounding metadata (sources)
    const chunks = searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const searchSources: SearchSource[] = chunks
      .map((chunk: any) => chunk.web)
      .filter((web: any) => web)
      .map((web: any) => ({
        title: web.title,
        uri: web.uri
      }));

    // Step 2: Generate Structure (Label, Suggestions) using a lightweight model (Gemini Flash)
    // We feed it the query and the answer we just got to extract metadata.
    const metaResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        { 
          role: 'user', 
          parts: [{ text: `
            User Question: ${query}
            AI Answer: ${markdownAnswer}
            
            Based on the above interaction:
            1. Generate a very short "node label" (max 3-5 words) that summarizes the topic.
            2. Provide 3-4 distinct "suggested topics" to explore further.
          ` }] 
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestedTopics: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "A list of 3-4 follow-up topics."
            },
            nodeLabel: {
              type: Type.STRING,
              description: "A short label for the node."
            }
          },
          required: ["suggestedTopics", "nodeLabel"]
        }
      }
    });

    const metaJson = JSON.parse(metaResponse.text || "{}");

    return {
      markdownAnswer,
      suggestedTopics: metaJson.suggestedTopics || [],
      nodeLabel: metaJson.nodeLabel || "New Topic",
      searchSources
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
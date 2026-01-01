export interface SearchSource {
  title: string;
  uri: string;
}

export interface LearningNode {
  id: string;
  parentId: string | null;
  label: string;
  userQuery: string;
  aiResponse: string; // Markdown content
  suggestedFollowUps: string[];
  searchSources?: SearchSource[];
  timestamp: number;
  isLoading?: boolean;
  error?: string;
}

export interface TreeData {
  nodes: LearningNode[];
}

export interface GeminiResponse {
  markdownAnswer: string;
  suggestedTopics: string[];
  nodeLabel: string;
  searchSources: SearchSource[];
}

export interface Mindmap {
  id: string;
  title: string;
  nodes: LearningNode[];
  updatedAt: number;
}

export type NodeStatus = 'idle' | 'loading' | 'error';
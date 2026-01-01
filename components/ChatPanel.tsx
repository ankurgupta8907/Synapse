import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { LearningNode } from '../types';

interface ChatPanelProps {
  currentNode: LearningNode | null;
  onNewQuery: (query: string) => void;
  onLoadDummy: () => void;
  nodesCount: number;
}

// Official-style Gradient Sparkle Icon
const GeminiIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="mt-1 flex-shrink-0">
    <path 
        d="M10 20C10 14.4772 14.4772 10 20 10C14.4772 10 10 5.52285 10 0C10 5.52285 5.52285 10 0 10C5.52285 10 10 14.4772 10 20Z" 
        fill="url(#gemini-gradient)"
    />
    <defs>
        <linearGradient id="gemini-gradient" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4285F4" />
            <stop offset="50%" stopColor="#9B72CB" />
            <stop offset="100%" stopColor="#D96570" />
        </linearGradient>
    </defs>
  </svg>
);

const SendIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 pointer-events-none">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
    </svg>
);

const ChevronDownIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
);

// Custom Markdown Components
const MarkdownComponents = {
    p: ({children}: any) => <p className="mb-5 leading-7 text-[#1f1f1f] text-[16px] font-normal tracking-normal">{children}</p>,
    strong: ({children}: any) => <strong className="font-semibold text-[#1f1f1f]">{children}</strong>,
    ul: ({children}: any) => <ul className="mb-5 list-disc pl-5 space-y-2 marker:text-[#444746]">{children}</ul>,
    ol: ({children}: any) => <ol className="mb-5 list-decimal pl-5 space-y-2 marker:text-[#444746]">{children}</ol>,
    li: ({children}: any) => <li className="pl-1 leading-7 text-[#1f1f1f] text-[16px]">{children}</li>,
    h1: ({children}: any) => <h1 className="text-2xl font-normal mb-4 mt-8 text-[#1f1f1f]">{children}</h1>,
    h2: ({children}: any) => <h2 className="text-xl font-medium mb-3 mt-6 text-[#1f1f1f]">{children}</h2>,
    h3: ({children}: any) => <h3 className="text-lg font-medium mb-2 mt-5 text-[#1f1f1f]">{children}</h3>,
    code: ({children}: any) => <code className="bg-[#f0f4f9] text-[#1f1f1f] px-1.5 py-0.5 rounded text-sm font-mono">{children}</code>,
    blockquote: ({children}: any) => <blockquote className="border-l-4 border-[#e3e3e3] pl-4 italic my-4 text-[#444746]">{children}</blockquote>,
    a: ({href, children}: any) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-[#1a73e8] hover:underline cursor-pointer">{children}</a>,
    table: ({children}: any) => (
      <div className="my-6 overflow-x-auto rounded-xl border border-[#e3e3e3]">
        <table className="min-w-full divide-y divide-[#e3e3e3]">{children}</table>
      </div>
    ),
    thead: ({children}: any) => <thead className="bg-[#f0f4f9]">{children}</thead>,
    tbody: ({children}: any) => <tbody className="divide-y divide-[#e3e3e3] bg-white">{children}</tbody>,
    tr: ({children}: any) => <tr>{children}</tr>,
    th: ({children}: any) => <th className="px-4 py-3 text-left text-xs font-medium text-[#444746] uppercase tracking-wider">{children}</th>,
    td: ({children}: any) => <td className="px-4 py-3 text-sm text-[#1f1f1f] whitespace-pre-wrap">{children}</td>,
};

export const ChatPanel: React.FC<ChatPanelProps> = ({ 
    currentNode, 
    onNewQuery, 
    onLoadDummy,
    nodesCount 
}) => {
  const [inputValue, setInputValue] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const isLoading = currentNode?.isLoading || false;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [currentNode?.id, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim() && !isLoading) {
      onNewQuery(inputValue);
      setInputValue('');
    }
  };

  const handleSuggestionClick = (topic: string) => {
    if (!isLoading) {
      onNewQuery(topic);
    }
  };

  // 1. Placeholder / Empty State
  if (!isLoading && ((!currentNode && nodesCount > 0) || nodesCount === 0)) {
    if (nodesCount > 0 && !currentNode) {
        return (
            <div className="flex flex-col h-full items-center justify-center p-8 text-center text-[#444746] bg-white">
            <p>Select a node from the tree to view details.</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-white">
             <div className="flex-1 flex flex-col justify-center items-center px-4">
                <div className="w-full max-w-[700px] mb-20">
                    <div className="mb-10">
                        <h1 className="text-5xl font-medium text-transparent bg-clip-text bg-gradient-to-r from-[#6366f1] to-[#818cf8] tracking-tight mb-3 w-fit">Hello, learner.</h1>
                        <h2 className="text-5xl font-medium text-[#c4c7c5] tracking-tight">What do you want to learn?</h2>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="w-full">
                        <div className="relative bg-[#f0f4f9] rounded-[28px] hover:bg-[#e9eef6] transition-colors shadow-sm focus-within:shadow-md focus-within:bg-white focus-within:ring-1 focus-within:ring-[#e3e3e3]">
                            <input
                                type="text"
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                placeholder="Ask a question about any topic..."
                                className="w-full h-16 pl-6 pr-14 bg-transparent border-none focus:ring-0 text-[#1f1f1f] text-lg placeholder-[#5e5e5e] outline-none rounded-[28px]"
                                disabled={isLoading}
                            />
                            <button 
                                type="submit"
                                disabled={!inputValue.trim() || isLoading}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full hover:bg-[#e0e7ff] text-[#4f46e5] disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                            >
                            <SendIcon />
                            </button>
                        </div>
                    </form>

                    <div className="mt-8 flex justify-center">
                        <button 
                            onClick={onLoadDummy}
                            className="text-sm text-[#4f46e5] hover:underline bg-white px-4 py-2 rounded-full border border-gray-200 hover:bg-gray-50 transition-colors"
                        >
                            Or load an example map about Neural Networks
                        </button>
                    </div>
                </div>
             </div>
             <div className="p-4 text-center text-xs text-[#444746] mb-2">
                Synapse can make mistakes. Check important info.
             </div>
        </div>
    )
  }

  // 2. Active Chat State
  return (
    <div className="flex flex-col h-full bg-white relative">
      
      {/* Scrollable Content */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6 md:px-12 space-y-10 scroll-smooth pb-40">
        
        {/* User Query - Pill Shape */}
        <div className="flex justify-end w-full">
            <div className="bg-[#f0f4f9] text-[#1f1f1f] px-6 py-4 rounded-[24px] max-w-[85%] text-[16px] leading-7 break-words">
                {currentNode?.userQuery}
            </div>
        </div>

        {/* AI Response Area */}
        <div className="flex gap-5 w-full">
            <div className="flex-shrink-0 w-8 h-8 flex items-start justify-center">
                <GeminiIcon />
            </div>
            
            <div className="flex-1 min-w-0 pt-1">
                {isLoading ? (
                    <div className="animate-pulse space-y-4 max-w-2xl mt-2">
                        <div className="flex items-center gap-2 text-[#444746] text-sm font-medium mb-4">
                            <span>Synapse is thinking</span>
                            <ChevronDownIcon />
                        </div>
                        <div className="h-4 bg-slate-100 rounded w-full"></div>
                        <div className="h-4 bg-slate-100 rounded w-5/6"></div>
                        <div className="h-4 bg-slate-100 rounded w-4/6"></div>
                    </div>
                ) : (
                    <>
                        <div className="max-w-none">
                            <ReactMarkdown 
                                components={MarkdownComponents} 
                                remarkPlugins={[remarkGfm, remarkMath]}
                                rehypePlugins={[rehypeKatex]}
                            >
                                {currentNode?.aiResponse || ''}
                            </ReactMarkdown>
                        </div>

                        {currentNode?.searchSources && currentNode.searchSources.length > 0 && (
                            <div className="mt-6 mb-2">
                                <div className="flex flex-wrap gap-2">
                                    {currentNode.searchSources.map((source, idx) => (
                                        <a 
                                            key={idx} 
                                            href={source.uri} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-2 bg-white border border-[#c4c7c5] rounded-[8px] px-3 py-1.5 hover:bg-[#f0f4f9] transition-colors max-w-full md:max-w-[45%]"
                                            title={source.title}
                                        >
                                            <div className="w-4 h-4 rounded-full bg-slate-100 flex items-center justify-center text-[10px] text-slate-500 font-bold flex-shrink-0">
                                                {idx + 1}
                                            </div>
                                            <span className="text-xs text-[#1f1f1f] truncate font-medium">
                                                {source.title}
                                            </span>
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}

                        {currentNode?.suggestedFollowUps && currentNode.suggestedFollowUps.length > 0 && (
                            <div className="mt-8">
                                <div className="flex flex-wrap gap-2">
                                    {currentNode.suggestedFollowUps.map((topic, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => handleSuggestionClick(topic)}
                                            disabled={isLoading}
                                            className="text-left text-sm px-5 py-2.5 bg-transparent border border-[#c4c7c5] text-[#1f1f1f] hover:bg-[#f0f4f9] rounded-full transition-colors disabled:opacity-50 font-medium"
                                        >
                                            {topic}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-white via-white to-transparent pt-12 pb-6 px-6 md:px-12 z-20">
        <form onSubmit={handleSubmit} className="relative w-full max-w-4xl mx-auto">
            <div className="relative bg-[#f0f4f9] rounded-[32px] hover:bg-[#e9eef6] transition-colors flex items-center shadow-sm focus-within:shadow-md focus-within:bg-white focus-within:ring-1 focus-within:ring-[#e3e3e3]">
                <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Ask a follow-up question..."
                    className="flex-1 h-14 pl-6 bg-transparent border-none focus:ring-0 text-[#1f1f1f] placeholder-[#5e5e5e] outline-none rounded-[32px]"
                    disabled={isLoading}
                />
                <button 
                    type="submit"
                    disabled={!inputValue.trim() || isLoading}
                    className="p-2.5 mr-2 rounded-full hover:bg-[#e0e7ff] text-[#4f46e5] disabled:opacity-30 disabled:hover:bg-transparent transition-all flex items-center justify-center"
                >
                    {isLoading ? (
                        <div className="w-5 h-5 border-2 border-[#4f46e5] border-t-transparent rounded-full animate-spin" />
                    ) : (
                        <SendIcon />
                    )}
                </button>
            </div>
            <div className="text-center mt-3">
                 <p className="text-[11px] text-[#444746]">Synapse can make mistakes. Check important info.</p>
            </div>
        </form>
      </div>
    </div>
  );
};
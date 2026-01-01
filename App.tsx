import React, { useState, useCallback, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { TreeVisualizer } from './components/TreeVisualizer';
import { ChatPanel } from './components/ChatPanel';
import { generateNodeResponse, buildHistory } from './services/gemini';
import { LearningNode, Mindmap } from './types';
import { DUMMY_NODES } from './services/dummyData';

// --- Icons ---

const SynapseLogo = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 20C7.59 20 4 16.41 4 12C4 7.59 7.59 4 12 4C16.41 4 20 7.59 20 12C20 16.41 16.41 20 12 20Z" fill="#6366f1" fillOpacity="0.2"/>
    <path d="M12 6C8.69 6 6 8.69 6 12C6 15.31 8.69 18 12 18C15.31 18 18 15.31 18 12C18 8.69 15.31 6 12 6ZM12 16C9.79 16 8 14.21 8 12C8 9.79 9.79 8 12 8C14.21 8 16 9.79 16 12C16 14.21 14.21 16 12 16Z" fill="#6366f1"/>
    <circle cx="12" cy="12" r="2" fill="white"/>
  </svg>
);

const UndoIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
  </svg>
);

const ArchiveBoxIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
  </svg>
);

const LibraryIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" />
  </svg>
);

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
  </svg>
);

const XMarkIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

// --- Types & Interfaces ---

interface UndoAction {
  node: LearningNode;
  childrenIds: string[];
}

const App: React.FC = () => {
  const [nodes, setNodes] = useState<LearningNode[]>([]);
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  
  // Library State
  const [savedMaps, setSavedMaps] = useState<Mindmap[]>([]);
  const [loadedMapId, setLoadedMapId] = useState<string | null>(null);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  
  // Resizable Sidebar State
  const [sidebarWidth, setSidebarWidth] = useState(480);
  const [isResizing, setIsResizing] = useState(false);
  const appRef = useRef<HTMLDivElement>(null);

  const selectedNode = nodes.find(n => n.id === selectedNodeId) || null;

  // Load Saved Maps from LocalStorage on mount
  useEffect(() => {
    const storedMaps = localStorage.getItem('synapse_saved_maps');
    if (storedMaps) {
      try {
        setSavedMaps(JSON.parse(storedMaps));
      } catch (e) {
        console.error("Failed to parse saved maps", e);
      }
    }
  }, []);

  // Save to LocalStorage whenever savedMaps changes
  useEffect(() => {
    localStorage.setItem('synapse_saved_maps', JSON.stringify(savedMaps));
  }, [savedMaps]);

  const handleNodeSelect = useCallback((id: string) => {
    setSelectedNodeId(id);
  }, []);

  // Resize Handlers
  const startResizing = useCallback(() => setIsResizing(true), []);
  const stopResizing = useCallback(() => setIsResizing(false), []);
  const resize = useCallback((mouseMoveEvent: MouseEvent) => {
    if (isResizing && appRef.current) {
      const newWidth = appRef.current.clientWidth - mouseMoveEvent.clientX;
      if (newWidth > 350 && newWidth < appRef.current.clientWidth * 0.8) {
        setSidebarWidth(newWidth);
      }
    }
  }, [isResizing]);

  useEffect(() => {
    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [resize, stopResizing]);

  // --- Core Logic ---

  const handleNewQuery = useCallback((query: string) => {
    const parentId = selectedNodeId;
    const history = buildHistory(nodes, parentId);
    
    const newNodeId = uuidv4();
    const tempNode: LearningNode = {
      id: newNodeId,
      parentId: parentId,
      label: "Thinking...", 
      userQuery: query,
      aiResponse: "",
      suggestedFollowUps: [],
      searchSources: [],
      timestamp: Date.now(),
      isLoading: true
    };

    setNodes(prev => [...prev, tempNode]);
    setSelectedNodeId(newNodeId);

    generateNodeResponse(query, history)
      .then(geminiResponse => {
        setNodes(prev => prev.map(n => {
          if (n.id === newNodeId) {
            return {
              ...n,
              label: geminiResponse.nodeLabel,
              aiResponse: geminiResponse.markdownAnswer,
              suggestedFollowUps: geminiResponse.suggestedTopics,
              searchSources: geminiResponse.searchSources,
              isLoading: false
            };
          }
          return n;
        }));
      })
      .catch(error => {
        console.error("Failed to generate node", error);
        setNodes(prev => prev.map(n => {
          if (n.id === newNodeId) {
            return {
              ...n,
              label: "Error",
              aiResponse: "Failed to generate response. Please check your connection or API key.",
              isLoading: false,
              error: "Generation failed"
            };
          }
          return n;
        }));
      });
  }, [nodes, selectedNodeId]);

  const handleDeleteNode = useCallback((nodeId: string) => {
    const nodeToDelete = nodes.find(n => n.id === nodeId);
    if (!nodeToDelete) return;

    if (nodeToDelete.parentId === null) {
      alert("The root node cannot be deleted.");
      return;
    }

    const children = nodes.filter(n => n.parentId === nodeId);
    const childrenIds = children.map(n => n.id);

    setUndoStack(prev => [...prev, { node: nodeToDelete, childrenIds }]);

    setNodes(prevNodes => {
      const filtered = prevNodes.filter(n => n.id !== nodeId);
      return filtered.map(n => {
        if (childrenIds.includes(n.id)) {
          return { ...n, parentId: nodeToDelete.parentId };
        }
        return n;
      });
    });

    if (selectedNodeId === nodeId) {
      setSelectedNodeId(nodeToDelete.parentId);
    }
  }, [nodes, selectedNodeId]);

  const handleUndoDelete = useCallback(() => {
    if (undoStack.length === 0) return;

    const lastAction = undoStack[undoStack.length - 1];
    
    setNodes(prevNodes => {
      const newNodes = [...prevNodes, lastAction.node];
      return newNodes.map(n => {
        if (lastAction.childrenIds.includes(n.id)) {
          return { ...n, parentId: lastAction.node.id };
        }
        return n;
      });
    });

    setUndoStack(prev => prev.slice(0, -1));
  }, [undoStack]);

  const handleLoadDummyData = useCallback(() => {
    setNodes(JSON.parse(JSON.stringify(DUMMY_NODES)));
    setSelectedNodeId('root-1');
    setUndoStack([]);
    setLoadedMapId(null); // Dummy data is a fresh untitled map
  }, []);

  // --- Shelve & Library Logic ---

  const handleShelveAndNew = useCallback(() => {
    if (nodes.length > 0) {
      // Find the root node to use as title
      const rootNode = nodes.find(n => n.parentId === null);
      const title = rootNode?.label || `Untitled Map ${new Date().toLocaleDateString()}`;
      
      const mapId = loadedMapId || uuidv4();
      
      const newMap: Mindmap = {
        id: mapId,
        title: title,
        nodes: nodes,
        updatedAt: Date.now()
      };

      setSavedMaps(prev => {
        // If updating existing, remove old version first
        const filtered = prev.filter(m => m.id !== mapId);
        return [newMap, ...filtered];
      });
    }

    // Reset workspace
    setNodes([]);
    setSelectedNodeId(null);
    setUndoStack([]);
    setLoadedMapId(null);
  }, [nodes, loadedMapId]);

  const handleLoadMap = useCallback((map: Mindmap) => {
    // If current workspace has unsaved data that isn't the map we are loading...
    // ideally we should auto-save or prompt. For now, we assume user knows "Start Fresh" handled shelving.
    // However, loading directly from library essentially "Switch Context".
    // We will auto-shelve current if it exists and is different.
    if (nodes.length > 0 && loadedMapId !== map.id) {
       // Auto-shelve current
       const rootNode = nodes.find(n => n.parentId === null);
       const title = rootNode?.label || `Untitled Map ${new Date().toLocaleDateString()}`;
       const currentId = loadedMapId || uuidv4();
       const mapToSave: Mindmap = {
         id: currentId,
         title,
         nodes,
         updatedAt: Date.now()
       };
       setSavedMaps(prev => {
         const filtered = prev.filter(m => m.id !== currentId);
         return [mapToSave, ...filtered];
       });
    }

    setNodes(map.nodes);
    // Try to find root, or just select first node
    const root = map.nodes.find(n => n.parentId === null);
    setSelectedNodeId(root ? root.id : map.nodes[0]?.id || null);
    setUndoStack([]);
    setLoadedMapId(map.id);
    setIsLibraryOpen(false);
  }, [nodes, loadedMapId]);

  const handleDeleteMap = useCallback((e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSavedMaps(prev => prev.filter(m => m.id !== id));
    if (loadedMapId === id) {
      setLoadedMapId(null); // Detach current view from deleted map
    }
  }, [loadedMapId]);

  return (
    <div ref={appRef} className="flex h-screen w-screen overflow-hidden bg-slate-50 cursor-default">
      {/* Left Area: Tree Visualizer */}
      <div 
        className="flex-1 relative transition-none"
        style={{ marginRight: nodes.length > 0 ? 0 : 0 }} 
      >
        <TreeVisualizer 
          nodes={nodes} 
          selectedNodeId={selectedNodeId} 
          onNodeSelect={handleNodeSelect} 
          onNodeDelete={handleDeleteNode}
        />
        
        {/* Top Left: Logo */}
        <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm p-3 rounded-xl shadow-sm border border-slate-200 pointer-events-none z-10">
            <h1 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <SynapseLogo />
                Synapse
            </h1>
        </div>

        {/* Top Right: Controls */}
        <div className="absolute top-4 right-4 flex gap-2 z-10">
            <button
                onClick={() => setIsLibraryOpen(true)}
                className="bg-white/90 backdrop-blur-sm p-2.5 rounded-lg shadow-sm border border-slate-200 text-slate-600 hover:text-[#4f46e5] hover:border-[#4f46e5]/30 transition-all flex items-center gap-2 text-sm font-medium"
                title="Open Library"
            >
                <LibraryIcon />
                <span className="hidden sm:inline">Library</span>
            </button>
            
            <button
                onClick={handleShelveAndNew}
                className="bg-white/90 backdrop-blur-sm p-2.5 rounded-lg shadow-sm border border-slate-200 text-slate-600 hover:text-[#4f46e5] hover:border-[#4f46e5]/30 transition-all flex items-center gap-2 text-sm font-medium"
                title="Shelve current map and start fresh"
            >
                <ArchiveBoxIcon />
                <span className="hidden sm:inline">Shelve & New</span>
            </button>
        </div>

        {/* Undo Button */}
        {undoStack.length > 0 && (
          <div className="absolute bottom-6 left-6 z-30">
            <button
              onClick={handleUndoDelete}
              className="flex items-center gap-2 bg-slate-800 text-white px-5 py-3 rounded-full shadow-lg hover:bg-slate-700 hover:shadow-xl transition-all active:scale-95 text-sm font-medium animate-in fade-in slide-in-from-bottom-4 duration-300"
            >
              <UndoIcon />
              Undo Delete ({undoStack.length})
            </button>
          </div>
        )}

        {/* Library Modal Overlay */}
        {isLibraryOpen && (
          <div className="absolute inset-0 z-50 bg-black/20 backdrop-blur-[2px] flex items-center justify-center p-4 animate-in fade-in duration-200">
             <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                        <LibraryIcon />
                        Map Library
                    </h2>
                    <button 
                        onClick={() => setIsLibraryOpen(false)}
                        className="p-1.5 rounded-full hover:bg-slate-200 text-slate-500 transition-colors"
                    >
                        <XMarkIcon />
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                    {savedMaps.length === 0 ? (
                        <div className="text-center py-12 text-slate-400">
                            <ArchiveBoxIcon />
                            <p className="mt-2 text-sm">No shelved maps found.</p>
                            <p className="text-xs opacity-75">Start exploring and shelve your work to see it here.</p>
                        </div>
                    ) : (
                        savedMaps.map(map => (
                            <div 
                                key={map.id} 
                                onClick={() => handleLoadMap(map)}
                                className={`group p-4 rounded-xl border border-slate-100 bg-white hover:border-[#6366f1]/50 hover:shadow-md cursor-pointer transition-all relative ${loadedMapId === map.id ? 'ring-2 ring-[#6366f1] ring-offset-2' : ''}`}
                            >
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="font-semibold text-slate-800 group-hover:text-[#4f46e5] transition-colors">
                                            {map.title}
                                        </h3>
                                        <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                                            <span>{map.nodes.length} nodes</span>
                                            <span>•</span>
                                            <span>{new Date(map.updatedAt).toLocaleDateString()} {new Date(map.updatedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                        </div>
                                    </div>
                                    
                                    <button
                                        onClick={(e) => handleDeleteMap(e, map.id)}
                                        className="p-2 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
                                        title="Delete map"
                                    >
                                        <TrashIcon />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
             </div>
          </div>
        )}

      </div>

      {/* Resize Handle (Only visible when nodes exist) */}
      {nodes.length > 0 && (
        <div 
          className="w-1 hover:w-1.5 bg-slate-200 hover:bg-blue-400 cursor-col-resize transition-colors z-30 flex-shrink-0"
          onMouseDown={startResizing}
        />
      )}

      {/* Right Area: Chat Panel */}
      <div 
        className="flex-shrink-0 bg-white z-20 shadow-xl h-full"
        style={{ 
            width: nodes.length === 0 ? '100%' : `${sidebarWidth}px`,
            maxWidth: nodes.length === 0 ? '100%' : '80vw'
        }}
      >
         <div className={nodes.length === 0 ? 'max-w-3xl mx-auto h-full' : 'h-full'}>
            <ChatPanel 
              currentNode={selectedNode}
              onNewQuery={handleNewQuery}
              onLoadDummy={handleLoadDummyData}
              nodesCount={nodes.length}
            />
         </div>
      </div>
    </div>
  );
};

export default App;
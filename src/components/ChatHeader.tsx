import { useEffect, useState } from 'react';
import { PanelLeft, Plus, Trash2 } from 'lucide-react';
import { ReynaLogo } from './ReynaLogo';

interface ChatHeaderProps {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  hasMessages: boolean;
  isGenerating: boolean;
  onClearChat: () => void;
  onNewChat: () => void;
}

export function ChatHeader({
  isSidebarOpen,
  onToggleSidebar,
  hasMessages,
  isGenerating,
  onClearChat,
  onNewChat,
}: ChatHeaderProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!hasMessages) {
      setConfirmClear(false);
    }
  }, [hasMessages]);

  useEffect(() => {
    if (!confirmClear) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setConfirmClear(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmClear]);

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-indigo-300/10 bg-[#050814]/88 px-3 sm:px-5 backdrop-blur-md">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 shrink-0"
          aria-label={isSidebarOpen ? 'Hide chat history' : 'Show chat history'}
          title={isSidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
        >
          <PanelLeft className="h-4.5 w-4.5" />
        </button>

        {/* Keep Reyna AI logo visible at top left on mobile or when sidebar is closed */}
        <div className={isSidebarOpen ? 'lg:hidden' : ''}>
          <ReynaLogo size="sm" />
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {!isSidebarOpen && (
          <button
            type="button"
            onClick={onNewChat}
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-indigo-300/15 bg-white/[0.03] px-3 text-xs font-medium text-slate-200 transition-colors hover:border-indigo-400/35 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5 text-indigo-300" />
            <span>New Chat</span>
          </button>
        )}

        {hasMessages && !confirmClear && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            disabled={isGenerating}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-indigo-300/12 bg-transparent px-3 text-xs font-medium text-slate-300 transition-colors hover:border-indigo-300/25 hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 whitespace-nowrap shrink-0"
            aria-label="Clear chat"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear chat</span>
          </button>
        )}

        {hasMessages && confirmClear && (
          <div className="flex items-center gap-1.5" role="group" aria-label="Confirm clearing chat">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="inline-flex h-9 items-center rounded-lg px-2.5 text-xs font-medium text-slate-400 transition-colors hover:bg-white/[0.05] hover:text-slate-100 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                onClearChat();
              }}
              className="inline-flex h-9 items-center rounded-lg border border-rose-400/35 bg-rose-500/15 px-3 text-xs font-medium text-rose-200 transition-colors hover:bg-rose-500/25 hover:text-white whitespace-nowrap shrink-0"
            >
              Clear now
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

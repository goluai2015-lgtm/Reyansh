import { MessageSquare, Plus, Trash2, X } from 'lucide-react';
import type { Conversation } from '../types/chat';
import { ReynaLogo } from './ReynaLogo';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string;
  isOpen: boolean;
  onCloseMobile: () => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
}

export function Sidebar({
  conversations,
  activeId,
  isOpen,
  onCloseMobile,
  onNewChat,
  onSelectChat,
  onDeleteChat,
}: SidebarProps) {
  const nonEmptyConversations = conversations.filter((c) => c.messages.length > 0);

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/65 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-full w-[272px] shrink-0 flex-col border-r border-indigo-300/10 bg-[#070b18] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] lg:static lg:z-auto ${
          isOpen ? 'translate-x-0 lg:flex' : '-translate-x-full lg:hidden'
        }`}
        aria-label="Session chat history"
      >
        {/* Top brand bar */}
        <div className="flex h-14 items-center justify-between px-4 border-b border-indigo-300/8">
          <ReynaLogo size="sm" />
          <button
            type="button"
            onClick={onCloseMobile}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* New chat action */}
        <div className="p-3">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className="group flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-indigo-400/25 bg-gradient-to-r from-violet-600/20 via-indigo-600/20 to-blue-600/20 px-4 text-sm font-medium text-slate-50 transition-all duration-150 hover:border-indigo-400/45 hover:from-violet-600/30 hover:to-blue-600/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 whitespace-nowrap"
          >
            <Plus className="h-4 w-4 text-indigo-300 transition-transform duration-150 group-hover:rotate-90" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Session chat history */}
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          <p className="px-2 pb-2 pt-2 text-xs font-medium text-slate-400">
            This session
          </p>

          {nonEmptyConversations.length === 0 ? (
            <div className="px-2.5 py-6 text-xs leading-relaxed text-slate-500">
              Your conversations from this visit will appear here. Nothing is stored permanently.
            </div>
          ) : (
            <ul className="space-y-1">
              {nonEmptyConversations.map((chat) => {
                const isActive = chat.id === activeId;
                return (
                  <li key={chat.id} className="group relative flex items-center">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectChat(chat.id);
                        onCloseMobile();
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 pr-9 text-left text-[13.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 ${
                        isActive
                          ? 'bg-[#121a35] text-slate-50 border border-indigo-400/20'
                          : 'border border-transparent text-slate-300 hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <MessageSquare
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isActive ? 'text-indigo-300' : 'text-slate-500'
                        }`}
                      />
                      <span className="truncate">{chat.title}</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChat(chat.id);
                      }}
                      className="absolute right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 opacity-0 transition-all hover:bg-white/10 hover:text-slate-200 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 group-hover:opacity-100"
                      aria-label={`Remove ${chat.title}`}
                      title="Remove chat"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Quiet privacy footer */}
        <div className="border-t border-indigo-300/8 px-4 py-3.5 text-[11.5px] leading-relaxed text-slate-500">
          <div className="font-medium text-slate-400">Private by default</div>
          <div className="mt-0.5">
            Session only · Free · No account required
          </div>
        </div>
      </aside>
    </>
  );
}

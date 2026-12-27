import { useCallback, useEffect, useRef, useState } from 'react';
import type { Conversation, Message } from './types/chat';
import { Sidebar } from './components/Sidebar';
import { ChatHeader } from './components/ChatHeader';
import { WelcomeScreen } from './components/WelcomeScreen';
import { MessageBubble } from './components/MessageBubble';
import { ChatInput } from './components/ChatInput';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createEmptyConversation(): Conversation {
  const now = Date.now();
  return {
    id: createId(),
    title: 'New chat',
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

function deriveTitle(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 42) return cleaned;
  return `${cleaned.slice(0, 42).trimEnd()}…`;
}

export default function App() {
  // All conversations are stored strictly in memory for the current session only.
  const [conversations, setConversations] = useState<Conversation[]>(() => [
    createEmptyConversation(),
  ]);
  const [activeId, setActiveId] = useState<string>(() => conversations[0].id);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = useRef(true);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? conversations[0];
  const messages = activeConversation?.messages ?? [];

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const container = scrollContainerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior });
  }, []);

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      scrollToBottom('auto');
    }
  }, [messages, scrollToBottom]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 120;
  };

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);
    setStreamingMessageId(null);
  }, []);

  const handleNewChat = useCallback(() => {
    stopGeneration();
    setInput('');
    shouldAutoScrollRef.current = true;
    const current = conversations.find((c) => c.id === activeId);
    if (current && current.messages.length === 0) {
      return;
    }
    const existingEmpty = conversations.find((c) => c.messages.length === 0);
    if (existingEmpty) {
      setActiveId(existingEmpty.id);
      return;
    }
    const fresh = createEmptyConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
  }, [activeId, conversations, stopGeneration]);

  const handleSelectChat = useCallback(
    (id: string) => {
      if (id === activeId) return;
      stopGeneration();
      shouldAutoScrollRef.current = true;
      setActiveId(id);
    },
    [activeId, stopGeneration],
  );

  const handleDeleteChat = useCallback(
    (id: string) => {
      if (id === activeId) {
        stopGeneration();
      }
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (next.length === 0) {
          const fresh = createEmptyConversation();
          setActiveId(fresh.id);
          return [fresh];
        }
        if (id === activeId) {
          setActiveId(next[0].id);
        }
        return next;
      });
    },
    [activeId, stopGeneration],
  );

  const handleClearChat = useCallback(() => {
    stopGeneration();
    setInput('');
    shouldAutoScrollRef.current = true;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeId
          ? {
              ...c,
              title: 'New chat',
              messages: [],
              updatedAt: Date.now(),
            }
          : c,
      ),
    );
  }, [activeId, stopGeneration]);

  const streamReply = useCallback(
    async (chatId: string, historyForApi: Message[], assistantMsgId: string) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsGenerating(true);
      setStreamingMessageId(assistantMsgId);
      shouldAutoScrollRef.current = true;

      const updateAssistantMessage = (updater: (msg: Message) => Message) => {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === chatId
              ? {
                  ...c,
                  updatedAt: Date.now(),
                  messages: c.messages.map((m) => (m.id === assistantMsgId ? updater(m) : m)),
                }
              : c,
          ),
        );
      };

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: historyForApi
              .filter((m) => !m.error && m.content.trim().length > 0)
              .map((m) => ({ role: m.role, content: m.content })),
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          let friendlyError =
            'Reyna AI is having trouble replying right now. Please try again in a moment.';
          try {
            const payload = (await response.json()) as { error?: string };
            if (payload?.error) {
              friendlyError = payload.error;
            }
          } catch {
            // Keep default friendly message.
          }
          updateAssistantMessage((m) => ({ ...m, content: friendlyError, error: true }));
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) {
          updateAssistantMessage((m) => ({
            ...m,
            content: 'Unable to read the response stream. Please try sending your message again.',
            error: true,
          }));
          return;
        }

        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        let streamError: string | null = null;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const parts = buffer.split('\n\n');
          buffer = parts.pop() ?? '';

          for (const part of parts) {
            const line = part
              .split('\n')
              .find((l) => l.startsWith('data:'));
            if (!line) continue;
            const rawJson = line.slice(5).trim();
            if (!rawJson) continue;

            try {
              const event = JSON.parse(rawJson) as {
                type?: string;
                text?: string;
                error?: string;
              };
              if (event.type === 'delta' && event.text) {
                accumulated += event.text;
                const snapshot = accumulated;
                updateAssistantMessage((m) => ({ ...m, content: snapshot, error: false }));
              } else if (event.type === 'error' && event.error) {
                streamError = event.error;
              }
            } catch {
              // Ignore malformed SSE chunk.
            }
          }
        }

        if (streamError) {
          updateAssistantMessage((m) => ({
            ...m,
            content: accumulated ? `${accumulated}\n\n${streamError}` : streamError,
            error: !accumulated,
          }));
        } else if (!accumulated.trim()) {
          updateAssistantMessage((m) => ({
            ...m,
            content: "I couldn't generate a reply this time. Please try rephrasing your question.",
            error: true,
          }));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          updateAssistantMessage((m) =>
            m.content.trim()
              ? m
              : { ...m, content: 'Response stopped.', error: false },
          );
          return;
        }
        updateAssistantMessage((m) => ({
          ...m,
          content:
            'It looks like there was a connection hiccup. Please check your internet and try again.',
          error: true,
        }));
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsGenerating(false);
        setStreamingMessageId(null);
      }
    },
    [],
  );

  const sendMessage = useCallback(
    (overrideText?: string) => {
      if (isGenerating) return;
      const text = (overrideText ?? input).trim();
      if (!text) return;

      const chatId = activeConversation?.id ?? activeId;
      const userMsg: Message = {
        id: createId(),
        role: 'user',
        content: text,
        createdAt: Date.now(),
      };
      const assistantMsg: Message = {
        id: createId(),
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
      };

      const existingMessages = activeConversation?.messages ?? [];
      const historyForApi = [...existingMessages, userMsg];

      setInput('');
      shouldAutoScrollRef.current = true;

      setConversations((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? {
                ...c,
                title: c.messages.length === 0 ? deriveTitle(text) : c.title,
                messages: [...c.messages, userMsg, assistantMsg],
                updatedAt: Date.now(),
              }
            : c,
        ),
      );

      void streamReply(chatId, historyForApi, assistantMsg.id);
    },
    [activeConversation, activeId, input, isGenerating, streamReply],
  );

  const handleRetryLast = useCallback(() => {
    if (isGenerating || !activeConversation) return;
    const msgs = activeConversation.messages;
    if (msgs.length < 2) return;

    const lastMsg = msgs[msgs.length - 1];
    if (lastMsg.role !== 'assistant') return;

    const historyUpToUser = msgs.slice(0, -1);
    const newAssistantMsg: Message = {
      id: createId(),
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: [...historyUpToUser, newAssistantMsg],
              updatedAt: Date.now(),
            }
          : c,
      ),
    );

    void streamReply(activeConversation.id, historyUpToUser, newAssistantMsg.id);
  }, [activeConversation, isGenerating, streamReply]);

  const lastAssistantIndex = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') return i;
    }
    return -1;
  })();

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#050814] text-slate-100">
      <Sidebar
        conversations={conversations}
        activeId={activeConversation?.id ?? activeId}
        isOpen={isSidebarOpen}
        onCloseMobile={() => setIsSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
      />

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[#050814]">
        <ChatHeader
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          hasMessages={messages.length > 0}
          isGenerating={isGenerating}
          onClearChat={handleClearChat}
          onNewChat={handleNewChat}
        />

        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex flex-1 flex-col overflow-y-auto scroll-smooth"
        >
          {messages.length === 0 ? (
            <WelcomeScreen onSelectPrompt={(prompt) => sendMessage(prompt)} />
          ) : (
            <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
              {messages.map((msg, idx) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isStreaming={isGenerating && msg.id === streamingMessageId}
                  canRetry={!isGenerating && idx === lastAssistantIndex && idx > 0}
                  onRetry={handleRetryLast}
                />
              ))}
              <div className="h-2 shrink-0" aria-hidden="true" />
            </div>
          )}
        </div>

        <ChatInput
          value={input}
          onChange={setInput}
          onSubmit={() => sendMessage()}
          onStop={stopGeneration}
          isGenerating={isGenerating}
        />
      </main>
    </div>
  );
}

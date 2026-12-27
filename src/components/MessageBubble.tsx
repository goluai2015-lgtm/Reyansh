import { useState } from 'react';
import { AlertCircle, Check, Copy, RotateCcw } from 'lucide-react';
import type { Message } from '../types/chat';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ReynaLogo } from './ReynaLogo';

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  canRetry?: boolean;
  onRetry?: () => void;
}

export function MessageBubble({
  message,
  isStreaming = false,
  canRetry = false,
  onRetry,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard access errors.
    }
  };

  if (message.role === 'user') {
    return (
      <div className="reyna-message-in flex justify-end">
        <div className="group flex max-w-[88%] flex-col items-end sm:max-w-[74%]">
          <div className="rounded-2xl rounded-tr-md border border-indigo-400/22 bg-gradient-to-br from-[#172044] to-[#111936] px-4 py-3 text-[15px] leading-relaxed text-slate-50 whitespace-pre-wrap break-words">
            {message.content}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-slate-500 opacity-0 transition-all hover:bg-white/[0.04] hover:text-slate-300 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 group-hover:opacity-100"
            aria-label="Copy message"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-blue-300" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="reyna-message-in flex items-start gap-3 sm:gap-4">
      <div className="mt-0.5 shrink-0">
        <ReynaLogo size="sm" showWordmark={false} />
      </div>

      <div className="min-w-0 flex-1 max-w-[76ch]">
        <div className="mb-1 text-xs font-medium text-slate-400">Reyna AI</div>

        {message.error ? (
          <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 p-4 text-sm text-rose-100">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <div className="flex-1">
                <p className="leading-relaxed">{message.content}</p>
                {canRetry && onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-rose-300/25 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-100 transition-colors hover:bg-rose-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Try again</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : isStreaming && !message.content ? (
          <div className="flex items-center gap-3 py-2" aria-live="polite" aria-label="Reyna AI is thinking">
            <div className="flex items-center gap-1.5">
              <span
                className="reyna-typing-dot h-2 w-2 rounded-full bg-violet-400"
                style={{ animationDelay: '0ms' }}
              />
              <span
                className="reyna-typing-dot h-2 w-2 rounded-full bg-indigo-400"
                style={{ animationDelay: '160ms' }}
              />
              <span
                className="reyna-typing-dot h-2 w-2 rounded-full bg-blue-400"
                style={{ animationDelay: '320ms' }}
              />
            </div>
            <span className="reyna-shimmer-text text-sm font-medium">Thinking...</span>
          </div>
        ) : (
          <>
            <MarkdownRenderer content={message.content} />
            {!isStreaming && message.content && (
              <div className="mt-2.5 flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs text-slate-400 transition-colors hover:bg-white/[0.05] hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70"
                  aria-label="Copy response"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-blue-300" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                {canRetry && onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs text-slate-400 transition-colors hover:bg-white/[0.05] hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70"
                    aria-label="Regenerate response"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

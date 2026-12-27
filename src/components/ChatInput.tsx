import { useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowUp, Square } from 'lucide-react';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isGenerating: boolean;
  disabled?: boolean;
}

export function ChatInput({
  value,
  onChange,
  onSubmit,
  onStop,
  isGenerating,
  disabled = false,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isGenerating) {
      onStop();
      return;
    }
    if (value.trim() && !disabled) {
      onSubmit();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating && value.trim() && !disabled) {
        onSubmit();
      }
    }
  };

  const canSend = value.trim().length > 0 && !disabled;

  return (
    <div className="shrink-0 bg-gradient-to-t from-[#050814] via-[#050814]/95 to-transparent px-3 pb-4 pt-3 sm:px-6 sm:pb-5">
      <form
        onSubmit={handleFormSubmit}
        className="mx-auto w-full max-w-3xl"
      >
        <div className="flex items-end gap-2 rounded-2xl border border-indigo-300/18 bg-[#0b1124] p-2 pl-4 transition-colors duration-150 focus-within:border-indigo-400/50 focus-within:ring-2 focus-within:ring-indigo-500/20">
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Reyna AI anything..."
            maxLength={12000}
            className="max-h-[180px] min-h-[42px] flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-relaxed text-slate-100 placeholder:text-slate-500 focus:outline-none"
            aria-label="Message Reyna AI"
          />

          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-300/25 bg-indigo-500/20 text-indigo-100 transition-colors hover:bg-indigo-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70"
              aria-label="Stop generating"
              title="Stop generating"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 ${
                canSend
                  ? 'bg-gradient-to-br from-violet-500 via-indigo-500 to-blue-500 text-white hover:brightness-110 active:scale-[0.97]'
                  : 'bg-white/[0.06] text-slate-500 cursor-not-allowed'
              }`}
              aria-label="Send message"
              title="Send message"
            >
              <ArrowUp className="h-4.5 w-4.5 stroke-[2.25]" />
            </button>
          )}
        </div>

        <p className="mt-2.5 text-center text-[11.5px] text-slate-500">
          Reyna AI can make mistakes · Please avoid sharing personal information.
        </p>
      </form>
    </div>
  );
}

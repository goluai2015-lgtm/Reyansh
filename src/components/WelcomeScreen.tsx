import { ArrowUpRight } from 'lucide-react';
import type { PromptSuggestion } from '../types/chat';
import { ReynaLogo } from './ReynaLogo';

const SUGGESTIONS: PromptSuggestion[] = [
  {
    id: 'maths',
    category: 'Maths',
    title: 'Solve a quadratic step by step',
    prompt: 'Solve 2x² - 7x + 3 = 0 step by step using the quadratic formula and verify both roots.',
  },
  {
    id: 'science',
    category: 'Science',
    title: 'Explain how black holes form',
    prompt: 'Explain how a black hole forms from a dying star in simple, accurate language.',
  },
  {
    id: 'coding',
    category: 'Coding',
    title: 'Build a clean Python helper',
    prompt: 'Write a clean Python function to check whether a string is a palindrome, ignoring spaces and punctuation, with examples.',
  },
  {
    id: 'writing',
    category: 'Creative writing',
    title: 'Write a short atmospheric story',
    prompt: 'Write a short opening scene about a lighthouse keeper who receives a mysterious radio signal at midnight.',
  },
];

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string) => void;
}

export function WelcomeScreen({ onSelectPrompt }: WelcomeScreenProps) {
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8">
      {/* Subtle atmospheric glow */}
      <div
        className="pointer-events-none absolute top-1/3 left-1/2 h-[340px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-[96px]"
        style={{
          background:
            'radial-gradient(circle, rgba(139,92,246,0.55) 0%, rgba(59,130,246,0.3) 50%, rgba(5,8,20,0) 75%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center text-center">
        <div className="mb-6">
          <ReynaLogo size="lg" showWordmark={false} />
        </div>

        <h1
          className="font-display text-3xl font-semibold tracking-tight text-slate-50 sm:text-5xl"
          style={{ textWrap: 'balance' }}
        >
          Meet{' '}
          <span className="bg-gradient-to-r from-violet-400 via-indigo-300 to-blue-400 bg-clip-text text-transparent">
            Reyna AI
          </span>
        </h1>

        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-slate-400 sm:text-base">
          Your intelligent AI companion for questions, maths, science, coding, and creative writing.
        </p>

        <div className="mt-10 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
          {SUGGESTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPrompt(item.prompt)}
              className="group flex flex-col items-start justify-between rounded-2xl border border-indigo-300/12 bg-[#0b1124]/75 p-4 text-left transition-all duration-150 hover:border-indigo-400/35 hover:bg-[#101833] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-xs font-medium text-indigo-300/90">{item.category}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-500 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-300" />
              </div>
              <span className="mt-2 text-sm font-medium text-slate-100">{item.title}</span>
              <span className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                {item.prompt}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

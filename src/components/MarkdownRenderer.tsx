import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Check, Copy } from 'lucide-react';

interface CodeBlockProps {
  language: string;
  code: string;
}

function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in some sandbox contexts.
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-indigo-300/12 bg-[#070b18]">
      <div className="flex items-center justify-between border-b border-indigo-300/10 bg-[#0b1124] px-4 py-2 text-xs text-slate-400">
        <span className="font-mono lowercase tracking-wide">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 whitespace-nowrap shrink-0"
          aria-label="Copy code"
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
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed text-slate-200 font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

interface MarkdownRendererProps {
  content: string;
}

function extractText(children: ReactNode): string {
  if (typeof children === 'string') return children;
  if (typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(extractText).join('');
  return '';
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="reyna-prose text-[15px] leading-7 text-slate-200 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children }) => (
            <h1 className="font-display mt-5 mb-2.5 text-2xl font-semibold tracking-tight text-slate-50">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-display mt-5 mb-2 text-xl font-semibold tracking-tight text-slate-50">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="font-display mt-4 mb-2 text-lg font-semibold tracking-tight text-slate-100">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="mb-3 last:mb-0 text-slate-200">{children}</p>,
          ul: ({ children }) => (
            <ul className="mb-3 list-disc space-y-1.5 pl-6 text-slate-200 marker:text-indigo-400">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-3 list-decimal space-y-1.5 pl-6 text-slate-200 marker:text-indigo-300">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="pl-1 leading-7">{children}</li>,
          strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
          em: ({ children }) => <em className="italic text-slate-100">{children}</em>,
          hr: () => <hr className="my-5 border-indigo-300/12" />,
          blockquote: ({ children }) => (
            <blockquote className="my-4 rounded-xl border border-indigo-300/15 bg-[#0b1124]/80 px-4 py-3 text-slate-300">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => {
            const safeHref =
              typeof href === 'string' && /^(https?:|mailto:)/i.test(href) ? href : undefined;
            if (!safeHref) {
              return <span className="text-slate-300">{children}</span>;
            }
            return (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-300 underline decoration-blue-400/40 underline-offset-4 transition-colors hover:text-blue-200 hover:decoration-blue-300"
              >
                {children}
              </a>
            );
          },
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children, ...props }) => {
            const match = /language-([\w-]+)/.exec(className || '');
            const text = extractText(children);
            const isBlock = Boolean(match) || text.includes('\n');
            if (isBlock) {
              return <CodeBlock language={match ? match[1] : ''} code={text.replace(/\n$/, '')} />;
            }
            return (
              <code
                className="rounded-md border border-indigo-300/15 bg-[#0e152c] px-1.5 py-0.5 font-mono text-[13px] text-violet-200"
                {...props}
              >
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-xl border border-indigo-300/12">
              <table className="w-full border-collapse text-left text-sm">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-indigo-300/12 bg-[#0b1124] text-slate-200">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-4 py-2.5 font-semibold text-slate-100 whitespace-nowrap">{children}</th>
          ),
          td: ({ children }) => (
            <td className="border-t border-indigo-300/10 px-4 py-2.5 text-slate-300">{children}</td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

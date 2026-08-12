import { diffWords } from 'diff';

interface ErrataTextDiffProps {
  before: string;
  after: string;
}

/**
 * Renders a word-level diff between two strings, git-diff style: removed
 * words struck through in red, added words highlighted in green, unchanged
 * words left plain.
 */
export function ErrataTextDiff({ before, after }: ErrataTextDiffProps) {
  const parts = diffWords(before, after);

  return (
    <p className="text-sm leading-relaxed">
      {parts.map((part, index) => {
        if (part.added) {
          return (
            <span key={index} className="bg-green-500/20 text-green-400 rounded px-0.5">
              {part.value}
            </span>
          );
        }
        if (part.removed) {
          return (
            <span key={index} className="bg-red-500/20 text-red-400 line-through rounded px-0.5">
              {part.value}
            </span>
          );
        }
        return (
          <span key={index} className="text-gray-300">
            {part.value}
          </span>
        );
      })}
    </p>
  );
}

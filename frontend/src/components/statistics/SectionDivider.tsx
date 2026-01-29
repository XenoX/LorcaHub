interface SectionDividerProps {
  label: string;
}

export function SectionDivider({ label }: SectionDividerProps) {
  return (
    <div className="flex items-center gap-4 my-8">
      <div className="flex-1 h-px bg-gray-700/50" />
      <span className="text-gray-500 text-sm uppercase tracking-wider font-medium">
        {label}
      </span>
      <div className="flex-1 h-px bg-gray-700/50" />
    </div>
  );
}

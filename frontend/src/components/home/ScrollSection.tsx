import { useScrollAnimation } from '../../hooks/useScrollAnimation';

type AnimationType = 'fade-up' | 'fade-left' | 'fade-right' | 'zoom-in';

interface ScrollSectionProps {
  children: React.ReactNode;
  animationType?: AnimationType;
  delay?: number;
  className?: string;
  threshold?: number;
}

const animationClasses: Record<AnimationType, string> = {
  'fade-up': 'animate-scroll-fade-up',
  'fade-left': 'animate-scroll-fade-left',
  'fade-right': 'animate-scroll-fade-right',
  'zoom-in': 'animate-scroll-zoom-in',
};

export function ScrollSection({
  children,
  animationType = 'fade-up',
  delay = 0,
  className = '',
  threshold = 0.2,
}: ScrollSectionProps) {
  const { ref, isVisible } = useScrollAnimation({ threshold });

  return (
    <div
      ref={ref}
      className={`${className} ${isVisible ? animationClasses[animationType] : ''}`}
      style={{
        opacity: isVisible ? undefined : 0,
        animationDelay: delay ? `${delay}ms` : undefined,
      }}
    >
      {children}
    </div>
  );
}

import { useState, useRef } from 'react';
import { useGesture } from '@use-gesture/react';

interface PinchZoomImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}

export function PinchZoomImage({ src, alt, className = '', style = {} }: PinchZoomImageProps) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isZooming, setIsZooming] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastScale = useRef(1);
  const lastPosition = useRef({ x: 0, y: 0 });

  const bind = useGesture(
    {
      onPinch: ({ offset: [s], memo = lastScale.current }) => {
        const newScale = Math.min(Math.max(s, 1), 4);
        setScale(newScale);
        setIsZooming(newScale > 1);

        // Reset position if scale is back to 1
        if (newScale <= 1) {
          setPosition({ x: 0, y: 0 });
          lastPosition.current = { x: 0, y: 0 };
        }

        return memo;
      },
      onPinchEnd: () => {
        lastScale.current = scale;
        if (scale <= 1) {
          setScale(1);
          setPosition({ x: 0, y: 0 });
          lastPosition.current = { x: 0, y: 0 };
          setIsZooming(false);
        }
      },
      onDrag: ({ offset: [x, y], pinching }) => {
        if (pinching || scale <= 1) return;

        // Calculate bounds based on scale
        const bounds = (scale - 1) * 100;
        const newX = Math.min(Math.max(x, -bounds), bounds);
        const newY = Math.min(Math.max(y, -bounds), bounds);

        setPosition({ x: newX, y: newY });
      },
      onDragEnd: () => {
        lastPosition.current = position;
      },
      onDoubleClick: () => {
        if (scale > 1) {
          // Reset zoom
          setScale(1);
          setPosition({ x: 0, y: 0 });
          lastScale.current = 1;
          lastPosition.current = { x: 0, y: 0 };
          setIsZooming(false);
        } else {
          // Zoom in
          setScale(2);
          lastScale.current = 2;
          setIsZooming(true);
        }
      },
    },
    {
      pinch: {
        scaleBounds: { min: 1, max: 4 },
        rubberband: true,
      },
      drag: {
        from: () => [lastPosition.current.x, lastPosition.current.y],
        bounds: () => {
          const bounds = (scale - 1) * 100;
          return { left: -bounds, right: bounds, top: -bounds, bottom: bounds };
        },
        rubberband: true,
        enabled: scale > 1,
      },
    }
  );

  return (
    <div
      ref={containerRef}
      {...bind()}
      className={`overflow-hidden touch-none ${className}`}
      style={{
        ...style,
        cursor: scale > 1 ? 'grab' : 'default',
      }}
    >
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-contain transition-transform duration-100"
        style={{
          transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`,
          transformOrigin: 'center center',
        }}
        draggable={false}
      />
      {/* Zoom indicator */}
      {isZooming && (
        <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
          {Math.round(scale * 100)}%
        </div>
      )}
    </div>
  );
}

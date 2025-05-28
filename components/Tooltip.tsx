
import React from 'react';

interface TooltipProps {
  content: string | null;
  x: number;
  y: number;
}

const Tooltip: React.FC<TooltipProps> = ({ content, x, y }) => {
  if (!content) {
    return null;
  }

  return (
    <div
      className="custom-tooltip"
      style={{
        left: `${x}px`,
        top: `${y}px`,
        opacity: 1, // Initially visible, transition handles fade-in if desired
      }}
    >
      {content}
    </div>
  );
};

export default Tooltip;
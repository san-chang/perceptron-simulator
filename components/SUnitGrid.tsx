
import React from 'react';
import type { SUnitCoord } from '../types';

interface SUnitGridProps {
  sUnits: boolean[][];
  onToggleSUnit: (row: number, col: number) => void;
  highlightedSUnits?: SUnitCoord[];
  interactive?: boolean;
  sUnitGridRows: number;
  sUnitGridCols: number;
}

const SUnitGrid: React.FC<SUnitGridProps> = ({ 
  sUnits, 
  onToggleSUnit, 
  highlightedSUnits, 
  interactive = true, 
  sUnitGridRows, 
  sUnitGridCols 
}) => {
  const isHighlighted = (row: number, col: number): boolean => {
    if (!highlightedSUnits) return false;
    return highlightedSUnits.some(coord => coord.row === row && coord.col === col);
  };

  const gridContainerStyle: React.CSSProperties = {
    gridTemplateColumns: `repeat(${sUnitGridCols}, minmax(0, 1fr))`,
    // gridTemplateRows: `repeat(${sUnitGridRows}, minmax(0, 1fr))`, // Let aspect-square buttons define row height
  };
  // If we want a fixed aspect ratio for the container even for non-square cell counts,
  // this might need more complex logic or Tailwind's aspect ratio classes based on row/col counts.
  // For now, letting button aspect ratio drive cell shape seems fine.

  return (
    <div className="p-4 bg-[var(--bg-panel)] rounded-lg shadow-xl layer s-unit-layer border border-[var(--border-panel)]">
      <h3 className="text-lg font-semibold mb-3 text-center text-[var(--text-accent-sky)]">Sensory Input (S-Units)</h3>
      <div
        className={`grid gap-1`} // Removed aspect-square from container, buttons will be square
        style={gridContainerStyle}
      >
        {sUnits.map((rowArr, rowIndex) =>
          rowArr.map((isActive, colIndex) => {
            const baseBg = isActive
              ? 'bg-[var(--s-unit-active-bg)] hover:bg-[var(--s-unit-active-hover-bg)]'
              : 'bg-[var(--s-unit-inactive-bg)] hover:bg-[var(--s-unit-inactive-hover-bg)]';

            let sUnitOpacityClass = 'opacity-100';
            if (highlightedSUnits) {
              if (isHighlighted(rowIndex, colIndex)) {
                sUnitOpacityClass = `opacity-100 ring-2 ring-offset-2 ring-offset-[var(--highlight-ring-offset-color)] ring-[var(--highlight-ring)]`;
              } else {
                sUnitOpacityClass = `opacity-[var(--s-unit-dimmed-opacity)]`;
              }
            }

            return (
              <button
                key={`${rowIndex}-${colIndex}`}
                onClick={() => interactive && onToggleSUnit(rowIndex, colIndex)}
                className={`w-full aspect-square rounded transition-all duration-150 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] ${baseBg} ${sUnitOpacityClass} ${interactive ? 'cursor-pointer' : 'cursor-default'}`}
                aria-label={`S-Unit ${rowIndex}, ${colIndex} - ${isActive ? 'Active' : 'Inactive'}`}
              />
            );
          })
        )}
      </div>
      <p
        className={`text-xs mt-2 text-center transition-opacity duration-200 ease-in-out
                    ${highlightedSUnits ? 'text-[var(--highlight-ring)] opacity-100' : 'text-[var(--text-secondary)] opacity-100'}`}
        aria-live="polite"
      >
        {highlightedSUnits ? 'Showing connections for selected A-Unit.' : `Click an A-Unit to see connections. Grid: ${sUnitGridRows}x${sUnitGridCols}`}
      </p>
    </div>
  );
};

export default SUnitGrid;

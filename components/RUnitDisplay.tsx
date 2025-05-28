
import React from 'react';
import type { PerceptronState, AppMode } from '../types'; // AppMode imported from types

interface RUnitDisplayProps {
  perceptron: PerceptronState;
  onInspectRUnit: (index: number) => void;
  explorerSelectedRUnitIndex: number | null;
  alphabet: string[]; // Effective alphabet, e.g., ["A", "B",...] or ["Output"]
  appMode: AppMode;
  showTooltip: (content: string, event: React.MouseEvent) => void;
  hideTooltip: () => void;
}

const RUnitDisplay: React.FC<RUnitDisplayProps> = ({
  perceptron,
  onInspectRUnit,
  explorerSelectedRUnitIndex,
  alphabet,
  appMode,
  showTooltip,
  hideTooltip
}) => {
  const { rUnitSums, rUnitOutputs, rUnitThreshold, aUnitOutputs, weightsAR } = perceptron;
  const numRUnitsToDisplay = alphabet.length;

  let gridColsClass = 'grid-cols-5 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-9'; // Default for multi-class
  if ((appMode === 'binaryClassifier' || appMode === 'xorProblem') && numRUnitsToDisplay === 1) {
    gridColsClass = 'grid-cols-1'; // Center single R-Unit
  } else if (numRUnitsToDisplay <= 3) {
    gridColsClass = `grid-cols-${numRUnitsToDisplay}`;
  } else if (numRUnitsToDisplay <= 5) {
    gridColsClass = `grid-cols-3 sm:grid-cols-${numRUnitsToDisplay}`;
  }

  const titleText = appMode === 'multiClass' ?
    `Response Units (A-${alphabet[alphabet.length - 1] || '?'})` :
    appMode === 'xorProblem' ? 'Response Unit (XOR Output)' :
    'Response Unit (Output)';

  const generateRUnitCalculationDetails = (rIndex: number): string => {
    const rUnitLabel = alphabet[rIndex] || `R${rIndex + 1}`;
    const sum = rUnitSums[rIndex];
    const output = rUnitOutputs[rIndex];
    const status = output === 1 ? "Active (1)" : output === 0 ? "Inactive (0)" : "N/A";

    let details = `R-Unit: ${rUnitLabel}\nStatus: ${status}\nThreshold: ${rUnitThreshold.toFixed(3)}\nInput Sum: ${sum?.toFixed(3) ?? 'N/A'}\n\nContributing Active A-Units:\n`;

    let activeContributors = 0;
    aUnitOutputs.forEach((isAActive, aIndex) => {
      if (isAActive && weightsAR[aIndex] && weightsAR[aIndex][rIndex] !== undefined) {
        const weightVal = weightsAR[aIndex][rIndex];
        // Show weight if non-zero or if it's a single R-unit mode (binary/XOR)
        if (Math.abs(weightVal) > 1e-5 || appMode === 'binaryClassifier' || appMode === 'xorProblem') {
          details += `  A${aIndex + 1}: ${weightVal.toFixed(3)}\n`;
          activeContributors++;
        }
      }
    });

    if (activeContributors === 0) {
      details += "  (None with significant weight or no active A-Units)\n";
    }

    return details;
  };

  const singleRUnitCalculationDetails = (appMode === 'binaryClassifier' || appMode === 'xorProblem') && numRUnitsToDisplay === 1
    ? generateRUnitCalculationDetails(0)
    : null;

  return (
    <div className="p-4 bg-[var(--bg-panel)] rounded-lg shadow-xl layer r-unit-layer border border-[var(--border-panel)]">
      <h3 className="text-xl font-semibold mb-4 text-center text-[var(--text-accent-amber)]">{titleText}</h3>
      <div className={`grid ${gridColsClass} gap-2 min-h-[60px] ${(appMode === 'binaryClassifier' || appMode === 'xorProblem') ? 'max-w-xs mx-auto' : ''}`}>
        {alphabet.map((letterOrLabel, index) => {
          if (index >= numRUnitsToDisplay) return null;

          const output = (rUnitOutputs && rUnitOutputs.length > index) ? rUnitOutputs[index] : null;
          const isSelectedForExplorer = explorerSelectedRUnitIndex === index;

          let outputBgClass = output === 1 ? 'bg-[var(--r-unit-active-bg)] text-[var(--r-unit-active-text)]'
            : output === 0 ? 'bg-[var(--r-unit-inactive-bg)] text-[var(--r-unit-inactive-text)]'
              : 'bg-[var(--r-unit-null-bg)] text-[var(--r-unit-null-text)]';

          let ringClass = isSelectedForExplorer
            ? `ring-2 ring-[var(--highlight-ring)] ring-offset-2 ring-offset-[var(--focus-ring-offset-color)]`
            : `hover:ring-2 hover:ring-[var(--highlight-ring)] hover:ring-offset-2 hover:ring-offset-[var(--focus-ring-offset-color)]`;

          const isActive = output === 1;
          const tooltipContent = appMode === 'multiClass' ? generateRUnitCalculationDetails(index) : '';


          return (
            <button
              key={letterOrLabel}
              onClick={() => onInspectRUnit(index)}
              onMouseEnter={(e) => {
                if (appMode === 'multiClass' && tooltipContent) {
                  showTooltip(tooltipContent, e);
                }
              }}
              onMouseLeave={() => {
                if (appMode === 'multiClass') {
                  hideTooltip();
                }
              }}
              className={`p-2 rounded-md shadow-md flex flex-col items-center justify-center aspect-square transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--focus-ring-offset-color)] focus-visible:ring-[var(--focus-ring-color)] ${outputBgClass} ${ringClass} ${(appMode === 'binaryClassifier' || appMode === 'xorProblem') ? 'w-24 h-24 text-lg' : 'text-xl'}`}
              aria-label={`R-Unit ${letterOrLabel}, Output ${output ?? 'Not computed'}. Click to inspect connections. ${appMode === 'multiClass' ? 'Hover for calculation details.' : ''}`}
            >
              <span className={`font-bold ${(appMode === 'binaryClassifier' || appMode === 'xorProblem') ? 'text-2xl' : 'text-xl'}`}>{letterOrLabel}</span>
              <span className={`mt-1 ${isActive ? 'font-semibold' : ''} ${(appMode === 'binaryClassifier' || appMode === 'xorProblem') ? 'text-base' : 'text-xs'}`}>
                {output === null ? '?' : output}
              </span>
            </button>
          );
        })}
      </div>
      {(appMode === 'binaryClassifier' || appMode === 'xorProblem') && singleRUnitCalculationDetails && (
        <div className="mt-4 p-3 bg-[var(--bg-input)] rounded-md shadow text-xs text-[var(--text-secondary)] border border-[var(--border-input)] max-h-48 overflow-y-auto">
          <h4 className="font-semibold text-[var(--text-primary)] mb-1">Calculation Details ({alphabet[0] || 'Output'} Unit):</h4>
          <pre className="whitespace-pre-wrap break-words">{singleRUnitCalculationDetails}</pre>
        </div>
      )}
      <p className="text-xs text-[var(--text-secondary)] mt-3 text-center">
        Shared Threshold for all R-Units: <span className="font-medium text-[var(--text-primary)]">{rUnitThreshold.toFixed(3)}</span>
      </p>
    </div>
  );
};

export default RUnitDisplay;
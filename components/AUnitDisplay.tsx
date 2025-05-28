
import React from 'react';

interface AUnitDisplayProps {
  id: number;
  isActive: boolean;
  activeSInputSum: number;
  onInspect: () => void;
  isSelected: boolean;
  threshold: number;
  maxPossibleSum: number; // This will be connections.length for the specific A-Unit
  showTooltip: (content: string, event: React.MouseEvent) => void;
  hideTooltip: () => void;
}

const AUnitDisplay: React.FC<AUnitDisplayProps> = ({ 
  id, 
  isActive, 
  activeSInputSum,
  onInspect, 
  isSelected,
  threshold,
  maxPossibleSum,
  showTooltip,
  hideTooltip
}) => {

  const tooltipContent = `A-Unit ${id + 1}\nInput: ${activeSInputSum}/${maxPossibleSum}\nThreshold: ${threshold}\nStatus: ${isActive ? 'Active' : 'Inactive'}`;
  const fullAriaLabel = `A-Unit ${id + 1}, Input Sum: ${activeSInputSum}/${maxPossibleSum}, Threshold: ${threshold}, Status: ${isActive ? 'Active' : 'Inactive'}. Click or press Enter/Space to inspect connections.`;

  const minAngle = -135; 
  const maxAngle = 135;
  const angleRange = maxAngle - minAngle;
  
  let pointerRotationAngle = minAngle;
  if (maxPossibleSum > 0) {
    const normalizedSum = Math.min(1, Math.max(0, activeSInputSum / maxPossibleSum));
    pointerRotationAngle = minAngle + normalizedSum * angleRange;
  } else if (activeSInputSum > 0) { 
    pointerRotationAngle = maxAngle;
  }


  let thresholdMarkerAngle = minAngle;
  if (maxPossibleSum > 0 && threshold > 0) { // Ensure threshold is positive for marker calculation
    const normalizedThreshold = Math.min(1, Math.max(0, threshold / maxPossibleSum));
    thresholdMarkerAngle = minAngle + normalizedThreshold * angleRange;
  } else if (threshold <=0 && maxPossibleSum > 0) { // If threshold is 0 or less, marker at minAngle
     thresholdMarkerAngle = minAngle;
  }


  return (
    <div 
      onClick={onInspect}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onInspect(); } }}
      onMouseEnter={(e) => showTooltip(tooltipContent, e)}
      onMouseLeave={hideTooltip}
      role="button"
      tabIndex={0}
      aria-label={fullAriaLabel}
      className={`relative flex flex-col items-center justify-start p-1 rounded-lg shadow-md transition-all duration-150 ease-in-out w-12 h-auto space-y-1 cursor-pointer 
                  ${isSelected ? 'ring-2 ring-[var(--highlight-ring)] bg-[var(--bg-panel)]' : 'bg-[var(--bg-panel)] hover:bg-[var(--bg-input)]'} 
                  focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] outline-none border border-[var(--border-panel)]`}
    >
      {/* Knob Visual Area */}
      <div className="relative w-10 h-10 mt-1">
        {/* Knob Background Circle */}
        <div className={`w-full h-full rounded-full bg-[var(--a-unit-knob-bg)] border-2 
                        ${isActive ? 'border-[var(--a-unit-knob-border-active)] a-unit-active-pulse' : 'border-[var(--a-unit-knob-border-inactive)]'} 
                        flex flex-col items-center justify-center text-center px-0.5`}>
          <span className="text-xxs text-[var(--text-primary)] select-none leading-tight">A{id + 1}</span>
        </div>

        {(maxPossibleSum > 0 && threshold > 0 && threshold <= maxPossibleSum) && ( // Only show marker if threshold is meaningful and within range
            <div 
            className="absolute top-0 left-1/2 w-0.5 h-1.5 bg-[var(--a-unit-threshold-marker-color)] pointer-events-none rounded-sm z-10"
            style={{
                transformOrigin: `calc(50%) ${2.5*4 / 2 * 0.25 * 16 - 1.5*4/2}px`, // Center of the knob radius
                transform: `translateX(-50%) rotate(${thresholdMarkerAngle}deg)`,
                top: '1px', 
            }}
            />
        )}

        {/* Knob Pointer */}
        <div className="absolute top-0 left-1/2 w-1 -translate-x-1/2 
                        bg-[var(--a-unit-pointer-bg)] rounded-b-sm pointer-events-none z-20"
             style={{ 
               transformOrigin: '50% 100%', 
               transform: `rotate(${pointerRotationAngle}deg)`,
               height: 'calc(50% - 3px)', // Adjust height to fit inside knob
               top: '3px', // Position slightly down from top edge
               transition: 'transform 0.3s ease-in-out'
             }}>
        </div>
      </div>
    </div>
  );
};

export default AUnitDisplay;


import React from 'react';
import type { TrainingExample } from '../types';
import { BITMAP_FONT } from '../font';

type AppMode = 'multiClass' | 'binaryClassifier' | 'xorProblem';

interface ControlsProps {
  appMode: AppMode;
  learningRate: number;
  onLearningRateChange: (value: number) => void;
  rUnitThreshold: number; // Added
  onRUnitThresholdChange: (value: number) => void; // Added
  currentTargetIdentifier: string;
  onTargetIdentifierChange: (value: string) => void;
  alphabet: string[]; // Effective alphabet/target options based on mode
  onTrainSingleStep: () => void;
  onTrainEpoch: () => void;
  onResetWeights: () => void;
  onResetGrid: () => void;
  currentPatternName: string;
  onPatternNameChange: (name: string) => void;
  onAddTrainingExample: () => void;
  trainingExamples: TrainingExample[];
  onLoadTrainingExample: (example: TrainingExample) => void;
  onRemoveTrainingExample: (id: string) => void;
  isTrainingStepDisabled: boolean;
  epochCount: number;
  lastError: number | null;
  onLoadBitmapCharacter: (pattern: boolean[][], charName: string) => void;
  oneHotToTargetIdentifier: (oneHot: (0 | 1)[]) => string | null;
  onLoadXORExamples?: () => void; // Optional prop for XOR mode
}


const Controls: React.FC<ControlsProps> = ({
  appMode, learningRate, onLearningRateChange, 
  rUnitThreshold, onRUnitThresholdChange, // Added
  currentTargetIdentifier, onTargetIdentifierChange, alphabet,
  onTrainSingleStep, onTrainEpoch, onResetWeights, onResetGrid,
  currentPatternName, onPatternNameChange, onAddTrainingExample,
  trainingExamples, onLoadTrainingExample, onRemoveTrainingExample,
  isTrainingStepDisabled, epochCount, lastError, onLoadBitmapCharacter,
  oneHotToTargetIdentifier, onLoadXORExamples
}) => {

  const targetOptions = (appMode === 'binaryClassifier' || appMode === 'xorProblem') ? ['0', '1'] : alphabet;
  const targetLabel = (appMode === 'binaryClassifier' || appMode === 'xorProblem') ? 'Target Output' : 'Target Letter';

  return (
    <div className="p-4 bg-[var(--bg-panel)] rounded-lg shadow-xl space-y-6 border border-[var(--border-panel)]">
      <h3 className="text-lg font-semibold text-center text-[var(--text-accent-purple)]">Controls & Training</h3>

      {/* Learning Parameters */}
      <div className="space-y-3">
        <div>
          <label htmlFor="learningRate" className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Learning Rate (η)</label>
          <input
            type="number"
            id="learningRate"
            name="learningRate"
            min="0.001"
            max="1"
            step="0.001"
            value={learningRate}
            onChange={(e) => {
              const value = parseFloat(e.target.value);
              if (!isNaN(value)) {
                onLearningRateChange(value);
              }
            }}
            className="w-full p-2 bg-[var(--bg-input)] border border-[var(--border-input)] rounded-md shadow-sm focus:ring-[var(--focus-ring-color)] focus:border-[var(--focus-ring-color)] text-[var(--text-input)]"
          />
        </div>
        <div>
          <label htmlFor="rUnitThreshold" className="block text-sm font-medium text-[var(--text-secondary)] mb-1">R-Unit Threshold (Bias)</label>
          <input
            type="number"
            id="rUnitThreshold"
            name="rUnitThreshold"
            step="0.01"
            value={rUnitThreshold}
            onChange={(e) => {
              const value = parseFloat(e.target.value);
              if (!isNaN(value)) {
                onRUnitThresholdChange(value);
              }
            }}
            className="w-full p-2 bg-[var(--bg-input)] border border-[var(--border-input)] rounded-md shadow-sm focus:ring-[var(--focus-ring-color)] focus:border-[var(--focus-ring-color)] text-[var(--text-input)]"
          />
        </div>
        <div>
          <label htmlFor="targetIdentifier" className="block text-sm font-medium text-[var(--text-secondary)] mb-1">
            {targetLabel} (for current pattern)
          </label>
          <select
            id="targetIdentifier"
            name="targetIdentifier"
            value={currentTargetIdentifier}
            onChange={(e) => onTargetIdentifierChange(e.target.value)}
            className="w-full p-2 bg-[var(--bg-input)] border border-[var(--border-input)] rounded-md shadow-sm focus:ring-[var(--focus-ring-color)] focus:border-[var(--focus-ring-color)] text-[var(--text-input)]"
          >
            {targetOptions.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={onTrainSingleStep} disabled={isTrainingStepDisabled} className="w-full p-2 bg-[var(--button-primary-bg)] hover:bg-[var(--button-primary-hover-bg)] disabled:bg-[var(--button-primary-disabled-bg)] disabled:text-[var(--button-primary-disabled-text)] text-[var(--text-on-button)] rounded-md shadow transition-colors">Train Single Step</button>
        <button onClick={onTrainEpoch} disabled={trainingExamples.length === 0} className="w-full p-2 bg-[var(--button-primary-bg)] hover:bg-[var(--button-primary-hover-bg)] disabled:bg-[var(--button-primary-disabled-bg)] disabled:text-[var(--button-primary-disabled-text)] text-[var(--text-on-button)] rounded-md shadow transition-colors">Train Full Epoch</button>
        <button onClick={onResetWeights} className="w-full p-2 bg-[var(--button-accent1-bg)] hover:bg-[var(--button-accent1-hover-bg)] text-[var(--text-on-button)] rounded-md shadow transition-colors">Reset Weights & Threshold</button>
        <button onClick={onResetGrid} className="w-full p-2 bg-[var(--button-accent2-bg)] hover:bg-[var(--button-accent2-hover-bg)] text-[var(--text-on-button)] rounded-md shadow transition-colors">Clear Input Grid</button>
      </div>

      <div className="text-center text-sm text-[var(--text-secondary)]">
        Epochs Trained: {epochCount}
        {lastError !== null && <span className="ml-2">Last Epoch Avg Error: {lastError.toFixed(4)}</span>}
      </div>

      {/* Bitmap Character Loader - Only for multiClass mode */}
      {appMode === 'multiClass' && (
        <div className="space-y-3">
          <h4 className="text-md font-semibold text-[var(--text-secondary)]">Load Bitmap Character</h4>
          <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 gap-2">
            {Object.entries(BITMAP_FONT).map(([char, pattern]) => (
              <button
                key={char}
                onClick={() => onLoadBitmapCharacter(pattern, char)}
                className="p-2 bg-[var(--button-accent4-bg)] hover:bg-[var(--button-accent4-hover-bg)] text-[var(--text-on-button)] rounded-md shadow transition-colors aspect-square flex items-center justify-center font-mono text-lg"
                title={`Load character '${char}'`}
                aria-label={`Load character ${char}`}
              >
                {char}
              </button>
            ))}
          </div>
        </div>
      )}
      
      {/* XOR Examples Loader */}
      {appMode === 'xorProblem' && onLoadXORExamples && (
         <div className="space-y-3">
           <h4 className="text-md font-semibold text-[var(--text-secondary)]">XOR Examples</h4>
           <button 
             onClick={onLoadXORExamples} 
             className="w-full p-2 bg-[var(--button-accent4-bg)] hover:bg-[var(--button-accent4-hover-bg)] text-[var(--text-on-button)] rounded-md shadow transition-colors"
           >
             Load XOR Training Examples
           </button>
         </div>
      )}


      {/* Training Data Management */}
      <div className="space-y-3">
        <h4 className="text-md font-semibold text-[var(--text-secondary)]">Training Examples</h4>
        <div>
          <label htmlFor="patternName" className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Pattern Name</label>
          <input
            type="text"
            id="patternName"
            value={currentPatternName}
            onChange={(e) => onPatternNameChange(e.target.value)}
            placeholder="e.g., 'My Pattern 1' or 'Letter T'"
            className="w-full p-2 bg-[var(--bg-input)] border border-[var(--border-input)] rounded-md shadow-sm focus:ring-[var(--focus-ring-color)] focus:border-[var(--focus-ring-color)] text-[var(--text-input)]"
          />
        </div>
        <button onClick={onAddTrainingExample} disabled={!currentPatternName.trim()} className="w-full p-2 bg-[var(--button-accent3-bg)] hover:bg-[var(--button-accent3-hover-bg)] disabled:bg-[var(--button-primary-disabled-bg)] disabled:text-[var(--button-primary-disabled-text)] text-[var(--text-on-button)] rounded-md shadow transition-colors">Add Current Pattern</button>

        {trainingExamples.length > 0 && (
          <div className="mt-3 max-h-48 overflow-y-auto bg-[var(--bg-input)] p-2 rounded-md space-y-2 border border-[var(--border-input)]">
            {trainingExamples.map((ex) => {
              const targetId = oneHotToTargetIdentifier(ex.targetOutputs);
              return (
                <div key={ex.id} className="flex justify-between items-center p-2 bg-[var(--bg-panel)] rounded border border-[var(--border-panel)]">
                  <span className="text-sm text-[var(--text-primary)] truncate pr-2" title={ex.name}>{ex.name} (Target: {targetId ?? 'N/A'})</span>
                  <div className="space-x-1 flex-shrink-0">
                    <button onClick={() => onLoadTrainingExample(ex)} className="text-xs px-2 py-1 bg-[var(--button-accent2-bg)] hover:bg-[var(--button-accent2-hover-bg)] text-[var(--text-on-button)] rounded">Load</button>
                    <button onClick={() => onRemoveTrainingExample(ex.id)} className="text-xs px-2 py-1 bg-[var(--button-accent1-bg)] hover:bg-[var(--button-accent1-hover-bg)] text-[var(--text-on-button)] rounded">Del</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Controls;

import React, { useState, useEffect, useCallback } from 'react';
import type { SUnitCoord, AUnitSConnections, TrainingExample, PerceptronState, ExplorerTarget, AppMode } from './types';
import {
  DEFAULT_S_UNIT_GRID_ROWS, DEFAULT_S_UNIT_GRID_COLS, DEFAULT_NUM_A_UNITS, DEFAULT_CONNECTIONS_PER_A_UNIT,
  DEFAULT_A_UNIT_ACTIVATION_THRESHOLD_PERCENT, R_UNIT_THRESHOLD,
  INITIAL_LEARNING_RATE, MAX_WEIGHT_MAGNITUDE,
  DEFAULT_NUM_R_UNITS, DEFAULT_ALPHABET,
  XOR_S_UNIT_GRID_ROWS, XOR_S_UNIT_GRID_COLS, XOR_NUM_A_UNITS, XOR_CONNECTIONS_PER_A_UNIT,
  XOR_A_UNIT_ACTIVATION_THRESHOLD_PERCENT
} from './constants';

import SUnitGrid from './components/SUnitGrid';
import AUnitDisplay from './components/AUnitDisplay';
import RUnitDisplay from './components/RUnitDisplay';
import Controls from './components/Controls';
import ConnectionExplorer from './components/ConnectionExplorer';
import Tooltip from './components/Tooltip';
import LinearSeparabilityPlot from './components/LinearSeparabilityPlot';
import WeChatQRCode from './components/WeChatQRCode'; // Added import

const generateInitialSUnits = (rows: number, cols: number): boolean[][] =>
  Array(rows).fill(null).map(() => Array(cols).fill(false));

function generateAUnitSConnections(
  numAUnitsToGenerate: number,
  connectionsPerUnit: number,
  gridRows: number,
  gridCols: number,
  isXORMode: boolean = false
): AUnitSConnections[] {
  const connections: AUnitSConnections[] = [];
  if (isXORMode && numAUnitsToGenerate >= XOR_NUM_A_UNITS && connectionsPerUnit === XOR_CONNECTIONS_PER_A_UNIT && gridRows === XOR_S_UNIT_GRID_ROWS && gridCols === XOR_S_UNIT_GRID_COLS) {
    connections.push([{ row: 0, col: 0 }]); // A0 connects to S(0,0)
    connections.push([{ row: 0, col: 1 }]); // A1 connects to S(0,1)
    for (let i = 2; i < numAUnitsToGenerate; i++) {
       connections.push([{row: 0, col: 0}]);
    }
    return connections;
  }

  for (let i = 0; i < numAUnitsToGenerate; i++) {
    const unitConnections: SUnitCoord[] = [];
    const availableCoords: SUnitCoord[] = [];
    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        availableCoords.push({ row: r, col: c });
      }
    }
    const numToConnect = Math.min(connectionsPerUnit, availableCoords.length);

    for (let j = availableCoords.length - 1; j > 0; j--) {
      const k = Math.floor(Math.random() * (j + 1));
      [availableCoords[j], availableCoords[k]] = [availableCoords[k], availableCoords[j]];
    }
    unitConnections.push(...availableCoords.slice(0, numToConnect));
    connections.push(unitConnections);
  }
  return connections;
}

function generateAUnitThresholds(
  connections: AUnitSConnections[],
  activationThresholdPercent: number
): number[] {
  return connections.map(connList => {
    if (connList.length === 0) return 1;
    return Math.ceil(connList.length * activationThresholdPercent);
  });
}

const generateInitialWeightsAR = (numRUnits: number, numAUnitsForWeightGen: number): number[][] =>
  Array(numAUnitsForWeightGen).fill(null).map(() =>
    Array(numRUnits).fill(0).map(() => (Math.random() * 0.2 - 0.1))
  );


const App: React.FC = () => {
  const [appMode, setAppMode] = useState<AppMode>('multiClass');

  const getEffectiveSUnitGridRows = useCallback((mode: AppMode): number => {
    return mode === 'xorProblem' ? XOR_S_UNIT_GRID_ROWS : DEFAULT_S_UNIT_GRID_ROWS;
  }, []);
  const getEffectiveSUnitGridCols = useCallback((mode: AppMode): number => {
    return mode === 'xorProblem' ? XOR_S_UNIT_GRID_COLS : DEFAULT_S_UNIT_GRID_COLS;
  }, []);

  const getEffectiveNumAUnits = useCallback((mode: AppMode): number => {
    return mode === 'xorProblem' ? XOR_NUM_A_UNITS : DEFAULT_NUM_A_UNITS;
  }, []);

  const getEffectiveConnectionsPerAUnit = useCallback((mode: AppMode): number => {
    return mode === 'xorProblem' ? XOR_CONNECTIONS_PER_A_UNIT : DEFAULT_CONNECTIONS_PER_A_UNIT;
  }, []);

  const getEffectiveAUnitActivationThresholdPercent = useCallback((mode: AppMode): number => {
    return mode === 'xorProblem' ? XOR_A_UNIT_ACTIVATION_THRESHOLD_PERCENT : DEFAULT_A_UNIT_ACTIVATION_THRESHOLD_PERCENT;
  }, []);

  const getEffectiveNumRUnits = useCallback((mode: AppMode): number => {
    return (mode === 'binaryClassifier' || mode === 'xorProblem') ? 1 : DEFAULT_NUM_R_UNITS;
  }, []);

  const getEffectiveAlphabet = useCallback((mode: AppMode): string[] => {
    return (mode === 'binaryClassifier' || mode === 'xorProblem') ? ["Output"] : DEFAULT_ALPHABET;
  }, []);

  const initializePerceptronState = useCallback((mode: AppMode): PerceptronState => {
    const sUnitGridRows = getEffectiveSUnitGridRows(mode);
    const sUnitGridCols = getEffectiveSUnitGridCols(mode);
    const numAUnits = getEffectiveNumAUnits(mode);
    const connectionsPerAUnit = getEffectiveConnectionsPerAUnit(mode);
    const activationThresholdPercent = getEffectiveAUnitActivationThresholdPercent(mode);
    const effectiveNumRUnits = getEffectiveNumRUnits(mode);

    const sUnits = generateInitialSUnits(sUnitGridRows, sUnitGridCols);
    const aUnitSConnections = generateAUnitSConnections(numAUnits, connectionsPerAUnit, sUnitGridRows, sUnitGridCols, mode === 'xorProblem');
    const aUnitActivationThresholds = generateAUnitThresholds(aUnitSConnections, activationThresholdPercent);
    const weightsAR = generateInitialWeightsAR(effectiveNumRUnits, numAUnits);

    return {
      sUnits,
      aUnitSConnections,
      aUnitActivationThresholds,
      aUnitOutputs: Array(numAUnits).fill(false),
      weightsAR,
      rUnitThreshold: R_UNIT_THRESHOLD, // Initialize with the constant
      rUnitSums: Array(effectiveNumRUnits).fill(0),
      rUnitOutputs: Array(effectiveNumRUnits).fill(null) as (0 | 1 | null)[],
      predictions: Array(effectiveNumRUnits).fill(null) as (0 | 1 | null)[],
    };
  }, [getEffectiveSUnitGridRows, getEffectiveSUnitGridCols, getEffectiveNumAUnits, getEffectiveConnectionsPerAUnit, getEffectiveAUnitActivationThresholdPercent, getEffectiveNumRUnits]);


  const [perceptron, setPerceptron] = useState<PerceptronState>(() => initializePerceptronState(appMode));
  const [learningRate, setLearningRate] = useState<number>(INITIAL_LEARNING_RATE);
  const [currentTargetIdentifier, setCurrentTargetIdentifier] = useState<string>(() => getEffectiveAlphabet(appMode)[0]);
  const [trainingExamples, setTrainingExamples] = useState<TrainingExample[]>([]);
  const [currentPatternName, setCurrentPatternName] = useState<string>('');
  const [selectedAUnitIndex, setSelectedAUnitIndex] = useState<number | null>(null);
  const [epochCount, setEpochCount] = useState<number>(0);
  const [lastEpochError, setLastEpochError] = useState<number | null>(null);
  const [explorerTarget, setExplorerTarget] = useState<ExplorerTarget | null>(null);
  const [activeSInputSums, setActiveSInputSums] = useState<number[]>(() => Array(getEffectiveNumAUnits(appMode)).fill(0));
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (savedTheme) return savedTheme;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [showAllConnectionsInExplorer, setShowAllConnectionsInExplorer] = useState<boolean>(true);
  const [justUpdatedWeightsAR, setJustUpdatedWeightsAR] = useState<{ aIndex: number, rIndex: number }[] | null>(null);

  const [tooltipContent, setTooltipContent] = useState<string | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState<{ x: number, y: number } | null>(null);

  const targetToHotEncoded = useCallback((targetId: string, mode: AppMode, alphabet: string[]): (0 | 1)[] => {
    const numR = getEffectiveNumRUnits(mode);
    const oneHot = Array(numR).fill(0) as (0 | 1)[];
    if (mode === 'binaryClassifier' || mode === 'xorProblem') {
      if (targetId === '1') oneHot[0] = 1;
      else oneHot[0] = 0;
    } else {
      const index = alphabet.indexOf(targetId.toUpperCase());
      if (index !== -1) {
        oneHot[index] = 1;
      }
    }
    return oneHot;
  }, [getEffectiveNumRUnits]);

  const oneHotToTargetIdentifier = useCallback((oneHot: (0 | 1)[], mode: AppMode, alphabet: string[]): string | null => {
    if (mode === 'binaryClassifier' || mode === 'xorProblem') {
      return oneHot[0] === 1 ? '1' : '0';
    } else {
      const index = oneHot.indexOf(1);
      return index !== -1 && index < alphabet.length ? alphabet[index] : null;
    }
  }, []);

  const showTooltip = (content: string, event: React.MouseEvent) => {
    setTooltipContent(content);
    const offsetX = 15;
    const offsetY = 15;
    let x = event.clientX + offsetX;
    let y = event.clientY + offsetY;
    const tooltipMaxWidth = 250;
    const tooltipApproxHeight = 100;
    if (x + tooltipMaxWidth > window.innerWidth) {
      x = event.clientX - tooltipMaxWidth - offsetX / 2;
    }
    if (y + tooltipApproxHeight > window.innerHeight) {
      y = event.clientY - tooltipApproxHeight - offsetY / 2;
    }
    setTooltipPosition({ x, y });
  };

  const hideTooltip = () => {
    setTooltipContent(null);
    setTooltipPosition(null);
  };

  const handleModeChange = (newMode: AppMode) => {
    setAppMode(newMode);
    const newPerceptronState = initializePerceptronState(newMode);
    setPerceptron(newPerceptronState);
    setActiveSInputSums(Array(newPerceptronState.aUnitOutputs.length).fill(0));
    setCurrentTargetIdentifier(getEffectiveAlphabet(newMode)[0]);
    setTrainingExamples([]);
    setCurrentPatternName('');
    setSelectedAUnitIndex(null);
    setEpochCount(0);
    setLastEpochError(null);
    setExplorerTarget(null);
    setJustUpdatedWeightsAR(null);
    hideTooltip();
  };

  const handleRUnitThresholdChange = (newThreshold: number) => {
    setPerceptron(p => ({ ...p, rUnitThreshold: newThreshold }));
  };

  useEffect(() => {
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };

  const toggleShowAllConnectionsInExplorer = () => {
    setShowAllConnectionsInExplorer(prev => !prev);
  };

  const clearJustUpdatedWeights = useCallback(() => {
    setJustUpdatedWeightsAR(null);
  }, []);

  useEffect(() => {
    const newAUnitOutputs: boolean[] = [];
    const newActiveSInputSums: number[] = Array(perceptron.aUnitSConnections.length).fill(0);
    perceptron.aUnitSConnections.forEach((connections, index) => {
      const activeInputs = connections.reduce((sum, coord) => {
         if (perceptron.sUnits[coord.row] && perceptron.sUnits[coord.row][coord.col] !== undefined) {
            return sum + (perceptron.sUnits[coord.row][coord.col] ? 1 : 0);
         }
         return sum;
        }, 0);
      newActiveSInputSums[index] = activeInputs;
      newAUnitOutputs[index] = activeInputs >= perceptron.aUnitActivationThresholds[index];
    });
    setActiveSInputSums(newActiveSInputSums);
    setPerceptron(p => ({ ...p, aUnitOutputs: newAUnitOutputs }));
  }, [perceptron.sUnits, perceptron.aUnitSConnections, perceptron.aUnitActivationThresholds]);

  useEffect(() => {
    const effectiveNumRUnits = getEffectiveNumRUnits(appMode);
    const numAUnits = perceptron.aUnitOutputs.length;
    const newRSums: number[] = Array(effectiveNumRUnits).fill(0);
    const newROutputs: (0 | 1 | null)[] = Array(effectiveNumRUnits).fill(null) as (0 | 1 | null)[];

    for (let j = 0; j < effectiveNumRUnits; j++) {
      let sum_j = 0;
      for (let i = 0; i < numAUnits; i++) {
        if (perceptron.aUnitOutputs[i]) {
          if (perceptron.weightsAR[i] && perceptron.weightsAR[i][j] !== undefined) {
            sum_j += perceptron.weightsAR[i][j];
          }
        }
      }
      newRSums[j] = sum_j;
      newROutputs[j] = sum_j > perceptron.rUnitThreshold ? 1 : 0;
    }
    setPerceptron(p => ({
      ...p,
      rUnitSums: newRSums,
      rUnitOutputs: newROutputs,
      predictions: newROutputs
    }));
  }, [perceptron.aUnitOutputs, perceptron.weightsAR, perceptron.rUnitThreshold, appMode, getEffectiveNumRUnits]);

  const handleToggleSUnit = (row: number, col: number) => {
    const newSUnits = perceptron.sUnits.map((r, rowIndex) =>
      rowIndex === row ? r.map((c, colIndex) => colIndex === col ? !c : c) : r
    );
    setPerceptron(p => ({ ...p, sUnits: newSUnits }));
  };

  const handleResetWeights = useCallback(() => {
    const numAUnits = perceptron.aUnitOutputs.length;
    setPerceptron(p => ({
        ...p,
        weightsAR: generateInitialWeightsAR(getEffectiveNumRUnits(appMode), numAUnits),
        rUnitThreshold: R_UNIT_THRESHOLD // Reset threshold too
    }));
    setEpochCount(0);
    setLastEpochError(null);
    setJustUpdatedWeightsAR(null);
  }, [appMode, getEffectiveNumRUnits, perceptron.aUnitOutputs.length]);

  const handleResetGrid = () => {
    const sUnitGridRows = getEffectiveSUnitGridRows(appMode);
    const sUnitGridCols = getEffectiveSUnitGridCols(appMode);
    setPerceptron(p => ({ ...p, sUnits: generateInitialSUnits(sUnitGridRows, sUnitGridCols) }));
    setCurrentPatternName('');
    setSelectedAUnitIndex(null);
    setExplorerTarget(null);
    setJustUpdatedWeightsAR(null);
  };

  const trainSingleStep = useCallback((inputPattern: boolean[][], targetOneHot: (0 | 1)[]) => {
    const effectiveNumRUnits = getEffectiveNumRUnits(appMode);
    const numAUnits = perceptron.aUnitSConnections.length;

    const currentAUnitOutputsForTraining: boolean[] = [];
    perceptron.aUnitSConnections.forEach((connections, index) => {
      const activeInputs = connections.reduce((sum, coord) => {
          if (inputPattern[coord.row] && inputPattern[coord.row][coord.col] !== undefined) {
            return sum + (inputPattern[coord.row][coord.col] ? 1 : 0);
          }
          return sum;
        }, 0);
      currentAUnitOutputsForTraining[index] = activeInputs >= perceptron.aUnitActivationThresholds[index];
    });

    const currentRSums: number[] = Array(effectiveNumRUnits).fill(0);
    const currentROutputs: (0 | 1)[] = Array(effectiveNumRUnits).fill(0) as (0 | 1)[];
    for (let j = 0; j < effectiveNumRUnits; j++) {
      for (let i = 0; i < numAUnits; i++) {
        if (currentAUnitOutputsForTraining[i]) {
          if (perceptron.weightsAR[i] && perceptron.weightsAR[i][j] !== undefined) {
            currentRSums[j] += perceptron.weightsAR[i][j];
          }
        }
      }
      currentROutputs[j] = currentRSums[j] > perceptron.rUnitThreshold ? 1 : 0;
    }

    let totalErrorSignal = 0;
    const newWeightsAR = JSON.parse(JSON.stringify(perceptron.weightsAR));
    const updatedWeightIndices: { aIndex: number, rIndex: number }[] = [];

    for (let j = 0; j < effectiveNumRUnits; j++) {
      const error_j = targetOneHot[j] - currentROutputs[j];
      totalErrorSignal += Math.abs(error_j);
      if (error_j !== 0) {
        for (let i = 0; i < numAUnits; i++) {
          if (currentAUnitOutputsForTraining[i]) {
            if (newWeightsAR[i] && newWeightsAR[i][j] !== undefined) {
              const oldWeight = perceptron.weightsAR[i][j];
              let newWeightCalculated = oldWeight + learningRate * error_j;
              newWeightCalculated = Math.max(-MAX_WEIGHT_MAGNITUDE, Math.min(MAX_WEIGHT_MAGNITUDE, newWeightCalculated));

              if (Math.abs(newWeightCalculated - oldWeight) > 1e-5) {
                updatedWeightIndices.push({ aIndex: i, rIndex: j });
              }
              newWeightsAR[i][j] = newWeightCalculated;
            }
          }
        }
      }
    }
    if (updatedWeightIndices.length > 0) {
      setPerceptron(p => ({ ...p, weightsAR: newWeightsAR }));
      setJustUpdatedWeightsAR(updatedWeightIndices);
    } else {
      setJustUpdatedWeightsAR(null);
    }
    return totalErrorSignal;
  }, [perceptron.aUnitSConnections, perceptron.aUnitActivationThresholds, perceptron.weightsAR, perceptron.rUnitThreshold, learningRate, appMode, getEffectiveNumRUnits]);

  const handleTrainSingleStep = () => {
    if (perceptron.predictions.some(p => p === null)) return;
    const targetOneHot = targetToHotEncoded(currentTargetIdentifier, appMode, getEffectiveAlphabet(appMode));
    trainSingleStep(perceptron.sUnits, targetOneHot);
  };

  const handleTrainEpoch = () => {
    if (trainingExamples.length === 0) return;
    let epochTotalError = 0;
    const shuffledExamples = [...trainingExamples].sort(() => Math.random() - 0.5);
    shuffledExamples.forEach(example => {
      const error = trainSingleStep(example.sUnitPattern, example.targetOutputs);
      epochTotalError += error;
    });
    setEpochCount(prev => prev + 1);
    setLastEpochError(epochTotalError / (trainingExamples.length * getEffectiveNumRUnits(appMode)));
  };

  const handleAddTrainingExample = () => {
    if (!currentPatternName.trim()) {
      alert("Please enter a name for the pattern.");
      return;
    }
    const currentAlphabet = getEffectiveAlphabet(appMode);
    if (appMode === 'multiClass' && !currentAlphabet.includes(currentTargetIdentifier.toUpperCase())) {
      alert(`Target letter ${currentTargetIdentifier} is not in the current ALPHABET scope (A-${currentAlphabet[currentAlphabet.length - 1]}). Please select a valid target letter.`);
      return;
    }
    if ((appMode === 'binaryClassifier' || appMode === 'xorProblem') && !['0', '1'].includes(currentTargetIdentifier)) {
      alert(`Target output ${currentTargetIdentifier} must be '0' or '1'.`);
      return;
    }

    const targetOneHot = targetToHotEncoded(currentTargetIdentifier, appMode, currentAlphabet);
    const newExample: TrainingExample = {
      id: Date.now().toString(),
      name: currentPatternName,
      sUnitPattern: JSON.parse(JSON.stringify(perceptron.sUnits)),
      targetOutputs: targetOneHot,
    };
    setTrainingExamples(prev => [...prev, newExample]);
  };

  const handleLoadXORExamples = () => {
    if (appMode !== 'xorProblem') return;
    // S-Unit grid for XOR is 1x2 (XOR_S_UNIT_GRID_ROWS x XOR_S_UNIT_GRID_COLS)
    // S(0,0) = first input, S(0,1) = second input.
    const xorData: { name: string; pattern: boolean[][]; target: '0' | '1' }[] = [
      { name: 'XOR (0,0)', pattern: [[false,false]], target: '0' }, // 1 row, 2 cols
      { name: 'XOR (0,1)', pattern: [[false,true ]], target: '1' },
      { name: 'XOR (1,0)', pattern: [[true, false]], target: '1' }, // "1,0" in problem space maps to S(0,0)=true, S(0,1)=false
      { name: 'XOR (1,1)', pattern: [[true, true ]], target: '0' },
    ];

    const newExamples = xorData.map((item, index) => ({
      id: `xor-${Date.now()}-${index}`,
      name: item.name,
      sUnitPattern: item.pattern,
      targetOutputs: targetToHotEncoded(item.target, 'xorProblem', ['Output']),
    }));
    setTrainingExamples(newExamples);
    if (newExamples.length > 0) {
        handleLoadTrainingExample(newExamples[0]);
    }
  };

  const handleLoadTrainingExample = (example: TrainingExample) => {
    setPerceptron(p => ({ ...p, sUnits: JSON.parse(JSON.stringify(example.sUnitPattern)) }));
    const targetId = oneHotToTargetIdentifier(example.targetOutputs, appMode, getEffectiveAlphabet(appMode));
    if (targetId) {
      setCurrentTargetIdentifier(targetId);
    } else {
      setCurrentTargetIdentifier(getEffectiveAlphabet(appMode)[0]);
    }
    setCurrentPatternName(example.name);
    setSelectedAUnitIndex(null);
    setExplorerTarget(null);
    setJustUpdatedWeightsAR(null);
  };

  const handleRemoveTrainingExample = (id: string) => {
    setTrainingExamples(prev => prev.filter(ex => ex.id !== id));
  };

  const handleInspectAUnit = (index: number) => {
    setSelectedAUnitIndex(prev => (prev === index ? null : index));
    if (selectedAUnitIndex === index) {
      setExplorerTarget(null);
    } else {
      setExplorerTarget({ type: 'A', index });
    }
  };

  const handleInspectRUnit = (index: number) => {
    if (explorerTarget?.type === 'R' && explorerTarget.index === index) {
      setExplorerTarget(null);
    } else {
      setExplorerTarget({ type: 'R', index });
    }
  };

  const handleLoadBitmapCharacter = (originalPattern: boolean[][], charName: string) => {
    if (appMode !== 'multiClass') return;

    const sUnitGridRows = getEffectiveSUnitGridRows(appMode);
    const sUnitGridCols = getEffectiveSUnitGridCols(appMode);
    const originalHeight = originalPattern.length;
    const originalWidth = originalPattern[0]?.length || 0;

    if (originalHeight === 0 || originalWidth === 0) {
      setPerceptron(p => ({ ...p, sUnits: generateInitialSUnits(sUnitGridRows, sUnitGridCols) }));
      return;
    }

    const newSUnits = Array(sUnitGridRows).fill(null).map((_, targetRow) =>
      Array(sUnitGridCols).fill(false).map((__, targetCol) => {
        const sourceRow = Math.floor(targetRow * originalHeight / sUnitGridRows);
        const sourceCol = Math.floor(targetCol * originalWidth / sUnitGridCols);
        const clampedSourceRow = Math.min(sourceRow, originalHeight - 1);
        const clampedSourceCol = Math.min(sourceCol, originalWidth - 1);
        return originalPattern[clampedSourceRow][clampedSourceCol];
      })
    );

    setPerceptron(p => ({ ...p, sUnits: newSUnits }));
    setCurrentPatternName(`Character: ${charName}`);
    const currentAlphabet = getEffectiveAlphabet(appMode);
    if (currentAlphabet.includes(charName.toUpperCase())) {
      setCurrentTargetIdentifier(charName.toUpperCase());
    } else {
      setCurrentTargetIdentifier(currentAlphabet[0]);
    }
    setSelectedAUnitIndex(null);
    setExplorerTarget(null);
    setJustUpdatedWeightsAR(null);
  };

  const isTrainingStepDisabled = perceptron.rUnitOutputs.some(o => o === null);

  const effectiveSUnitGridRows = getEffectiveSUnitGridRows(appMode);
  const effectiveSUnitGridCols = getEffectiveSUnitGridCols(appMode);
  const effectiveAlphabet = getEffectiveAlphabet(appMode);
  const effectiveNumAUnits = perceptron.aUnitOutputs.length;

  let appSubtitle = '';
  if (appMode === 'multiClass') {
    appSubtitle = effectiveAlphabet.length > 0 ?
      `Visualizing a Perceptron for ${effectiveAlphabet.length}-Letter Recognition (A-${effectiveAlphabet[effectiveAlphabet.length - 1]})` :
      `Visualizing a Perceptron (Multi-Class)`;
  } else if (appMode === 'binaryClassifier') {
    appSubtitle = `Visualizing a Perceptron for Binary Classification (Output 0 or 1)`;
  } else if (appMode === 'xorProblem') {
    appSubtitle = `Demonstrating the XOR Problem (${XOR_S_UNIT_GRID_ROWS}x${XOR_S_UNIT_GRID_COLS} Input, 1 Output)`;
  }

  const connectionsPerAUnitForDisplay = (appMode === 'xorProblem')
    ? XOR_CONNECTIONS_PER_A_UNIT
    : perceptron.aUnitSConnections[0]?.length ?? DEFAULT_CONNECTIONS_PER_A_UNIT;

  const howItWorksText = (() => {
    const sUnitsDesc = `Input layer (${effectiveSUnitGridRows}x${effectiveSUnitGridCols} grid). Click to activate/deactivate.`;
    const aUnitsDesc = `Association layer (${effectiveNumAUnits} units). Each A-Unit connects to ~${connectionsPerAUnitForDisplay} S-Units. Activates if input sum >= threshold. Hover for details.`;
    const weightsDesc = `Connections from A-Units to R-Units have trainable weights (shown in 3D explorer, changes highlighted).`;
    const rUnitThresholdDesc = `R-Unit Threshold (Bias): Adjusts the R-Unit's activation point. Can be set in Controls. Affects the decision boundary in the Linear Separability Plot.`;
    const learningRuleDesc = `Learning: new_w = old_w + η * (target - prediction) * a_unit_output. (Threshold is manually set, not learned).`;
    const exploreConnectionsDesc = `Click an A-Unit or R-Unit to explore its connections.`;
    const separabilityPlotDesc = (appMode === 'xorProblem' || (appMode === 'binaryClassifier' && effectiveNumAUnits >= 2)) ?
        `Linear Separability Plot: Visualizes training examples based on input sums to A0 and A1. Shows the R-Unit's linear decision boundary (affected by R-Unit Threshold). Useful for 2D problems.` : '';

    if (appMode === 'multiClass') {
        return (
            <>
                <li><strong>S-Units:</strong> {sUnitsDesc}</li>
                <li><strong>A-Units:</strong> {aUnitsDesc}</li>
                <li><strong>Weights:</strong> {weightsDesc}</li>
                <li><strong>R-Units:</strong> Response layer ({getEffectiveNumRUnits(appMode)} units, A-{effectiveAlphabet.length > 0 ? effectiveAlphabet[effectiveAlphabet.length - 1] : '?'}). Activates based on weighted sum from A-Units and its Threshold. Hover for calculation details.</li>
                <li><strong>{rUnitThresholdDesc}</strong></li>
                <li><strong>{learningRuleDesc}</strong></li>
                <li>{exploreConnectionsDesc}</li>
            </>
        );
    } else if (appMode === 'binaryClassifier') {
        return (
            <>
                <li><strong>Mode:</strong> Custom Binary Classifier.</li>
                <li><strong>S-Units:</strong> Design your input pattern on the {effectiveSUnitGridRows}x{effectiveSUnitGridCols} grid.</li>
                <li><strong>A-Units:</strong> {aUnitsDesc}</li>
                <li><strong>R-Unit:</strong> A single Response Unit. Its goal is to output 0 or 1. Its Threshold can be adjusted. Calculation details shown below.</li>
                <li><strong>{rUnitThresholdDesc}</strong></li>
                <li><strong>Target Output:</strong> Set the target (0 or 1) for your S-Unit pattern in the Controls panel.</li>
                <li><strong>Training:</strong> Add examples and train the Perceptron.</li>
                <li><strong>{learningRuleDesc}</strong></li>
                {separabilityPlotDesc && <li><strong>{separabilityPlotDesc}</strong></li>}
            </>
        );
    } else if (appMode === 'xorProblem') {
        return (
            <>
                <li><strong>Mode:</strong> XOR Problem Demonstration.</li>
                <li><strong>S-Units:</strong> {sUnitsDesc} S(0,0) is XOR input 1, S(0,1) is XOR input 2.</li>
                <li><strong>A-Units:</strong> {effectiveNumAUnits} A-Units. A0 output ≈ S(0,0) input. A1 output ≈ S(0,1) input. (Threshold = {perceptron.aUnitActivationThresholds[0] || 'N/A'})</li>
                <li><strong>R-Unit:</strong> Single output unit trying to learn XOR. Its Threshold can be adjusted.</li>
                <li><strong>{rUnitThresholdDesc}</strong></li>
                <li><strong>{separabilityPlotDesc}</strong> Observe how a line cannot separate the XOR classes, even with an adjustable threshold.</li>
                <li><strong>{learningRuleDesc}</strong></li>
                <li>Use "Load XOR Examples" in Controls.</li>
            </>
        );
    }
    return null;
  })();

  let aUnitGridColsClass = 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7';
  if (effectiveNumAUnits <= 2) {
    aUnitGridColsClass = `grid-cols-${effectiveNumAUnits}`;
  } else if (effectiveNumAUnits <= 7) {
     aUnitGridColsClass = `grid-cols-${Math.min(effectiveNumAUnits, 3)} sm:grid-cols-${Math.min(effectiveNumAUnits, 4)} md:grid-cols-${Math.min(effectiveNumAUnits, 6)} lg:grid-cols-${Math.min(effectiveNumAUnits, 7)}`;
  }

  const showLinearSeparabilityPlot = (appMode === 'xorProblem' || appMode === 'binaryClassifier') &&
                                   perceptron.aUnitSConnections.length >= 2 &&
                                   perceptron.rUnitOutputs.length >= 1;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] p-4 sm:p-6 lg:p-8 perspective-container transition-colors duration-300">
      {tooltipContent && tooltipPosition && (
        <Tooltip content={tooltipContent} x={tooltipPosition.x} y={tooltipPosition.y} />
      )}
      <header className="text-center mb-6">
        <div className="flex justify-between items-center mb-4">
          <div></div> {/* Spacer */}
          <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-purple-400 to-pink-400">
            Perceptron Simulator
          </h1>
          <button onClick={toggleTheme} className="theme-toggle-button" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
            {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
          </button>
        </div>
        <div className="flex flex-wrap justify-center space-x-2 mb-4">
          <button
            onClick={() => handleModeChange('multiClass')}
            className={`mode-toggle-button ${appMode === 'multiClass' ? 'active' : ''}`}
          >
            Multi-Class (A-I)
          </button>
          <button
            onClick={() => handleModeChange('binaryClassifier')}
            className={`mode-toggle-button ${appMode === 'binaryClassifier' ? 'active' : ''}`}
          >
            Binary Classifier
          </button>
          <button
            onClick={() => handleModeChange('xorProblem')}
            className={`mode-toggle-button ${appMode === 'xorProblem' ? 'active' : ''}`}
          >
            XOR Problem (1x2)
          </button>
        </div>
        <p className="text-[var(--text-secondary)] mt-1 text-sm">{appSubtitle}</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-8 gap-6 max-w-screen-2xl mx-auto items-start">
        <div className="lg:col-span-2 space-y-6">
          <SUnitGrid
            sUnits={perceptron.sUnits}
            onToggleSUnit={handleToggleSUnit}
            highlightedSUnits={selectedAUnitIndex !== null && selectedAUnitIndex < perceptron.aUnitSConnections.length ? perceptron.aUnitSConnections[selectedAUnitIndex] : undefined}
            interactive={true}
            sUnitGridRows={effectiveSUnitGridRows}
            sUnitGridCols={effectiveSUnitGridCols}
          />
          <Controls
            appMode={appMode}
            learningRate={learningRate}
            onLearningRateChange={setLearningRate}
            rUnitThreshold={perceptron.rUnitThreshold}
            onRUnitThresholdChange={handleRUnitThresholdChange}
            currentTargetIdentifier={currentTargetIdentifier}
            onTargetIdentifierChange={setCurrentTargetIdentifier}
            alphabet={effectiveAlphabet}
            onTrainSingleStep={handleTrainSingleStep}
            onTrainEpoch={handleTrainEpoch}
            onResetWeights={handleResetWeights}
            onResetGrid={handleResetGrid}
            currentPatternName={currentPatternName}
            onPatternNameChange={setCurrentPatternName}
            onAddTrainingExample={handleAddTrainingExample}
            trainingExamples={trainingExamples}
            onLoadTrainingExample={handleLoadTrainingExample}
            onRemoveTrainingExample={handleRemoveTrainingExample}
            isTrainingStepDisabled={isTrainingStepDisabled}
            epochCount={epochCount}
            lastError={lastEpochError}
            onLoadBitmapCharacter={handleLoadBitmapCharacter}
            oneHotToTargetIdentifier={(oneHot) => oneHotToTargetIdentifier(oneHot, appMode, effectiveAlphabet)}
            onLoadXORExamples={appMode === 'xorProblem' ? handleLoadXORExamples : undefined}
          />
          <div className="p-4 bg-[var(--bg-panel)] rounded-lg shadow-xl text-xs text-[var(--text-secondary)] border border-[var(--border-panel)]">
            <h4 className="font-semibold text-[var(--text-primary)] mb-2">How it works ({appMode === 'multiClass' ? 'Multi-Class' : appMode === 'binaryClassifier' ? 'Binary' : 'XOR'}):</h4>
            <ul className="list-disc list-inside space-y-1">
              {howItWorksText}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="p-4 bg-[var(--bg-panel)] rounded-lg shadow-xl layer a-unit-layer border border-[var(--border-panel)]">
            <h3 className="text-lg font-semibold mb-4 text-center text-[var(--text-accent-emerald)]">Association Units (A-Units)</h3>
            <div className={`grid ${aUnitGridColsClass} gap-3 max-h-[600px] lg:max-h-none overflow-y-auto pr-2 justify-center`}>
              {perceptron.aUnitOutputs.map((isActive, index) => {
                return (
                  <AUnitDisplay
                    key={index}
                    id={index}
                    isActive={isActive}
                    activeSInputSum={activeSInputSums[index] === undefined ? 0 : activeSInputSums[index]}
                    onInspect={() => handleInspectAUnit(index)}
                    isSelected={selectedAUnitIndex === index}
                    threshold={perceptron.aUnitActivationThresholds[index]}
                    maxPossibleSum={perceptron.aUnitSConnections[index]?.length || 0}
                    showTooltip={showTooltip}
                    hideTooltip={hideTooltip}
                  />
                );
              })}
            </div>
          </div>
          <RUnitDisplay
            perceptron={perceptron}
            onInspectRUnit={handleInspectRUnit}
            explorerSelectedRUnitIndex={explorerTarget?.type === 'R' ? explorerTarget.index : null}
            alphabet={effectiveAlphabet}
            appMode={appMode}
            showTooltip={showTooltip}
            hideTooltip={hideTooltip}
          />
          {showLinearSeparabilityPlot && (
            <LinearSeparabilityPlot
                perceptron={perceptron}
                rUnitThreshold={perceptron.rUnitThreshold}
                theme={theme}
                trainingExamples={trainingExamples}
                appMode={appMode}
            />
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          <ConnectionExplorer
            explorerTarget={explorerTarget}
            perceptron={perceptron}
            alphabet={effectiveAlphabet}
            theme={theme}
            showAllConnections={showAllConnectionsInExplorer}
            onToggleShowAllConnections={toggleShowAllConnectionsInExplorer}
            justUpdatedWeightsAR={justUpdatedWeightsAR}
            onClearJustUpdatedWeights={clearJustUpdatedWeights}
            appMode={appMode}
            sUnitGridRows={effectiveSUnitGridRows}
            sUnitGridCols={effectiveSUnitGridCols}
          />
          <WeChatQRCode /> {/* Added WeChatQRCode component */}
        </div>
      </div>

      <footer className="text-center mt-12 py-4 border-t border-[var(--border-input)]">
        <p className="text-sm text-[var(--text-secondary)]">
          Perceptron Simulator - Inspired by Frank Rosenblatt (1958-1959) & Minsky/Papert (1969)
          <br />
          <a href="https://github.com/idears-org/perceptron-simulator" target="_blank" rel="noopener noreferrer">GitHub Repository</a>
        </p>
      </footer>
    </div>
  );
};

export default App;

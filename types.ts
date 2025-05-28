
export interface SUnitCoord {
  row: number;
  col: number;
}

export interface TrainingExample {
  id: string;
  name: string;
  sUnitPattern: boolean[][];
  targetOutputs: (0 | 1)[]; // One-hot encoded target
}

// Represents the fixed connections from S-Units to a single A-Unit
export type AUnitSConnections = SUnitCoord[];

export interface PerceptronState {
  sUnits: boolean[][]; // Sensory unit activations (input grid)
  aUnitSConnections: AUnitSConnections[]; // Fixed connections for each A-Unit
  aUnitActivationThresholds: number[]; // Fixed thresholds for A-Units
  aUnitOutputs: boolean[]; // Activation state of A-Units
  weightsAR: number[][]; // Trainable weights from A-Units to each of the R-Units (A-Units x R-Units)
  rUnitThreshold: number; // Shared threshold for all Response Units
  rUnitSums: number[]; // Sum of weighted inputs to each R-Unit
  rUnitOutputs: (0 | 1 | null)[]; // Output of each R-Unit (0, 1, or null if not computed)
  predictions: (0 | 1 | null)[]; // Current prediction for each R-Unit based on sUnits, can be null
}

export interface ExplorerTarget {
  type: 'A' | 'R';
  index: number;
}

export type AppMode = 'multiClass' | 'binaryClassifier' | 'xorProblem';
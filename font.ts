
// Helper to ensure patterns match grid size.
// These fonts are designed for an 8x8 grid.
const EXPECTED_GRID_SIZE = 8;

const createPattern = (pattern: boolean[][]): boolean[][] => {
  if (pattern.length !== EXPECTED_GRID_SIZE || pattern.some(row => row.length !== EXPECTED_GRID_SIZE)) {
    console.error(`Internal Bitmap character definition error: A pattern is not ${EXPECTED_GRID_SIZE}x${EXPECTED_GRID_SIZE}.`, pattern);
    // Return a default empty 8x8 pattern in case of definition error
    return Array(EXPECTED_GRID_SIZE).fill(null).map(() => Array(EXPECTED_GRID_SIZE).fill(false));
  }
  return pattern;
};

// Grid Creation Helper (for defining patterns)
const _ = false; // For readability in pattern definitions
const X = true;  // For readability in pattern definitions

export const BITMAP_FONT: { [key: string]: boolean[][] } = {
  'A': createPattern([
    [_,X,X,X,X,X,_,_],
    [X,_,_,_,_,_,X,_],
    [X,_,_,_,_,_,X,_],
    [X,X,X,X,X,X,X,_],
    [X,_,_,_,_,_,X,_],
    [X,_,_,_,_,_,X,_],
    [X,_,_,_,_,_,X,_],
    [_,_,_,_,_,_,_,_]
  ]),
  'B': createPattern([
    [X,X,X,X,X,_,_,_],
    [X,_,_,_,_,X,_,_],
    [X,_,_,_,_,X,_,_],
    [X,X,X,X,X,_,_,_],
    [X,_,_,_,_,X,_,_],
    [X,_,_,_,_,X,_,_],
    [X,X,X,X,X,_,_,_],
    [_,_,_,_,_,_,_,_]
  ]),
  'C': createPattern([
    [_,X,X,X,X,X,_,_],
    [X,_,_,_,_,_,_,_],
    [X,_,_,_,_,_,_,_],
    [X,_,_,_,_,_,_,_],
    [X,_,_,_,_,_,_,_],
    [X,_,_,_,_,_,_,_],
    [_,X,X,X,X,X,_,_],
    [_,_,_,_,_,_,_,_]
  ]),
  'D': createPattern([
    [X,X,X,X,X,_,_,_],
    [X,_,_,_,_,X,_,_],
    [X,_,_,_,_,X,_,_],
    [X,_,_,_,_,X,_,_],
    [X,_,_,_,_,X,_,_],
    [X,_,_,_,_,X,_,_],
    [X,X,X,X,X,_,_,_],
    [_,_,_,_,_,_,_,_]
  ]),
  'E': createPattern([
    [X,X,X,X,X,X,X,_],
    [X,_,_,_,_,_,_,_],
    [X,_,_,_,_,_,_,_],
    [X,X,X,X,X,_,_,_],
    [X,_,_,_,_,_,_,_],
    [X,_,_,_,_,_,_,_],
    [X,X,X,X,X,X,X,_],
    [_,_,_,_,_,_,_,_]
  ]),
  'F': createPattern([
    [X,X,X,X,X,X,X,_],
    [X,_,_,_,_,_,_,_],
    [X,_,_,_,_,_,_,_],
    [X,X,X,X,X,_,_,_],
    [X,_,_,_,_,_,_,_],
    [X,_,_,_,_,_,_,_],
    [X,_,_,_,_,_,_,_],
    [_,_,_,_,_,_,_,_]
  ]),
  'G': createPattern([
    [_,X,X,X,X,X,_,_],
    [X,_,_,_,_,_,_,_],
    [X,_,_,_,_,_,_,_],
    [X,_,_,X,X,X,X,_],
    [X,_,_,_,_,_,X,_],
    [X,_,_,_,_,_,X,_],
    [_,X,X,X,X,X,_,_],
    [_,_,_,_,_,_,_,_]
  ]),
  'H': createPattern([
    [X,_,_,_,_,_,X,_],
    [X,_,_,_,_,_,X,_],
    [X,_,_,_,_,_,X,_],
    [X,X,X,X,X,X,X,_],
    [X,_,_,_,_,_,X,_],
    [X,_,_,_,_,_,X,_],
    [X,_,_,_,_,_,X,_],
    [_,_,_,_,_,_,_,_]
  ]),
  'I': createPattern([
    [X,X,X,X,X,X,X,_],
    [_,_,_,X,_,_,_,_],
    [_,_,_,X,_,_,_,_],
    [_,_,_,X,_,_,_,_],
    [_,_,_,X,_,_,_,_],
    [_,_,_,X,_,_,_,_],
    [X,X,X,X,X,X,X,_],
    [_,_,_,_,_,_,_,_]
  ]),
};
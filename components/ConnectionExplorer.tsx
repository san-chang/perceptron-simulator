
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { ExplorerTarget, PerceptronState, AppMode } from '../types';
import { MAX_WEIGHT_MAGNITUDE } from '../constants';

interface ConnectionExplorerProps {
  explorerTarget: ExplorerTarget | null;
  perceptron: PerceptronState;
  alphabet: string[]; 
  theme: 'light' | 'dark';
  showAllConnections: boolean;
  onToggleShowAllConnections: () => void;
  justUpdatedWeightsAR: { aIndex: number, rIndex: number }[] | null;
  onClearJustUpdatedWeights: () => void;
  appMode: AppMode;
  sUnitGridRows: number; 
  sUnitGridCols: number;
}

const LAYER_Z_SPACING = 15;
const S_CELL_VISUAL_SIZE = 0.8;
const A_CELL_VISUAL_SIZE = 0.5;
const R_CELL_VISUAL_SIZE = 0.7;

const FULL_OPACITY_LINES = 0.9;
const ACTIVE_AR_LINE_OPACITY = 0.6;
const INACTIVE_AR_LINE_OPACITY = 0.15;
const DIMMED_AR_LINE_OPACITY = 0.05;
const DIMMED_OPACITY_S_CELLS = 0.3;

const JUST_UPDATED_WEIGHT_HIGHLIGHT_DURATION = 1500; // ms
const HIGHLIGHT_COLOR_WEIGHT_UPDATE = 0xffff00; 

const DEFAULT_SA_LINE_COLOR = 0x9ca3af; 
const DEFAULT_SA_LINE_OPACITY = 0.1;   
const HIGHLIGHTED_SA_LINE_COLOR = 0x6b7280; 

const ConnectionExplorer: React.FC<ConnectionExplorerProps> = ({
  explorerTarget,
  perceptron,
  alphabet,
  theme,
  showAllConnections,
  onToggleShowAllConnections,
  justUpdatedWeightsAR,
  onClearJustUpdatedWeights,
  appMode,
  sUnitGridRows,
  sUnitGridCols,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const labelRendererRef = useRef<CSS2DRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const objectsGroupRef = useRef<THREE.Group>(new THREE.Group());
  const sUnitMeshesRef = useRef<THREE.Mesh[]>([]);
  const aUnitMeshesRef = useRef<THREE.Mesh[]>([]);
  const rUnitMeshesRef = useRef<THREE.Mesh[]>([]);
  const rUnitLabelYOffset = (appMode === 'binaryClassifier' || appMode === 'xorProblem') ? 0.1 : 0.0;

  const highlightTimeoutRef = useRef<number | null>(null);
  const lineHighlightMaterialRef = useRef<THREE.LineBasicMaterial | null>(null);
  const lineRefs = useRef<Map<string, { line: THREE.Line, originalMaterial: THREE.LineBasicMaterial, weightLabel?: CSS2DObject }>>(new Map());

  useEffect(() => {
    if (!mountRef.current) return;
    const currentMount = mountRef.current;

    sceneRef.current = new THREE.Scene();
    sceneRef.current.background = new THREE.Color(theme === 'dark' ? 0x1e293b : 0xe2e8f0);

    cameraRef.current = new THREE.PerspectiveCamera(
      75,
      currentMount.clientWidth / currentMount.clientHeight,
      0.1,
      1000
    );
    // Adjust camera based on grid size
    const largerDim = Math.max(sUnitGridRows, sUnitGridCols);
    const smallerDim = Math.min(sUnitGridRows, sUnitGridCols);
    const baseDistance = (largerDim / 8) * 25 + 5; // Base distance on larger dimension
    const yPos = (sUnitGridRows / 8) * 6 + 2; // Y position more sensitive to rows
    cameraRef.current.position.set(0, yPos , baseDistance);


    rendererRef.current = new THREE.WebGLRenderer({ antialias: true });
    rendererRef.current.setSize(currentMount.clientWidth, currentMount.clientHeight);
    rendererRef.current.setPixelRatio(window.devicePixelRatio);
    currentMount.appendChild(rendererRef.current.domElement);

    labelRendererRef.current = new CSS2DRenderer();
    labelRendererRef.current.setSize(currentMount.clientWidth, currentMount.clientHeight);
    labelRendererRef.current.domElement.style.position = 'absolute';
    labelRendererRef.current.domElement.style.top = '0px';
    labelRendererRef.current.domElement.style.pointerEvents = 'none';
    currentMount.appendChild(labelRendererRef.current.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, theme === 'dark' ? 0.7 : 1.0);
    sceneRef.current.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, theme === 'dark' ? 0.8 : 1.2);
    directionalLight.position.set(5, 10, 7.5);
    sceneRef.current.add(directionalLight);

    controlsRef.current = new OrbitControls(cameraRef.current, rendererRef.current.domElement);
    controlsRef.current.enableDamping = true;
    controlsRef.current.dampingFactor = 0.05;
    controlsRef.current.target.set(0, 0, 0);

    sceneRef.current.add(objectsGroupRef.current);

    lineHighlightMaterialRef.current = new THREE.LineBasicMaterial({
      color: HIGHLIGHT_COLOR_WEIGHT_UPDATE,
      transparent: true,
      opacity: FULL_OPACITY_LINES + 0.1,
      linewidth: 1,
    });

    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controlsRef.current?.update();
      rendererRef.current?.render(sceneRef.current!, cameraRef.current!);
      labelRendererRef.current?.render(sceneRef.current!, cameraRef.current!);
    };
    animate();

    const handleResize = () => {
      if (cameraRef.current && rendererRef.current && labelRendererRef.current && currentMount) {
        const width = currentMount.clientWidth;
        const height = currentMount.clientHeight;
        cameraRef.current.aspect = width / height;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(width, height);
        labelRendererRef.current.setSize(width, height);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
      controlsRef.current?.dispose();

      const clearGroupRecursive = (group: THREE.Group) => {
        while (group.children.length > 0) {
          const object = group.children[0];
          if (object instanceof THREE.Group) clearGroupRecursive(object);
          group.remove(object);
          if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
            object.geometry?.dispose();
            if (Array.isArray(object.material)) {
              object.material.forEach(material => material.dispose());
            } else {
              object.material?.dispose();
            }
          }
          if (object instanceof CSS2DObject) {
            if (object.element.parentNode) {
              object.element.parentNode.removeChild(object.element);
            }
          }
        }
      };
      clearGroupRecursive(objectsGroupRef.current);
      sceneRef.current?.remove(objectsGroupRef.current);
      lineRefs.current.clear();
      sUnitMeshesRef.current = [];
      aUnitMeshesRef.current = [];
      rUnitMeshesRef.current = [];
      rendererRef.current?.dispose();
      lineHighlightMaterialRef.current?.dispose();
      if (labelRendererRef.current?.domElement.parentNode) {
        labelRendererRef.current.domElement.remove();
      }
      if (currentMount && rendererRef.current?.domElement) {
        currentMount.removeChild(rendererRef.current.domElement);
      }
    };
  }, [theme, appMode, sUnitGridRows, sUnitGridCols]); 

  const createUnitLabel = (text: string, position: THREE.Vector3, yOffset: number = 0, customClass?: string): CSS2DObject => {
    const div = document.createElement('div');
    div.className = customClass || 'connection-explorer-label';
    div.textContent = text;
    const label = new CSS2DObject(div);
    label.position.copy(position);
    label.position.y += yOffset;
    return label;
  };

  useEffect(() => {
    if (!sceneRef.current || !perceptron || !lineHighlightMaterialRef.current) {
      return;
    }
    if (sceneRef.current.background) {
      (sceneRef.current.background as THREE.Color).set(theme === 'dark' ? 0x1e293b : 0xe2e8f0);
    }
    const ambientLight = sceneRef.current.children.find(c => c instanceof THREE.AmbientLight) as THREE.AmbientLight | undefined;
    if (ambientLight) ambientLight.intensity = theme === 'dark' ? 0.7 : 1.0;

    const directionalLight = sceneRef.current.children.find(c => c instanceof THREE.DirectionalLight) as THREE.DirectionalLight | undefined;
    if (directionalLight) directionalLight.intensity = theme === 'dark' ? 0.8 : 1.2;

    const clearGroupRecursive = (group: THREE.Group) => {
      group.children.slice().forEach(object => {
        if (object instanceof THREE.Group) clearGroupRecursive(object);
        group.remove(object);
        if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
          object.geometry?.dispose();
          if (Array.isArray(object.material)) {
            object.material.forEach(material => {
              if (material !== lineHighlightMaterialRef.current) material.dispose();
            });
          } else {
            if (object.material !== lineHighlightMaterialRef.current) object.material?.dispose();
          }
        }
        if (object instanceof CSS2DObject) {
          if (object.element.parentNode) {
            object.element.parentNode.removeChild(object.element);
          }
        }
      });
    };
    clearGroupRecursive(objectsGroupRef.current);
    lineRefs.current.clear();

    sUnitMeshesRef.current = [];
    aUnitMeshesRef.current = [];
    rUnitMeshesRef.current = [];
    
    const numAUnits = perceptron.aUnitOutputs.length;

    const sUnitMaterialInactiveColor = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--three-s-inactive').trim().substring(1), 16);
    const aUnitPlaneMaterialInactiveColor = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--three-a-inactive').trim().substring(1), 16);
    const rUnitPlaneMaterialNullColor = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--three-r-null').trim().substring(1), 16);

    const sUnitMaterialActive = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 1.0, side: THREE.DoubleSide });
    const sUnitMaterialInactive = new THREE.MeshStandardMaterial({ color: sUnitMaterialInactiveColor, transparent: true, opacity: 1.0, side: THREE.DoubleSide });
    const sUnitMaterialConnectedHighlight = new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x84cc16, transparent: true, opacity: 1.0, side: THREE.DoubleSide });

    const aUnitPlaneMaterialActive = new THREE.MeshStandardMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true });
    const aUnitPlaneMaterialInactive = new THREE.MeshStandardMaterial({ color: aUnitPlaneMaterialInactiveColor, side: THREE.DoubleSide, transparent: true });
    const aUnitPlaneMaterialSelectedHighlight = new THREE.MeshStandardMaterial({ emissive: 0xfde047, color: 0xfacc15, side: THREE.DoubleSide, transparent: true });

    const rUnitPlaneMaterialActive = new THREE.MeshStandardMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true });
    const rUnitPlaneMaterialInactive = new THREE.MeshStandardMaterial({ color: 0xf97316, side: THREE.DoubleSide, transparent: true });
    const rUnitPlaneMaterialNull = new THREE.MeshStandardMaterial({ color: rUnitPlaneMaterialNullColor, side: THREE.DoubleSide, transparent: true });
    const rUnitPlaneMaterialSelectedHighlight = new THREE.MeshStandardMaterial({ emissive: 0xec4899, color: 0xdb2777, side: THREE.DoubleSide, transparent: true });

    const sCellPlaneGeometry = new THREE.PlaneGeometry(S_CELL_VISUAL_SIZE, S_CELL_VISUAL_SIZE);
    const aCellPlaneGeometry = new THREE.PlaneGeometry(A_CELL_VISUAL_SIZE, A_CELL_VISUAL_SIZE);
    const rCellPlaneGeometry = new THREE.PlaneGeometry(
      (appMode === 'binaryClassifier' || appMode === 'xorProblem') ? R_CELL_VISUAL_SIZE * 1.5 : R_CELL_VISUAL_SIZE,
      (appMode === 'binaryClassifier' || appMode === 'xorProblem') ? R_CELL_VISUAL_SIZE * 1.5 : R_CELL_VISUAL_SIZE
    );

    const layerWidth = Math.max(sUnitGridCols, 2) <= 2 ? 10 : 20; // Smaller layer width for smaller grids
    const layerHeightAUnits = Math.max(sUnitGridRows,2) <= 2 ? 6 : 12;

    const sGridTotalWidth = sUnitGridCols * S_CELL_VISUAL_SIZE;
    const sGridTotalHeight = sUnitGridRows * S_CELL_VISUAL_SIZE;

    let connectedSUnitCoordsForSelectedAUnitSet: Set<string> | null = null;
    if (explorerTarget?.type === 'A' && explorerTarget.index < perceptron.aUnitSConnections.length) {
      connectedSUnitCoordsForSelectedAUnitSet = new Set(
        perceptron.aUnitSConnections[explorerTarget.index].map(sc => `${sc.row},${sc.col}`)
      );
    }

    let sUnitsConnectedToAnyActiveASet: Set<string> | null = null;
    if (explorerTarget === null) {
      sUnitsConnectedToAnyActiveASet = new Set();
      perceptron.aUnitOutputs.forEach((isAActive, aIdx) => {
        if (isAActive && perceptron.aUnitSConnections[aIdx]) {
          perceptron.aUnitSConnections[aIdx].forEach(sCoord => {
            sUnitsConnectedToAnyActiveASet!.add(`${sCoord.row},${sCoord.col}`);
          });
        }
      });
      if (sUnitsConnectedToAnyActiveASet.size === 0) sUnitsConnectedToAnyActiveASet = null;
    }

    for (let r = 0; r < sUnitGridRows; r++) {
      for (let c = 0; c < sUnitGridCols; c++) {
        const isActive = perceptron.sUnits[r]?.[c] ?? false;
        const sCoordKey = `${r},${c}`;
        const isConnectedToSelectedA = connectedSUnitCoordsForSelectedAUnitSet?.has(sCoordKey);
        const isConnectedToAnyActiveA = sUnitsConnectedToAnyActiveASet?.has(sCoordKey);

        let material;
        let currentOpacity = 1.0;

        if (isConnectedToSelectedA) {
          material = sUnitMaterialConnectedHighlight.clone();
        } else if (explorerTarget === null && isConnectedToAnyActiveA && isActive) {
          material = sUnitMaterialConnectedHighlight.clone();
        }
        else {
          material = isActive ? sUnitMaterialActive.clone() : sUnitMaterialInactive.clone();
          if (explorerTarget?.type === 'A' && !isConnectedToSelectedA) {
            currentOpacity = DIMMED_OPACITY_S_CELLS;
          } else if (explorerTarget === null && sUnitsConnectedToAnyActiveASet && !isConnectedToAnyActiveA) {
            currentOpacity = DIMMED_OPACITY_S_CELLS;
          }
        }
        material.opacity = currentOpacity;
        material.side = THREE.DoubleSide;
        const sMesh = new THREE.Mesh(sCellPlaneGeometry, material);
        sMesh.position.set(
          c * S_CELL_VISUAL_SIZE - sGridTotalWidth / 2 + S_CELL_VISUAL_SIZE / 2,
          -(r * S_CELL_VISUAL_SIZE - sGridTotalHeight / 2 + S_CELL_VISUAL_SIZE / 2),
          -LAYER_Z_SPACING
        );
        objectsGroupRef.current.add(sMesh);
        sUnitMeshesRef.current.push(sMesh);
      }
    }
    
    const numACols = Math.min(sUnitGridCols <= 4 ? 4 : 20, Math.ceil(Math.sqrt(numAUnits * (layerWidth / layerHeightAUnits))));
    const numARows = Math.ceil(numAUnits / numACols);
    const aSpacingX = numACols > 1 ? layerWidth / (numACols -1) : numAUnits === 1 ? 0 : A_CELL_VISUAL_SIZE * 1.1;
    const aSpacingY = numARows > 1 ? layerHeightAUnits / (numARows-1) : numAUnits === 1 ? 0 : A_CELL_VISUAL_SIZE * 1.1;

    for (let i = 0; i < numAUnits; i++) {
      let material;
      if (explorerTarget?.type === 'A' && explorerTarget.index === i) {
        material = aUnitPlaneMaterialSelectedHighlight.clone();
      } else {
        material = perceptron.aUnitOutputs[i] ? aUnitPlaneMaterialActive.clone() : aUnitPlaneMaterialInactive.clone();
      }
      material.side = THREE.DoubleSide;
      const aMesh = new THREE.Mesh(aCellPlaneGeometry, material);
      aMesh.position.set(
        (i % numACols) * aSpacingX - (numACols > 1 ? layerWidth / 2 : 0),
        Math.floor(i / numACols) * aSpacingY - (numARows > 1 ? layerHeightAUnits / 2 : 0),
        0
      );
      objectsGroupRef.current.add(aMesh);
      aUnitMeshesRef.current.push(aMesh);
    }

    const numRUnitsEffective = perceptron.rUnitOutputs.length;
    const rGridTotalWidth = numRUnitsEffective * R_CELL_VISUAL_SIZE + (numRUnitsEffective - 1) * (R_CELL_VISUAL_SIZE * 0.1);
    const rCellSpacing = R_CELL_VISUAL_SIZE * 1.1;

    for (let i = 0; i < numRUnitsEffective; i++) {
      let material;
      if (explorerTarget?.type === 'R' && explorerTarget.index === i) {
        material = rUnitPlaneMaterialSelectedHighlight.clone();
      } else {
        const output = perceptron.rUnitOutputs[i];
        if (output === 1) material = rUnitPlaneMaterialActive.clone();
        else if (output === 0) material = rUnitPlaneMaterialInactive.clone();
        else material = rUnitPlaneMaterialNull.clone();
      }
      material.side = THREE.DoubleSide;
      const rMesh = new THREE.Mesh(rCellPlaneGeometry, material);
      const xPos = numRUnitsEffective === 1 ? 0 : i * rCellSpacing - rGridTotalWidth / 2 + R_CELL_VISUAL_SIZE / 2;
      rMesh.position.set(xPos, 0, LAYER_Z_SPACING);
      objectsGroupRef.current.add(rMesh);
      rUnitMeshesRef.current.push(rMesh);
      if (alphabet[i]) {
        const labelY = rMesh.position.y + ((appMode === 'binaryClassifier' || appMode === 'xorProblem') ? R_CELL_VISUAL_SIZE * 0.75 : R_CELL_VISUAL_SIZE * 0.5) + rUnitLabelYOffset;
        const labelPos = new THREE.Vector3(rMesh.position.x, labelY, rMesh.position.z);
        const rLabel = createUnitLabel(alphabet[i], labelPos, 0, `connection-explorer-label ${(appMode === 'binaryClassifier' || appMode === 'xorProblem') ? 'text-base' : ''}`);
        objectsGroupRef.current.add(rLabel);
      }
    }

    for (let aIndex = 0; aIndex < numAUnits; aIndex++) {
      const aUnitObj = aUnitMeshesRef.current[aIndex];
      if (!aUnitObj) continue;

      const isAUnitActive = perceptron.aUnitOutputs[aIndex];
      const isAUnitSelected = explorerTarget?.type === 'A' && explorerTarget.index === aIndex;
      const connectedSUnitDefinitions = perceptron.aUnitSConnections[aIndex];
      if (!connectedSUnitDefinitions) continue;

      if (isAUnitSelected) {
        connectedSUnitDefinitions.forEach(sCoord => {
          const sMeshIndex = sCoord.row * sUnitGridCols + sCoord.col; // Use sUnitGridCols here
          const sMesh = sUnitMeshesRef.current[sMeshIndex];
          if (sMesh) {
            createLine(sMesh.position, aUnitObj.position, `S${sCoord.row},${sCoord.col}-A${aIndex}`, HIGHLIGHTED_SA_LINE_COLOR, FULL_OPACITY_LINES, objectsGroupRef.current);
          }
        });
      } else if (explorerTarget === null || explorerTarget?.type === 'R') {
        if (isAUnitActive && explorerTarget === null) {
          connectedSUnitDefinitions.forEach(sCoord => {
            const sMeshIndex = sCoord.row * sUnitGridCols + sCoord.col; // Use sUnitGridCols here
            const sMesh = sUnitMeshesRef.current[sMeshIndex];
            if (sMesh && perceptron.sUnits[sCoord.row]?.[sCoord.col]) {
              createLine(sMesh.position, aUnitObj.position, `S${sCoord.row},${sCoord.col}-A${aIndex}`, HIGHLIGHTED_SA_LINE_COLOR, ACTIVE_AR_LINE_OPACITY, objectsGroupRef.current);
            } else if (sMesh) {
              createLine(sMesh.position, aUnitObj.position, `S${sCoord.row},${sCoord.col}-A${aIndex}`, DEFAULT_SA_LINE_COLOR, DEFAULT_SA_LINE_OPACITY, objectsGroupRef.current);
            }
          });
        } else {
          connectedSUnitDefinitions.forEach(sCoord => {
            const sMeshIndex = sCoord.row * sUnitGridCols + sCoord.col; // Use sUnitGridCols here
            const sMesh = sUnitMeshesRef.current[sMeshIndex];
            if (sMesh) {
              createLine(sMesh.position, aUnitObj.position, `S${sCoord.row},${sCoord.col}-A${aIndex}`, DEFAULT_SA_LINE_COLOR, DEFAULT_SA_LINE_OPACITY, objectsGroupRef.current);
            }
          });
        }
      }

      rUnitMeshesRef.current.forEach((rUnitObj, rIndex) => {
        const weight = perceptron.weightsAR[aIndex]?.[rIndex];
        if (typeof weight === 'number') {
          let lineOpacity = INACTIVE_AR_LINE_OPACITY;
          let showWeightLabel = false;
          let drawThisARLine = false;

          if (explorerTarget === null) {
             if (showAllConnections || appMode === 'xorProblem' || appMode === 'binaryClassifier') {
              drawThisARLine = true;
              if (isAUnitActive) {
                lineOpacity = ACTIVE_AR_LINE_OPACITY;
                showWeightLabel = true;
              } else {
                lineOpacity = INACTIVE_AR_LINE_OPACITY;
                showWeightLabel = false;
              }
            }
          } else if (explorerTarget.type === 'A') {
            drawThisARLine = true;
            if (isAUnitSelected) {
              lineOpacity = FULL_OPACITY_LINES;
              showWeightLabel = true;
            } else {
              lineOpacity = DIMMED_AR_LINE_OPACITY;
            }
          } else if (explorerTarget.type === 'R') {
            drawThisARLine = true;
            if (explorerTarget.index === rIndex) {
              lineOpacity = FULL_OPACITY_LINES;
              showWeightLabel = true;
            } else {
              lineOpacity = DIMMED_AR_LINE_OPACITY;
            }
          }

          if (drawThisARLine) {
            const lineKey = `A${aIndex}-R${rIndex}`;
            createLine(aUnitObj.position, rUnitObj.position, lineKey, getWeightColor3JS(weight), lineOpacity, objectsGroupRef.current, showWeightLabel ? weight : undefined);
          }
        }
      });
    }

    if (justUpdatedWeightsAR && justUpdatedWeightsAR.length > 0 && lineHighlightMaterialRef.current) {
      justUpdatedWeightsAR.forEach(({ aIndex, rIndex }) => {
        const lineKey = `A${aIndex}-R${rIndex}`;
        const lineData = lineRefs.current.get(lineKey);
        if (lineData) {
          lineData.line.material = lineHighlightMaterialRef.current;
          if (lineData.weightLabel) {
            lineData.weightLabel.element.style.fontWeight = 'bold';
            lineData.weightLabel.element.style.color = '#FFFF00';
            lineData.weightLabel.element.style.fontSize = '12px';
            lineData.weightLabel.element.style.backgroundColor = 'rgba(0,0,0,0.5)';
            lineData.weightLabel.element.style.padding = '1px 3px';
            lineData.weightLabel.element.style.borderRadius = '2px';
          }
        }
      });

      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
      highlightTimeoutRef.current = window.setTimeout(() => {
        justUpdatedWeightsAR.forEach(({ aIndex, rIndex }) => {
          const lineKey = `A${aIndex}-R${rIndex}`;
          const lineData = lineRefs.current.get(lineKey);
          if (lineData) {
            lineData.line.material = lineData.originalMaterial;
            if (lineData.weightLabel) {
              lineData.weightLabel.element.style.fontWeight = '';
              lineData.weightLabel.element.style.color = ''; 
              lineData.weightLabel.element.style.fontSize = '';
              lineData.weightLabel.element.style.backgroundColor = '';
              lineData.weightLabel.element.style.padding = '';
              lineData.weightLabel.element.style.borderRadius = '';
            }
          }
        });
        onClearJustUpdatedWeights();
      }, JUST_UPDATED_WEIGHT_HIGHLIGHT_DURATION);
    }

  }, [explorerTarget, perceptron, alphabet, theme, showAllConnections, justUpdatedWeightsAR, onClearJustUpdatedWeights, appMode, sUnitGridRows, sUnitGridCols]);

  const createLine = (
    start: THREE.Vector3,
    end: THREE.Vector3,
    key: string,
    colorHex: number,
    opacity: number,
    group: THREE.Group,
    weightValue?: number
  ) => {
    const points = [start, end];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: opacity,
    });
    const line = new THREE.Line(geometry, material);
    group.add(line);

    let weightLabel: CSS2DObject | undefined = undefined;
    if (typeof weightValue === 'number') {
      const midPoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
      weightLabel = createUnitLabel(weightValue.toFixed(2), midPoint, 0.1, 'connection-explorer-label text-xxs');
      group.add(weightLabel);
    }
    lineRefs.current.set(key, { line, originalMaterial: material, weightLabel });
  };

  const getWeightColor3JS = (weight: number): number => {
    if (typeof weight !== 'number' || isNaN(weight)) {
      return 0x888888;
    }
    const positiveColor = new THREE.Color(0x22c55e);
    const negativeColor = new THREE.Color(0xef4444);
    const zeroColor = new THREE.Color(theme === 'dark' ? 0x4b5563 : 0x9ca3af);

    const EFFECTIVE_MAX_WEIGHT_FOR_COLOR_SCALING = 0.5;

    let t = Math.abs(weight) / EFFECTIVE_MAX_WEIGHT_FOR_COLOR_SCALING;
    t = Math.min(1, Math.max(0, t));
    t = Math.sqrt(t);

    if (weight > 0.005) {
      return zeroColor.clone().lerp(positiveColor, t).getHex();
    }
    if (weight < -0.005) {
      return zeroColor.clone().lerp(negativeColor, t).getHex();
    }
    return zeroColor.getHex();
  };
  
  const showARWeightToggle = appMode === 'multiClass' && explorerTarget === null;

  return (
    <div className="bg-[var(--bg-explorer)] rounded-lg shadow-xl relative min-h-[500px] h-[70vh] max-h-[800px] w-full p-1 transition-colors duration-300">
      <div ref={mountRef} style={{ width: '100%', height: '100%' }}>
      </div>
      {showARWeightToggle && (
        <button
          onClick={onToggleShowAllConnections}
          className="absolute bottom-2 right-2 p-2 text-xs bg-[var(--button-neutral-bg)] hover:bg-[var(--button-neutral-hover-bg)] text-[var(--text-on-button)] rounded shadow-md z-10"
          style={{ pointerEvents: 'auto' }}
          aria-pressed={showAllConnections}
        >
          {showAllConnections ? 'Hide All A-R Weights' : 'Show All A-R Weights'}
        </button>
      )}
       {((appMode === 'binaryClassifier' || appMode === 'xorProblem') && explorerTarget === null) && (
         <p
            className="absolute bottom-2 right-2 p-2 text-xs bg-[var(--button-neutral-bg)] text-[var(--text-on-button)] rounded shadow-md z-10"
            aria-hidden="true"
        >
           A-Output Weights Visible
         </p>
       )}
    </div>
  );
};

export default ConnectionExplorer;

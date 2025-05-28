
import React, { useEffect, useRef } from 'react';
import type { PerceptronState, TrainingExample, AppMode } from '../types';

interface LinearSeparabilityPlotProps {
  perceptron: PerceptronState;
  rUnitThreshold: number;
  theme: 'light' | 'dark';
  trainingExamples: TrainingExample[];
  appMode: AppMode;
}

const LinearSeparabilityPlot: React.FC<LinearSeparabilityPlotProps> = ({
  perceptron,
  rUnitThreshold,
  theme,
  trainingExamples,
  appMode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Ensure we have at least 2 A-Units and 1 R-Unit for this plot to be meaningful
    if (perceptron.aUnitSConnections.length < 2 || perceptron.rUnitOutputs.length < 1) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = '14px Inter, sans-serif';
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim();
      ctx.textAlign = 'center';
      ctx.fillText('Plot requires at least 2 A-Units and 1 R-Unit.', canvas.width / 2, canvas.height / 2);
      return;
    }

    const { weightsAR, aUnitSConnections } = perceptron;

    const connectionsA0 = aUnitSConnections[0] || [];
    const connectionsA1 = aUnitSConnections[1] || [];
    const maxInputA0 = connectionsA0.length;
    const maxInputA1 = connectionsA1.length;

    // Weights from A0 and A1 to the first R-Unit (R0)
    const w_A0_R0 = weightsAR[0]?.[0] ?? 0;
    const w_A1_R0 = weightsAR[1]?.[0] ?? 0;

    const padding = 45; // Increased padding for potentially larger tick labels
    const plotAreaWidth = canvas.width - 2 * padding;
    const plotAreaHeight = canvas.height - 2 * padding;

    const scaleX = maxInputA0 > 0 ? plotAreaWidth / maxInputA0 : plotAreaWidth;
    const scaleY = maxInputA1 > 0 ? plotAreaHeight / maxInputA1 : plotAreaHeight;

    const originX = padding;
    const originY = canvas.height - padding;

    const textPrimaryColor = getComputedStyle(document.documentElement).getPropertyValue('--text-primary').trim();
    const textSecondaryColor = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim();
    const panelBgColor = getComputedStyle(document.documentElement).getPropertyValue('--bg-panel').trim();
    const accentColorTarget1 = getComputedStyle(document.documentElement).getPropertyValue('--text-accent-sky').trim();
    const accentColorTarget0 = getComputedStyle(document.documentElement).getPropertyValue('--text-accent-amber').trim();
    const decisionLineColor = getComputedStyle(document.documentElement).getPropertyValue('--text-accent-purple').trim();

    // Clear canvas
    ctx.fillStyle = panelBgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw axes
    ctx.strokeStyle = textSecondaryColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(originX + plotAreaWidth + 10, originY); // X-axis
    ctx.moveTo(originX, originY);
    ctx.lineTo(originX, originY - plotAreaHeight - 10); // Y-axis
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = textSecondaryColor;
    ctx.font = '12px Inter, sans-serif';
    ctx.textAlign = 'center';
    const xAxisLabel = `A0 Input Sum (Max: ${maxInputA0})`;
    const yAxisLabel = `A1 Input Sum (Max: ${maxInputA1})`;
    ctx.fillText(xAxisLabel, originX + plotAreaWidth / 2, originY + padding / 1.5 + 5);
    ctx.save();
    ctx.translate(originX - padding / 1.5 -5 , originY - plotAreaHeight / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yAxisLabel, 0, 0);
    ctx.restore();

    // Tick marks
    ctx.font = '10px Inter, sans-serif';
    // X-axis ticks
    for (let i = 0; i <= maxInputA0; i++) {
      const xPos = originX + i * scaleX;
      ctx.fillText(i.toString(), xPos, originY + 15);
      ctx.beginPath();
      ctx.moveTo(xPos, originY - 4);
      ctx.lineTo(xPos, originY + 4);
      ctx.stroke();
    }
    // Y-axis ticks
    for (let i = 0; i <= maxInputA1; i++) {
      const yPos = originY - i * scaleY;
      ctx.textAlign = 'right';
      ctx.fillText(i.toString(), originX - 10, yPos + 3); // Adjust text alignment and position
      ctx.beginPath();
      ctx.moveTo(originX - 4, yPos);
      ctx.lineTo(originX + 4, yPos);
      ctx.stroke();
    }
    ctx.textAlign = 'center'; // Reset

    // Plot training examples
    if (maxInputA0 > 0 || maxInputA1 > 0) { // Only plot if at least one A-Unit is connected
        trainingExamples.forEach(example => {
            const sumS_for_A0 = connectionsA0.reduce((acc, coord) => acc + (example.sUnitPattern[coord.row]?.[coord.col] ? 1 : 0), 0);
            const sumS_for_A1 = connectionsA1.reduce((acc, coord) => acc + (example.sUnitPattern[coord.row]?.[coord.col] ? 1 : 0), 0);
            const target = example.targetOutputs[0]; // Assuming binary target for the first R-Unit

            const plotX = originX + sumS_for_A0 * scaleX;
            const plotY = originY - sumS_for_A1 * scaleY;

            ctx.beginPath();
            ctx.arc(plotX, plotY, 6, 0, 2 * Math.PI);
            ctx.fillStyle = target === 1 ? accentColorTarget1 : accentColorTarget0;
            ctx.fill();
            ctx.strokeStyle = textPrimaryColor;
            ctx.lineWidth = 1;
            ctx.stroke();
        });
    }


    // Draw decision boundary: w_A0_R0 * x + w_A1_R0 * y = rUnitThreshold
    // y = (rUnitThreshold - w_A0_R0 * x) / w_A1_R0
    // x = (rUnitThreshold - w_A1_R0 * y) / w_A0_R0
    ctx.strokeStyle = decisionLineColor;
    ctx.lineWidth = 2;
    ctx.beginPath();

    let p1 = null, p2 = null;

    if (Math.abs(w_A1_R0) > 1e-5) { // If w_A1_R0 is not zero, plot y = f(x)
      // Point 1: x = 0
      let y_at_x0 = (rUnitThreshold - w_A0_R0 * 0) / w_A1_R0;
      // Point 2: x = maxInputA0
      let y_at_x_max = (rUnitThreshold - w_A0_R0 * maxInputA0) / w_A1_R0;
      
      p1 = { x: 0, y: y_at_x0 };
      p2 = { x: maxInputA0, y: y_at_x_max };

    } else if (Math.abs(w_A0_R0) > 1e-5) { // If w_A1_R0 is zero but w_A0_R0 is not, plot x = const (vertical line)
      let x_const = rUnitThreshold / w_A0_R0;
      p1 = { x: x_const, y: 0 };
      p2 = { x: x_const, y: maxInputA1 };
    } else {
      // Both weights are zero or near zero. Boundary is degenerate.
      ctx.textAlign = 'center';
      ctx.fillStyle = decisionLineColor;
      let message = "Decision boundary is degenerate (weights near zero)";
       if (rUnitThreshold > 0 && (w_A0_R0 === 0 && w_A1_R0 === 0) ) message = `Always predicts 0 (Threshold > 0, Weights = 0)`;
       else if (rUnitThreshold <= 0 && (w_A0_R0 === 0 && w_A1_R0 === 0) ) message = `Always predicts 1 (Threshold <= 0, Weights = 0)`;
      ctx.fillText(message, originX + plotAreaWidth / 2, originY - plotAreaHeight - 5);
    }

    if (p1 && p2) {
        // Clip line segment to plot area [0, maxInputA0] x [0, maxInputA1]
        // This is a simplified clipping, assuming line passes through the general area.
        // More robust Cohen-Sutherland or Liang-Barsky could be used if lines often go far out.
        
        const clip = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

        const pointsToDraw = [];
        
        // Intersections with x=0, x=maxInputA0, y=0, y=maxInputA1
        if (Math.abs(w_A1_R0) > 1e-5) { // Not a vertical line
            let y0 = (rUnitThreshold - w_A0_R0 * 0) / w_A1_R0;
            if (y0 >= 0 && y0 <= maxInputA1) pointsToDraw.push({x:0, y:y0});

            let y1 = (rUnitThreshold - w_A0_R0 * maxInputA0) / w_A1_R0;
            if (y1 >= 0 && y1 <= maxInputA1) pointsToDraw.push({x:maxInputA0, y:y1});
        }
        if (Math.abs(w_A0_R0) > 1e-5) { // Not a horizontal line
            let x0 = (rUnitThreshold - w_A1_R0 * 0) / w_A0_R0;
            if (x0 >= 0 && x0 <= maxInputA0) pointsToDraw.push({x:x0, y:0});
            
            let x1 = (rUnitThreshold - w_A1_R0 * maxInputA1) / w_A0_R0;
            if (x1 >= 0 && x1 <= maxInputA0) pointsToDraw.push({x:x1, y:maxInputA1});
        }
        
        // Filter out duplicates and sort by x then y to get two distinct points for the segment
        const uniquePoints = Array.from(new Set(pointsToDraw.map(p => JSON.stringify(p)))).map(s => JSON.parse(s));
        uniquePoints.sort((a,b) => a.x - b.x || a.y - b.y);

        if (uniquePoints.length >= 2) {
            // Take the two "most extreme" valid points. This logic might need refinement for perfect clipping in all cases.
            // For now, we'll use the first two distinct valid points found.
            const P1 = uniquePoints[0];
            const P2 = uniquePoints[uniquePoints.length-1]; // Take the last one for wider span if multiple intersections
             if (P1.x !== P2.x || P1.y !== P2.y) { // Ensure points are distinct
                ctx.moveTo(originX + P1.x * scaleX, originY - P1.y * scaleY);
                ctx.lineTo(originX + P2.x * scaleX, originY - P2.y * scaleY);
             }
        } else if (uniquePoints.length === 1 && (maxInputA0 > 0 || maxInputA1 > 0) ) {
           // Only one intersection point, this means the line touches a corner or edge but doesn't cross the plot area.
           // Or it's a line perfectly aligned with an axis border (e.g. x=0 if maxInputA0 > 0)
           // This case is hard to draw meaningfully as a segment. Could plot the point.
        }
        // If no points found, it means the line is outside the plot range.

        ctx.stroke();
    }


  }, [perceptron, rUnitThreshold, theme, trainingExamples, appMode, canvasRef.current?.width, canvasRef.current?.height]);

  // Resize handling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let animationFrameId: number;

    const setCanvasSize = () => {
        const parent = canvas.parentElement;
        if (parent) {
            canvas.width = parent.clientWidth;
            canvas.height = parent.clientHeight > 0 ? parent.clientHeight : Math.max(300, window.innerHeight * 0.3);
        }
    };
    
    const debouncedSetCanvasSize = () => {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = requestAnimationFrame(setCanvasSize);
    };
    
    // Initial size set
    setCanvasSize(); // Call directly for initial setup

    const resizeObserver = new ResizeObserver(debouncedSetCanvasSize);
    if(canvas.parentElement) resizeObserver.observe(canvas.parentElement);
    
    return () => {
        resizeObserver.disconnect();
        cancelAnimationFrame(animationFrameId);
    };
  }, []);


  return (
    <div className="p-4 bg-[var(--bg-panel)] rounded-lg shadow-xl border border-[var(--border-panel)]">
      <h3 className="text-lg font-semibold mb-3 text-center text-[var(--text-accent-purple)]">
        Linear Separability Plot (A0 vs A1 Inputs)
      </h3>
      <div className="w-full min-h-[300px] aspect-[4/3] sm:aspect-square max-h-[450px] mx-auto relative">
        <canvas ref={canvasRef} className="w-full h-full"></canvas>
      </div>
       <div className="mt-3 text-xs text-center text-[var(--text-secondary)] flex flex-wrap justify-center gap-x-4 gap-y-1">
            <span><span className="inline-block w-2.5 h-2.5 rounded-full mr-1" style={{backgroundColor: 'var(--text-accent-amber)'}}></span> Target 0</span>
            <span><span className="inline-block w-2.5 h-2.5 rounded-full mr-1" style={{backgroundColor: 'var(--text-accent-sky)'}}></span> Target 1</span>
            <span><span className="inline-block w-3 h-0.5 mr-1 align-middle" style={{backgroundColor: 'var(--text-accent-purple)'}}></span> Decision Boundary</span>
        </div>
    </div>
  );
};

export default LinearSeparabilityPlot;


'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { bubbleSort, mergeSort, quickSort, heapSort, radixSort, SortGenerator } from '@/lib/algorithms';
import { audioEngine } from '@/lib/audio';

type AlgorithmType = 'Bubble' | 'Merge' | 'Quick' | 'Heap' | 'Radix';
type VisualMode = 'Bars' | 'Circular';

const ALGORITHMS: Record<AlgorithmType, (arr: number[]) => SortGenerator> = {
  Bubble: bubbleSort,
  Merge: mergeSort,
  Quick: quickSort,
  Heap: heapSort,
  Radix: radixSort,
};

export default function Visualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [array, setArray] = useState<number[]>([]);
  const [size, setSize] = useState(100);
  const [algorithm, setAlgorithm] = useState<AlgorithmType>('Quick');
  const [mode, setMode] = useState<VisualMode>('Bars');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSorted, setIsSorted] = useState(false);
  const [speed, setSpeed] = useState(50); // Delay in ms? Or operations per frame? Let's use loop speed.

  // Refs for animation loop
  const generatorRef = useRef<SortGenerator | null>(null);
  const arrayRef = useRef<number[]>([]);
  const stateRef = useRef<{ comparing: number[]; swapping: number[]; sorted: number[] }>({
    comparing: [],
    swapping: [],
    sorted: [],
  });
  const requestRef = useRef<number>(0);
  const timeoutRef = useRef<NodeJS.Timeout>(null);

  // Initialize array
  const resetArray = useCallback(() => {
    const newArr = Array.from({ length: size }, () => Math.floor(Math.random() * 500) + 10);
    setArray(newArr);
    arrayRef.current = newArr;
    stateRef.current = { comparing: [], swapping: [], sorted: [] };
    setIsSorted(false);
    setIsPlaying(false);
    generatorRef.current = null;
    draw();
  }, [size]);

  useEffect(() => {
    const handleResize = () => {
        if (canvasRef.current) {
            canvasRef.current.width = canvasRef.current.clientWidth;
            canvasRef.current.height = canvasRef.current.clientHeight;
            draw();
        }
    };
    window.addEventListener('resize', handleResize);
    handleResize(); // Initial size

    resetArray();
    return () => {
        window.removeEventListener('resize', handleResize);
        cancelAnimationFrame(requestRef.current);
    }
  }, [resetArray]);

  // Drawing Logic
  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const arr = arrayRef.current;
    const len = arr.length;
    const maxVal = Math.max(...arr, 500);
    
    // Config
    const barWidth = width / len;
    const center = { x: width / 2, y: height / 2 };
    const radius = Math.min(width, height) / 2 - 20;

    arr.forEach((value, i) => {
      // Color
      const hue = (value / maxVal) * 360;
      let fillStyle = `hsl(${hue}, 70%, 50%)`;

      if (stateRef.current.comparing.includes(i)) fillStyle = '#ff0055'; // Pink/Red
      if (stateRef.current.swapping.includes(i)) fillStyle = '#ffffff'; // White
      if (stateRef.current.sorted.includes(i)) fillStyle = `hsl(${hue}, 100%, 60%)`; // Bright

      ctx.fillStyle = fillStyle;

      if (mode === 'Bars') {
        const barHeight = (value / maxVal) * (height - 20);
        const x = i * barWidth;
        const y = height - barHeight;
        ctx.fillRect(x, y, barWidth + 1, barHeight); // +1 to remove gaps
      } else {
        // Circular
        const angle = (i / len) * 2 * Math.PI;
        const barHeight = (value / maxVal) * (radius * 0.8);
        
        ctx.save();
        ctx.translate(center.x, center.y);
        ctx.rotate(angle);
        ctx.fillRect(0, 50, (2 * Math.PI * radius) / len + 1, barHeight); // Start slightly offset from center
        ctx.restore();
      }
    });
  };

  // Animation Step
  const step = () => {
    if (!generatorRef.current) return;

    const { value, done } = generatorRef.current.next();

    if (done) {
      setIsPlaying(false);
      setIsSorted(true);
      stateRef.current.sorted = arrayRef.current.map((_, i) => i);
      draw();
      return;
    }

    if (value) {
      arrayRef.current = value.array;
      stateRef.current = {
        comparing: value.comparing,
        swapping: value.swapping,
        sorted: value.sorted,
      };

      // Audio feedback (play tone for comparing/swapping elements)
      if (value.swapping.length > 0) {
        audioEngine.playTone(value.array[value.swapping[0]], 500);
      } else if (value.comparing.length > 0) {
         // Optionally play for compare too, but might be noisy
         // audioEngine.playTone(value.array[value.comparing[0]], 500);
      }

      draw();
    }
    
    // Speed control: Higher speed = lower timeout. 
    // Speed 100 = 0ms, Speed 1 = 200ms
    const delay = Math.max(0, (100 - speed) * 2);
    
    if (delay === 0) {
        requestRef.current = requestAnimationFrame(step);
    } else {
        timeoutRef.current = setTimeout(() => {
            requestRef.current = requestAnimationFrame(step);
        }, delay);
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      cancelAnimationFrame(requestRef.current);
    } else {
      setIsPlaying(true);
      if (!generatorRef.current || isSorted) {
        if (isSorted) resetArray();
        // Slight delay to allow reset to happen if needed, but actually we need to set generator
        // We need to re-create generator if starting fresh
        if (!generatorRef.current || isSorted) {
             generatorRef.current = ALGORITHMS[algorithm](arrayRef.current);
        }
      }
      audioEngine.resume();
      step();
    }
  };
  
  // Update draw on mode change
  useEffect(() => {
      draw();
  }, [mode]);

  return (
    <div className="flex flex-col h-screen bg-neutral-950 text-white font-mono">
      {/* Header / Controls */}
      <header className="p-4 border-b border-neutral-800 flex flex-wrap gap-4 items-center justify-between z-10 bg-neutral-900/80 backdrop-blur-md">
        <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-600 bg-clip-text text-transparent">
          SortingViz
        </h1>
        
        <div className="flex gap-4 items-center">
          <select 
            value={algorithm} 
            onChange={(e) => {
                setAlgorithm(e.target.value as AlgorithmType);
                resetArray();
            }}
            className="bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            {Object.keys(ALGORITHMS).map(alg => (
              <option key={alg} value={alg}>{alg} Sort</option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-400">Size</span>
            <input 
              type="range" min="10" max="200" value={size} 
              onChange={(e) => setSize(Number(e.target.value))}
              disabled={isPlaying}
              className="w-24 accent-purple-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-400">Speed</span>
            <input 
              type="range" min="1" max="100" value={speed} 
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-24 accent-pink-500"
            />
          </div>
          
           <button 
            onClick={() => setMode(m => m === 'Bars' ? 'Circular' : 'Bars')}
            className="px-3 py-1 text-xs border border-neutral-700 rounded hover:bg-neutral-800 transition"
          >
            {mode}
          </button>
        </div>

        <div className="flex gap-2">
            <button 
                onClick={resetArray}
                className="px-4 py-1.5 text-sm bg-neutral-800 hover:bg-neutral-700 rounded transition"
            >
                Reset
            </button>
            <button 
                onClick={togglePlay}
                className={`px-6 py-1.5 text-sm font-semibold rounded transition ${
                    isPlaying 
                    ? 'bg-red-500/10 text-red-400 border border-red-500/50 hover:bg-red-500/20' 
                    : 'bg-green-500/10 text-green-400 border border-green-500/50 hover:bg-green-500/20'
                }`}
            >
                {isPlaying ? 'Pause' : isSorted ? 'Restart' : 'Start'}
            </button>
        </div>
      </header>

      {/* Visualizer Area */}
      <main className="flex-1 relative flex items-center justify-center overflow-hidden">
        <canvas 
            ref={canvasRef}
            width={1200}
            height={800}
            className="w-full h-full object-contain"
        />
        
        {/* Stats overlay */}
        <div className="absolute top-4 left-4 text-xs text-neutral-500 pointer-events-none">
            <div>Algorithm: <span className="text-white">{algorithm}</span></div>
            <div>Elements: <span className="text-white">{size}</span></div>
            <div>Status: <span className={isSorted ? 'text-green-400' : isPlaying ? 'text-yellow-400' : 'text-neutral-400'}>
                {isSorted ? 'Sorted' : isPlaying ? 'Running' : 'Idle'}
            </span></div>
        </div>
      </main>
    </div>
  );
}

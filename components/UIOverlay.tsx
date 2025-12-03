import React from 'react';
import { ShapeType } from '../types';
import { Maximize, Minimize, Camera, Zap } from 'lucide-react';

interface UIOverlayProps {
  activeShape: ShapeType;
  onShapeChange: (s: ShapeType) => void;
  color: string;
  onColorChange: (c: string) => void;
  isStreaming: boolean;
  onToggleStream: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

const SHAPE_BUTTONS = [
  { id: ShapeType.HEART, label: 'Heart', icon: '❤️' },
  { id: ShapeType.FLOWER, label: 'Flower', icon: '🌸' },
  { id: ShapeType.HUAWEI, label: 'Huawei', icon: '🏵️' },
  { id: ShapeType.THUMBS_UP, label: 'Like', icon: '👍' },
];

export const UIOverlay: React.FC<UIOverlayProps> = ({
  activeShape,
  onShapeChange,
  color,
  onColorChange,
  isStreaming,
  onToggleStream,
  isFullscreen,
  onToggleFullscreen
}) => {
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 md:p-6 z-10">
      
      {/* Header */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div className="bg-black/50 backdrop-blur-md p-4 rounded-2xl border border-white/10">
          <h1 className="text-white font-bold text-xl tracking-tight">Gemini Particles</h1>
          <p className="text-white/60 text-xs mt-1">
            {isStreaming ? 'Detecting gestures...' : 'Camera paused'}
          </p>
        </div>

        <button 
          onClick={onToggleFullscreen}
          className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur transition-all"
        >
          {isFullscreen ? <Minimize size={20}/> : <Maximize size={20}/>}
        </button>
      </div>

      {/* Main Controls */}
      <div className="pointer-events-auto flex flex-col gap-4 items-center w-full max-w-md mx-auto">
        
        {/* Stream Toggle */}
        <button
          onClick={onToggleStream}
          className={`flex items-center gap-2 px-6 py-3 rounded-full font-semibold transition-all shadow-lg ${
            isStreaming 
              ? 'bg-red-500 hover:bg-red-600 text-white' 
              : 'bg-emerald-500 hover:bg-emerald-600 text-white'
          }`}
        >
          {isStreaming ? (
            <>
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"/>
              Stop Camera
            </>
          ) : (
            <>
              <Camera size={18} />
              Start Camera Control
            </>
          )}
        </button>

        {/* Controls Panel */}
        <div className="bg-black/60 backdrop-blur-xl border border-white/10 rounded-3xl p-4 w-full animate-in slide-in-from-bottom-10 fade-in duration-500">
          
          {/* Shape Select */}
          <div className="grid grid-cols-4 gap-2 mb-4">
            {SHAPE_BUTTONS.map((btn) => (
              <button
                key={btn.id}
                onClick={() => onShapeChange(btn.id)}
                className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${
                  activeShape === btn.id 
                    ? 'bg-white text-black shadow-white/20 shadow-lg scale-105' 
                    : 'bg-white/5 text-white/70 hover:bg-white/10'
                }`}
              >
                <span className="text-2xl mb-1">{btn.icon}</span>
                <span className="text-[10px] uppercase font-bold tracking-wider">{btn.label}</span>
              </button>
            ))}
          </div>

          {/* Color Picker */}
          <div className="flex items-center gap-4">
            <span className="text-xs font-mono text-white/50 uppercase">Color</span>
            <input 
              type="color" 
              value={color}
              onChange={(e) => onColorChange(e.target.value)}
              className="w-full h-8 rounded-lg cursor-pointer bg-transparent border-none"
            />
          </div>
        </div>

      </div>
    </div>
  );
};

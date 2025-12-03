import React, { useState, useEffect, useRef } from 'react';
import { ParticleScene } from './components/ParticleScene';
import { UIOverlay } from './components/UIOverlay';
import { GeminiService } from './services/geminiService';
import { ShapeType, InteractionState } from './types';

// Utility to convert blob to base64
const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data url prefix
      resolve(base64String.split(',')[1]); 
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

function App() {
  const [activeShape, setActiveShape] = useState<ShapeType>(ShapeType.HEART);
  const [color, setColor] = useState<string>('#0088ff'); // Tech Blue default
  const [isStreaming, setIsStreaming] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [interaction, setInteraction] = useState<InteractionState>({ scale: 1, dispersion: 0 });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const geminiRef = useRef<GeminiService | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameIntervalRef = useRef<number | null>(null);

  // Initialize Gemini Service
  useEffect(() => {
    if (process.env.API_KEY) {
      geminiRef.current = new GeminiService(process.env.API_KEY, (newState) => {
        setInteraction(prev => ({
            ...prev,
            ...newState
        }));
      });
    }
    
    return () => {
      geminiRef.current?.disconnect();
    };
  }, []);

  const startStream = async () => {
    setErrorMsg(null);
    if (!geminiRef.current) {
        if (!process.env.API_KEY) {
            setErrorMsg("API Key missing. Please check configuration.");
            return;
        }
    }

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API not supported in this browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: { ideal: 640 }, 
          height: { ideal: 480 },
          facingMode: "user" 
        }, 
        audio: false 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        await videoRef.current.play();
      }
      
      // Connect to Gemini Live
      if (geminiRef.current) {
          await geminiRef.current.connect();
      }
      setIsStreaming(true);

      // Start frame loop
      const ctx = canvasRef.current?.getContext('2d');
      // Increased frame rate for better gesture detection speed
      const FRAME_RATE = 5; 
      
      if (ctx && canvasRef.current && videoRef.current) {
          frameIntervalRef.current = window.setInterval(async () => {
            if (!ctx || !videoRef.current || !canvasRef.current) return;
            
            // Check if video is actually ready
            if (videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
                canvasRef.current.width = videoRef.current.videoWidth;
                canvasRef.current.height = videoRef.current.videoHeight;
                ctx.drawImage(videoRef.current, 0, 0);
                
                canvasRef.current.toBlob(async (blob) => {
                  if (blob) {
                    const b64 = await blobToBase64(blob);
                    geminiRef.current?.sendFrame(b64);
                  }
                }, 'image/jpeg', 0.8);
            }
          }, 1000 / FRAME_RATE);
      }

    } catch (err: any) {
      console.error("Error starting stream:", err);
      let msg = "Could not access camera.";
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          msg = "Camera permission denied. Please allow access in your browser settings.";
      } else if (err.name === 'NotFoundError') {
          msg = "No camera found.";
      } else if (err.message) {
          msg = err.message;
      }
      setErrorMsg(msg);
      setIsStreaming(false);
    }
  };

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (frameIntervalRef.current) {
      clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    if (videoRef.current) {
        videoRef.current.srcObject = null;
    }
    geminiRef.current?.disconnect();
    setIsStreaming(false);
    // Reset interaction but keep it alive
    setInteraction(prev => ({ ...prev, dispersion: 0 }));
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(e => console.log(e));
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(e => console.log(e));
      setIsFullscreen(false);
    }
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden font-sans select-none">
      {/* Hidden processing elements */}
      <video ref={videoRef} className="hidden" muted playsInline />
      <canvas ref={canvasRef} className="hidden" />

      {errorMsg && (
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-50 bg-red-500/90 text-white px-6 py-3 rounded-full backdrop-blur shadow-xl animate-bounce">
            {errorMsg}
        </div>
      )}

      <UIOverlay
        activeShape={activeShape}
        onShapeChange={setActiveShape}
        color={color}
        onColorChange={setColor}
        isStreaming={isStreaming}
        onToggleStream={isStreaming ? stopStream : startStream}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
      />

      <div className="w-full h-full z-0">
        <ParticleScene 
          activeShape={activeShape} 
          color={color}
          interaction={interaction}
        />
      </div>
    </div>
  );
}

export default App;

"use client"

import React, { useRef, useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Camera, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export function GestureOverlay() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showWebcam, setShowWebcam] = useState(true);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);

  useEffect(() => {
    const getCameraPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        setHasCameraPermission(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
      }
    };

    getCameraPermission();

    return () => {
      // Clean up stream on unmount
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <Card className="relative w-full h-48 bg-black/40 border-white/5 overflow-hidden group">
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        muted 
        className={`w-full h-full object-cover transition-opacity ${showWebcam ? 'opacity-50 grayscale' : 'opacity-0'}`}
      />
      
      {hasCameraPermission === false && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-6 z-30">
          <Alert variant="destructive" className="border-destructive/30 bg-destructive/10 backdrop-blur-md">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="text-[10px] font-bold uppercase tracking-widest">Camera Access Denied</AlertTitle>
            <AlertDescription className="text-[10px]">
              Please enable camera permissions in your browser settings to support AI grading and session recording.
            </AlertDescription>
          </Alert>
        </div>
      )}
      
      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-6 w-6 bg-black/50 hover:bg-black/80"
          onClick={() => setShowWebcam(!showWebcam)}
        >
          {showWebcam ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
        </Button>
      </div>
      
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="border border-accent/20 w-3/4 h-3/4 rounded-lg flex items-center justify-center">
          <span className="text-[8px] text-accent/40 font-mono">VISION LOGGING ACTIVE</span>
        </div>
      </div>
      
      <div className="absolute bottom-2 left-2 flex items-center gap-2 z-10 bg-black/40 px-2 py-1 rounded backdrop-blur-sm">
        <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
        <span className="text-[10px] font-mono text-destructive tracking-tighter uppercase font-bold">REC</span>
      </div>
    </Card>
  );
}


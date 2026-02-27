
"use client"

import React, { useCallback, useState, useMemo, useRef, useEffect } from 'react';
import { VirtualContainer, LabItem, ExperimentResult, Subject, ContainerType, Connection } from '@/lib/lab-types';
import { processInteraction, blendColors } from '@/lib/lab-logic';
import { Undo, Redo, RotateCcw, Volume2, FlaskConical, Zap, Atom, Microscope, Activity, LayoutGrid, RotateCw, Construction, Pipette, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';

interface VirtualSandboxProps {
  subject: Subject;
  containers: VirtualContainer[];
  connections: Connection[];
  selectedChemical: LabItem | null;
  selectedApparatusType: ContainerType | null;
  activeSourceId: string | null;
  onSetActiveSource: (id: string | null) => void;
  onUpdateLog: (entry: string) => void;
  onInteractionResult: (result: ExperimentResult) => void;
  onUpdateContainers: (containers: VirtualContainer[]) => void;
  onUpdateConnections: (connections: Connection[]) => void;
  onActionAttempt?: (itemName: string, containerId: string) => boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onReset?: () => void;
  onSpeakAgain?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

export function VirtualSandbox({ 
  subject,
  containers, 
  connections,
  selectedChemical,
  selectedApparatusType,
  activeSourceId,
  onSetActiveSource,
  onUpdateLog,
  onInteractionResult,
  onUpdateContainers,
  onUpdateConnections,
  onActionAttempt,
  onUndo,
  onRedo,
  onReset,
  onSpeakAgain,
  canUndo,
  canRedo
}: VirtualSandboxProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [rotatingId, setRotatingId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const getMousePos = (e: React.MouseEvent | MouseEvent) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const loc = pt.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
    return { x: loc.x, y: loc.y };
  };

  const handleSandboxClick = (e: React.MouseEvent) => {
    if (selectedApparatusType) {
      const pos = getMousePos(e);
      const typeCount = containers.filter(c => c.type === selectedApparatusType).length;
      const newId = `${selectedApparatusType}-0${typeCount + 1}`;
      const newContainer: VirtualContainer = {
        id: newId,
        type: selectedApparatusType,
        content: [],
        x: pos.x,
        y: pos.y,
        rotation: 0,
        color: '#FFFFFF',
        label: newId
      };
      onUpdateContainers([...containers, newContainer]);
      onUpdateLog(`Deployed apparatus: ${newId}`);
    }
  };

  const handleContainerClick = (containerId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedChemical) {
      if (onActionAttempt && !onActionAttempt(selectedChemical.name, containerId)) return;
      const updated = containers.map(c => {
        if (c.id === containerId) {
          const newContent = [...c.content, selectedChemical.name];
          const result = processInteraction(newContent);
          onUpdateLog(`Added ${selectedChemical.name} to ${c.id}`);
          return { ...c, content: newContent, activeStatus: result.status, color: result.color || blendColors([...newContent.map(() => '#FFFFFF'), selectedChemical.color]) };
        }
        return c;
      });
      onUpdateContainers(updated);
      return;
    }

    if (subject === 'electronics') {
      if (activeSourceId && activeSourceId !== containerId) {
        onUpdateConnections([...connections, { fromId: activeSourceId, toId: containerId, color: '#3DB2FF' }]);
        onUpdateLog(`Connected ${activeSourceId} to ${containerId}`);
        onSetActiveSource(null);
      } else {
        onSetActiveSource(containerId === activeSourceId ? null : containerId);
      }
    } else {
      onSetActiveSource(containerId === activeSourceId ? null : containerId);
    }
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (draggingId) {
      const pos = getMousePos(e);
      onUpdateContainers(containers.map(c => c.id === draggingId ? { ...c, x: pos.x, y: pos.y } : c));
    } else if (rotatingId) {
      const pos = getMousePos(e);
      const container = containers.find(c => c.id === rotatingId);
      if (container) {
        const angle = Math.atan2(pos.y - container.y, pos.x - container.x) * (180 / Math.PI) + 90;
        onUpdateContainers(containers.map(c => c.id === rotatingId ? { ...c, rotation: angle } : c));
      }
    }
  };

  const handleMouseUp = () => {
    setDraggingId(null);
    setRotatingId(null);
  };

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  });

  const renderApparatus = (container: VirtualContainer, isHovered: boolean, isActive: boolean) => {
    // Brighter colors for better visibility
    const stroke = isHovered ? "hsl(var(--primary))" : isActive ? "hsl(var(--accent))" : "rgba(255,255,255,0.6)";
    const fill = isHovered ? "rgba(61,178,255,0.2)" : "rgba(255,255,255,0.1)";

    return (
      <g transform={`rotate(${container.rotation})`}>
        {container.type === 'beaker' && (
          <g transform="translate(-25,-40)">
            <path d="M0 0 L0 70 Q0 80 10 80 L40 80 Q50 80 50 70 L50 0" fill={fill} stroke={stroke} strokeWidth="2.5" />
            <path d="M0 0 L50 0" fill="none" stroke={stroke} strokeWidth="1" strokeDasharray="2,2" />
            {container.content.length > 0 && <path d="M3 30 L3 70 Q3 77 10 77 L40 77 Q47 77 47 70 L47 30 Z" fill={container.color} opacity="0.75" />}
          </g>
        )}
        {container.type === 'test-tube' && (
          <g transform="translate(-10,-40)">
            <path d="M0 0 L0 70 Q0 80 10 80 Q20 80 20 70 L20 0" fill={fill} stroke={stroke} strokeWidth="2.5" />
            {container.content.length > 0 && <path d="M2.5 30 L2.5 70 Q2.5 77.5 10 77.5 Q17.5 77.5 17.5 70 L17.5 30 Z" fill={container.color} opacity="0.75" />}
          </g>
        )}
        {container.type === 'flask' && (
          <g transform="translate(-30,-40)">
            <path d="M20 0 L20 20 L0 80 L60 80 L40 20 L40 0 Z" fill={fill} stroke={stroke} strokeWidth="2.5" />
            {container.content.length > 0 && <path d="M14 50 L3 77 L57 77 L46 50 Z" fill={container.color} opacity="0.75" />}
          </g>
        )}
        {container.type === 'prism-mount' && (
          <g transform="translate(-30,-30)">
            <path d="M0 60 L30 0 L60 60 Z" fill="rgba(255,255,255,0.15)" stroke={stroke} strokeWidth="2.5" />
            {container.activeStatus === 'refraction' && (
              <g>
                <line x1="-150" y1="40" x2="15" y2="35" stroke="white" strokeWidth="2" strokeDasharray="5,2" className="animate-pulse" />
                <path d="M45 35 L220 10 L220 60 Z" fill="url(#rainbow-grad)" opacity="0.6" />
              </g>
            )}
          </g>
        )}
        {container.type === 'magnet-bench' && (
          <g transform="translate(-50,-25)">
            <rect width="100" height="50" rx="6" fill={fill} stroke={stroke} strokeWidth="2.5" />
            {container.content.includes('Magnet') && (
              <g transform="translate(20,15)">
                <rect width="30" height="20" fill="#f87171" stroke="white" strokeWidth="1" />
                <rect x="30" width="30" height="20" fill="#60a5fa" stroke="white" strokeWidth="1" />
                <text x="7" y="14" fill="white" fontSize="9" className="font-bold pointer-events-none">N</text>
                <text x="47" y="14" fill="white" fontSize="9" className="font-bold pointer-events-none">S</text>
              </g>
            )}
            {container.activeStatus === 'magnetism' && (
              <g opacity="0.5">
                <ellipse cx="50" cy="25" rx="80" ry="40" fill="none" stroke="hsl(var(--primary))" strokeDasharray="4,2" className="animate-pulse" />
                <ellipse cx="50" cy="25" rx="60" ry="30" fill="none" stroke="hsl(var(--accent))" strokeDasharray="3,3" />
              </g>
            )}
          </g>
        )}
        {container.type === 'breadboard' && (
          <g transform="translate(-60,-40)">
            <rect width="120" height="80" rx="4" fill="#171923" stroke={stroke} strokeWidth="2.5" />
            <g opacity="0.4">
              {Array.from({length: 10}).map((_, i) => 
                Array.from({length: 6}).map((_, j) => 
                  <circle key={`${i}-${j}`} cx={10 + i*11} cy={10 + j*12} r="1.5" fill="white" />
                )
              )}
            </g>
            {container.activeStatus === 'powered' && (
              <circle cx="100" cy="40" r="10" fill="#ff0000" className="animate-pulse shadow-glow">
                <animate attributeName="r" values="8;12;8" dur="1s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.6;1;0.6" dur="1s" repeatCount="indefinite" />
              </circle>
            )}
          </g>
        )}
        {container.type === 'ramp' && (
          <g transform="translate(-50,-10)">
            <path d="M0 40 L100 40 L0 0 Z" fill={fill} stroke={stroke} strokeWidth="2.5" />
            <circle cx="20" cy="8" r="8" fill="rgba(255,255,255,0.4)" stroke={stroke} strokeWidth="1.5" />
          </g>
        )}
        {container.type === 'pendulum-mount' && (
          <g transform="translate(-10,-50)">
            <rect x="0" y="0" width="4" height="100" fill={fill} stroke={stroke} strokeWidth="2" />
            <rect x="-20" y="96" width="44" height="5" rx="2" fill={fill} stroke={stroke} />
            <line x1="2" y1="10" x2="2" y2="60" stroke="white" strokeWidth="1.5" />
            <circle cx="2" cy="65" r="9" fill="rgba(255,255,255,0.3)" stroke={stroke} strokeWidth="2" />
          </g>
        )}
        
        {isHovered && (
          <g 
            transform="translate(0, -75)" 
            className="cursor-pointer"
            onMouseDown={(e) => { e.stopPropagation(); setRotatingId(container.id); }}
          >
            <circle r="16" fill="hsl(var(--primary))" className="shadow-lg" />
            <RotateCw className="w-4 h-4 text-white -translate-x-2 -translate-y-2" />
          </g>
        )}
      </g>
    );
  };

  return (
    <div className="relative w-full h-[550px] rounded-2xl border border-white/10 overflow-hidden bg-[#050505] shadow-2xl">
      <div className="absolute top-6 left-6 z-10 pointer-events-none space-y-2">
        <div className="text-[10px] font-mono text-primary/80 uppercase tracking-widest bg-black/80 px-4 py-2 rounded-full border border-white/10 backdrop-blur-xl flex items-center gap-2.5 shadow-xl">
          {subject === 'chemistry' && <FlaskConical className="w-4 h-4 text-primary" />}
          {subject === 'physics' && <Atom className="w-4 h-4 text-accent" />}
          {subject === 'electronics' && <Zap className="w-4 h-4 text-yellow-400" />}
          VisionLab Engine - {subject.toUpperCase()}
        </div>
        {selectedApparatusType && (
          <div className="text-[10px] font-mono text-accent bg-accent/10 px-4 py-2 rounded-full border border-accent/30 flex items-center gap-2.5 animate-pulse shadow-glow-sm">
            <PlusCircle className="w-4 h-4" /> PLACEMENT READY: {selectedApparatusType.toUpperCase()}
          </div>
        )}
      </div>

      <div className="absolute top-6 right-6 flex items-center gap-3 z-20 bg-black/60 p-2.5 rounded-full border border-white/10 backdrop-blur-xl shadow-2xl">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" className="h-10 w-10 rounded-full hover:bg-white/10" onClick={onUndo} disabled={!canUndo}><Undo className="w-4.5 h-4.5" /></Button>
            </TooltipTrigger>
            <TooltipContent>Undo Action</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" className="h-10 w-10 rounded-full hover:bg-white/10" onClick={onRedo} disabled={!canRedo}><Redo className="w-4.5 h-4.5" /></Button>
            </TooltipTrigger>
            <TooltipContent>Redo Action</TooltipContent>
          </Tooltip>
          <div className="w-px h-6 bg-white/10 mx-1" />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" className="h-10 w-10 rounded-full text-accent hover:bg-accent/10" onClick={onSpeakAgain}><Volume2 className="w-4.5 h-4.5" /></Button>
            </TooltipTrigger>
            <TooltipContent>Repeat Instruction</TooltipContent>
          </Tooltip>
          <div className="w-px h-6 bg-white/10 mx-1" />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" className="h-10 w-10 rounded-full text-destructive hover:bg-destructive/10" onClick={onReset}><RotateCcw className="w-4.5 h-4.5" /></Button>
            </TooltipTrigger>
            <TooltipContent>Clear Workspace</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <svg 
        ref={svgRef} 
        viewBox="0 0 800 550" 
        className="w-full h-full cursor-crosshair" 
        onClick={handleSandboxClick}
      >
        <defs>
          <linearGradient id="rainbow-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="red" />
            <stop offset="20%" stopColor="orange" />
            <stop offset="40%" stopColor="yellow" />
            <stop offset="60%" stopColor="green" />
            <stop offset="80%" stopColor="blue" />
            <stop offset="100%" stopColor="violet" />
          </linearGradient>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5"/>
          </pattern>
        </defs>
        
        <rect width="100%" height="100%" fill="url(#grid)" />

        {connections.map((conn, i) => {
          const from = containers.find(c => c.id === conn.fromId);
          const to = containers.find(c => c.id === conn.toId);
          if (!from || !to) return null;
          return <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={conn.color} strokeWidth="3.5" opacity="0.8" strokeDasharray="6,4" className="animate-pulse" />;
        })}

        {containers.map((c) => (
          <g 
            key={c.id} 
            transform={`translate(${c.x}, ${c.y})`}
            onMouseEnter={() => setHoveredId(c.id)}
            onMouseLeave={() => setHoveredId(null)}
            onMouseDown={(e) => { e.stopPropagation(); setDraggingId(c.id); }}
            onClick={(e) => handleContainerClick(c.id, e)}
          >
            {renderApparatus(c, hoveredId === c.id, activeSourceId === c.id)}
            <text y="85" textAnchor="middle" fontSize="10" fill="white" className="font-mono uppercase tracking-[0.2em] font-bold fill-white/80">{c.label}</text>
          </g>
        ))}

        {containers.length === 0 && (
          <g opacity="0.15">
            <text x="400" y="270" textAnchor="middle" fill="white" className="text-3xl font-headline italic uppercase tracking-[0.4em]">Laboratory Construct</text>
            <text x="400" y="305" textAnchor="middle" fill="white" className="text-[11px] uppercase font-bold tracking-[0.2em]">Select apparatus from the protocol sidebar to build your setup</text>
          </g>
        )}
      </svg>
    </div>
  );
}

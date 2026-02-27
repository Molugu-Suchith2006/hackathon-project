"use client"

import React, { useState, useEffect, useCallback, memo, useRef } from 'react';
import { InventoryPanel } from '@/components/lab/InventoryPanel';
import { VirtualSandbox } from '@/components/lab/VirtualSandbox';
import { GestureOverlay } from '@/components/lab/GestureOverlay';
import { AnalysisReport } from '@/components/lab/AnalysisReport';
import { LabItem, LabState, ExperimentResult, Experiment, VirtualContainer, LabMode, Subject, ContainerType, Connection } from '@/lib/lab-types';
import { analyzeExperimentErrors, AnalyzeExperimentErrorsOutput } from '@/ai/flows/experiment-error-analysis';
import { searchExperiment } from '@/ai/flows/search-experiment-flow';
import { chatWithAssistant } from '@/ai/flows/experiment-chat-flow';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Activity, Microscope, Terminal, BookOpen, AlertCircle, RotateCcw, Camera, Search, Globe, WifiOff, Loader2, CheckCircle2, MessageSquare, Send, Volume2, Mic, MicOff, Atom, Zap, FlaskConical, LayoutGrid, PlusCircle, Video, History, PlayCircle, Star } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

const MemoizedInventoryPanel = memo(InventoryPanel);
const MemoizedAnalysisReport = memo(AnalysisReport);

const MOCK_INVENTORY: LabItem[] = [
  { id: 'c1', name: 'Sodium', formula: 'Na', stock: 15, color: '#FFFFFF', isReactive: true, type: 'chemistry' },
  { id: 'c2', name: 'Water', formula: 'H2O', stock: 100, color: '#3DB2FF', isReactive: false, type: 'chemistry' },
  { id: 'c3', name: 'Hydrochloric Acid', formula: 'HCl', stock: 50, color: '#FACA7A', isReactive: true, type: 'chemistry' },
  { id: 'c4', name: 'Sodium Hydroxide', formula: 'NaOH', stock: 40, color: '#A7AFAC', isReactive: true, type: 'chemistry' },
  { id: 'c5', name: 'Copper Sulfate', formula: 'CuSO4', stock: 20, color: '#0066FF', isReactive: false, type: 'chemistry' },
  { id: 'c6', name: 'Magnesium Ribbon', formula: 'Mg', stock: 30, color: '#C0C0C0', isReactive: true, type: 'chemistry' },
  { id: 'c7', name: 'Phenolphthalein', formula: 'C20H14O4', stock: 100, color: '#FF69B4', isReactive: true, type: 'chemistry' },
  { id: 'p1', name: 'Pendulum Bob', stock: 5, color: '#4A5568', isReactive: false, type: 'physics' },
  { id: 'p2', name: 'Magnet', stock: 10, color: '#E53E3E', isReactive: false, type: 'physics' },
  { id: 'p3', name: 'Iron Filings', stock: 100, color: '#2D3748', isReactive: false, type: 'physics' },
  { id: 'p4', name: 'Prism', stock: 3, color: '#E2E8F0', isReactive: false, type: 'physics' },
  { id: 'p5', name: 'White Light', stock: 99, color: '#FFFFFF', isReactive: false, type: 'physics' },
  { id: 'e1', name: 'LED', stock: 50, color: '#F56565', isReactive: false, type: 'electronics' },
  { id: 'e2', name: 'Battery (9V)', stock: 20, color: '#ECC94B', isReactive: false, type: 'electronics' },
  { id: 'e3', name: 'Resistor (220Ω)', stock: 100, color: '#805AD5', isReactive: false, type: 'electronics' },
];

const SYLLABUS: Experiment[] = [
  // Chemistry (5 Experiments)
  { id: 'c_exp1', title: 'Alkali Metal Reactivity', requiredChemicals: ['Sodium', 'Water'], requiredApparatus: ['beaker'], steps: ['Select Water and click beaker-01', 'Select Sodium and click beaker-01'], expectedResult: 'Explosive reaction producing hydrogen gas.', subject: 'chemistry' },
  { id: 'c_exp2', title: 'Acid-Base Neutralization', requiredChemicals: ['Hydrochloric Acid', 'Sodium Hydroxide'], requiredApparatus: ['beaker', 'beaker'], steps: ['Select Hydrochloric Acid and click beaker-01', 'Select Sodium Hydroxide and click beaker-01'], expectedResult: 'pH 7 salt solution formed.', subject: 'chemistry' },
  { id: 'c_exp3', title: 'Indicator Color Shift', requiredChemicals: ['Sodium Hydroxide', 'Phenolphthalein'], requiredApparatus: ['beaker'], steps: ['Select Sodium Hydroxide and click beaker-01', 'Select Phenolphthalein and click beaker-01'], expectedResult: 'Solution turns bright pink.', subject: 'chemistry' },
  { id: 'c_exp4', title: 'Copper Sulfate Solution', requiredChemicals: ['Copper Sulfate', 'Water'], requiredApparatus: ['flask'], steps: ['Select Water and click flask-01', 'Select Copper Sulfate and click flask-01'], expectedResult: 'Vibrant blue solution.', subject: 'chemistry' },
  { id: 'c_exp5', title: 'Metal-Acid Reactivity', requiredChemicals: ['Magnesium Ribbon', 'Hydrochloric Acid'], requiredApparatus: ['test-tube'], steps: ['Select Hydrochloric Acid and click test-tube-01', 'Select Magnesium Ribbon and click test-tube-01'], expectedResult: 'Effervescence as hydrogen gas is released.', subject: 'chemistry' },

  // Physics (5 Experiments)
  { id: 'p_exp1', title: 'Magnetic Field Mapping', requiredChemicals: ['Magnet', 'Iron Filings'], requiredApparatus: ['magnet-bench'], steps: ['Select Magnet and click magnet-bench-01', 'Select Iron Filings and click magnet-bench-01'], expectedResult: 'Pattern of magnetic field lines.', subject: 'physics' },
  { id: 'p_exp2', title: 'Light Dispersion (Refraction)', requiredChemicals: ['Prism', 'White Light'], requiredApparatus: ['prism-mount'], steps: ['Select Prism and click prism-mount-01', 'Select White Light and click prism-mount-01'], expectedResult: 'Visible spectrum dispersion.', subject: 'physics' },
  { id: 'p_exp3', title: 'Simple Harmonic Motion', requiredChemicals: ['Pendulum Bob'], requiredApparatus: ['pendulum-mount'], steps: ['Select Pendulum Bob and click pendulum-mount-01'], expectedResult: 'Regular oscillation observed.', subject: 'physics' },
  { id: 'p_exp4', title: 'Inclined Plane Acceleration', requiredChemicals: ['Pendulum Bob'], requiredApparatus: ['ramp'], steps: ['Select Pendulum Bob and click ramp-01'], expectedResult: 'Object accelerates down the slope.', subject: 'physics' },
  { id: 'p_exp5', title: 'Buoyancy Check', requiredChemicals: ['Water', 'Pendulum Bob'], requiredApparatus: ['beaker'], steps: ['Select Water and click beaker-01', 'Select Pendulum Bob and click beaker-01'], expectedResult: 'Object displacement proportional to weight.', subject: 'physics' },

  // Electronics (5 Experiments)
  { id: 'e_exp1', title: 'Safe LED Circuit', requiredChemicals: ['LED', 'Resistor (220Ω)', 'Battery (9V)'], requiredApparatus: ['breadboard'], steps: ['Select Battery (9V) and click breadboard-01', 'Select Resistor (220Ω) and click breadboard-01', 'Select LED and click breadboard-01'], expectedResult: 'LED glows safely at 20mA.', subject: 'electronics' },
  { id: 'e_exp2', title: 'LED Overload (Warning)', requiredChemicals: ['LED', 'Battery (9V)'], requiredApparatus: ['breadboard'], steps: ['Select Battery (9V) and click breadboard-01', 'Select LED and click breadboard-01'], expectedResult: 'Component burnout due to high current.', subject: 'electronics' },
  { id: 'e_exp3', title: 'Basic Power Loop', requiredChemicals: ['Battery (9V)', 'Resistor (220Ω)'], requiredApparatus: ['breadboard'], steps: ['Select Battery (9V) and click breadboard-01', 'Select Resistor (220Ω) and click breadboard-01'], expectedResult: 'Closed circuit with measurable voltage drop.', subject: 'electronics' },
  { id: 'e_exp4', title: 'Series Resistor Check', requiredChemicals: ['Resistor (220Ω)', 'Resistor (220Ω)', 'Battery (9V)'], requiredApparatus: ['breadboard'], steps: ['Select Battery (9V) and click breadboard-01', 'Select Resistor (220Ω) and click breadboard-01', 'Select Resistor (220Ω) and click breadboard-01'], expectedResult: 'Total resistance increases, current drops.', subject: 'electronics' },
  { id: 'e_exp5', title: 'Component Identification', requiredChemicals: ['LED', 'Resistor (220Ω)'], requiredApparatus: ['breadboard'], steps: ['Select LED and click breadboard-01', 'Select Resistor (220Ω) and click breadboard-01'], expectedResult: 'Identification of anode and cathode leads.', subject: 'electronics' },
];

export default function VisionLabDashboard() {
  const [state, setState] = useState<LabState>({
    mode: 'offline',
    activeSubject: 'chemistry',
    inventory: MOCK_INVENTORY.filter(i => i.type === 'chemistry'),
    currentExperiment: null,
    currentStepIndex: 0,
    sessionLog: [],
    virtualContainers: [],
    selectedChemicalId: null,
    activeSourceId: null,
    selectedApparatusType: null,
    connections: [],
  });

  const [history, setHistory] = useState<{ containers: VirtualContainer[], connections: Connection[] }[]>([]);
  const [redoStack, setRedoStack] = useState<{ containers: VirtualContainer[], connections: Connection[] }[]>([]);
  const [report, setReport] = useState<AnalyzeExperimentErrorsOutput | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatQuery, setChatQuery] = useState('');
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'assistant', content: string }[]>([]);
  const [isChatting, setIsChatting] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recordings, setRecordings] = useState<{ id: string, url: string, title: string, date: string }[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setState(prev => ({
      ...prev,
      sessionLog: [`[SYSTEM] VisionLab AI Core initialized. Domain: ${prev.activeSubject.toUpperCase()}. Simulation bench cleared.`]
    }));

    const initCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        streamRef.current = stream;
      } catch (err) {
        console.error("Camera init failed:", err);
      }
    };
    initCamera();
  }, []);

  const speak = useCallback((text: string) => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  const startRecording = useCallback(() => {
    if (!streamRef.current) return;
    chunksRef.current = [];
    const recorder = new MediaRecorder(streamRef.current);
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      setRecordings(prev => [
        {
          id: Date.now().toString(),
          url,
          title: state.currentExperiment?.title || 'Unknown Experiment',
          date: new Date().toLocaleString()
        },
        ...prev
      ]);
    };
    recorder.start();
    mediaRecorderRef.current = recorder;
    updateLog("[SYSTEM] Experiment auto-recording started.");
  }, [state.currentExperiment, streamRef]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      updateLog("[SYSTEM] Experiment recording saved to library.");
    }
  }, []);

  useEffect(() => {
    if (state.currentExperiment) {
      if (state.currentStepIndex === 0) {
        startRecording();
      }

      const step = state.currentExperiment.steps[state.currentStepIndex];
      if (step) {
        speak(step);
      } else if (state.currentStepIndex >= state.currentExperiment.steps.length) {
        speak("Virtual protocol complete. Now, perform the physical experiment and capture your setup for AI grading.");
        stopRecording();
      }
    }
  }, [state.currentExperiment, state.currentStepIndex, speak, startRecording, stopRecording]);

  const speakCurrentStep = useCallback(() => {
    if (state.currentExperiment) {
      const step = state.currentExperiment.steps[state.currentStepIndex];
      if (step) {
        speak(`Repeating step: ${step}`);
      } else {
        speak("Simulation finished. Please upload your photo for grading.");
      }
    } else {
      speak("Please select a protocol first.");
    }
  }, [state.currentExperiment, state.currentStepIndex, speak]);

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ variant: 'destructive', title: 'Voice Error', description: 'Speech recognition not supported.' });
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setChatQuery(transcript);
      handleChat(transcript);
    };
    recognition.start();
  };

  const updateLog = useCallback((entry: string) => {
    setState(prev => ({
      ...prev,
      sessionLog: [...prev.sessionLog, `[${new Date().toLocaleTimeString()}] ${entry}`]
    }));
  }, []);

  const handleModeChange = (val: string) => {
    const newMode = val as LabMode;
    setState(prev => ({ ...prev, mode: newMode, currentExperiment: null, currentStepIndex: 0, virtualContainers: [], connections: [], selectedApparatusType: null }));
    setHistory([]);
    setRedoStack([]);
    updateLog(`[MODE] Switched to ${newMode.toUpperCase()} mode.`);
    speak(`Switched to ${newMode} mode.`);
  };

  const handleSubjectChange = (val: Subject) => {
    setState(prev => ({
      ...prev,
      activeSubject: val,
      inventory: MOCK_INVENTORY.filter(i => i.type === val),
      currentExperiment: null,
      currentStepIndex: 0,
      selectedChemicalId: null,
      selectedApparatusType: null,
      virtualContainers: [],
      connections: [],
    }));
    setHistory([]);
    setRedoStack([]);
    updateLog(`[SYSTEM] Domain calibrated for ${val.toUpperCase()}.`);
    speak(`Calibrated for ${val}.`);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    updateLog(`[AI] Generating protocol for "${searchQuery}"...`);
    try {
      const result = await searchExperiment({ query: searchQuery });
      if (result.isProhibited) {
        speak(result.prohibitedReason || "Access denied.");
        setIsSearching(false);
        return;
      }
      if (result.isNotFound) {
        speak("The experiment is not present in the online repository.");
        toast({ title: 'Not Found', description: 'The experiment is not present in the online repository.', variant: 'default' });
        setIsSearching(false);
        return;
      }
      const newExp: Experiment = {
        id: `ai-${Date.now()}`,
        title: result.title,
        requiredChemicals: result.requiredChemicals.map(c => c.name),
        requiredApparatus: Array.from(new Set(result.steps.map(s => {
          const lower = s.toLowerCase();
          if (lower.includes('beaker')) return 'beaker';
          if (lower.includes('test-tube')) return 'test-tube';
          if (lower.includes('flask')) return 'flask';
          if (lower.includes('breadboard')) return 'breadboard';
          if (lower.includes('prism')) return 'prism-mount';
          if (lower.includes('magnet')) return 'magnet-bench';
          return 'beaker';
        }))) as ContainerType[],
        steps: result.steps,
        expectedResult: result.expectedResult,
        subject: state.activeSubject
      };

      setState(prev => {
        const currentInventoryNames = prev.inventory.map(item => item.name.toLowerCase());
        const newInventoryItems: LabItem[] = [];

        result.requiredChemicals.forEach(chemical => {
          if (!currentInventoryNames.includes(chemical.name.toLowerCase())) {
            newInventoryItems.push({
              id: `ai-item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              name: chemical.name,
              formula: chemical.formula,
              stock: 100,
              color: chemical.color,
              isReactive: true,
              type: prev.activeSubject
            });
            updateLog(`[SYSTEM] Synthesized new resource: ${chemical.name}`);
          }
        });

        return {
          ...prev,
          inventory: [...prev.inventory, ...newInventoryItems],
          currentExperiment: newExp,
          currentStepIndex: 0,
          virtualContainers: [],
          connections: [],
          selectedApparatusType: null
        };
      });

      setHistory([]);
      setRedoStack([]);
      speak(`Protocol generated: ${result.title}. Required resources have been added to your inventory.`);
    } catch (err) {
      toast({ variant: 'destructive', title: 'Search Failed', description: 'AI generation error.' });
    } finally {
      setIsSearching(false);
    }
  };

  const handleExperimentSelect = (id: string) => {
    const exp = SYLLABUS.find(e => e.id === id) || null;
    setState(prev => ({
      ...prev,
      currentExperiment: exp,
      currentStepIndex: 0,
      virtualContainers: [],
      connections: [],
      selectedApparatusType: null
    }));
    setHistory([]);
    setRedoStack([]);
    if (exp) {
      updateLog(`[SYSTEM] Loaded Protocol: ${exp.title}.`);
      speak(`Loaded: ${exp.title}.`);
    }
  };

  const handleActionAttempt = useCallback((itemName: string, containerId: string) => {
    if (!state.currentExperiment) return true;
    const currentStep = state.currentExperiment.steps[state.currentStepIndex];
    if (!currentStep) return true;

    const lowerItem = itemName.toLowerCase();
    const lowerContainer = containerId.toLowerCase();
    const lowerStep = currentStep.toLowerCase();

    if (lowerStep.includes(lowerItem) && lowerStep.includes(lowerContainer)) {
      updateLog(`[SUCCESS] Step ${state.currentStepIndex + 1} verified.`);
      setState(prev => ({ ...prev, currentStepIndex: prev.currentStepIndex + 1 }));
      return true;
    } else {
      updateLog(`[ERROR] Wrong action. Expected: ${currentStep}`);
      speak(`Wait, the protocol requires you to: ${currentStep}`);
      return false;
    }
  }, [state.currentExperiment, state.currentStepIndex, speak, updateLog]);

  const handleChat = async (queryToUse?: string) => {
    const finalQuery = queryToUse || chatQuery;
    if (!finalQuery.trim()) return;

    setChatHistory(prev => [...prev, { role: 'user', content: finalQuery }]);
    setChatQuery('');
    setIsChatting(true);

    try {
      const result = await chatWithAssistant({
        query: finalQuery,
        experimentContext: state.currentExperiment ? {
          title: state.currentExperiment.title,
          chemicals: state.currentExperiment.requiredChemicals,
          steps: state.currentExperiment.steps,
          expectedResult: state.currentExperiment.expectedResult,
        } : null
      });
      setChatHistory(prev => [...prev, { role: 'assistant', content: result.answer }]);
      speak(result.answer);
    } catch (err) {
      toast({ variant: 'destructive', title: 'AI Error', description: 'Could not reach assistant.' });
    } finally {
      setIsChatting(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
        updateLog(`[SYSTEM] Photo evidence stored.`);
        speak("Photo received. Ready for final grading.");
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerAnalysis = async () => {
    if (!uploadedImage) {
      speak("Student, you must capture and upload a photo of your physical setup before I can analyze your grade.");
      toast({ variant: 'destructive', title: 'Action Required', description: 'Capture setup photo first.' });
      return;
    }
    setIsAnalyzing(true);
    try {
      const res = await analyzeExperimentErrors({
        sessionLog: state.sessionLog,
        finalImage: uploadedImage,
        expectedOutcome: state.currentExperiment?.expectedResult || "Success"
      });
      setReport(res);
    } catch (err) {
      toast({ variant: 'destructive', title: 'Analysis Error', description: 'Could not process grading.' });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpdateContainers = useCallback((containers: VirtualContainer[]) => {
    setHistory(curr => [...curr, { containers: state.virtualContainers, connections: state.connections }]);
    setRedoStack([]);
    setState(prev => ({ ...prev, virtualContainers: containers, selectedApparatusType: null }));
  }, [state.virtualContainers, state.connections]);

  const handleUpdateConnections = useCallback((connections: Connection[]) => {
    setHistory(curr => [...curr, { containers: state.virtualContainers, connections: state.connections }]);
    setRedoStack([]);
    setState(prev => ({ ...prev, connections }));
  }, [state.virtualContainers, state.connections]);

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setRedoStack(curr => [{ containers: state.virtualContainers, connections: state.connections }, ...curr]);
    setHistory(curr => curr.slice(0, -1));
    setState(s => ({ ...s, virtualContainers: prev.containers, connections: prev.connections }));
  }, [history, state.virtualContainers, state.connections]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[0];
    setHistory(curr => [...curr, { containers: state.virtualContainers, connections: state.connections }]);
    setRedoStack(curr => curr.slice(1));
    setState(s => ({ ...s, virtualContainers: next.containers, connections: next.connections }));
  }, [redoStack, state.virtualContainers, state.connections]);

  const handleReset = useCallback(() => {
    setHistory([]);
    setRedoStack([]);
    setState(s => ({
      ...s,
      virtualContainers: [],
      connections: [],
      currentStepIndex: 0,
      selectedChemicalId: null,
      activeSourceId: null,
      selectedApparatusType: null
    }));
    updateLog("[SYSTEM] Workspace cleared.");
  }, [updateLog]);

  const allStepsDone = state.currentExperiment && state.currentStepIndex >= state.currentExperiment.steps.length;

  return (
    <div className="min-h-screen bg-background text-foreground font-body flex overflow-y-auto">
      {/* Sidebar - Optimized to fill space */}
      <aside className="w-80 border-r border-white/5 flex flex-col p-4 gap-4 bg-card/20 backdrop-blur-2xl shrink-0 sticky top-0 h-screen overflow-hidden">
        <div className="flex items-center gap-3 mb-2 px-2 shrink-0">
          <div className="bg-primary/20 p-2 rounded-xl">
            <Atom className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-lg font-headline font-bold text-white tracking-tight">VisionLab <span className="text-primary">AI</span></h1>
        </div>

        <Tabs defaultValue="offline" onValueChange={handleModeChange} className="w-full shrink-0">
          <TabsList className="grid w-full grid-cols-2 bg-white/5 h-10 p-1 rounded-xl">
            <TabsTrigger value="offline" className="text-[10px] uppercase font-bold tracking-wider"><WifiOff className="w-3 h-3 mr-2" /> Offline</TabsTrigger>
            <TabsTrigger value="online" className="text-[10px] uppercase font-bold tracking-wider"><Globe className="w-3 h-3 mr-2" /> Online</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="px-2 space-y-3 shrink-0">
          <div className="grid grid-cols-3 gap-2 p-1.5 bg-white/5 rounded-xl border border-white/10">
            {(['chemistry', 'physics', 'electronics'] as Subject[]).map((subj) => (
              <Button
                key={subj}
                variant="ghost"
                size="sm"
                className={`text-[9px] uppercase tracking-widest flex flex-col gap-1.5 h-auto py-2.5 rounded-lg transition-all ${state.activeSubject === subj ? 'bg-primary text-white shadow-lg' : 'text-muted-foreground hover:bg-white/10'}`}
                onClick={() => handleSubjectChange(subj)}
              >
                {subj === 'chemistry' && <FlaskConical className="w-3.5 h-3.5" />}
                {subj === 'physics' && <Atom className="w-3.5 h-3.5" />}
                {subj === 'electronics' && <Zap className="w-3.5 h-3.5" />}
                <span>{subj}</span>
              </Button>
            ))}
          </div>

          {state.mode === 'offline' ? (
            <Select onValueChange={handleExperimentSelect}>
              <SelectTrigger className="w-full bg-white/5 border-white/10 h-10 text-[10px] font-bold rounded-xl">
                <SelectValue placeholder={`Select Protocol`} />
              </SelectTrigger>
              <SelectContent>
                {SYLLABUS.filter(e => e.subject === state.activeSubject).map(exp => (
                  <SelectItem key={exp.id} value={exp.id} className="text-[11px]">{exp.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="flex gap-2">
              <Input
                placeholder={`Search AI Repository...`}
                className="bg-white/5 border-white/10 text-[11px] h-10 rounded-xl"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button size="icon" onClick={handleSearch} disabled={isSearching} className="h-10 w-10 bg-primary rounded-xl shrink-0">
                {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </Button>
            </div>
          )}
        </div>

        {/* Resized boxes to fill space - flex-grow ensures no gap */}
        <Card className="flex-[0.8] min-h-0 border-none bg-white/5 overflow-hidden flex flex-col rounded-2xl border border-white/5 shadow-inner">
          <CardHeader className="p-3 border-b border-white/5 bg-white/5 shrink-0">
            <CardTitle className="text-[9px] flex items-center gap-2 uppercase tracking-[0.2em] text-accent font-black">
              <LayoutGrid className="w-3 h-3" />
              Active Protocol Execution
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-hidden">
            <ScrollArea className="h-full">
              {state.currentExperiment ? (
                <div className="p-4 space-y-5">
                  <div className="space-y-2">
                    <p className="text-[8px] uppercase font-bold text-muted-foreground/60 tracking-widest px-1">Required Equipment</p>
                    <div className="flex flex-wrap gap-2">
                      {state.currentExperiment.requiredApparatus.map((app, i) => (
                        <Button
                          key={i}
                          size="sm"
                          variant="outline"
                          className={`text-[9px] h-7 px-3 rounded-lg gap-1.5 transition-all ${state.selectedApparatusType === app ? 'bg-accent/20 border-accent text-accent' : 'bg-white/5 border-white/10'}`}
                          onClick={() => setState(prev => ({ ...prev, selectedApparatusType: app, selectedChemicalId: null }))}
                        >
                          <PlusCircle className="w-3 h-3" /> {app}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[8px] uppercase font-bold text-muted-foreground/60 tracking-widest px-1">Verification Steps</p>
                    <ul className="space-y-3">
                      {state.currentExperiment.steps.map((step, i) => {
                        const isCompleted = i < state.currentStepIndex;
                        const isActive = i === state.currentStepIndex;
                        return (
                          <li key={i} className={`text-[10px] leading-relaxed flex items-start gap-3 p-2 rounded-lg transition-all ${isActive ? 'bg-primary/10 text-primary font-bold' : isCompleted ? 'text-muted-foreground opacity-30' : 'text-muted-foreground/50'}`}>
                            {isCompleted ? <CheckCircle2 className="w-4 h-4 text-accent shrink-0" /> : <span className="w-4 h-4 rounded-full border border-white/20 text-[8px] flex items-center justify-center shrink-0">{i + 1}</span>}
                            <span className={isCompleted ? "line-through" : ""}>{step}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="p-8 flex flex-col items-center justify-center opacity-30 h-full text-center">
                  <BookOpen className="w-8 h-8 text-muted-foreground mb-3" />
                  <p className="text-[10px] text-muted-foreground">Select an experiment to begin.</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        <MemoizedInventoryPanel
          inventory={state.inventory}
          selectedId={state.selectedChemicalId}
          className="flex-1 min-h-0"
          onSelect={(id) => setState(prev => ({
            ...prev,
            selectedChemicalId: id === prev.selectedChemicalId ? null : id,
            selectedApparatusType: null,
            activeSourceId: null
          }))}
        />
      </aside>

      {/* Main Content (Scrollable) */}
      <main className="flex-1 flex flex-col p-6 gap-6 min-w-0">
        <header className="flex items-center justify-end gap-3 shrink-0 px-2 sticky top-0 z-50 bg-background/80 backdrop-blur-md py-3 -mx-2 border-b border-white/5">
          <Popover open={chatOpen} onOpenChange={setChatOpen}>
            <PopoverTrigger asChild>
              <Button size="lg" variant="outline" className="border-primary/30 bg-primary/10 text-primary font-bold px-6 h-11 rounded-xl hover:bg-primary/20 transition-all flex-1 max-w-[200px]">
                <MessageSquare className="w-4 h-4 mr-2" /> Ask Assistant
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[360px] p-0 bg-card border-primary/20 rounded-2xl shadow-2xl overflow-hidden" align="end">
              <div className="flex flex-col h-[450px]">
                <div className="p-3.5 border-b flex items-center justify-between bg-primary/5">
                  <span className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2 text-primary">
                    <Activity className="w-3.5 h-3.5 animate-pulse" /> Lab Assistant
                  </span>
                </div>
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-4">
                    {chatHistory.length === 0 && (
                      <div className="h-full flex flex-col items-center justify-center opacity-30 text-center py-20">
                        <MessageSquare className="w-8 h-8 mb-2" />
                        <p className="text-[10px]">Ask me about theory, safety, or experiment steps.</p>
                      </div>
                    )}
                    {chatHistory.map((msg, i) => (
                      <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] p-3 rounded-2xl text-[11px] leading-relaxed ${msg.role === 'user' ? 'bg-primary text-white' : 'bg-white/5 border border-white/10'}`}>
                          {msg.content}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
                <div className="p-4 border-t space-y-3 bg-card">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Ask a question..."
                      className="h-10 text-[11px] bg-white/5 rounded-lg"
                      value={chatQuery}
                      onChange={(e) => setChatQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleChat()}
                    />
                    <Button size="icon" variant={isListening ? 'destructive' : 'secondary'} className="h-10 w-10 shrink-0 rounded-lg" onClick={startListening}>
                      {isListening ? <MicOff className="w-4 h-4 animate-pulse" /> : <Mic className="w-4 h-4" />}
                    </Button>
                    <Button size="icon" className="h-10 w-10 bg-primary rounded-lg" onClick={() => handleChat()} disabled={isChatting}>
                      {isChatting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <input type="file" id="lab-capture" onChange={handleImageUpload} className="hidden" accept="image/*" />
          <Button size="lg" variant="outline" className="border-white/10 bg-white/5 text-white hover:bg-white/10 h-11 px-6 rounded-xl flex-1 max-w-[200px]" onClick={() => document.getElementById('lab-capture')?.click()} disabled={!state.currentExperiment}>
            <Camera className="w-4 h-4 mr-2" /> Capture Setup
          </Button>
          <Button size="lg" className={`h-11 px-8 font-black rounded-xl shadow-glow transition-all flex-1 max-w-[240px] ${allStepsDone && uploadedImage ? 'bg-primary' : 'bg-primary/20 opacity-50 cursor-not-allowed'}`} onClick={triggerAnalysis} disabled={isAnalyzing || !allStepsDone || !uploadedImage}>
            {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin mr-3" /> : <><Star className="w-4 h-4 mr-2" /> Finalize & Grade</>}
          </Button>
        </header>

        <div className="grid grid-cols-12 gap-6 pb-12">
          <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
            <VirtualSandbox
              subject={state.activeSubject}
              containers={state.virtualContainers}
              connections={state.connections}
              selectedChemical={state.inventory.find(c => c.id === state.selectedChemicalId) || null}
              selectedApparatusType={state.selectedApparatusType}
              activeSourceId={state.activeSourceId}
              onSetActiveSource={(id) => setState(prev => ({ ...prev, activeSourceId: id }))}
              onUpdateLog={updateLog}
              onInteractionResult={() => { }}
              onUpdateContainers={handleUpdateContainers}
              onUpdateConnections={handleUpdateConnections}
              onActionAttempt={handleActionAttempt}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onReset={handleReset}
              onSpeakAgain={speakCurrentStep}
              canUndo={history.length > 0}
              canRedo={redoStack.length > 0}
            />

            <Card className="border-none bg-white/5 rounded-2xl overflow-hidden backdrop-blur-sm border border-white/5 shadow-inner min-h-[250px] flex flex-col">
              <CardHeader className="p-3.5 border-b border-white/5 bg-white/5">
                <CardTitle className="text-[9px] flex items-center gap-2 uppercase tracking-[0.2em] text-muted-foreground/60 font-black">
                  <Terminal className="w-3.5 h-3.5" /> Lab Telemetry
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 flex-1 bg-black/40 font-mono text-[10px]">
                <ScrollArea className="h-full max-h-[300px] p-4">
                  {state.sessionLog.length === 0 && <p className="text-muted-foreground/30 italic">No telemetry data recorded.</p>}
                  {state.sessionLog.map((log, i) => (
                    <div key={i} className={`mb-1.5 pl-4 border-l-2 ${log.includes('[ERROR]') ? 'text-destructive border-destructive' : log.includes('[SUCCESS]') ? 'text-accent border-accent font-bold' : 'text-muted-foreground border-primary/20'}`}>
                      {log}
                    </div>
                  ))}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
            <GestureOverlay />

            <Card className="border-none bg-white/5 rounded-2xl border border-white/5 overflow-hidden shadow-inner">
              <CardHeader className="p-5 pb-2">
                <CardTitle className="text-xs font-headline text-primary flex items-center gap-2.5 uppercase tracking-widest font-black">
                  <Microscope className="w-4 h-4" /> Lab Supervisor
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 text-[11px] leading-relaxed text-muted-foreground space-y-4">
                {uploadedImage ? (
                  <div className="space-y-3">
                    <img src={uploadedImage} alt="Setup" className="rounded-xl aspect-video object-cover border border-white/10 shadow-xl" />
                    <p className="text-[10px] italic border-l-2 border-primary/50 pl-3 py-1 bg-primary/5">Evidence stored. Proceed to grading.</p>
                  </div>
                ) : allStepsDone ? (
                  <div className="p-4 bg-primary/10 rounded-xl border border-primary/30 space-y-3 animate-pulse">
                    <p className="text-primary font-bold uppercase text-[9px] flex items-center gap-2">
                      <AlertCircle className="w-3 h-3" /> ACTION REQUIRED
                    </p>
                    <p className="text-[11px] text-white">
                      Virtual protocol complete. <strong>Upload a photo of your physical setup</strong> to analyze and grade your experiment.
                    </p>
                  </div>
                ) : (
                  <div className="p-4 bg-white/5 rounded-xl border border-white/10 space-y-2">
                    <p className="text-primary font-bold uppercase text-[9px] flex items-center gap-2">
                      <Activity className="w-3 h-3" /> System: Ready
                    </p>
                    <p className="text-[10px]">Select a protocol. Every virtual action is logged and verified against scientific rules.</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-none bg-white/5 rounded-2xl border border-white/5 overflow-hidden shadow-inner flex flex-col">
              <CardHeader className="p-5 pb-2">
                <CardTitle className="text-xs font-headline text-accent flex items-center gap-2.5 uppercase tracking-widest font-black">
                  <History className="w-4 h-4" /> Recording Vault
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 flex-1 overflow-hidden min-h-[300px]">
                <ScrollArea className="h-full px-5">
                  <div className="space-y-3 py-5">
                    {recordings.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-10 opacity-30 text-center">
                        <Video className="w-8 h-8 mb-3" />
                        <p className="text-[10px] uppercase font-bold tracking-widest">No recordings</p>
                      </div>
                    ) : (
                      recordings.map((rec) => (
                        <div key={rec.id} className="group relative rounded-xl border border-white/5 bg-white/5 overflow-hidden hover:border-accent/40 transition-all">
                          <video src={rec.url} className="w-full aspect-video object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                          <div className="absolute inset-0 flex flex-col justify-end p-3 bg-gradient-to-t from-black/90 to-transparent">
                            <p className="text-[10px] font-bold text-white truncate">{rec.title}</p>
                            <p className="text-[8px] text-muted-foreground">{rec.date}</p>
                          </div>
                          <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/50 opacity-0 group-hover:opacity-100" onClick={() => window.open(rec.url)}>
                            <PlayCircle className="w-4 h-4 text-accent" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>

        {report && (
          <MemoizedAnalysisReport
            report={report}
            onClose={() => { setReport(null); setUploadedImage(null); }}
          />
        )}
      </main>
    </div>
  );
}

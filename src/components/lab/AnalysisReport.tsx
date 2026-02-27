"use client"

import React, { useEffect, useState, useCallback } from 'react';
import { AnalyzeExperimentErrorsOutput } from '@/ai/flows/experiment-error-analysis';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Brain, Volume2, AlertCircle, CheckCircle2, RotateCcw, Target, Zap, Microscope, ClipboardList } from 'lucide-react';

interface AnalysisReportProps {
  report: AnalyzeExperimentErrorsOutput | null;
  onClose: () => void;
  onRestartFromStep?: (stepIndex: number) => void;
}

export function AnalysisReport({ report, onClose, onRestartFromStep }: AnalysisReportProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  const speak = useCallback(() => {
    if (!report || typeof window === 'undefined') return;
    window.speechSynthesis.cancel();
    const text = report.status === 'MATCH' 
      ? `Laboratory verification successful. Final Grade: ${report.score} percent. ${report.recovery_advice}`
      : `Laboratory deviation detected. Grade reduced to ${report.score} percent. Issue: ${report.error_step}. Advice: ${report.recovery_advice}`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, [report]);

  useEffect(() => {
    if (report) {
      speak();
    }
    return () => {
      if (typeof window !== 'undefined') window.speechSynthesis.cancel();
    };
  }, [report, speak]);

  if (!report) return null;

  const isMatch = report.status === 'MATCH';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-xl p-4">
      <Card className="max-w-3xl w-full border-primary/20 bg-card/95 shadow-[0_0_50px_rgba(61,178,255,0.2)] relative overflow-hidden">
        {isMatch && (
           <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-accent via-primary to-accent animate-pulse" />
        )}
        <CardHeader className="flex flex-row items-center justify-between border-b border-white/5 pb-4">
          <CardTitle className="flex items-center gap-2 text-2xl font-headline font-bold">
            <Brain className="w-6 h-6 text-primary" />
            Performance Evaluation
          </CardTitle>
          <div className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2 ${
            !isMatch ? 'bg-destructive/20 text-destructive border border-destructive/30' : 'bg-accent/20 text-accent border border-accent/30'
          }`}>
            {!isMatch ? <AlertCircle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
            {report.status}: {report.score}%
          </div>
        </CardHeader>
        <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <h4 className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold flex items-center gap-2">
              <ClipboardList className="w-3 h-3" /> Parameterized Metrics
            </h4>
            <div className="space-y-4">
              <MetricRow label="Command Adherence" value={report.metrics.command_adherence} icon={<Target className="w-3 h-3 text-primary" />} />
              <MetricRow label="Precision & Targeting" value={report.metrics.precision} icon={<Microscope className="w-3 h-3 text-accent" />} />
              <MetricRow label="Spontaneity Flow" value={report.metrics.spontaneity} icon={<Zap className="w-3 h-3 text-yellow-400" />} />
              <MetricRow label="Scientific Accuracy" value={report.metrics.scientific_accuracy} icon={<CheckCircle2 className="w-3 h-3 text-accent" />} />
            </div>

            <div className="pt-4 border-t border-white/5">
              <h4 className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold mb-3">Diagnostic Summary</h4>
              <p className="text-sm font-medium text-foreground leading-relaxed">{report.error_step}</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">AI Supervisor Briefing</h4>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={speak}
                className={`gap-2 h-7 text-[10px] ${isSpeaking ? 'text-primary' : ''}`}
              >
                <Volume2 className={`w-3 h-3 ${isSpeaking ? 'animate-pulse' : ''}`} />
                Review Audio
              </Button>
            </div>
            <ScrollArea className="h-64 rounded-xl bg-black/40 p-5 border border-white/5 shadow-inner">
              <p className="leading-relaxed text-foreground/90 italic text-sm border-l-2 border-primary/20 pl-4 py-1">
                "{report.recovery_advice}"
              </p>
            </ScrollArea>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between pt-6 border-t border-white/5 p-6 bg-white/5">
          {!isMatch && onRestartFromStep ? (
            <Button variant="outline" onClick={() => onRestartFromStep(report.reset_step_index)} className="gap-2 border-primary/20 hover:bg-primary/10 font-bold text-xs uppercase tracking-wider">
              <RotateCcw className="w-4 h-4" />
              Correct Mistake (Step {report.reset_step_index + 1})
            </Button>
          ) : (
            <Button variant="outline" onClick={onClose} className="gap-2 font-bold text-xs uppercase tracking-wider">
              <RotateCcw className="w-4 h-4" />
              New Experiment
            </Button>
          )}
          <Button onClick={onClose} className="bg-primary hover:bg-primary/90 px-10 font-bold uppercase text-xs tracking-widest">
            Acknowledge Grade
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

function MetricRow({ label, value, icon }: { label: string, value: number, icon: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] uppercase font-bold tracking-tight">
        <span className="flex items-center gap-1.5 text-muted-foreground">{icon} {label}</span>
        <span className={value > 80 ? 'text-accent' : value > 50 ? 'text-primary' : 'text-destructive'}>{value}%</span>
      </div>
      <Progress value={value} className="h-1 bg-white/5" />
    </div>
  );
}

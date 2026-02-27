import React from 'react';
import { LabItem } from '@/lib/lab-types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Package, Atom, Zap, FlaskConical } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface InventoryPanelProps {
  inventory: LabItem[];
  onSelect?: (id: string) => void;
  selectedId?: string | null;
  className?: string;
}

export function InventoryPanel({ inventory, onSelect, selectedId, className }: InventoryPanelProps) {
  return (
    <Card className={cn("flex-1 min-h-0 border-none bg-white/5 backdrop-blur-sm overflow-hidden flex flex-col rounded-2xl border border-white/5 shadow-inner", className)}>
      <CardHeader className="p-3 border-b border-white/5 shrink-0 bg-white/5">
        <CardTitle className="text-[10px] flex items-center gap-2 uppercase tracking-widest text-primary font-bold">
          <Package className="w-3 h-3" />
          Lab Resources
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0 flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-3 grid gap-2">
            {inventory.length === 0 && (
              <p className="text-[10px] text-muted-foreground italic text-center py-4">No items for this subject.</p>
            )}
            {inventory.map((item) => (
              <div
                key={item.id}
                onClick={() => onSelect?.(item.id)}
                className={`p-2.5 rounded-lg border cursor-pointer transition-all duration-200 ${
                  selectedId === item.id 
                    ? 'border-primary bg-primary/20 ring-1 ring-primary shadow-glow-sm' 
                    : 'border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    {item.type === 'chemistry' && <FlaskConical className="w-2.5 h-2.5 text-primary/60" />}
                    {item.type === 'physics' && <Atom className="w-2.5 h-2.5 text-accent/60" />}
                    {item.type === 'electronics' && <Zap className="w-2.5 h-2.5 text-yellow-400/60" />}
                    <span className="font-bold text-[11px] text-white/90">{item.name}</span>
                  </div>
                  <Badge variant={item.stock > 0 ? 'secondary' : 'destructive'} className="text-[8px] h-4 px-1">
                    {item.stock}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <code className="text-[9px] text-muted-foreground font-mono">{item.formula || 'RESOURCE'}</code>
                  <div 
                    className="w-2.5 h-2.5 rounded-full shadow-inner" 
                    style={{ backgroundColor: item.color }} 
                  />
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

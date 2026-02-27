
export type Subject = 'chemistry' | 'physics' | 'electronics';

export type LabItem = {
  id: string;
  name: string;
  formula?: string;
  stock: number;
  color: string;
  isReactive: boolean;
  type: Subject;
};

export type ContainerType = 'beaker' | 'test-tube' | 'flask' | 'breadboard' | 'pendulum-mount' | 'ramp' | 'prism-mount' | 'magnet-bench';

export type Connection = {
  fromId: string;
  toId: string;
  color: string;
};

export type Experiment = {
  id: string;
  title: string;
  requiredChemicals: string[]; 
  requiredApparatus: ContainerType[];
  steps: string[];
  expectedResult: string;
  subject: Subject;
};

export type LabMode = 'offline' | 'online';

export type LabState = {
  mode: LabMode;
  activeSubject: Subject;
  inventory: LabItem[];
  currentExperiment: Experiment | null;
  currentStepIndex: number;
  sessionLog: string[];
  virtualContainers: VirtualContainer[];
  selectedChemicalId: string | null;
  activeSourceId: string | null;
  selectedApparatusType: ContainerType | null;
  connections: Connection[];
};

export type VirtualContainer = {
  id: string;
  type: ContainerType;
  content: string[];
  x: number;
  y: number;
  rotation: number;
  color: string;
  label?: string;
  activeStatus?: string;
};

export type ExperimentResult = {
  status: string;
  safe: boolean;
  color?: string;
  message: string;
};

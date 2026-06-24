export type Priority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface Task {
  id: string;
  title: string;
  description: string;
  effortHours: number;
  priority: Priority;
  dependencyIds?: string[];
  completed: boolean;
  missed?: boolean;
  dueDate?: string; // ISO date string
  isEssential?: boolean;
  isCriticalPath?: boolean;
  dropped?: boolean;
}

export interface TimelineProjection {
  scenario: 'Current Pace' | 'Delay Work' | 'AI Recommendations';
  description: string;
  probability: number;
}

export interface TaskDecision {
  taskId: string;
  action: 'KEEP' | 'DROP';
  reason: string;
}

export interface Goal {
  id: string;
  title: string;
  dueDate: string;
  tasks: Task[];
  riskScore: number;
  successProbability: number;
  advice: string;
  rescueActions?: string[];
  timelineProjections?: TimelineProjection[];
  replanReason?: string;
  previousRiskScore?: number;
  previousSuccessProbability?: number;
  hoursSaved?: number;
  taskDecisions?: TaskDecision[];
}

export interface DailyPlan {
  highestPriorityTaskId: string;
  dailyMessage: string;
  actionPlan: string[];
}

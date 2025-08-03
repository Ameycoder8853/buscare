
'use client';

import type { MaintenanceTask } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { format, isPast } from 'date-fns';

interface MaintenanceListProps {
  tasks: MaintenanceTask[];
  onTaskToggle?: (taskId: string, completed: boolean) => void;
  isReadOnly?: boolean;
}

export function MaintenanceList({ tasks, onTaskToggle, isReadOnly = false }: MaintenanceListProps) {
  const sortedTasks = [...tasks].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  if (sortedTasks.length === 0) {
    return <p className="text-sm text-muted-foreground p-4 text-center">No maintenance tasks scheduled.</p>;
  }

  return (
    <div className="space-y-2">
      {sortedTasks.map((task) => {
        const isOverdue = isPast(new Date(task.dueDate)) && !task.completed;
        return (
          <div
            key={task.id}
            className={cn(
              'flex items-center justify-between rounded-md p-3 transition-colors',
              task.completed ? 'bg-muted/50 text-muted-foreground' : 'bg-card hover:bg-muted/50',
              isOverdue && 'bg-destructive/10 border border-destructive/20'
            )}
          >
            <div className="flex items-center gap-3">
              <Checkbox
                id={`task-${task.id}`}
                checked={task.completed}
                onCheckedChange={(checked) => onTaskToggle?.(task.id, !!checked)}
                aria-label={`Mark task ${task.task} as complete`}
                disabled={!onTaskToggle || isReadOnly}
              />
              <div>
                <label
                  htmlFor={`task-${task.id}`}
                  className={cn(
                    'font-medium',
                    task.completed && 'line-through',
                    (!onTaskToggle || isReadOnly) && 'cursor-default'
                  )}
                >
                  {task.task}
                </label>
                <p className={cn('text-xs', isOverdue ? 'text-destructive font-medium' : 'text-muted-foreground')}>
                  Due: {format(new Date(task.dueDate), 'MMM dd, yyyy')}
                </p>
              </div>
            </div>
            <Badge
              variant={
                task.priority === 'High'
                  ? 'destructive'
                  : task.priority === 'Medium'
                  ? 'secondary'
                  : 'outline'
              }
              className={cn(task.completed && 'opacity-50')}
            >
              {task.priority}
            </Badge>
          </div>
        );
      })}
    </div>
  );
}

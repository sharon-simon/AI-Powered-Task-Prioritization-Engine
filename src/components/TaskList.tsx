import { Id } from "../../convex/_generated/dataModel";

interface Task {
  _id: Id<"tasks">;
  name: string;
  description?: string;
  assignee: string;
  deadline: number;
  estimatedHours: number;
  priority?: number;
  status: "pending" | "in_progress" | "completed" | "overdue";
  dependencies: string[];
  aiExplanation?: string;
}

interface TaskListProps {
  tasks: Task[];
  showPriority: boolean;
}

export function TaskList({ tasks, showPriority }: TaskListProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-100 text-green-800";
      case "in_progress": return "bg-blue-100 text-blue-800";
      case "overdue": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: number) => {
    if (priority >= 80) return "bg-red-500";
    if (priority >= 60) return "bg-orange-500";
    if (priority >= 40) return "bg-yellow-500";
    return "bg-green-500";
  };

  const formatDeadline = (deadline: number) => {
    const date = new Date(deadline);
    const now = new Date();
    const diffDays = Math.ceil((deadline - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return `${Math.abs(diffDays)} days overdue`;
    if (diffDays === 0) return "Due today";
    if (diffDays === 1) return "Due tomorrow";
    return `Due in ${diffDays} days`;
  };

  return (
    <div className="space-y-3">
      {tasks.map((task) => (
        <div key={task._id} className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="font-semibold text-gray-900">{task.name}</h3>
                {showPriority && task.priority && (
                  <div className="flex items-center gap-2">
                    <div 
                      className={`w-3 h-3 rounded-full ${getPriorityColor(task.priority)}`}
                    ></div>
                    <span className="text-sm font-medium text-gray-600">
                      {task.priority}/100
                    </span>
                  </div>
                )}
              </div>
              
              {task.description && (
                <p className="text-sm text-gray-600 mb-2">{task.description}</p>
              )}
              
              <div className="flex flex-wrap gap-2 text-xs">
                <span className={`px-2 py-1 rounded-full ${getStatusColor(task.status)}`}>
                  {task.status.replace('_', ' ')}
                </span>
                <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full">
                  👤 {task.assignee}
                </span>
                <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full">
                  ⏱️ {task.estimatedHours}h
                </span>
                <span className={`px-2 py-1 rounded-full ${
                  task.status === "overdue" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-700"
                }`}>
                  📅 {formatDeadline(task.deadline)}
                </span>
              </div>
              
              {task.dependencies.length > 0 && (
                <div className="mt-2">
                  <span className="text-xs text-gray-500">Dependencies: </span>
                  <span className="text-xs text-gray-700">
                    {task.dependencies.join(", ")}
                  </span>
                </div>
              )}
            </div>
          </div>
          
          {task.aiExplanation && (
            <div className="mt-3 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
              <div className="flex items-start gap-2">
                <span className="text-blue-600 text-sm">🤖</span>
                <p className="text-sm text-blue-800">{task.aiExplanation}</p>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

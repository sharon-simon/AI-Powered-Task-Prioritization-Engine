import { useState } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { FileUpload } from "./FileUpload";
import { TaskList } from "./TaskList";
import { BottleneckAlerts } from "./BottleneckAlerts";
import { toast } from "sonner";

interface Project {
  _id: Id<"projects">;
  name: string;
  description?: string;
  createdAt: number;
}

interface ProjectViewProps {
  project: Project;
  onBack: () => void;
}

export function ProjectView({ project, onBack }: ProjectViewProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const tasks = useQuery(api.tasks.listByProject, { projectId: project._id }) || [];
  const bottlenecks = useQuery(api.bottlenecks.listByProject, { projectId: project._id }) || [];
  const prioritizeTasks = useAction(api.tasks.prioritizeTasks);

  const handleAnalyze = async () => {
    if (tasks.length === 0) {
      toast.error("Please upload tasks first");
      return;
    }
    
    setIsAnalyzing(true);
    try {
      await prioritizeTasks({ projectId: project._id });
      toast.success("Tasks analyzed and prioritized!");
    } catch (error) {
      console.error("Analysis failed:", error);
      toast.error("Failed to analyze tasks");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const prioritizedTasks = tasks
    .filter(task => task.priority !== undefined)
    .sort((a, b) => (b.priority || 0) - (a.priority || 0));

  const unprioritizedTasks = tasks.filter(task => task.priority === undefined);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            ← Back
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
            {project.description && (
              <p className="text-gray-600 mt-1">{project.description}</p>
            )}
          </div>
        </div>
        
        <button
          onClick={handleAnalyze}
          disabled={isAnalyzing || tasks.length === 0}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
        >
          {isAnalyzing ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              Analyzing...
            </>
          ) : (
            <>
              🤖 Analyze with AI
            </>
          )}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-2xl font-bold text-blue-600">{tasks.length}</div>
          <div className="text-sm text-gray-600">Total Tasks</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-2xl font-bold text-green-600">{prioritizedTasks.length}</div>
          <div className="text-sm text-gray-600">Prioritized</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-2xl font-bold text-red-600">
            {tasks.filter(t => t.status === "overdue").length}
          </div>
          <div className="text-sm text-gray-600">Overdue</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-2xl font-bold text-orange-600">{bottlenecks.length}</div>
          <div className="text-sm text-gray-600">Bottlenecks</div>
        </div>
      </div>

      {/* File Upload */}
      {tasks.length === 0 && (
        <FileUpload projectId={project._id} />
      )}

      {/* Bottleneck Alerts */}
      {bottlenecks.length > 0 && (
        <BottleneckAlerts bottlenecks={bottlenecks} />
      )}

      {/* Task Lists */}
      {tasks.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          {prioritizedTasks.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Prioritized Tasks ({prioritizedTasks.length})
              </h2>
              <TaskList tasks={prioritizedTasks} showPriority={true} />
            </div>
          )}
          
          {unprioritizedTasks.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Unprioritized Tasks ({unprioritizedTasks.length})
              </h2>
              <TaskList tasks={unprioritizedTasks} showPriority={false} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

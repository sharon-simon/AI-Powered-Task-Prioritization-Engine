import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ProjectList } from "./ProjectList";
import { ProjectView } from "./ProjectView";
import { CreateProject } from "./CreateProject";
import { Id } from "../../convex/_generated/dataModel";

export function Dashboard() {
  const [selectedProjectId, setSelectedProjectId] = useState<Id<"projects"> | null>(null);
  const [showCreateProject, setShowCreateProject] = useState(false);
  
  const projects = useQuery(api.projects.list) || [];
  const selectedProject = useQuery(
    api.projects.get,
    selectedProjectId ? { projectId: selectedProjectId } : "skip"
  );

  if (showCreateProject) {
    return (
      <CreateProject
        onCancel={() => setShowCreateProject(false)}
        onSuccess={(projectId) => {
          setSelectedProjectId(projectId);
          setShowCreateProject(false);
        }}
      />
    );
  }

  if (selectedProjectId && selectedProject) {
    return (
      <ProjectView
        project={selectedProject}
        onBack={() => setSelectedProjectId(null)}
      />
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Projects</h1>
          <p className="text-gray-600 mt-2">
            Manage your projects and let AI prioritize your tasks
          </p>
        </div>
        <button
          onClick={() => setShowCreateProject(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 text-6xl mb-4">📋</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No projects yet</h3>
          <p className="text-gray-600 mb-6">Create your first project to get started</p>
          <button
            onClick={() => setShowCreateProject(true)}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Create Project
          </button>
        </div>
      ) : (
        <ProjectList
          projects={projects}
          onSelectProject={setSelectedProjectId}
        />
      )}
    </div>
  );
}

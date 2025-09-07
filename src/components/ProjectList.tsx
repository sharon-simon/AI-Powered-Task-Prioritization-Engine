import { Id } from "../../convex/_generated/dataModel";

interface Project {
  _id: Id<"projects">;
  name: string;
  description?: string;
  createdAt: number;
}

interface ProjectListProps {
  projects: Project[];
  onSelectProject: (projectId: Id<"projects">) => void;
}

export function ProjectList({ projects, onSelectProject }: ProjectListProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <div
          key={project._id}
          onClick={() => onSelectProject(project._id)}
          className="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow cursor-pointer"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {project.name}
          </h3>
          {project.description && (
            <p className="text-gray-600 text-sm mb-4 line-clamp-2">
              {project.description}
            </p>
          )}
          <div className="text-xs text-gray-500">
            Created {new Date(project.createdAt).toLocaleDateString()}
          </div>
        </div>
      ))}
    </div>
  );
}

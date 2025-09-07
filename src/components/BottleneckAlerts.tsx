import { Id } from "../../convex/_generated/dataModel";

interface Bottleneck {
  _id: Id<"bottlenecks">;
  type: "overdue" | "overloaded" | "dependency_conflict";
  description: string;
  severity: "low" | "medium" | "high";
  affectedTasks: string[];
}

interface BottleneckAlertsProps {
  bottlenecks: Bottleneck[];
}

export function BottleneckAlerts({ bottlenecks }: BottleneckAlertsProps) {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high": return "bg-red-50 border-red-200 text-red-800";
      case "medium": return "bg-orange-50 border-orange-200 text-orange-800";
      case "low": return "bg-yellow-50 border-yellow-200 text-yellow-800";
      default: return "bg-gray-50 border-gray-200 text-gray-800";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "overdue": return "⏰";
      case "overloaded": return "⚠️";
      case "dependency_conflict": return "🔗";
      default: return "❗";
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "overdue": return "Overdue Tasks";
      case "overloaded": return "Overloaded Team";
      case "dependency_conflict": return "Dependency Issues";
      default: return "Issue";
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
        🚨 Bottleneck Alerts
      </h2>
      
      <div className="grid gap-4">
        {bottlenecks.map((bottleneck) => (
          <div
            key={bottleneck._id}
            className={`p-4 rounded-lg border ${getSeverityColor(bottleneck.severity)}`}
          >
            <div className="flex items-start gap-3">
              <span className="text-xl">{getTypeIcon(bottleneck.type)}</span>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="font-semibold">{getTypeLabel(bottleneck.type)}</h3>
                  <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                    bottleneck.severity === "high" ? "bg-red-100 text-red-700" :
                    bottleneck.severity === "medium" ? "bg-orange-100 text-orange-700" :
                    "bg-yellow-100 text-yellow-700"
                  }`}>
                    {bottleneck.severity.toUpperCase()}
                  </span>
                </div>
                
                <p className="mb-3">{bottleneck.description}</p>
                
                {bottleneck.affectedTasks.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-1">Affected:</p>
                    <div className="flex flex-wrap gap-1">
                      {bottleneck.affectedTasks.map((task, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 text-xs bg-white/50 rounded border"
                        >
                          {task}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

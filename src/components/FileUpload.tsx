import { useState, useRef } from "react";
import { useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface FileUploadProps {
  projectId: Id<"projects">;
}

export function FileUpload({ projectId }: FileUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const generateUploadUrl = useAction(api.upload.generateUploadUrl);
  const processUploadedFile = useAction(api.upload.processUploadedFile);

  const handleFile = async (file: File) => {
    if (!file) return;
    
    const fileType = file.name.toLowerCase().endsWith('.json') ? 'json' : 
                    file.name.toLowerCase().endsWith('.csv') ? 'csv' : null;
    
    if (!fileType) {
      toast.error("Please upload a JSON or CSV file");
      return;
    }
    
    setIsUploading(true);
    
    try {
      // Generate upload URL
      const uploadUrl = await generateUploadUrl();
      
      // Upload file
      const result = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      
      if (!result.ok) {
        throw new Error("Upload failed");
      }
      
      const { storageId } = await result.json();
      
      // Process the uploaded file
      const processResult = await processUploadedFile({
        storageId,
        projectId,
        fileType,
      });
      
      toast.success(`Successfully imported ${processResult.tasksCreated} tasks!`);
      
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload file");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">Upload Task Data</h2>
      
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          dragActive 
            ? "border-blue-500 bg-blue-50" 
            : "border-gray-300 hover:border-gray-400"
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        {isUploading ? (
          <div className="space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600">Processing your file...</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-4xl">📁</div>
            <div>
              <p className="text-lg font-medium text-gray-900 mb-2">
                Drop your file here or click to browse
              </p>
              <p className="text-sm text-gray-600 mb-4">
                Supports JSON and CSV files with task data
              </p>
              <div className="space-x-3">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Choose File
                </button>
                <button
                  onClick={() => {
                    const data = [{"name":"Design System","assignee":"Sarah","deadline":"2024-02-20","estimatedHours":16,"dependencies":[]},{"name":"API Development","assignee":"Mike","deadline":"2024-02-25","estimatedHours":24,"dependencies":["Design System"]}];
                    const file = new File([JSON.stringify(data)], 'sample.json', {type: 'application/json'});
                    handleFile(file);
                  }}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                >
                  Try Sample
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.csv"
        onChange={handleFileSelect}
        className="hidden"
      />
      
      <div className="mt-6 space-y-4">
        <h3 className="font-medium text-gray-900">Expected File Format:</h3>
        
        <div className="grid md:grid-cols-2 gap-4 text-sm">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium mb-2">JSON Format:</h4>
            <pre className="text-xs text-gray-600 overflow-x-auto">
{`[
  {
    "name": "Task Name",
    "description": "Task description",
    "assignee": "John Doe",
    "deadline": "2024-02-15",
    "estimatedHours": 8,
    "dependencies": ["Other Task"]
  }
]`}
            </pre>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium mb-2">CSV Format:</h4>
            <pre className="text-xs text-gray-600 overflow-x-auto">
{`name,assignee,deadline,estimatedHours,dependencies
Task Name,John Doe,2024-02-15,8,Other Task
Another Task,Jane Smith,2024-02-20,4,`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

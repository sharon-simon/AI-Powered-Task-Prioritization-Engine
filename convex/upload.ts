import { action } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api } from "./_generated/api";

export const generateUploadUrl = action({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    
    return await ctx.storage.generateUploadUrl();
  },
});

export const processUploadedFile = action({
  args: {
    storageId: v.id("_storage"),
    projectId: v.id("projects"),
    fileType: v.union(v.literal("json"), v.literal("csv")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    
    // Get the file from storage
    const file = await ctx.storage.get(args.storageId);
    if (!file) throw new Error("File not found");
    
    const text = await file.text();
    let tasks = [];
    
    try {
      if (args.fileType === "json") {
        const data = JSON.parse(text);
        tasks = Array.isArray(data) ? data : data.tasks || [];

        // ✅ normalize deadlines (convert string -> timestamp)
        tasks = tasks.map((task: any) => ({
          ...task,
          deadline: typeof task.deadline === "string"
            ? new Date(task.deadline).getTime()
            : task.deadline
        }));
      } else if (args.fileType === "csv") {
        // Simple CSV parsing
        const lines = text.split('\n').filter(line => line.trim());
        const headers = lines[0].split(',').map(h => h.trim());
        
        tasks = lines.slice(1).map(line => {
          const values = line.split(',').map(v => v.trim());
          const task: any = {};
          
          headers.forEach((header, index) => {
            const value = values[index] || '';
            
            switch (header.toLowerCase()) {
              case 'name':
              case 'task':
              case 'title':
                task.name = value;
                break;
              case 'description':
              case 'desc':
                task.description = value;
                break;
              case 'assignee':
              case 'assigned_to':
              case 'owner':
                task.assignee = value;
                break;
              case 'deadline':
              case 'due_date':
                task.deadline = new Date(value).getTime();
                break;
              case 'estimated_hours':
              case 'hours':
              case 'effort':
                task.estimatedHours = parseFloat(value) || 1;
                break;
              case 'dependencies':
              case 'depends_on':
                task.dependencies = value ? value.split(';').map(d => d.trim()) : [];
                break;
            }
          });
          
          return task;
        });
      }
      
      // Validate and clean tasks
      const validTasks = tasks.filter((task: any) => 
        task.name && 
        task.assignee && 
        task.deadline &&
        !isNaN(task.deadline)
      ).map((task: any) => ({
        name: task.name,
        description: task.description || '',
        assignee: task.assignee,
        deadline: task.deadline,
        estimatedHours: task.estimatedHours || 1,
        dependencies: task.dependencies || [],
      }));
      
      if (validTasks.length === 0) {
        throw new Error("No valid tasks found in file");
      }
      
      // Create tasks in bulk
      await ctx.runMutation(api.tasks.bulkCreate, {
        projectId: args.projectId,
        tasks: validTasks,
      });
      
      return { success: true, tasksCreated: validTasks.length };
      
    } catch (error) {
      console.error("File processing error:", error);
      throw new Error(`Failed to process file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  },
});

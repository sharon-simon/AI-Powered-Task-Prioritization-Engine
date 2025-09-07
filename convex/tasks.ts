import { v } from "convex/values";
import { query, mutation, action } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api, internal } from "./_generated/api";

export const listByProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    
    return await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .collect();
  },
});

export const create = mutation({
  args: {
    projectId: v.id("projects"),
    name: v.string(),
    description: v.optional(v.string()),
    assignee: v.string(),
    deadline: v.number(),
    estimatedHours: v.number(),
    dependencies: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    
    // Check if project belongs to user
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found");
    }
    
    const now = Date.now();
    const status = args.deadline < now ? "overdue" : "pending";
    
    return await ctx.db.insert("tasks", {
      ...args,
      status,
      userId,
    });
  },
});

export const bulkCreate = mutation({
  args: {
    projectId: v.id("projects"),
    tasks: v.array(v.object({
      name: v.string(),
      description: v.optional(v.string()),
      assignee: v.string(),
      deadline: v.number(),
      estimatedHours: v.number(),
      dependencies: v.array(v.string()),
    })),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    
    // Check if project belongs to user
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found");
    }
    
    const now = Date.now();
    const taskIds = [];
    
    for (const task of args.tasks) {
      const status = task.deadline < now ? "overdue" : "pending";
      const taskId = await ctx.db.insert("tasks", {
        ...task,
        projectId: args.projectId,
        status,
        userId,
      });
      taskIds.push(taskId);
    }
    
    return taskIds;
  },
});

export const updatePriority = mutation({
  args: {
    taskId: v.id("tasks"),
    priority: v.number(),
    aiExplanation: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    
    const task = await ctx.db.get(args.taskId);
    if (!task || task.userId !== userId) {
      throw new Error("Task not found");
    }
    
    await ctx.db.patch(args.taskId, {
      priority: args.priority,
      aiExplanation: args.aiExplanation,
    });
  },
});

export const prioritizeTasks = action({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    
    // Get all tasks for the project
    const tasks = await ctx.runQuery(api.tasks.listByProject, { projectId: args.projectId });
    
    if (tasks.length === 0) return;
    
    // Prepare data for AI analysis
    const taskData = tasks.map(task => ({
      id: task._id,
      name: task.name,
      assignee: task.assignee,
      deadline: new Date(task.deadline).toISOString(),
      estimatedHours: task.estimatedHours,
      dependencies: task.dependencies,
      status: task.status,
    }));
    
    // Get team workload analysis
    const assigneeWorkload = tasks.reduce((acc, task) => {
      acc[task.assignee] = (acc[task.assignee] || 0) + task.estimatedHours;
      return acc;
    }, {} as Record<string, number>);
    
    const prompt = `
You are a project management AI assistant. Analyze the following tasks and provide prioritization with explanations.

Tasks:
${JSON.stringify(taskData, null, 2)}

Team Workload:
${JSON.stringify(assigneeWorkload, null, 2)}

For each task, provide:
1. Priority score (1-100, where 100 is highest priority)
2. Brief explanation (max 100 words) considering:
   - Deadline urgency
   - Dependencies
   - Team member workload
   - Task complexity (estimated hours)

Respond with a JSON array where each object has:
{
  "taskId": "task_id_here",
  "priority": number,
  "explanation": "explanation_here"
}
`;

    try {
      const response = await fetch(`${process.env.CONVEX_OPENAI_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.CONVEX_OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4.1-nano",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.3,
        }),
      });
      
      const data = await response.json();
      const aiResponse = data.choices[0].message.content;
      
      // Parse AI response
      const prioritizations = JSON.parse(aiResponse);
      
      // Update tasks with AI prioritization
      for (const prioritization of prioritizations) {
        await ctx.runMutation(api.tasks.updatePriority, {
          taskId: prioritization.taskId,
          priority: prioritization.priority,
          aiExplanation: prioritization.explanation,
        });
      }
      
      // Generate bottlenecks
      await ctx.runMutation(internal.bottlenecks.generateBottlenecks, {
        projectId: args.projectId,
      });
      
    } catch (error) {
      console.error("AI prioritization failed:", error);
      throw new Error("Failed to prioritize tasks with AI");
    }
  },
});

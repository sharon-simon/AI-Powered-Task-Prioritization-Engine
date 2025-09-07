import { v } from "convex/values";
import { query, internalMutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api } from "./_generated/api";

export const listByProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    
    return await ctx.db
      .query("bottlenecks")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .collect();
  },
});

export const generateBottlenecks = internalMutation({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    // Clear existing bottlenecks
    const existingBottlenecks = await ctx.db
      .query("bottlenecks")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
    
    for (const bottleneck of existingBottlenecks) {
      await ctx.db.delete(bottleneck._id);
    }
    
    // Get all tasks for analysis
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
    
    if (tasks.length === 0) return;
    
    const userId = tasks[0].userId;
    const now = Date.now();
    
    // 1. Find overdue tasks
    const overdueTasks = tasks.filter(task => task.deadline < now && task.status !== "completed");
    if (overdueTasks.length > 0) {
      await ctx.db.insert("bottlenecks", {
        projectId: args.projectId,
        type: "overdue",
        description: `${overdueTasks.length} task(s) are overdue and need immediate attention`,
        severity: overdueTasks.length > 3 ? "high" : overdueTasks.length > 1 ? "medium" : "low",
        affectedTasks: overdueTasks.map(t => t.name),
        userId,
      });
    }
    
    // 2. Find overloaded team members
    const assigneeWorkload = tasks.reduce((acc, task) => {
      if (task.status !== "completed") {
        acc[task.assignee] = (acc[task.assignee] || 0) + task.estimatedHours;
      }
      return acc;
    }, {} as Record<string, number>);
    
    const overloadedAssignees = Object.entries(assigneeWorkload)
      .filter(([_, hours]) => hours > 40) // More than 40 hours of work
      .map(([assignee, hours]) => ({ assignee, hours }));
    
    if (overloadedAssignees.length > 0) {
      await ctx.db.insert("bottlenecks", {
        projectId: args.projectId,
        type: "overloaded",
        description: `${overloadedAssignees.length} team member(s) are overloaded with work`,
        severity: overloadedAssignees.some(a => a.hours > 60) ? "high" : "medium",
        affectedTasks: overloadedAssignees.map(a => `${a.assignee} (${a.hours}h)`),
        userId,
      });
    }
    
    // 3. Find dependency conflicts
    const tasksByName = tasks.reduce((acc, task) => {
      acc[task.name] = task;
      return acc;
    }, {} as Record<string, typeof tasks[0]>);
    
    const dependencyConflicts = [];
    for (const task of tasks) {
      for (const depName of task.dependencies) {
        const depTask = tasksByName[depName];
        if (depTask && depTask.deadline >= task.deadline) {
          dependencyConflicts.push({
            task: task.name,
            dependency: depName,
            conflict: "Dependency has same or later deadline",
          });
        }
      }
    }
    
    if (dependencyConflicts.length > 0) {
      await ctx.db.insert("bottlenecks", {
        projectId: args.projectId,
        type: "dependency_conflict",
        description: `${dependencyConflicts.length} dependency conflict(s) detected`,
        severity: dependencyConflicts.length > 2 ? "high" : "medium",
        affectedTasks: dependencyConflicts.map(c => `${c.task} → ${c.dependency}`),
        userId,
      });
    }
  },
});

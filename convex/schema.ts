import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  projects: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    userId: v.id("users"),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),
  
  tasks: defineTable({
    projectId: v.id("projects"),
    name: v.string(),
    description: v.optional(v.string()),
    assignee: v.string(),
    deadline: v.number(),
    estimatedHours: v.number(),
    priority: v.optional(v.number()), // AI-generated priority score
    status: v.union(v.literal("pending"), v.literal("in_progress"), v.literal("completed"), v.literal("overdue")),
    dependencies: v.array(v.string()), // task names this task depends on
    aiExplanation: v.optional(v.string()), // AI explanation for priority
    userId: v.id("users"),
  }).index("by_project", ["projectId"])
    .index("by_user", ["userId"])
    .index("by_assignee", ["assignee"])
    .index("by_deadline", ["deadline"]),
    
  bottlenecks: defineTable({
    projectId: v.id("projects"),
    type: v.union(v.literal("overdue"), v.literal("overloaded"), v.literal("dependency_conflict")),
    description: v.string(),
    severity: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    affectedTasks: v.array(v.string()),
    userId: v.id("users"),
  }).index("by_project", ["projectId"])
    .index("by_user", ["userId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});

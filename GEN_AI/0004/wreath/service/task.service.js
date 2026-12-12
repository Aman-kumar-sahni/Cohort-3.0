import Task from "../task.model.js";

// ========================================
// CREATE TASK
// ========================================

export async function createTaskRecord({
  title,
  description,
  dueDate,
}) {
  const task = await Task.create({
    title,
    description,
    dueDate,
  });

  return task;
}


// ========================================
// GET TASKS
// ========================================

export async function getTasksRecord(status = "all") {
  const filter = {};

  if (status !== "all") {
    filter.status = status;
  }

  const tasks = await Task.find(filter).sort({
    createdAt: -1,
  });

  return tasks;
}


// ========================================
// UPDATE TASK
// ========================================

export async function updateTaskRecord(taskId, updates) {
  const updatedTask = await Task.findByIdAndUpdate(
    taskId,
    updates,
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  return updatedTask;
}
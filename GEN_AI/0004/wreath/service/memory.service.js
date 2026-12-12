import Memory from "../memory.model.js";


// CREATE OR UPDATE MEMORY

export async function saveMemory(category, key, value) {
  const memory = await Memory.findOneAndUpdate(
    { key },

    {
      category,
      value,
    },

    {
  returnDocument: "after",
      upsert: true,
      runValidators: true,
    }
  );

  return memory;
}


// GET ALL MEMORIES

export async function getAllMemories() {
  const memories = await Memory.find().sort({
    createdAt: 1,
  });

  return memories;
}


// GET MEMORY BY KEY

export async function getMemoryByKey(key) {
  const memory = await Memory.findOne({ key });

  return memory;
}


// DELETE MEMORY

export async function deleteMemory(key) {
  const memory = await Memory.findOneAndDelete({ key });

  return memory;
}


// DELETE ALL MEMORIES

export async function deleteAllMemories() {
  const result = await Memory.deleteMany({});

  return result;
}

// GET MEMORIES BY KEYS


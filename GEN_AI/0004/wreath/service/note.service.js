import Note from "../note.model.js";

// SEARCH NOTES
export async function searchNotesRecord(query, limit = 10) {
  const searchRegex = new RegExp(
    query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    "i"
  );

  const notes = await Note.find({
    $or: [
      { title: searchRegex },
      { content: searchRegex },
      { tags: searchRegex },
    ],
  })
    .sort({ createdAt: -1 })
    .limit(limit);

  return notes;
}
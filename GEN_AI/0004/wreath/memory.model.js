import mongoose from "mongoose";

const memorySchema = new mongoose.Schema(
  {
    category: {
      type: String,
      required: true,
      enum: [
        "personal",
        "learning",
        "career",
        "preference",
        "goal",
        "other",
      ],
    },

    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    value: {
      type: String,
      required: true,
      trim: true,
    },
  },

  {
    timestamps: true,
  }
);

const Memory = mongoose.model("Memory", memorySchema);

export default Memory;
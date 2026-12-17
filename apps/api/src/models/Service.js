import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    team: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },
    healthStatus: {
      type: String,
      enum: ["unknown", "healthy", "degraded", "failed"],
      default: "unknown",
    },
    seedReady: { type: Boolean, select: false },
    workspace: { type: String, index: true, select: false },
    expiresAt: { type: Date, expires: 0, select: false },
    isDemo: { type: Boolean, default: false },
    dependencies: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Service",
      },
    ],
  },
  { timestamps: true },
);

export const Service =
  mongoose.models.Service ?? mongoose.model("Service", serviceSchema);

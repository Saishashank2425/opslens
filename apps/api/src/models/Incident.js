import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    type: { type: String, required: true, maxlength: 50 },
    message: { type: String, required: true, maxlength: 250 },
    createdAt: { type: Date, required: true },
    changes: { type: mongoose.Schema.Types.Mixed },
  },
  { _id: false },
);

const incidentSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      immutable: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 5000, default: "" },
    severity: {
      type: String,
      required: true,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    status: {
      type: String,
      required: true,
      enum: ["open", "investigating", "resolved"],
      default: "open",
    },
    fingerprint: {
      type: String,
      required: true,
      immutable: true,
      trim: true,
      maxlength: 256,
    },
    occurrenceCount: { type: Number, required: true, min: 1, default: 1 },
    firstSeenAt: { type: Date, required: true },
    lastSeenAt: { type: Date, required: true },
    rootCause: { type: String, trim: true, maxlength: 5000, default: "" },
    resolutionNotes: { type: String, trim: true, maxlength: 5000, default: "" },
    resolvedAt: { type: Date, default: null },
    activity: { type: [activitySchema], default: [] },
  },
  { timestamps: true },
);

incidentSchema.index(
  { serviceId: 1, fingerprint: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["open", "investigating"] } },
  },
);
incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ createdAt: -1, _id: -1 });
incidentSchema.index({ serviceId: 1, createdAt: -1 });
incidentSchema.index({ resolvedAt: 1 });

export const Incident =
  mongoose.models.Incident ?? mongoose.model("Incident", incidentSchema);

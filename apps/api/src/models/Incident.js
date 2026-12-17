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

const remediationActionSchema = new mongoose.Schema(
  {
    playbookId: { type: String, required: true },
    isSimulation: { type: Boolean, default: true, immutable: true },
    title: { type: String, required: true },
    problemDescription: { type: String, required: true },
    recommendedAction: { type: String, required: true },
    riskLevel: { type: String, enum: ["low", "medium", "high"], required: true },
    requiredPermissions: { type: [String], default: [] },
    expectedRecoveryOutcome: { type: String, required: true },
    verificationSteps: { type: [String], default: [] },
    status: {
      type: String,
      enum: [
        "recommended",
        "approved",
        "rejected",
        "executed",
        "verified",
        "verification_failed",
      ],
      required: true,
    },
    decisionBy: { type: String, default: "" },
    outcome: { type: String, default: "" },
    recommendedAt: { type: Date, required: true },
    decidedAt: { type: Date, default: null },
    executedAt: { type: Date, default: null },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: false },
);

const incidentSchema = new mongoose.Schema(
  {
    workspace: { type: String, index: true, select: false },
    expiresAt: { type: Date, expires: 0, select: false },
    isDemo: { type: Boolean, default: false },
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
    remediationActions: { type: [remediationActionSchema], default: [] },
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

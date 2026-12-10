import mongoose from 'mongoose';

const apiKeySchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  environment: { type: String, enum: ['development', 'production'], required: true },
  prefix: { type: String, required: true, select: true },
  keyHash: { type: String, required: true, unique: true, select: false },
  expiresAt: { type: Date, default: null },
  revokedAt: { type: Date, default: null }
}, { timestamps: true, versionKey: false });

apiKeySchema.index({ project: 1, createdAt: -1 });
export const ApiKey = mongoose.models.ApiKey ?? mongoose.model('ApiKey', apiKeySchema);

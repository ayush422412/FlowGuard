import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
  description: { type: String, default: '', trim: true, maxlength: 500 }
}, { timestamps: true, versionKey: false });

projectSchema.index({ owner: 1, createdAt: -1 });
export const Project = mongoose.models.Project ?? mongoose.model('Project', projectSchema);

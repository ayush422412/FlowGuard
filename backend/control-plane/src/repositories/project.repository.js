import { Project } from '../models/project.model.js';

export function createProject(owner, data) {
  return Project.create({ ...data, owner });
}

export function findProjectsByOwner(owner) {
  return Project.find({ owner }).sort({ createdAt: -1 });
}

export function findProjectByOwner(id, owner) {
  return Project.findOne({ _id: id, owner });
}

export function updateProjectByOwner(id, owner, changes) {
  return Project.findOneAndUpdate({ _id: id, owner }, changes, { new: true, runValidators: true });
}

export function deleteProjectByOwner(id, owner) {
  return Project.findOneAndDelete({ _id: id, owner });
}

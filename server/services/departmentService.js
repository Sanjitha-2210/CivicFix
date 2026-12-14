import Assignment from '../models/Assignment.js';
import Complaint from '../models/Complaint.js';
import Department, { DEFAULT_DEPARTMENTS } from '../models/Department.js';

function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listDepartments({ activeOnly } = {}) {
  const filter =
    activeOnly === 'true' || activeOnly === true ? { isActive: true } : {};
  return Department.find(filter).sort({ name: 1 });
}

export async function createDepartment({ name, code, description = '' }) {
  const trimmedName = name.trim();
  const normalizedCode = code.trim().toUpperCase();

  const existing = await Department.findOne({
    $or: [
      { name: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i') },
      { code: normalizedCode },
    ],
  });

  if (existing) {
    const isCodeDup = existing.code === normalizedCode;
    throw createHttpError(
      isCodeDup
        ? 'A department with this code already exists'
        : 'A department with this name already exists',
      409
    );
  }

  return Department.create({
    name: trimmedName,
    code: normalizedCode,
    description: typeof description === 'string' ? description.trim() : '',
    isActive: true,
  });
}

export async function seedDefaultDepartments() {
  const created = [];
  for (const dept of DEFAULT_DEPARTMENTS) {
    const existing = await Department.findOne({
      $or: [
        { name: new RegExp(`^${escapeRegex(dept.name)}$`, 'i') },
        { code: dept.code },
      ],
    });
    if (!existing) {
      const doc = await Department.create(dept);
      created.push(doc);
    }
  }
  const all = await Department.find({}).sort({ name: 1 });
  return { createdCount: created.length, departments: all };
}

export async function updateDepartment(id, { name, code, description, isActive }) {
  const department = await Department.findById(id);
  if (!department) {
    throw createHttpError('Department not found', 404);
  }

  if (typeof name === 'string' && name.trim().length >= 2) {
    const trimmedName = name.trim();
    const duplicateName = await Department.findOne({
      _id: { $ne: id },
      name: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i'),
    });
    if (duplicateName) {
      throw createHttpError('A department with this name already exists', 409);
    }
    department.name = trimmedName;
  }

  if (typeof code === 'string' && code.trim().length >= 2) {
    const normalizedCode = code.trim().toUpperCase();
    const duplicateCode = await Department.findOne({
      _id: { $ne: id },
      code: normalizedCode,
    });
    if (duplicateCode) {
      throw createHttpError('A department with this code already exists', 409);
    }
    department.code = normalizedCode;
  }

  if (typeof description === 'string') {
    department.description = description.trim();
  }

  if (typeof isActive === 'boolean') {
    department.isActive = isActive;
  }

  await department.save();
  return department;
}

export async function deleteDepartment(id) {
  const department = await Department.findById(id);
  if (!department) {
    throw createHttpError('Department not found', 404);
  }

  const [hasComplaints, hasAssignments] = await Promise.all([
    Complaint.exists({ assignedDepartment: id }),
    Assignment.exists({
      $or: [{ department: id }, { previousDepartment: id }],
    }),
  ]);

  if (hasComplaints || hasAssignments) {
    throw createHttpError(
      'Cannot delete a department that has existing complaint assignments. Deactivate it instead.',
      409
    );
  }

  await Department.deleteOne({ _id: id });
  return { deletedId: id };
}

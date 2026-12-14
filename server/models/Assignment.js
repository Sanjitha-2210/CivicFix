import mongoose from 'mongoose';

export const ASSIGNMENT_STATUSES = ['Active', 'Reassigned', 'Completed'];

const officerRecordSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: [100, 'Officer name cannot exceed 100 characters'],
      default: '',
    },
    designation: {
      type: String,
      trim: true,
      maxlength: [100, 'Designation cannot exceed 100 characters'],
      default: '',
    },
    contact: {
      type: String,
      trim: true,
      maxlength: [50, 'Contact cannot exceed 50 characters'],
      default: '',
    },
  },
  { _id: false }
);

const assignmentSchema = new mongoose.Schema(
  {
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true,
    },
    previousDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    previousOfficer: {
      type: officerRecordSchema,
      default: null,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    officer: {
      type: officerRecordSchema,
      required: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'Assignment note cannot exceed 500 characters'],
      default: '',
    },
    assignmentStatus: {
      type: String,
      enum: ASSIGNMENT_STATUSES,
      default: 'Active',
    },
    assignedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

assignmentSchema.index({ complaint: 1, assignedAt: -1 });

const Assignment = mongoose.model('Assignment', assignmentSchema);

export default Assignment;

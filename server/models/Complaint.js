import mongoose from 'mongoose';

export const COMPLAINT_CATEGORIES = [
  'pothole',
  'garbage',
  'water leakage',
  'drainage',
  'streetlight',
  'public property damage',
  'other',
];

export const COMPLAINT_STATUSES = [
  'Reported',
  'Submitted',
  'Under Review',
  'Acknowledged',
  'Assigned',
  'In Progress',
  'On Hold',
  'Resolved',
  'Verified',
  'Closed',
  'Reopened',
  'Rejected',
];

export const MAX_STATUS_NOTE_LENGTH = 500;

export const VALID_STATUS_TRANSITIONS = {
  Reported: ['Under Review', 'Acknowledged', 'Assigned', 'In Progress', 'On Hold', 'Rejected'],
  Submitted: ['Under Review', 'Acknowledged', 'Assigned', 'In Progress', 'On Hold', 'Rejected'],
  'Under Review': ['Acknowledged', 'Assigned', 'In Progress', 'On Hold', 'Rejected'],
  Acknowledged: ['Assigned', 'In Progress', 'On Hold', 'Resolved', 'Rejected'],
  Assigned: ['In Progress', 'On Hold', 'Resolved', 'Rejected'],
  'In Progress': ['On Hold', 'Resolved', 'Assigned', 'Rejected'],
  'On Hold': ['In Progress', 'Assigned', 'Resolved', 'Rejected'],
  Resolved: [],
  Verified: ['Closed', 'Reopened'],
  Closed: ['Reopened'],
  Reopened: ['Under Review', 'Assigned', 'In Progress', 'Rejected'],
  Rejected: [],
};

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [
        MAX_STATUS_NOTE_LENGTH,
        `Status note cannot exceed ${MAX_STATUS_NOTE_LENGTH} characters`,
      ],
      default: '',
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Image URL cannot exceed 500 characters'],
      default: '',
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const responsibleOfficerSchema = new mongoose.Schema(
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

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: COMPLAINT_CATEGORIES,
        message: 'Invalid complaint category',
      },
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      minlength: [3, 'Location must be at least 3 characters'],
      maxlength: [250, 'Location cannot exceed 250 characters'],
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Image URL cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Reported',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    resolutionNote: {
      type: String,
      trim: true,
      maxlength: [
        MAX_STATUS_NOTE_LENGTH,
        `Resolution note cannot exceed ${MAX_STATUS_NOTE_LENGTH} characters`,
      ],
      default: '',
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [
        MAX_STATUS_NOTE_LENGTH,
        `Rejection reason cannot exceed ${MAX_STATUS_NOTE_LENGTH} characters`,
      ],
      default: '',
    },
    assignedDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    assignedOfficer: {
      type: responsibleOfficerSchema,
      default: null,
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    progressRemarks: {
      type: String,
      trim: true,
      maxlength: [
        MAX_STATUS_NOTE_LENGTH,
        `Progress remarks cannot exceed ${MAX_STATUS_NOTE_LENGTH} characters`,
      ],
      default: '',
    },
    progressImageUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Progress image URL cannot exceed 500 characters'],
      default: '',
    },
    afterImageUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'After-completion image URL cannot exceed 500 characters'],
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    verificationNote: {
      type: String,
      trim: true,
      maxlength: [
        MAX_STATUS_NOTE_LENGTH,
        `Verification note cannot exceed ${MAX_STATUS_NOTE_LENGTH} characters`,
      ],
      default: '',
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    media: {
      type: [
        new mongoose.Schema(
          {
            publicId: {
              type: String,
              trim: true,
              default: '',
            },
            resourceType: {
              type: String,
              trim: true,
              default: 'image',
            },
            format: {
              type: String,
              trim: true,
              default: '',
            },
            bytes: {
              type: Number,
              default: 0,
            },
            width: {
              type: Number,
              default: 0,
            },
            height: {
              type: Number,
              default: 0,
            },
            mediaCategory: {
              type: String,
              enum: ['citizen', 'progress', 'resolution'],
              required: true,
            },
            uploadedBy: {
              type: mongoose.Schema.Types.ObjectId,
              ref: 'User',
              required: true,
            },
            uploadedAt: {
              type: Date,
              default: Date.now,
            },
            legacyUrl: {
              type: String,
              trim: true,
              default: '',
            },
          },
          { _id: true }
        ),
      ],
      default: [],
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

complaintSchema.index({ reportedBy: 1, createdAt: -1 });
complaintSchema.index({ status: 1, category: 1, createdAt: -1 });
complaintSchema.index({ assignedDepartment: 1, status: 1, updatedAt: -1 });
complaintSchema.index({
  complaintId: 'text',
  title: 'text',
  description: 'text',
  location: 'text',
});

const Complaint = mongoose.model('Complaint', complaintSchema);

export default Complaint;

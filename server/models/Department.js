import mongoose from 'mongoose';

export const DEFAULT_DEPARTMENTS = [
  {
    name: 'Roads and Infrastructure',
    code: 'ROADS',
    description: 'Road repairs, potholes, pavements, and public civil works.',
  },
  {
    name: 'Water Supply',
    code: 'WATER',
    description: 'Pipeline leaks, water pressure, and municipal water supply.',
  },
  {
    name: 'Electricity',
    code: 'ELEC',
    description: 'Public power lines, transformers, and electrical hazards.',
  },
  {
    name: 'Sanitation and Waste Management',
    code: 'SANIT',
    description: 'Garbage collection, overflowing bins, and street cleaning.',
  },
  {
    name: 'Public Health',
    code: 'HEALTH',
    description: 'Vector control, sanitation hazards, and public hygiene.',
  },
  {
    name: 'Street Lighting',
    code: 'LIGHT',
    description: 'Broken streetlights, dark zones, and pole maintenance.',
  },
  {
    name: 'Drainage',
    code: 'DRAIN',
    description: 'Stormwater drains, sewer blockages, and waterlogging.',
  },
  {
    name: 'General Administration',
    code: 'GEN',
    description: 'General municipal and public property issues.',
  },
];

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Department name must be at least 2 characters'],
      maxlength: [100, 'Department name cannot exceed 100 characters'],
    },
    code: {
      type: String,
      required: [true, 'Department code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Department code must be at least 2 characters'],
      maxlength: [20, 'Department code cannot exceed 20 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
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

const Department = mongoose.model('Department', departmentSchema);

export default Department;

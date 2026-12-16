const mongoose = require('mongoose');

const REGIONS = [
  'Almaty Region',
  'Almaty City',
  'East Kazakhstan',
  'Akmola',
  'Mangystau',
  'Turkistan',
  'Karaganda',
  'Zhetysu',
  'Pavlodar',
];
const DIFFICULTIES = ['easy', 'moderate', 'hard'];
const SEASONS = ['spring', 'summer', 'autumn', 'winter', 'all year'];

const trailSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Trail name is required'],
      trim: true,
      unique: true,
      minlength: [3, 'Name must be at least 3 characters'],
      maxlength: [80, 'Name must be at most 80 characters'],
    },
    region: {
      type: String,
      required: [true, 'Region is required'],
      enum: { values: REGIONS, message: 'Choose a region from the list' },
    },
    difficulty: {
      type: String,
      required: [true, 'Difficulty is required'],
      enum: { values: DIFFICULTIES, message: 'Difficulty must be easy, moderate or hard' },
    },
    lengthKm: {
      type: Number,
      required: [true, 'Length is required'],
      min: [0.5, 'Length must be at least 0.5 km'],
      max: [200, 'Length must be at most 200 km'],
    },
    elevationGainM: {
      type: Number,
      required: [true, 'Elevation gain is required'],
      min: [0, 'Elevation gain cannot be negative'],
      max: [5000, 'Elevation gain must be at most 5000 m'],
    },
    durationHours: {
      type: Number,
      required: [true, 'Duration is required'],
      min: [0.5, 'Duration must be at least 0.5 hours'],
      max: [100, 'Duration must be at most 100 hours'],
    },
    bestSeason: {
      type: String,
      enum: { values: SEASONS, message: 'Choose a season from the list' },
      default: 'all year',
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [1500, 'Description must be at most 1500 characters'],
    },
    latitude: {
      type: Number,
      required: [true, 'Latitude is required'],
      min: [-90, 'Latitude must be between -90 and 90'],
      max: [90, 'Latitude must be between -90 and 90'],
    },
    longitude: {
      type: Number,
      required: [true, 'Longitude is required'],
      min: [-180, 'Longitude must be between -180 and 180'],
      max: [180, 'Longitude must be between -180 and 180'],
    },
    image: { type: String, default: '' }, // uploaded file name in public/uploads, or a full https link (seed data)
    // Reference to the user who added the trail (read with populate())
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Denormalised values, recalculated whenever a review changes.
    // They let MongoDB sort the list by rating without a join.
    avgRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Speeds up the most common list sorts
trailSchema.index({ avgRating: -1 });
trailSchema.index({ createdAt: -1 });

trailSchema.statics.REGIONS = REGIONS;
trailSchema.statics.DIFFICULTIES = DIFFICULTIES;
trailSchema.statics.SEASONS = SEASONS;

module.exports = mongoose.model('Trail', trailSchema);

const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    trail: { type: mongoose.Schema.Types.ObjectId, ref: 'Trail', required: [true, 'Trail is required'] },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'User is required'] },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
      validate: { validator: Number.isInteger, message: 'Rating must be a whole number' },
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title must be at most 100 characters'],
    },
    text: {
      type: String,
      required: [true, 'Review text is required'],
      trim: true,
      minlength: [10, 'Review must be at least 10 characters'],
      maxlength: [800, 'Review must be at most 800 characters'],
    },
    visitDate: {
      type: Date,
      required: [true, 'Visit date is required'],
      validate: {
        validator: (d) => d <= new Date(),
        message: 'Visit date cannot be in the future',
      },
    },
  },
  { timestamps: true }
);

// One review per user per trail
reviewSchema.index({ trail: 1, user: 1 }, { unique: true });

// Recalculate avgRating and reviewCount on the Trail with an aggregation.
// Called by the review controller after create, update and delete
// (updateOne/deleteOne do not run document middleware, so we call it explicitly).
reviewSchema.statics.updateTrailStats = async function (trailId) {
  const Trail = mongoose.model('Trail');
  const [stats] = await this.aggregate([
    { $match: { trail: new mongoose.Types.ObjectId(trailId) } },
    { $group: { _id: '$trail', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Trail.findByIdAndUpdate(trailId, {
    avgRating: stats ? Math.round(stats.avg * 10) / 10 : 0,
    reviewCount: stats ? stats.count : 0,
  });
};

module.exports = mongoose.model('Review', reviewSchema);

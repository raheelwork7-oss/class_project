import mongoose from 'mongoose'

const courseSchema = new mongoose.Schema(
  {
    courseName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    instructor: { type: String, required: true, trim: true, maxlength: 120 },
    duration: { type: String, required: true, trim: true, maxlength: 60 },
    level: { type: String, required: true, enum: ['Beginner', 'Intermediate', 'Advanced'] },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    price: { type: Number, required: true, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
)

courseSchema.index({ courseName: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } })

export default mongoose.model('Course', courseSchema)

import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, select: false },
    isVerified: { type: Boolean, default: false },
    oauthProviders: {
      googleId: { type: String },
      githubId: { type: String },
    },
    tokenVersion: { type: Number, default: 0, select: false },
    otpHash: { type: String, select: false },
    otpExpiresAt: { type: Date, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpiresAt: { type: Date, select: false },
  },
  { timestamps: true },
)

userSchema.index({ 'oauthProviders.googleId': 1 }, { unique: true, sparse: true })
userSchema.index({ 'oauthProviders.githubId': 1 }, { unique: true, sparse: true })

export default mongoose.model('User', userSchema)

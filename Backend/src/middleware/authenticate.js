import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'

export default asyncHandler(async (request, _response, next) => {
  const token = request.cookies?.nexus_token
  if (!token) throw new ApiError(401, 'Please sign in to continue.')

  let payload
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    throw new ApiError(401, 'Your session is invalid or expired. Please sign in again.')
  }

  const user = await User.findById(payload.sub).select('name email isVerified +tokenVersion')
  if (!user || !user.isVerified || payload.ver !== user.tokenVersion) {
    throw new ApiError(401, 'Your account is unavailable. Please sign in again.')
  }
  request.user = user
  next()
})

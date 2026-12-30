import Course from '../models/Course.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { escapeRegex, validateCourse } from '../utils/validation.js'

export const getCourses = asyncHandler(async (request, response) => {
  const page = Number(request.query.page || 1)
  const limit = Number(request.query.limit || 100)
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new ApiError(400, 'Page must be positive and limit must be between 1 and 100.')
  }

  const [courses, total] = await Promise.all([
    Course.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('createdBy', 'name'),
    Course.countDocuments(),
  ])
  response.json({ courses, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

export const getCourseByName = asyncHandler(async (request, response) => {
  const courseName = request.params.courseName.trim()
  if (!courseName) throw new ApiError(400, 'Course name is required.')
  const course = await Course.findOne({
    courseName: new RegExp(`^${escapeRegex(courseName)}$`, 'i'),
  }).populate('createdBy', 'name')
  if (!course) throw new ApiError(404, 'Course not found.')
  response.json({ course })
})

export const getCourseById = asyncHandler(async (request, response) => {
  const course = await Course.findById(request.params.id).populate('createdBy', 'name')
  if (!course) throw new ApiError(404, 'Course not found.')
  response.json({ course })
})

export const addCourse = asyncHandler(async (request, response) => {
  const courseData = validateCourse(request.body)
  if (typeof courseData === 'string') throw new ApiError(400, courseData)
  const course = await Course.create({ ...courseData, createdBy: request.user.id })
  response.status(201).json({ course })
})

export const updateCourse = asyncHandler(async (request, response) => {
  const courseData = validateCourse(request.body)
  if (typeof courseData === 'string') throw new ApiError(400, courseData)
  const course = await Course.findById(request.params.id)
  if (!course) throw new ApiError(404, 'Course not found.')
  if (course.createdBy.toString() !== request.user.id) {
    throw new ApiError(403, 'Only the course creator can update this course.')
  }

  Object.assign(course, courseData)
  await course.save()
  response.json({ course })
})

export const deleteCourse = asyncHandler(async (request, response) => {
  const course = await Course.findById(request.params.id)
  if (!course) throw new ApiError(404, 'Course not found.')
  if (course.createdBy.toString() !== request.user.id) {
    throw new ApiError(403, 'Only the course creator can delete this course.')
  }
  await course.deleteOne()
  response.json({ message: 'Course deleted successfully.' })
})

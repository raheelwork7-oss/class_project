export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function isPassword(value) {
  return typeof value === 'string' && value.length >= 8 && value.length <= 128
}

export function validateCourse(input) {
  const fields = ['courseName', 'description', 'instructor', 'duration', 'level', 'category', 'price']
  const output = {}
  for (const field of fields) {
    if (input[field] !== undefined) output[field] = input[field]
  }

  if (typeof output.courseName !== 'string' || output.courseName.trim().length < 2 || output.courseName.trim().length > 120) {
    return 'Course name must be between 2 and 120 characters.'
  }
  if (typeof output.description !== 'string' || output.description.trim().length < 10 || output.description.trim().length > 5000) {
    return 'Description must be between 10 and 5000 characters.'
  }
  if (typeof output.instructor !== 'string' || output.instructor.trim().length < 2 || output.instructor.trim().length > 120) {
    return 'Instructor must be between 2 and 120 characters.'
  }
  if (typeof output.duration !== 'string' || output.duration.trim().length < 1 || output.duration.trim().length > 60) {
    return 'Duration is required and must be at most 60 characters.'
  }
  if (!['Beginner', 'Intermediate', 'Advanced'].includes(output.level)) {
    return 'Level must be Beginner, Intermediate, or Advanced.'
  }
  if (typeof output.category !== 'string' || output.category.trim().length < 2 || output.category.trim().length > 80) {
    return 'Category must be between 2 and 80 characters.'
  }
  if (!Number.isFinite(Number(output.price)) || Number(output.price) < 0) {
    return 'Price must be a non-negative number.'
  }
  output.courseName = output.courseName.trim()
  output.description = output.description.trim()
  output.instructor = output.instructor.trim()
  output.duration = output.duration.trim()
  output.category = output.category.trim()
  output.price = Number(output.price)
  return output
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

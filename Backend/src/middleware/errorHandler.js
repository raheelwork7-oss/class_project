import ApiError from '../utils/ApiError.js'

export function notFound(_request, _response, next) {
  next(new ApiError(404, 'Route not found.'))
}

export function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return
  if (error.code === 11000) {
    response.status(409).json({ message: 'A record with this value already exists.' })
    return
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    response.status(400).json({ message: 'The submitted data is invalid.' })
    return
  }

  const status = Number.isInteger(error.status) ? error.status : 500
  if (status === 500) console.error('Request failed:', error.message)
  response.status(status).json({
    message: status === 500 ? 'An unexpected server error occurred.' : error.message,
  })
}

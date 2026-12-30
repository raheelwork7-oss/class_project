import { Router } from 'express'
import authenticate from '../middleware/authenticate.js'
import {
  addCourse,
  deleteCourse,
  getCourseById,
  getCourseByName,
  getCourses,
  updateCourse,
} from '../controllers/courseController.js'

const router = Router()

router.get('/', getCourses)
router.get('/id/:id', authenticate, getCourseById)
router.get('/:courseName', getCourseByName)
router.post('/', authenticate, addCourse)
router.put('/:id', authenticate, updateCourse)
router.delete('/:id', authenticate, deleteCourse)

export default router

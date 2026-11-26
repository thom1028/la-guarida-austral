const { Router } = require('express');
const router = Router();
const { 
  getEmployees, 
  getEmployeeById, 
  createEmployee, 
  updateEmployee, 
  deleteEmployee 
} = require('../controllers/employeeController');
const { verifyToken } = require('../middleware/authMiddleware');


router.get('/', verifyToken, getEmployees);
router.get('/:id', verifyToken, getEmployeeById);
router.post('/', verifyToken, createEmployee);
router.put('/:id', verifyToken, updateEmployee);
router.delete('/:id', verifyToken, deleteEmployee);

module.exports = router;
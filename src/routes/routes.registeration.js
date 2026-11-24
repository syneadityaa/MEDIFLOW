const express = require('express')
const { registerUser } = require('../controllers/controllers.registeration');
const { writeFile } = require('fs/promises');

const router = express.Router()

router.post("/register",registerUser)

module.exports = router 
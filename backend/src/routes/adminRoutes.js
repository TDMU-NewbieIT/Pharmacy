const express = require("express");
const router = express.Router();

const restrictTo = require("../middleware/restrictTo"); 
const userController = require("../controllers/userController"); 
const adminController = require("../controllers/adminController"); 

router.use(userController.protect); 

router.get("/stats", 
    restrictTo(['admin', 'employee']), 
    adminController.getUserStats
);

router
    .route("/")
    .get(
        restrictTo(['admin', 'employee']),
        adminController.getUsers
    )
    .post(
        restrictTo(['admin', 'employee']),
        adminController.createUser
    );

router
    .route("/:id")
    .get(
        restrictTo(['admin', 'employee']),
        adminController.getUserById 
    ) 
    .put(
        restrictTo(['admin', 'employee']),
        adminController.updateUser
    )
    .delete(
        restrictTo(['admin', 'employee']), 
        adminController.deleteUser
    );

module.exports = router;
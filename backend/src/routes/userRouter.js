const express = require("express");
const router = express.Router();

const uploadAvatar = require("../middleware/uploadAvatar");
const userController = require("../controllers/userController");
const restrictTo = require("../middleware/restrictTo");
const adminController = require("../controllers/adminController");

router.post("/register", userController.register);
router.post("/login", userController.login);
router.post("/logout", userController.logout);
router.post("/google-sync", userController.syncGoogleUserSession);
router.post("/github-sync", userController.syncGitHubUserSession);
router.post("/forgot", userController.forgot);
router.post("/reset-password", userController.resetPassword);

router.get("/me", userController.protect, userController.me);

router.get(
  "/",
  userController.protect,
  restrictTo(["admin", "employee"]),
  adminController.getUsers
);

router.delete(
  "/admin/batch",
  userController.protect,
  restrictTo(["admin"]),
  adminController.batchDeleteUsers
);

router.post(
  "/admin/batch",
  userController.protect,
  restrictTo(["admin"]),
  adminController.batchUpdateUsers
);


router.put("/me", userController.protect, userController.updateProfile);
router.put("/update-password", userController.protect, userController.changePassword);

router.put(
  "/me/avatar",
  userController.protect,
  uploadAvatar.single("avatar"),
  userController.updateAvatar
);

module.exports = router;

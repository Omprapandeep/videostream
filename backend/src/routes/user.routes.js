import express from 'express';
import {registerUser,loginUser,getprofile,updateProfile,updateAccount,updateAvatar,updateCoverImage,removeAvatar,removeCoverImage,changePassword,getchannel,checkHandle} from '../controllers/user.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';
import {uploadAvatar,uploadCoverImage,handleupload} from '../middlewares/imageUpload.middleware.js';

const router = express.Router();

router.post("/register",registerUser);
router.post("/login",loginUser);
router.get("/profile",authMiddleware,getprofile);
router.put("/profile",authMiddleware,updateProfile);

//new
router.patch("/update-account",authMiddleware,updateAccount);
router.patch("/update-avatar",authMiddleware,handleupload(uploadAvatar.single("avatar")),updateAvatar);
router.patch("/update-cover-image",authMiddleware,handleupload(uploadCoverImage.single("coverImage")),updateCoverImage);
router.delete("/remove-avatar",authMiddleware,removeAvatar);
router.delete("/remove-cover-image",authMiddleware,removeCoverImage);
router.patch("/change-password",authMiddleware,changePassword);
router.get("/check-handle/:handle", authMiddleware, checkHandle);

// new: public channel (no auth)
router.get("/channel/:id", getchannel);
export default router;

// Method	Purpose	Example
// GET	Retrieve data	Get user profile
// POST	Create new data / perform an action	Register user
// PUT	Replace an entire resource	Replace user profile
// PATCH	Partially update existing data	Update profile picture
// DELETE	Delete data	Delete a video
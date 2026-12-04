import multer from "multer";
import {CloudinaryStorage} from "multer-storage-cloudinary";
import cloudinary from "../config/cloudinary.js";

const makeImageUpload = (folder,transformation)=>multer({
    storage:new CloudinaryStorage({
        cloudinary,
        params:{
            folder,
            resource_type:"image",
            allowed_formats:["jpg","jpeg","png"],
            transformation
        },
    }),
    limits:{fileSize: 5 * 1024 * 1024},//5MB
    fileFilter: (req, file, cb) => {
      if (["image/jpeg", "image/png","image/jpg", "image/webp"].includes(file.mimetype)) cb(null, true);
      else cb(new Error("Only JPG, PNG or WEBP images are allowed"));
    },
})

export const uploadAvatar = makeImageUpload("vibe/avatars",[{width: 400, height: 400, crop: "fill",gravity:"face"}]);
export const uploadCoverImage = makeImageUpload("vibe/coverImages",[{width: 1600, height: 400, crop: "fill"}]);

export const handleupload =(mw)=>(req,res,next)=>{
    console.log("handleupload middleware called");
    mw(req,res,(err)=>{
        if(err){
            console.log("upload error:", err);     
            return res.status(400).json({message: err.message});
        }
        console.log("upload successful:", req.file?.path);
        next();
    });
}
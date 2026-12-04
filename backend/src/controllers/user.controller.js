import User from "../models/user.model.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import Video from "../models/video.model.js";
import Like from "../models/likes.model.js";
import Subscription from "../models/subscription.model.js";
import mongoose from "mongoose";
import cloudinary from "../config/cloudinary.js";



export const registerUser = async (req, res) => {
    try {
        // 1️⃣ Basic validation
        const { username, email, password } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        // 2️⃣ Check if user already exists
        const existingUser = await User.findOne({
            $or: [{ email }, { username }]
        })


        if (existingUser) {
            return res.status(400).json({
                message: "User already exists"
            });
        }

        // 3️⃣ Hash password
        const salt = await bcrypt.genSalt(10);
        //added in front of password to make it more secure
        //if two users have same password then it will be different in database
        const hashedPassword = await bcrypt.hash(password, salt);

        // 3️⃣ Create user
        const user = await User.create({
            username,
            email,
            password: hashedPassword
        });

        const userresponse = user.toObject();
        delete userresponse.password;

        return res.status(201).json({
            message: "User registered successfully",
            user: userresponse
        });

    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
}

export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        //find user by email
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: "no user found with this email" });
        }

        //compare password
        const ismatch = await bcrypt.compare(password, user.password);
        if (!ismatch) {
            return res.status(400).json({ message: "Invalid password" });
        }

        //create token
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

        // 5️⃣ Remove password from response
        const userResponse = user.toObject();
        delete userResponse.password;

        return res.status(200).json({
            message: "Login successful",
            token,
            user: userResponse
        });

    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
}


export const getprofile = async (req, res) => {

    try {
        const user = await User.findById(req.user._id).select("-password");//to remove password from response
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        const videos = await Video.find({ owner: req.user._id });

        const totalViews = videos.reduce((sum, v) => sum + (v.views || 0), 0);

        const videoids= videos.map(v=>v._id);
        const totalLikes = await Like.countDocuments({video:{$in:videoids}});
        const subscribers = await Subscription.countDocuments({channel: req.user._id});

        res.json({
            user,
            stats:{
                totalvideos:videos.length,
                totalViews,
                totalLikes,
                subscribers
            }
        });



    } catch (err) {
        res.status(500).json({ message: "serrorr" });
    }

}

export const updateProfile = async ( req,res)=>{
    try{
      
        const {username,currentPassword,newPassword} = req.body;

        const user = await User.findById(req.user._id);

        if(username && username !== user.username){
            const taken = await User.find({username});
            if(taken.length > 0)return res.status(400).json({message:"Username already taken"});
            user.username = username;
        }

        if(newPassword){
            if(!currentPassword){
                return res.status(400).json({message:"Current password is required to set new password"});
            }
            const ismatch = await bcrypt.compare(currentPassword, user.password);
            if(!ismatch){
                return res.status(400).json({message:"Current password is incorrect"});
            }
            user.password = await bcrypt.hash(newPassword, await bcrypt.genSalt(10));
        }

        await user.save();
        const updatedUser = await User.findById(req.user._id).select("-password");
        res.json({message:"Profile updated successfully",user:updatedUser});
        

    }catch(err){
        res.status(500).json({ message: "Server error" });
    }
}
//.......................
const RESERVED =["admin", "api", "channel", "myprofile", "vibe", "support", "settings", "login", "register"];
const HANDLE_RE = /^[a-z0-9_]{3,20}$/;
const LINK_KEYS = ["instagram", "github", "linkedin", "website"];

const isHttps =(v)=>{try{const url = new URL(v);return url.protocol === "https:";}catch(e){return false;}};
const destroyimage = async (public_id)=>{
    if(!public_id)return;
    try{
        if(public_id){
            await cloudinary.uploader.destroy(public_id);
        }
    }catch(err){
        console.error("Error destroying image:", err);
    }
};
const safeuser = (user)=>{const u = user.toObject();delete u.password;return u;};

export const updateAccount = async (req,res)=>{
    try{
        const {username,handle,bio,socialLinks} = req.body;
        const user = await User.findById(req.user._id);
        if(!user)return res.status(404).json({message:"User not found"});
        if(username && username.trim() !== user.username){
            const name = username.trim();
            if(name.length < 3 || name.length > 30){
                return res.status(400).json({message:"Username must be between 3 and 30 characters"});
            }
            if(await User.findOne({username:name,_id:{$ne:user._id}})){
                return res.status(400).json({message:"Username already taken"});
            }
            user.username = name;
        }

        if(handle && handle.trim() !== user.handle){
            const h = handle.trim().toLowerCase().replace(/^@/, "");
            if(h===""){
                user.handle = "";
            }
            else{
                if(!HANDLE_RE.test(h)){
                    return res.status(400).json({message:"Handle must be 3-20 characters long and can only contain lowercase letters, numbers, and underscores"});
                }
                if(RESERVED.includes(h)){
                    return res.status(400).json({message:"This handle is reserved and cannot be used"});
                }
                if(await User.findOne({handle:h,_id:{$ne:user._id}})){
                    return res.status(400).json({message:"Handle already taken"});
                }
                user.handle = h;
            }
        }

        //bio
        if(bio && bio.trim() !== user.bio){
            if(bio.length > 500){
                return res.status(400).json({message:"Bio cannot exceed 500 characters"});
            }
            user.bio = bio.trim();
        }
        await user.save();
        res.json({message:"Account updated successfully",user:safeuser(user)});


    }catch(err){
        res.status(500).json({message:"Server error"});
   }
};

const makeImageupdater = (field)=> async (req,res)=>{
    if(!req.file)return res.status(400).json({message:"No file uploaded"});
    try{
        const user = await User.findById(req.user._id);
        if(!user)return res.status(404).json({message:"User not found"});
        const oldid = user[field]?.public_id;
        user[field] = {url:req.file.path,public_id:req.file.filename};
        await user.save();
        await destroyimage(oldid); // delete old image only after save succeeds
        res.json({message:`${field} updated successfully`,user:safeuser(user)});
    }catch(err){
        return res.status(500).json({message:"Server error"});
    }
};

const makeImageRemover = (field) => async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const oldId = user[field]?.public_id;
    user[field] = { url: "", public_id: "" };
    await user.save();
    await destroyimage(oldId);
    res.json({ message: `${field} removed`, user: safeuser(user) });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

export const updateAvatar = makeImageupdater("avatar");
export const updateCoverImage = makeImageupdater("coverImage");
export const removeAvatar = makeImageRemover("avatar");
export const removeCoverImage = makeImageRemover("coverImage");

export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword ,confirmPassword} = req.body;
        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({ message: "All password fields are required" });
        }
        if(newPassword.length < 8){return res.status(400).json({message:"New password must be at least 8 characters long"});}
        if(newPassword !== confirmPassword){return res.status(400).json({message:"New passwords do not match"});}
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        if(!await bcrypt.compare(currentPassword, user.password)){
            return res.status(400).json({ message: "Current password is incorrect" });
        }
        user.password = await bcrypt.hash(newPassword, await bcrypt.genSalt(10));
        await user.save();
        res.json({ message: "Password updated successfully" });
    }catch(err){
        res.status(500).json({ message: "Server error" });
    }
};

//public only safe fiels not email.pasword

export const getchannel = async (req,res)=>{
    try{
        const {id} = req.params;
        if(!mongoose.Types.ObjectId.isValid(id)){
            return res.status(400).json({message:"Invalid user id"});
        }
        const channel = await User.findById(id).select("username handle avatar coverImage bio socialLinks createdAt");
        if(!channel)return res.status(404).json({message:"Channel not found"});
        const [totalvideos,subscribers] = await Promise.all([
            Video.countDocuments({owner:id}),
            Subscription.countDocuments({channel:id})
        ]);
        res.json({channel,stats:{totalvideos,subscribers}});
    }catch(err){
        res.status(500).json({message:"Server error"});
    }
};

export const checkHandle = async (req, res) => {
  const h = (req.params.handle || "").toLowerCase();
  if (!HANDLE_RE.test(h) || RESERVED.includes(h)) return res.json({ available: false });
  const taken = await User.findOne({ handle: h, _id: { $ne: req.user._id } });
  res.json({ available: !taken });
};
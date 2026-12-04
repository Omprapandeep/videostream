import mongoose from "mongoose";

const imageSchema = {
  url:{type: String,default: ""},
  public_id:{type: String,default: ""}
}

const userSchema = new mongoose.Schema({
     username: {
      type: String,
      required: true,
      unique: true
    },
    email: {
      type: String,
      required: true,
      unique: true
    },
    password: {
      type: String,
      required: true
    },

    avatar: imageSchema,
    coverImage: imageSchema,
    bio:{type: String,maxlength:500,default:""},
    //spare=existing user without handle won't be able to clash unique handle with new user
    handle: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    socialLinks: {
      instagram: { type: String, default: "" },
      github: { type: String, default: "" },
      linkedin: { type: String, default: "" },
      website: { type: String, default: "" },
    },

},{timestamps:true});

const User = mongoose.model("User", userSchema);

export default User;
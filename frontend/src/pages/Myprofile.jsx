import React, { useEffect, useState, useRef } from "react";
import api from "../services/api";
import {
  FaFilm, FaEye, FaHeart, FaUser,
  FaEdit, FaLock, FaCheck, FaTimes,
  FaCalendarAlt, FaEnvelope,
  FaCamera, FaTrash, FaGithub, FaInstagram, FaLinkedin, FaGlobe, // ✦ NEW
} from "react-icons/fa";
import { FiUpload } from "react-icons/fi";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
import ImageLightbox from "../components/ImageLightbox";   // ✦ NEW
// ✦ NEW
/* ─────────────────────────────────────────
   Small reusable pieces
───────────────────────────────────────── */
//new
const HANDLE_RE = /^[a-z0-9_]{3,20}$/;
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB, same as backend

const Divider = () => (
  <div
    className="my-8"
    style={{ borderTop: "0.5px solid rgba(124,58,237,0.15)" }}
  />
);

const Label = ({ children }) => (
  <label className="block text-[11px] uppercase tracking-widest text-white/35 mb-1.5">
    {children}
  </label>
);

const GlassInput = ({ type = "text", ...props }) => (
  <input
    type={type}
    {...props}
    className="w-full px-3.5 py-2.5 rounded-[10px] text-[13px] text-white
      placeholder-white/20 outline-none transition-all duration-200"
    style={{
      background: "rgba(255,255,255,0.05)",
      border: "0.5px solid rgba(255,255,255,0.10)",
    }}
    onFocus={e => {
      e.target.style.border = "0.5px solid rgba(124,58,237,0.55)";
      e.target.style.background = "rgba(124,58,237,0.08)";
      e.target.style.boxShadow = "0 0 0 3px rgba(124,58,237,0.08)";
    }}
    onBlur={e => {
      e.target.style.border = "0.5px solid rgba(255,255,255,0.10)";
      e.target.style.background = "rgba(255,255,255,0.05)";
      e.target.style.boxShadow = "none";
    }}
  />
);

// ✦ NEW: textarea matching GlassInput (add next to your other helpers)
const GlassTextarea = (props) => (
  <textarea
    {...props}
    className="w-full px-3.5 py-2.5 rounded-[10px] text-[13px] text-white
      placeholder-white/20 outline-none transition-all duration-200 resize-none"
    style={{ background: "rgba(255,255,255,0.05)", border: "0.5px solid rgba(255,255,255,0.10)" }}
    onFocus={e => {
      e.target.style.border = "0.5px solid rgba(124,58,237,0.55)";
      e.target.style.background = "rgba(124,58,237,0.08)";
    }}
    onBlur={e => {
      e.target.style.border = "0.5px solid rgba(255,255,255,0.10)";
      e.target.style.background = "rgba(255,255,255,0.05)";
    }}
  />
);


const SaveBtn = ({ onClick, loading, label }) => (
  <button
    onClick={onClick}
    disabled={loading}
    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13px]
      font-medium text-white transition-all hover:opacity-85 disabled:opacity-50 cursor-pointer"
    style={{
      background: "linear-gradient(135deg, #7c3aed, #22c55e)",
      boxShadow: "0 2px 16px rgba(124,58,237,0.28)",
    }}
  >
    <FaCheck size={11} />
    {loading ? "Saving..." : label}
  </button>
);

const FeedbackMsg = ({ msg, isError }) => msg ? (
  <span className={`text-xs flex items-center gap-1.5 ${isError ? "text-red-400" : "text-green-400"}`}>
    {isError ? <FaTimes size={10} /> : <FaCheck size={10} />}
    {msg}
  </span>
) : null;

const SectionHeader = ({ icon, title }) => (
  <div className="flex items-center gap-2.5 mb-5">
    <div
      className="w-7 h-7 rounded-lg flex items-center justify-center"
      style={{
        background: "rgba(124,58,237,0.15)",
        border: "0.5px solid rgba(124,58,237,0.30)",
      }}
    >
      <span className="text-purple-400">{icon}</span>
    </div>
    <h2 className="text-white/70 text-[11px] font-medium uppercase tracking-widest">
      {title}
    </h2>
  </div>
);

/* ─────────────────────────────────────────
   Main Page
───────────────────────────────────────── */

const MyProfile = () => {
  const { updateUser, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(null);
  // username
  const [form, setForm] = useState({ username: "", bio: "", instagram: "", github: "", linkedin: "", website: "", handle: "" });
  const [handleStatus, setHandleStatus] = useState("idle"); // idle | checking | available | taken | invalid
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveMsg, setSaveMsg] = useState({ text: "", error: false });
  const setField = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  // password
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMsg, setPwdMsg] = useState({ text: "", error: false });

  // ✦ NEW: images
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [coverBusy, setCoverBusy] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [imgMsg, setImgMsg] = useState({ text: "", error: false });
  const avatarInput = useRef(null);
  const coverInput = useRef(null);

  // State / Ref	Stores	Purpose
  // form	Profile fields	Manage all text inputs
  // handleStatus	Handle status	Check username/handle availability
  // saveLoading	Boolean	Show profile-saving progress
  // saveMsg	Message object	Show profile save result
  // avatarBusy	Boolean	Track avatar upload
  // coverBusy	Boolean	Track cover upload
  // avatarPreview	Temporary URL	Preview selected avatar
  // coverPreview	Temporary URL	Preview selected cover
  // imgMsg	Message object	Show image upload result
  // avatarInput	DOM reference	Open avatar file picker
  // coverInput	DOM reference	Open cover file picker

  useEffect(() => {
    if (!authLoading) {
      fetchProfile();
    }
  }, [authLoading]);

  const fetchProfile = async () => {
    try {
      const res = await api.get("/users/profile");
      const u = res.data.user;
      setProfile(res.data.user);
      setStats(res.data.stats);
      setForm({
        username: u.username,
        bio: u.bio || "",
        instagram: u.socialLinks?.instagram || "",
        github: u.socialLinks?.github || "",
        linkedin: u.socialLinks?.linkedin || "",
        website: u.socialLinks?.website || "",
        handle: u.handle || ""
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  //live @handle availability check
  useEffect(() => {
    if (!profile) return;
    const h = form.handle.trim().toLowerCase().replace(/^@/, "");

    // ✦ CHANGED: "," → "||" (and profile.handle may be undefined)
    if (h === "" || h === (profile.handle || "")) {
      setHandleStatus("idle");
      return;
    }

    // ✦ NEW: your HANDLE_RE was defined but never used
    if (!HANDLE_RE.test(h)) {
      setHandleStatus("invalid");
      return;
    }

    setHandleStatus("checking");   // ✦ NEW
    const t = setTimeout(async () => {
      try {
        const res = await api.get(`/users/check-handle/${h}`);
        setHandleStatus(res.data.available ? "available" : "taken");
      } catch (err) {
        console.error(err);
        setHandleStatus("idle");   // ✦ CHANGED: was "error", which has no message in your UI
      }
    }, 500);
    return () => clearTimeout(t);
  }, [form.handle, profile]);
  const flashImg = (text, error = false) => {
    setImgMsg({ text, error });
    setTimeout(() => setImgMsg({ text: "", error: false }), 3000);
  }

  // field = "avatar" | "coverImage" (must match backend multer field names)
  const uploadImage = async (file, field) => {
    if (!file) return;
    const isAvatar = field === "avatar";
    const setBusy = isAvatar ? setAvatarBusy : setCoverBusy;
    const setPreview = isAvatar ? setAvatarPreview : setCoverPreview;
    if (!ALLOWED_TYPES.includes(file.type)) return flashImg("Only JPG, PNG or WEBP allowed.", true);
    if (file.size > MAX_SIZE) return flashImg("Image must be under 5 MB.", true);

    const previewUrl = URL.createObjectURL(file);
    setPreview(previewUrl);
    try {
      setBusy(true);
      const body = new FormData();
      body.append(field, file);
      const res = await api.patch(isAvatar ? "/users/update-avatar" : "/users/update-cover-image", body);
      updateUser({ [field]: res.data.user[field] }); // sync navbar etc
      setProfile(res.data.user);
      flashImg(isAvatar ? "Profile photo updated!" : "Banner updated!");
    } catch (err) {
      console.error(err);
      flashImg(err.response?.data?.message || "Upload failed.", true);
    } finally {
      setBusy(false);
      setPreview(null);
      URL.revokeObjectURL(previewUrl); // free memory
    }
  }

  const removeImage = async (field) => {
    const isAvatar = field === "avatar";
    try {
      (isAvatar ? setAvatarBusy : setCoverBusy)(true);
      const res = await api.delete(isAvatar ? "/users/remove-avatar" : "/users/remove-cover-image");
      setProfile(res.data.user);
      updateUser({ [field]: res.data.user[field] });
      flashImg(isAvatar ? "Profile photo removed." : "Banner removed.");
    } catch (err) {
      flashImg(err.response?.data?.message || "Failed to remove.", true);
    } finally {
      (isAvatar ? setAvatarBusy : setCoverBusy)(false);
    }
  };

  const handleProfileSave = async () => {
    if (!form.username.trim()) return;
    if (handleStatus === "taken" || handleStatus === "invalid") {
      setSaveMsg({ text: "Fix the handle first.", error: true });
      return;
    }
    try {
      setSaveLoading(true);
      const res = await api.patch("/users/update-account", {
        username: form.username,
        handle: form.handle,
        bio: form.bio,
        socialLinks: {
          instagram: form.instagram, github: form.github,
          linkedin: form.linkedin, website: form.website,
        },
      });
      setProfile(res.data.user);
      updateUser({ username: res.data.user.username, handle: res.data.user.handle });
      setSaveMsg({ text: "Profile saved!", error: false });
    } catch (err) {
      setSaveMsg({ text: err.response?.data?.message || "Failed to save.", error: true });
    } finally {
      setSaveLoading(false);
      setTimeout(() => setSaveMsg({ text: "", error: false }), 3000);
    }
  };

  const handlePasswordUpdate = async () => {
    if (!currentPwd || !newPwd || !confirmPwd) {
      setPwdMsg({ text: "Fill all fields.", error: true });
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdMsg({ text: "New passwords don't match.", error: true });
      return;
    }
    if (newPwd.length < 8) {
      setPwdMsg({ text: "Password must be 8+ characters.", error: true });
      return;
    }
    try {
      setPwdLoading(true);
      await api.patch("/users/change-password", {
        currentPassword: currentPwd,
        newPassword: newPwd,
        confirmPassword: confirmPwd
      });
      setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
      setPwdMsg({ text: "Password changed!", error: false });
    } catch (err) {
      setPwdMsg({ text: err.response?.data?.message || "Failed.", error: true });
    } finally {
      setPwdLoading(false);
      setTimeout(() => setPwdMsg({ text: "", error: false }), 3000);
    }
  };

  /* ── Loading ── */
  if (authLoading || loading) return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div
          className="w-10 h-10 rounded-full border-2 border-purple-500/30 border-t-purple-500 animate-spin"
        />
        <p className="text-white/25 text-sm">Loading profile...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0f]">


      {/* ── Hero Banner ── */}
      <div
        className="h-40 w-full relative overflow-hidden"   // ✦ CHANGED: h-30 → h-40
        style={{ borderBottom: "0.5px solid rgba(124,58,237,0.20)" }}
      >

        {/* ✦ NEW: show uploaded banner, else your existing animated banner */}
        {(coverPreview || profile?.coverImage?.url) ? (
          <img
            src={coverPreview || profile.coverImage.url}
            alt="banner"
            onClick={() => setPreview(coverPreview || profile.coverImage.url)}   // ✦ NEW
            className="absolute inset-0 w-full h-full object-cover cursor-zoom-in" // ✦ CHANGED
          />
        ) : (
          <>
            {/* ⬇ keep your existing base gradient, 3 orbs, scanline and VIBE watermark here, unchanged */}
            {/* Base gradient */}
            <div
              className="absolute inset-0"
              style={{
                background: "linear-gradient(135deg, #0a0a0f 0%, #1a0a2e 40%, #0d1f0d 100%)",
              }}
            />

            {/* Animated orbs */}
            <div
              className="absolute w-64 h-64 rounded-full opacity-30"
              style={{
                background: "radial-gradient(circle, #7c3aed 0%, transparent 70%)",
                top: "-80px",
                left: "-40px",
                animation: "orb1 8s ease-in-out infinite",
              }}
            />
            <div
              className="absolute w-48 h-48 rounded-full opacity-20"
              style={{
                background: "radial-gradient(circle, #22c55e 0%, transparent 70%)",
                top: "-60px",
                right: "10%",
                animation: "orb2 6s ease-in-out infinite",
              }}
            />
            <div
              className="absolute w-40 h-40 rounded-full opacity-15"
              style={{
                background: "radial-gradient(circle, #a855f7 0%, transparent 70%)",
                bottom: "-60px",
                left: "40%",
                animation: "orb3 10s ease-in-out infinite",
              }}
            />

            {/* Scanline texture */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.012) 2px, rgba(255,255,255,0.012) 4px)",
              }}
            />

          </>
        )}

        {/* Bottom fade into page */}
        <div
          className="absolute bottom-0 left-0 right-0 h-12"
          style={{
            background: "linear-gradient(to bottom, transparent, #0a0a0f)",
          }}
        />




        {/* Vibe watermark text */}
        <div
          className="absolute left-6 top-1/2 -translate-y-1/2 text-[80px] font-black select-none pointer-events-none"
          style={{
            color: "rgba(124,58,237,0.08)",
            WebkitTextStroke: "1px rgba(124,58,237,0.12)",
            letterSpacing: "-4px",
          }}
        >
          VIBE
        </div>
        {/* ✦ NEW: banner controls */}
        <div className="absolute top-3 right-4 z-10 flex gap-2">
          <button
            onClick={() => coverInput.current.click()}
            disabled={coverBusy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] text-white cursor-pointer disabled:opacity-50"
            style={{ background: "rgba(0,0,0,0.55)", border: "0.5px solid rgba(255,255,255,0.15)", backdropFilter: "blur(6px)" }}
          >
            <FaCamera size={11} /> {coverBusy ? "Uploading..." : "Change banner"}
          </button>
          {profile?.coverImage?.url && (
            <button
              onClick={() => removeImage("coverImage")}
              disabled={coverBusy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] cursor-pointer disabled:opacity-50"
              style={{ background: "rgba(0,0,0,0.55)", border: "0.5px solid rgba(248,113,113,0.35)", color: "#f87171", backdropFilter: "blur(6px)" }}
            >
              <FaTrash size={11} /> Remove
            </button>
          )}
        </div>
        <input
          ref={coverInput} type="file" accept="image/jpeg,image/png,image/webp" hidden
          onChange={e => { uploadImage(e.target.files[0], "coverImage"); e.target.value = ""; }}
        />

      </div>



      <div className="max-w-3xl mx-auto z-100 px-4 md:px-6">

        {/* ── Avatar row (overlaps banner) ── */}
        <div className="flex items-end justify-between  -mt-12 mb-6">
          {/* ✦ CHANGED: real avatar + always-visible camera badge (works on mobile too) */}
          {/* <div
            className="w-20 z-50 h-20 rounded-2xl flex items-center justify-center
              text-3xl font-bold text-white shrink-0 ring-4"
            style={{
              background: "linear-gradient(135deg, #7c3aed, #22c55e)",
              boxShadow: "0 0 40px rgba(124,58,237,0.40)",
              ringColor: "#0a0a0f",
              outline: "4px solid #0a0a0f",
            }}
          >
            {profile?.username?.charAt(0).toUpperCase()}
          </div> */}
          <div className="relative shrink-0">
            <div
              className={profile?.avatar?.url ? "cursor-zoom-in" : ""}   // ✦ NEW
              onClick={() => (avatarPreview || profile?.avatar?.url) && setPreview(avatarPreview || profile.avatar.url)}
            >
              <Avatar
                src={avatarPreview || profile?.avatar?.url}
                name={profile?.username}
                size={96}
                style={{ boxShadow: "0 0 40px rgba(124,58,237,0.40)", outline: "4px solid #0a0a0f" }}
              />  {/* unchanged */}
            </div>
            {avatarBusy && (
              <div className="absolute inset-0 rounded-full flex items-center justify-center bg-black/55">
                <div className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              </div>
            )}
            <button
              onClick={() => avatarInput.current.click()}
              disabled={avatarBusy}
              className="absolute bottom-0 right-0 w-8 h-8 rounded-full flex items-center justify-center text-white cursor-pointer"
              style={{ background: "linear-gradient(135deg,#7c3aed,#22c55e)", border: "3px solid #0a0a0f" }}
            >
              <FaCamera size={12} />
            </button>
            <input
              ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp" hidden
              onChange={e => { uploadImage(e.target.files[0], "avatar"); e.target.value = ""; }}
            />
          </div>

          {/* Upload shortcut */}
          <Link
            to="/upload"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-[13px]
              font-medium text-white transition-all hover:opacity-85 mb-1"
            style={{
              background: "linear-gradient(135deg, #22c55e, #16a34a)",
              boxShadow: "0 2px 16px rgba(34,197,94,0.25)",
            }}
          >
            <FiUpload size={13} />
            Upload
          </Link>
        </div>

        {/* ── Name + meta ── */}
        <div className="mb-6">
          <h1 className="text-white text-2xl font-semibold tracking-tight">
            {profile?.username}
          </h1>
          {/* ✦ NEW: handle, bio, remove-photo link, image feedback */}
          {profile?.handle && <p className="text-purple-300/70 text-sm mt-0.5">@{profile.handle}</p>}
          {profile?.bio && <p className="text-white/55 text-[13px] mt-3 max-w-xl whitespace-pre-line">{profile.bio}</p>}
          <div className="flex items-center gap-3 mt-2">
            {profile?.avatar?.url && (
              <button onClick={() => removeImage("avatar")} className="text-[12px] text-red-400/80 hover:text-red-400 cursor-pointer">
                Remove photo
              </button>
            )}
            <FeedbackMsg msg={imgMsg.text} isError={imgMsg.error} />
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2">
            <span className="flex items-center gap-1.5 text-white/35 text-[12px]">
              <FaEnvelope size={10} />
              {profile?.email}
            </span>
            <span className="flex items-center gap-1.5 text-white/35 text-[12px]">
              <FaCalendarAlt size={10} />
              Joined {new Date(profile?.createdAt).toLocaleDateString("en-US", {
                year: "numeric", month: "long", day: "numeric"
              })}
            </span>
          </div>
        </div>

        {/* ── Stats ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-2">
          {[
            { icon: <FaFilm size={15} />, label: "Videos", value: stats?.totalvideos ?? 0 },
            { icon: <FaEye size={15} />, label: "Total Views", value: stats?.totalViews ?? 0 },
            { icon: <FaHeart size={15} />, label: "Total Likes", value: stats?.totalLikes ?? 0 },
            { icon: <FaUser size={15} />, label: "Subscribers", value: stats?.subscribers ?? 0 },
          ].map(s => (
            <div
              key={s.label}
              className="flex flex-col items-center justify-center py-4 rounded-2xl gap-1.5 transition-all duration-200 hover:-translate-y-0.5"
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "0.5px solid rgba(124,58,237,0.15)",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = "rgba(124,58,237,0.35)";
                e.currentTarget.style.background = "rgba(124,58,237,0.07)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = "rgba(124,58,237,0.15)";
                e.currentTarget.style.background = "rgba(255,255,255,0.03)";
              }}
            >
              <span className="text-purple-400">{s.icon}</span>
              <span className="text-white text-xl font-semibold">{s.value.toLocaleString()}</span>
              <span className="text-white/30 text-[11px]">{s.label}</span>
            </div>
          ))}
        </div>

        <Divider />

        {/* ── Edit Username ── */}
        {/* <div className="mb-2">
          <SectionHeader icon={<FaEdit size={12} />} title="Edit profile" />
          <div className="flex flex-col gap-3">
            <div>
              <Label>New Username</Label>
              <GlassInput
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter new username"
                onKeyDown={e => { if (e.key === "Enter") handleUsernameUpdate(); }}
              />
            </div>
            <div className="flex items-center gap-3">
              <SaveBtn
                onClick={handleUsernameUpdate}
                loading={usernameLoading}
                label="Save Username"
              />
              <FeedbackMsg msg={usernameMsg.text} isError={usernameMsg.error} />
            </div>
          </div>
        </div> */}
        {/* ✦ CHANGED: was "Edit Username" */}
        <div className="mb-2">
          <SectionHeader icon={<FaEdit size={12} />} title="Edit Profile" />
          <div className="flex flex-col gap-4">

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Username</Label>
                <GlassInput value={form.username} onChange={setField("username")} placeholder="Username" maxLength={30} />
              </div>
              <div>
                <Label>Handle</Label>
                <GlassInput value={form.handle} onChange={setField("handle")} placeholder="@yourhandle" maxLength={21} />
                {handleStatus !== "idle" && (
                  <p className={`text-[11px] mt-1 ${handleStatus === "available" ? "text-green-400" : handleStatus === "checking" ? "text-white/40" : "text-red-400"}`}>
                    {{
                      checking: "Checking...", available: "✓ Available", taken: "Already taken",
                      invalid: "3-20 chars: letters, numbers, underscore"
                    }[handleStatus]}
                  </p>
                )}
              </div>
            </div>

            <div>
              <Label>Bio</Label>
              <GlassTextarea rows={3} maxLength={500} value={form.bio} onChange={setField("bio")} placeholder="Tell viewers about your channel" />
              <p className="text-[11px] text-white/25 mt-1 text-right">{form.bio.length}/500</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><Label><FaInstagram className="inline mr-1" size={11} />Instagram</Label>
                <GlassInput value={form.instagram} onChange={setField("instagram")} placeholder="https://instagram.com/..." /></div>
              <div><Label><FaGithub className="inline mr-1" size={11} />GitHub</Label>
                <GlassInput value={form.github} onChange={setField("github")} placeholder="https://github.com/..." /></div>
              <div><Label><FaLinkedin className="inline mr-1" size={11} />LinkedIn</Label>
                <GlassInput value={form.linkedin} onChange={setField("linkedin")} placeholder="https://linkedin.com/in/..." /></div>
              <div><Label><FaGlobe className="inline mr-1" size={11} />Website</Label>
                <GlassInput value={form.website} onChange={setField("website")} placeholder="https://..." /></div>
            </div>

            <div className="flex items-center gap-3">
              <SaveBtn onClick={handleProfileSave} loading={saveLoading} label="Save Profile" />
              <FeedbackMsg msg={saveMsg.text} isError={saveMsg.error} />
            </div>
          </div>
        </div>

        <Divider />

        {/* ── Change Password ── */}
        <div className="mb-10">
          <SectionHeader icon={<FaLock size={12} />} title="Change Password" />
          <div className="flex flex-col gap-3">

            <div>
              <Label>Current Password</Label>
              <GlassInput
                type="password"
                value={currentPwd}
                onChange={e => setCurrentPwd(e.target.value)}
                placeholder="Enter current password"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>New Password</Label>
                <GlassInput
                  type="password"
                  value={newPwd}
                  onChange={e => setNewPwd(e.target.value)}
                  placeholder="New password"
                />
              </div>
              <div>
                <Label>Confirm New Password</Label>
                <GlassInput
                  type="password"
                  value={confirmPwd}
                  onChange={e => setConfirmPwd(e.target.value)}
                  placeholder="Confirm password"
                  onKeyDown={e => { if (e.key === "Enter") handlePasswordUpdate(); }}
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <SaveBtn
                onClick={handlePasswordUpdate}
                loading={pwdLoading}
                label="Change Password"
              />
              <FeedbackMsg msg={pwdMsg.text} isError={pwdMsg.error} />
            </div>

          </div>
        </div>

      </div>
      {preview && <ImageLightbox src={preview} onClose={() => setPreview(null)} />}
    </div>
  );
};

export default MyProfile;
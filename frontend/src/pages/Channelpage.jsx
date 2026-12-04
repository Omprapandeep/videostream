import React from 'react'
import { useParams } from 'react-router-dom'
import { useState, useEffect } from 'react'
import api from '../services/api'
import { useNavigate } from 'react-router-dom'
import Avatar from '../components/Avatar'   // ✦ NEW
import ImageLightbox from '../components/ImageLightbox'   // ✦ NEW
const Channelpage = () => {
    const navigate = useNavigate();
    const { userId } = useParams();

    const [videos, setvideos] = useState([]);
    const [channel, setchannel] = useState(null);
    const [stats, setstats] = useState(null);
    const [activeTab, setactiveTab] = useState("videos");
    const [previewImage, setpreviewImage] = useState(null);   // ✦ NEW: for image lightbox
    useEffect(() => {
        fetchChannelVideos();
        fetchChannel();
    }, [userId]);


    const fetchChannel = async () => {
        try {
            const res = await api.get(`/users/channel/${userId}`);
            setchannel(res.data.channel);
            setstats(res.data.stats);
        } catch (err) {
            console.log("Failed to fetch channel", err);
        }
    };

    const fetchChannelVideos = async () => {
        try {
            const res = await api.get(`/videos/channel/${userId}`);
            setvideos(res.data.videos);
        } catch (err) {
            console.log("Failed to fetch channel videos", err);
        }
    }

    return (
        <div className="bg-[#0f0f0f] min-h-[calc(100vh-66.8px)] text-white">
            {/* ✦ NEW: Banner (purple-green gradient if no banner uploaded) */}
            {/* ✦ CHANGED: taller banner (h-32 md:h-44 → h-40 md:h-56) */}
            <div
                className="w-full h-40 md:h-56 relative overflow-hidden"
                onClick={() => channel?.coverImage?.url && setpreviewImage(channel.coverImage.url)}                                  // ✦ NEW
                style={{ background: "linear-gradient(135deg, #0a0a0f 0%, #1a0a2e 40%, #0d1f0d 100%)" }}
            >
                {channel?.coverImage?.url && (
                    <img
                        src={channel.coverImage.url}
                        alt="banner"
                        className="absolute inset-0 w-full h-full object-cover"
                    />
                )}

                {/* ✦ NEW: fade at the bottom of the banner (same as /myprofile). Use h-28 for a softer blend */}
                <div
                    className="absolute bottom-0 left-0 right-0 h-20 pointer-events-none"
                    style={{ background: "linear-gradient(to bottom, transparent, #0f0f0f)" }}
                />
            </div>

            {/* 🔹 Header */}
            {/* ✦ CHANGED: py-6 → pb-6 (no top padding, so the avatar can overlap the banner) */}
            <div className="max-w-6xl mx-auto px-4 pb-6">

                {/* ✦ CHANGED: whole header is centered. relative z-10 puts the avatar ABOVE the banner (fixes the cut-off) */}
                <div className="flex flex-col items-center text-center -mt-14 relative z-10">

                    {/* Avatar */}
                    {/* <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center text-xl font-semibold">
                            {user?.username?.charAt(0).toUpperCase()}
                        </div> */}
                    {/* ✦ CHANGED: real avatar instead of grey circle (bigger: 80 → 112, with purple glow) */}

                    {/* ✦ CHANGED: wrapped in a div so it can be clicked */}
                    <div
                        className={channel?.avatar?.url ? "cursor-zoom-in" : ""}
                        onClick={() => channel?.avatar?.url && setpreviewImage(channel.avatar.url)}
                    >
                        <Avatar
                            src={channel?.avatar?.url}
                            name={channel?.username}
                            size={112}
                            style={{
                                outline: "4px solid #0f0f0f",
                                boxShadow: "0 0 40px rgba(124,58,237,0.40)",
                            }}
                        />                        {/* your existing Avatar stays exactly as it is */}
                    </div>



                    {/* Info */}
                    <h2 className="text-2xl font-semibold mt-3">
                        {channel?.username}
                    </h2>
                    {/* ✦ NEW: handle */}
                    {channel?.handle && (
                        <p className="text-sm text-purple-300/70 mt-0.5">@{channel.handle}</p>
                    )}
                    {/* ✦ CHANGED: now shows subscribers too */}
                    <p className="text-sm text-gray-400 mt-1">
                        {stats?.subscribers ?? 0} subscribers • {videos.length} videos
                    </p>

                    {/* ✦ NEW: short bio under the header (now centered) */}
                    {channel?.bio && (
                        <p className="text-sm text-gray-300 mt-3 max-w-xl line-clamp-2">{channel.bio}</p>
                    )}

                    {/* ✦ CHANGED: Subscribe button moved here, under the info */}
                    <button className="mt-4 px-6 py-2 rounded-full text-sm font-medium transition cursor-pointer bg-red-600 text-white hover:bg-red-700">
                        Subscribe
                    </button>

                </div>

                {/* Tabs (like YouTube) */}
                {/* ✦ CHANGED: added justify-center */}
                <div className="flex justify-center gap-6 mt-6 border-b border-gray-800 text-sm">
                    <span className={`pb-2 cursor-pointer ${activeTab === "videos"
                        ? "border-b-2 border-white font-medium"
                        : "text-gray-400 hover:text-white"
                        }`}
                        onClick={() => setactiveTab("videos")}
                    >
                        Videos
                    </span>
                    <span className={`pb-2 cursor-pointer ${activeTab === "about"
                        ? "border-b-2 border-white font-medium"
                        : "text-gray-400 hover:text-white"
                        }`}
                        onClick={() => setactiveTab("about")}
                    >
                        About
                    </span>
                </div>

            </div>

            {/* 🔹 Videos */}
            <div className="max-w-6xl mx-auto px-4 py-6">
                {activeTab === "videos" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">

                        {videos.map(video => (
                            <div key={video._id}
                                onClick={() => navigate(`/video/${video._id}`)}
                                className="cursor-pointer group">

                                {/* Thumbnail */}
                                <div className="rounded-lg overflow-hidden bg-gray-900">
                                    <img
                                        src={video.thumbnailUrl}
                                        className="w-full h-44 object-cover group-hover:opacity-80 transition"
                                    />
                                </div>

                                {/* Info */}
                                <div className="mt-3 flex gap-3">

                                    {/* Small avatar */}
                                    {/* ✦ CHANGED: small avatar now shows the real picture */}
                                    <Avatar
                                        src={channel?.avatar?.url}
                                        name={channel?.username}
                                        size={36}
                                    />

                                    {/* Text */}
                                    <div className="flex justify-between w-full">
                                        <div>
                                            <p className="text-sm font-medium leading-snug line-clamp-2">
                                                {video.title}
                                            </p>

                                            <p className="text-xs text-gray-400 mt-1">
                                                {channel?.username}
                                            </p>
                                        </div>


                                        <p className="text-xs text-gray-400">
                                            {video.views || 0} views
                                        </p>
                                    </div>

                                </div>

                            </div>
                        ))}

                    </div>
                )}

                {activeTab === "about" && (
                    <div className="max-w-2xl">

                        <h3 className="text-lg font-semibold mb-4">About Channel</h3>

                        <div className="space-y-4 text-sm text-gray-300">

                            <div>
                                <span className="text-gray-400">Channel Name:</span>
                                <p className="text-white">{channel?.username}</p>
                            </div>

                            {/* ✦ NEW */}
                            {channel?.handle && (
                                <div>
                                    <span className="text-gray-400">Handle:</span>
                                    <p className="text-white">@{channel.handle}</p>
                                </div>
                            )}

                            <div>
                                <span className="text-gray-400">Total Videos:</span>
                                <p className="text-white">{videos.length}</p>
                            </div>


                            {/* ✦ NEW */}
                            <div>
                                <span className="text-gray-400">Subscribers:</span>
                                <p className="text-white">{stats?.subscribers ?? 0}</p>
                            </div>

                            <div>
                                <span className="text-gray-400">Joined:</span>
                                {/* ✦ CHANGED: real join date, not first video's date */}
                                <p className="text-white">
                                    {channel?.createdAt
                                        ? new Date(channel.createdAt).toDateString()
                                        : "N/A"}
                                </p>
                            </div>

                            <div>
                                <span className="text-gray-400">Description:</span>
                                {/* ✦ CHANGED: shows the real bio */}
                                <p className="text-white whitespace-pre-line">
                                    {channel?.bio || "No description yet."}
                                </p>
                            </div>


                            {/* ✦ NEW: social links (only the ones filled in) */}
                            {channel?.socialLinks &&
                                Object.entries(channel.socialLinks).some(([name, url]) => url) && (
                                    <div>
                                        <span className="text-gray-400">Links:</span>
                                        {Object.entries(channel.socialLinks)
                                            .filter(([name, url]) => url)
                                            .map(([name, url]) => (
                                                <a
                                                    key={name}
                                                    href={url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="block text-purple-300 hover:underline capitalize"
                                                >
                                                    {name}
                                                </a>
                                            ))}
                                    </div>
                                )}

                        </div>

                    </div>
                )}
            </div>
            {/* ✦ NEW */}
            {previewImage && <ImageLightbox src={previewImage} onClose={() => setpreviewImage(null)} />}
        </div>
    )
}

export default Channelpage;
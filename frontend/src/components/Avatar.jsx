// ✦ NEW FILE
const Avatar = ({ src, name = "", size = 40, className = "", style = {} }) => {
  const dim = { width: size, height: size };
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`rounded-full object-cover shrink-0 ${className}`}
        style={{ ...dim, ...style }}
      />
    );
  }
  return (
    <div
      className={`rounded-full flex items-center justify-center font-bold text-white shrink-0 ${className}`}
      style={{
        ...dim,
        fontSize: size * 0.4,
        background: "linear-gradient(135deg, #7c3aed, #22c55e)",
        ...style,
      }}
    >
      {name?.charAt(0)?.toUpperCase() || "?"}
    </div>
  );
};

export default Avatar;
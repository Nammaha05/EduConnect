export default function LightGradientBg() {
  return (
    <div className="absolute inset-0 bg-gradient-to-br from-[#b19cd9] via-[#e0c7ff] to-[#f3e6ff] overflow-hidden">
      <style>{`
        @keyframes float {
          0% { transform: translateY(0px) rotate(0deg); opacity: 0.15; }
          50% { transform: translateY(-20px) rotate(180deg); opacity: 0.25; }
          100% { transform: translateY(0px) rotate(360deg); opacity: 0.15; }
        }
        .animate-float {
          animation: float 30s ease-in-out infinite;
        }
        .animation-delay-1 { animation-delay: -8s; }
        .animation-delay-2 { animation-delay: -15s; }
        .animation-duration-slow { animation-duration: 45s; }
      `}</style>

      {/* Top medium lavender glow */}
      <div className="absolute top-[-10%] left-[20%] w-[70rem] h-[70rem] bg-[#9b7fc2]/70 rounded-full blur-[200px]"></div>

      {/* Mid light lavender glow */}
      <div className="absolute top-[40%] left-[50%] w-[60rem] h-[60rem] bg-[#d6baff]/50 rounded-full blur-[180px]"></div>

      {/* Bottom light purple glow */}
      <div className="absolute bottom-[-15%] right-[10%] w-[75rem] h-[75rem] bg-[#f3e6ff]/40 rounded-full blur-[220px]"></div>
    </div>
  );
}

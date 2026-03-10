export default function GradientBg() {
    return (
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f172a] via-[#020617] to-[#4a044e] overflow-hidden">
          {/* A style tag is used here to define the keyframes for the floating animation */}
          <style>{`
            @keyframes float {
              0% { transform: translateY(0px) rotate(0deg); opacity: 0.1; }
              50% { transform: translateY(-20px) rotate(180deg); opacity: 0.2; }
              100% { transform: translateY(0px) rotate(360deg); opacity: 0.1; }
            }
            .animate-float {
              animation: float 30s ease-in-out infinite;
            }
            .animation-delay-1 { animation-delay: -8s; }
            .animation-delay-2 { animation-delay: -15s; }
            .animation-duration-slow { animation-duration: 45s; }
            `}</style>

            <div className="absolute top-[-10%] left-[20%] w-[70rem] h-[70rem] bg-fuchsia-600/20 rounded-full blur-[200px]"></div>
    
            {/* Mid Blob (soft blue center) */}
            <div className="absolute top-[40%] left-[50%] w-[60rem] h-[60rem] bg-blue-700/15 rounded-full blur-[180px]"></div>
    
            {/* Bottom Blob (deep indigo footer glow) */}
            <div className="absolute bottom-[-15%] right-[10%] w-[75rem] h-[75rem] bg-indigo-900/20 rounded-full blur-[220px]"></div>

        </div>
      );
}

 
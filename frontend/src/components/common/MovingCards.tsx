// components/auth/MovingCards.tsx
"use client";

import { cn } from "@/lib/cn";
import { Sparkles } from "lucide-react";

const productImages = [
  "/img/fashion-woman-1.png",
  "/img/fashion-woman-2.png",
  "/img/fashion-woman-3.png",
  "/img/fashion-woman-1.png",
  "/img/fashion-woman-2.png",

  "/img/fashion-woman-3.png",
  "/img/fashion-woman-1.png",
  "/img/fashion-woman-2.png",
  "/img/fashion-woman-3.png",
  "/img/fashion-woman-1.png",

  "/img/fashion-woman-2.png",
  "/img/fashion-woman-3.png",
  "/img/fashion-woman-1.png",
  "/img/fashion-woman-2.png",
  "/img/fashion-woman-3.png",

  "/img/fashion-woman-1.png",
  "/img/fashion-woman-2.png",
  "/img/fashion-woman-3.png",
  "/img/fashion-woman-1.png",
  "/img/fashion-woman-2.png",
];

function getColumnImages(columnIndex: number) {
  const perCol = Math.ceil(productImages.length / 3);
  const slice = productImages.slice(columnIndex * perCol, columnIndex * perCol + perCol);
  return [...slice, ...slice, ...slice];
}

export default function MovingCards() {
  return (
    <div className="hidden lg:grid items-center w-full h-full lg:w-1/2 bg-[#3D4A35] overflow-hidden">
      <div className="relative w-full h-full">
        <div className="absolute inset-0 overflow-hidden z-10" style={{ transform: "rotate(6deg)" }}>
          <div className="flex h-full gap-4 p-4">
            {[0, 1, 2].map((col) => (
              <div key={col} className="flex-1 relative overflow-hidden">
                <div className={cn(
                  "flex flex-col gap-4",
                  col === 1 ? "animate-scroll-down" : "animate-scroll-up"
                )}>
                  {getColumnImages(col).map((src, i) => (
                    <div key={i} className="w-full aspect-[4/4] overflow-hidden rounded-lg">
                      <img src={src} alt="" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute inset-0 bg-gradient-to-b from-[#3D4A35]/90 via-[#3D4A35]/20 to-[#3D4A35]/90 z-10" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#3D4A35]/60 via-transparent to-[#3D4A35]/40 z-10" />

        <div className="absolute top-6 left-6 flex items-center z-20">
          <div className="w-9 h-9 flex items-center justify-center rounded-lg mr-3 bg-[#9CAF88]">
            <Sparkles className="h-5 w-5 text-[#2D3B22]" />
          </div>
          <span className="text-white text-xl font-bold tracking-wide">Modano Couture AI</span>
        </div>

        <div className="absolute bottom-0 left-0 w-full p-8 z-20">
          <h1 className="text-4xl font-bold text-white mb-2 leading-tight">
            STYLE FASTER.<br />
            <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(to right, #9CAF88, #C8D9B0)" }}>
              DRESS SMARTER.
            </span>
          </h1>
          <p className="text-sm text-[#D9D5CC] leading-relaxed">
            AI-powered styling and wardrobe intelligence for the modern wardrobe.
          </p>
        </div>

        <style jsx>{`
          @keyframes scroll-up { from { transform: translateY(0); } to { transform: translateY(-33.33%); } }
          @keyframes scroll-down { from { transform: translateY(-33.33%); } to { transform: translateY(0); } }
          .animate-scroll-up { animation: scroll-up 30s linear infinite; }
          .animate-scroll-down { animation: scroll-down 30s linear infinite; }
        `}</style>
      </div>
    </div>
  );
}
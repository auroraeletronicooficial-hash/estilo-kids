'use client';

import React from 'react';

export function StoreBackground({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen bg-[#FFD6E9] text-[#174B91] overflow-x-hidden">
      {/* Base artistic pastel pattern */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-55 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/estilo_kids_bg.jpg')" }}
      />

      {/* Soft organic pastel gradient wash for legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#FFD6E9]/65 via-white/55 to-[#FFD6E9]/75"
      />

      {/* Subtle floating geometric shapes (hearts, stars, organic curves) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#00BDF2]/15 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-[#F52291]/10 blur-3xl" />
        <div className="absolute bottom-10 left-1/4 w-72 h-72 rounded-full bg-[#FFD500]/15 blur-3xl" />
        <div className="absolute -bottom-20 right-1/4 w-80 h-80 rounded-full bg-[#8BE51B]/12 blur-3xl" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">{children}</div>
    </div>
  );
}

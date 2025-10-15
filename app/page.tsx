"use client";

import dynamic from "next/dynamic";
import React from "react";

const VoxelScene = dynamic(() => import("@/components/VoxelScene"), { ssr: false });

export default function Page() {
  return (
    <main style={{ width: "100vw", height: "100vh", overflow: "hidden", background: "#87b6ff" }}>
      <VoxelScene />
    </main>
  );
}

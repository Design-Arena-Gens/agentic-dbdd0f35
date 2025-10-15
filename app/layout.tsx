export const metadata = { title: "Voxel Castle World", description: "Three.js voxel world with cinematic camera" };

import "./globals.css";
import React from "react";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

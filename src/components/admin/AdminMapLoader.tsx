"use client";
import dynamic from "next/dynamic";

const AdminMap = dynamic(() => import("@/components/map/AdminMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-80 bg-gray-100 rounded-xl flex items-center justify-center text-gray-500">
      Loading map…
    </div>
  ),
});

export { AdminMap };

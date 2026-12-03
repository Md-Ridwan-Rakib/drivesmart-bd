import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DriveSmart BD Business Manager",
    short_name: "DriveSmart BD",
    description: "Private business and inventory manager",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f6fa",
    theme_color: "#101827",
    icons: []
  };
}

export default function manifest() {
  return {
    id: "/",
    name: "ThevillaCamp - Luxury Villas & Lakeside Stays",
    short_name: "ThevillaCamp",
    description:
      "Book verified private pool villas, waterfront Pawna Lake camping, and serene mountain cottages in Lonavala.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#FE5B30",
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

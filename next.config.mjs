/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
  compress: true,
  poweredByHeader: false,
  async headers() {
    const cspReportOnly = [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.razorpay.com https://maps.googleapis.com https://maps.gstatic.com https://www.googletagmanager.com https://www.google-analytics.com https://accounts.google.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: blob: https://res.cloudinary.com https://*.googleusercontent.com https://images.unsplash.com https://maps.googleapis.com https://maps.gstatic.com https://*.ggpht.com https://www.google-analytics.com https://www.googletagmanager.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "media-src 'self' data: blob: https://res.cloudinary.com",
      "connect-src 'self' https://api.thevillacamp.in wss://api.thevillacamp.in https://api.razorpay.com https://lumberjack.razorpay.com https://*.razorpay.com https://maps.googleapis.com https://maps.gstatic.com https://nominatim.openstreetmap.org https://www.google-analytics.com https://analytics.google.com https://www.googletagmanager.com https://accounts.google.com https://res.cloudinary.com",
      "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://accounts.google.com https://www.google.com",
    ].join("; ");

    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self)",
          },
          {
            key: "Content-Security-Policy-Report-Only",
            value: cspReportOnly,
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/view-Villas/:id",
        destination: "/view-Villa/:id",
        permanent: true,
      },
      {
        source: "/view-villas/:id",
        destination: "/view-Villa/:id",
        permanent: true,
      },
      {
        source: "/view-Campings/:id",
        destination: "/view-Camping/:id",
        permanent: true,
      },
      {
        source: "/view-campings/:id",
        destination: "/view-Camping/:id",
        permanent: true,
      },
      {
        source: "/view-Cottages/:id",
        destination: "/view-Cottage/:id",
        permanent: true,
      },
      {
        source: "/view-cottages/:id",
        destination: "/view-Cottage/:id",
        permanent: true,
      },
      {
        source: "/view-Hotels/:id",
        destination: "/view-Hotel/:id",
        permanent: true,
      },
      {
        source: "/view-hotels/:id",
        destination: "/view-Hotel/:id",
        permanent: true,
      },
      {
        source: "/BecomeAHost",
        destination: "/become-host",
        permanent: true,
      },
      {
        source: "/becomeahost",
        destination: "/become-host",
        permanent: true,
      },
      {
        source: "/become-a-host",
        destination: "/become-host",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

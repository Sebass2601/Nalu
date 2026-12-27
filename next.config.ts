import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained build for the Hetzner deployment: `next build` emits
  // .next/standalone with a server.js and only the traced node_modules,
  // which is what deploy/Dockerfile packages. Vercel ignores this setting.
  output: "standalone",
  reactCompiler: true,
  cacheComponents: true,
  // The castle moved from /fetch-courses to the home page. Permanent, so saved
  // links and search results follow it.
  async redirects() {
    return [
      { source: "/fetch-courses", destination: "/", permanent: true },
      // The salon is hidden for now. Temporary, so no browser remembers it: to
      // bring the page back, remove this line, give it back its word in the
      // navbar and its doorway on the castle, and list it in the sitemap.
      { source: "/mas", destination: "/", permanent: false },
      // Anuncios became the Blog de Nalu. An old /announcements/<id> lands on
      // /blog/<id>, whose page sends it on to the article's readable address.
      { source: "/announcements", destination: "/blog", permanent: true },
      { source: "/announcements/:path*", destination: "/blog/:path*", permanent: true },
      { source: "/admin/announcements", destination: "/admin/blog", permanent: true },
      { source: "/admin/announcements/:path*", destination: "/admin/blog/:path*", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.ufs.sh",
        pathname: "/f/**",
      },
      // Where Google serves the avatar it hands us at OAuth sign-in. Without
      // this every Google user's picture throws instead of rendering, since
      // next/image refuses any host not listed here.
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;

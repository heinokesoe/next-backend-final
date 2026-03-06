/** @type {import('next').NextConfig} */

const nextConfig = {
  // basePath: '/api',
  reactCompiler: true,
  async rewrites() {
    return [
      // Map /api/books -> /api/book (required API paths from spec)
      { source: "/api/books", destination: "/api/book" },
      { source: "/api/books/:id", destination: "/api/book/:id" },
    ];
  },
};

export default nextConfig;

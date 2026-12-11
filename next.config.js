/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone", // cPanel Node.js App runs this as a long-lived process
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
};

module.exports = nextConfig;

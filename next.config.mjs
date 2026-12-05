/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['exceljs', 'pptxgenjs', 'xlsx'],
  },
};

export default nextConfig;

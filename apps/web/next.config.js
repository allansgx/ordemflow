//@ts-check

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next.js options go here
  // See: https://nextjs.org/docs/app/api-reference/config/next-config-js

  // libs/shared is TS source (no build step), so Next needs to transpile it.
  transpilePackages: ['@ordemflow/shared'],
};

module.exports = nextConfig;

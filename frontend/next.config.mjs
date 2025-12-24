const nextConfig = {
    async rewrites() {
        return [
            {
                source: '/api-proxy/:path*',
                destination: 'https://backend.bodhai.study/:path*',
            },
        ];
    },
};

export default nextConfig;

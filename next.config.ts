import type { NextConfig } from "next";
import os from "os";

// Dynamically discover local network IP addresses to support HMR/Fast Refresh over LAN (local network)
const getLocalIPs = (): string[] => {
  const interfaces = os.networkInterfaces();
  const ips: string[] = ["localhost", "127.0.0.1"];
  
  for (const name of Object.keys(interfaces)) {
    const netList = interfaces[name];
    if (netList) {
      for (const net of netList) {
        if (net.family === "IPv4") {
          ips.push(net.address);
          ips.push(`${net.address}:3000`);
          ips.push(`${net.address}:4000`);
          ips.push(`${net.address}:8080`);
        }
      }
    }
  }
  return Array.from(new Set(ips)); // De-duplicate just in case
};

const nextConfig: NextConfig = {
  output: "standalone",
  devIndicators: false,
  allowedDevOrigins: getLocalIPs(),
};

export default nextConfig;


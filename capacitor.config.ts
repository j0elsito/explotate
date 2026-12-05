import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.explotate.app",
  appName: "Explotate",
  webDir: "out",
  backgroundColor: "#050608",
  android: {
    allowMixedContent: false,
    backgroundColor: "#050608",
  },
};

export default config;

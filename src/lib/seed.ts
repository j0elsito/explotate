import { ExplotateState } from "@/types/explotate";

export const INITIAL_STATE: ExplotateState = {
  account: {
    userId: "local-user-1",
    name: "Mi Espacio",
    handle: "@usuario",
    email: "sesion-local@explotate.app",
    dayNumber: 1,
    authMode: "local",
  },
  habits: [],
  entries: [],
};

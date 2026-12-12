import { hit } from "./state.mjs"
export const isPiSandboxEnv = () => hit("isPiSandboxEnv", false)

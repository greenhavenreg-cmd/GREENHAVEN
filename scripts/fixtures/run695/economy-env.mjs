import { hit } from "./state.mjs"
export const readGhcServerEnv = () => hit("readGhcServerEnv", { supabaseUrl: "", supabaseServiceRoleKey: "" })

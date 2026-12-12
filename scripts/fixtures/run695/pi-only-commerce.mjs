import { hit } from "./state.mjs"
export const isMainnetDeployment = () => hit("isMainnetDeployment", true)
export const isGhcMembershipUpgradeEnabled = () => hit("isGhcMembershipUpgradeEnabled", false)
export const isPiOnlyCommerceEnabled = () => hit("isPiOnlyCommerceEnabled", true)

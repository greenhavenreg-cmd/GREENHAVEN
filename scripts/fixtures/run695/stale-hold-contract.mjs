import { hit } from "./state.mjs"
export const boundedString = () => hit("boundedString", null)
export const isJsonRecord = () => hit("isJsonRecord", false)
export const jsonRecordArray = () => hit("jsonRecordArray", [])
export const safeAtomicInteger = () => hit("safeAtomicInteger", null)

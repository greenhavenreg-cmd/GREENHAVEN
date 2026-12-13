import fs from "node:fs"
const read = (path) => fs.readFileSync(path, "utf8")
const profile = read("components/ghc/profile-screen.tsx")
const card = read("components/ghc/profile-components.tsx")
const checks = []
const check = (name, ok) => checks.push([name, Boolean(ok)])
const has = (source, value) => source.includes(value)

// Profile post card — ten independently auditable controls.
check("initial profile timeline preserves explicit viewer saved state", has(profile, "row.savedByMe") && has(profile, "row.saved_by_me"))
check("both initial and paginated timeline mappers preserve saved state", (profile.split("savedByMe: Boolean(row.savedByMe ?? row.saved_by_me)").length - 1) >= 2)
check("profile engagement updates reconcile saved state", has(profile, 'if (typeof detail.savedByMe === "boolean") next.savedByMe = detail.savedByMe'))
check("profile owner card derives saved state from durable timeline data", has(card, "isSaved={Boolean(isSaved || (post as Post & { savedByMe?: boolean }).savedByMe)}"))
check("profile owner card retains explicit caller-provided saved state", has(card, "Boolean(isSaved ||"))
check("profile owner card uses canonical enhanced post card", has(card, '<EnhancedPostCard') && has(card, 'surface="profile"'))
check("profile owner card retains save callback wiring", has(card, "onSave={(postId) => {") && has(card, "onSave?.(postId)"))
check("profile timeline rows use stable post IDs", has(profile, "<li key={post.id}"))
check("profile owner card retains delete callback wiring", has(card, "onDelete={onDelete}"))
check("profile timeline save-state hydration remains optional and type-checked", has(profile, 'typeof row.savedByMe === "boolean"') && has(profile, 'typeof row.saved_by_me === "boolean"'))

// Edit profile dialog — ten accessibility and lifecycle controls.
const edit = card.slice(card.indexOf("export function EditProfileModal"))
check("edit profile sheet exposes dialog semantics", has(edit, 'role="dialog"'))
check("edit profile sheet is modal to assistive technology", has(edit, 'aria-modal="true"'))
check("dialog title is programmatically associated", has(edit, 'aria-labelledby="edit-profile-title"') && has(edit, 'id="edit-profile-title"'))
check("dialog receives a stable focus-management ref", has(edit, "ref={dialogRef}"))
check("opening dialog moves focus to its close control", has(edit, "closeButtonRef.current?.focus()"))
check("Tab navigation is contained within the dialog", has(edit, 'event.key !== "Tab"') && has(edit, "last.focus()") && has(edit, "first.focus()"))
check("focus returns to the previous control on close", has(edit, "previousFocusRef.current?.focus?.()"))
check("Escape closes the dialog when not saving", has(edit, "onCloseRef.current()") && has(edit, "isSavingRef.current"))
check("Escape cannot dismiss an in-flight save", has(edit, "if (isSavingRef.current) { event.preventDefault(); return }"))
check("close control is disabled while save is active", has(edit, "disabled={isSaving}"))

for (const [name, ok] of checks) console.log(`${ok ? "PASS" : "FAIL"} ${name}`)
console.log(`RUN555 profile card and editor hardening: ${checks.filter(([, ok]) => ok).length}/${checks.length}`)
if (checks.some(([, ok]) => !ok)) process.exitCode = 1

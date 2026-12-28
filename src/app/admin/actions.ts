"use server";
import { member, authClient } from "@/lib/admin";
import { canOpen, canPublish, writerSections, roles } from "./sections";
import { settings, tables } from "@/lib/schema";
import { fieldName } from "./entries";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isSection, sections } from "./sections";
import { configured } from "@/lib/catalog";
export async function signOut() {
  if (configured) await (await authClient()).auth.signOut({ scope: "local" });
  redirect("/admin/login");
}
function problem({ path, code, message, ...rest }: z.core.$ZodIssue) {
  const key = String(path.at(-1) ?? "entry");
  return (
    fieldName(key) +
    (key === "slug"
      ? " can only use lowercase letters, numbers and hyphens."
      : key === "code"
        ? " must look like PROB-037."
        : code === "too_small"
          ? " is too short."
          : code === "too_big"
            ? " is too long."
            : code === "invalid_format" &&
                "format" in rest &&
                rest.format === "url"
              ? " needs a full link that starts with https://."
              : code === "invalid_type"
                ? " is missing."
                : ": " + message + ".")
  );
}
export async function save(
  section: string,
  raw: unknown,
  action: "create" | "update" | "delete",
) {
  const account = await member();
  if (
    !account ||
    !canOpen(account.role, section) ||
    !isSection(section) ||
    !["create", "update", "delete"].includes(action)
  )
    return "Access denied.";
  const { db, role, user } = account;
  const publishing = canPublish(role);
  if (!publishing && action === "delete")
    return "Only editors can delete content.";
  const table = sections[section];
  const record = z.record(z.string(), z.unknown()).safeParse(raw);
  if (!record.success) return "Invalid entry.";
  const values = record.data;
  let key: Record<string, string>;
  let schema: z.ZodType;
  if (table === "site_settings") {
    const name = String(values.key);
    if (!Object.hasOwn(settings, name)) return "Unknown setting.";
    key = { key: name };
    schema = z.object({
      key: z.literal(name),
      value_json: settings[name as keyof typeof settings],
    });
  } else if (table === "roadmap_step_resources") {
    const ids = tables[table].safeParse(values);
    if (!ids.success) return "Select a step and resource.";
    key = ids.data;
    schema = tables[table];
  } else {
    const id = z.uuid().safeParse(values.id);
    if (!id.success) return "Missing entry ID.";
    key = { id: id.data };
    schema = tables[table];
  }
  const query = db.from(table);
  let error;
  if (action === "delete") {
    ({ error } = await query.delete().match(key).select().single());
  } else {
    const result = schema.safeParse(values);
    if (!result.success)
      return result.error.issues.slice(0, 3).map(problem).join(" ");
    const data: Record<string, unknown> = {
      ...key,
      ...(result.data as object),
    };
    if (writerSections.some((k) => section === k)) {
      if (!publishing) {
        data.published = false;
        data.draft_owner = user.id;
        for (const k of Object.keys(data))
          if (k.endsWith("public_id")) data[k] = null;
        if (section === "problems") data.is_weekly_pick = false;
      }
      data.submitted = !publishing && values.submitted === true;
    }
    const mutation =
      action === "create" ? query.insert(data) : query.update(data).match(key);
    ({ error } = await mutation.select().single());
  }
  if (error)
    return error.code === "23505"
      ? "Another entry already uses this page address or code. Change it and save again."
      : "Couldn’t save. Check the fields and try again.";
  revalidatePath("/", "layout");
  return "";
}
export async function updateAccess(raw: unknown) {
  const account = await member();
  if (account?.role !== "super_admin") return "Access denied.";
  const parsed = z
    .object({
      email: z.email().max(254),
      name: z.string().trim().min(1).max(120),
      role: z.enum([...roles, "revoke"]),
    })
    .safeParse(raw);
  if (!parsed.success) return "Enter a name, email and role.";
  const { email, name, role } = parsed.data;
  if (email.toLowerCase() === account.user.email?.toLowerCase())
    return "Another super admin must edit your own account.";
  const { error } = await account.db.rpc("set_club_access", {
    target_email: email,
    target_name: name,
    target_role: role,
  });
  if (error) return "Couldn’t update access. Check your permissions and retry.";
  revalidatePath("/admin", "layout");
  return "";
}
export async function restoreEntry(id: string) {
  const account = await member();
  if (!account || !canPublish(account.role) || !z.uuid().safeParse(id).success)
    return "Access denied.";
  const { error } = await account.db.rpc("restore_club_entry", {
    change_id: id,
  });
  if (error)
    return "Couldn’t restore. Check for a duplicate or restore the parent session or roadmap first.";
  revalidatePath("/", "layout");
  return "";
}

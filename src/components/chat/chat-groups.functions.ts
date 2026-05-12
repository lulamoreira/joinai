import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const createChatGroupInput = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().max(500).optional().default(""),
  memberEmails: z.array(z.string().email()).default([]),
});

export const createChatGroupServer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => createChatGroupInput.parse(data))
  .handler(async ({ data, context }) => {
    const claims = context.claims as { email?: string } | undefined;
    const myEmail = claims?.email?.trim().toLowerCase();

    if (!myEmail) {
      throw new Error("Usuário autenticado sem email válido");
    }

    const normalizedMembers = Array.from(
      new Set(
        data.memberEmails
          .map((email) => email.trim().toLowerCase())
          .filter((email) => email && email !== myEmail),
      ),
    );

    const { data: group, error: groupError } = await supabaseAdmin
      .from("chat_groups")
      .insert({
        name: data.name.trim(),
        description: data.description.trim(),
        created_by: myEmail,
      })
      .select("id")
      .single();

    if (groupError) {
      throw new Error(groupError.message);
    }

    const groupId = group.id;

    const rows = [
      {
        group_id: groupId,
        user_email: myEmail,
        role: "admin" as const,
      },
      ...normalizedMembers.map((email) => ({
        group_id: groupId,
        user_email: email,
        role: "member" as const,
      })),
    ];

    const { error: membersError } = await supabaseAdmin
      .from("chat_group_members")
      .upsert(rows, { onConflict: "group_id,user_email", ignoreDuplicates: true });

    if (membersError) {
      await supabaseAdmin.from("chat_groups").delete().eq("id", groupId);
      throw new Error(membersError.message);
    }

    return { id: groupId };
  });
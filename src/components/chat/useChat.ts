import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useSuperAdmin } from "@/lib/superAdmin";
import type { ChatMessage, ChatScope } from "./types";

/**
 * Loads chat messages for a given scope (general channel or 1:1 DM)
 * with realtime subscription + 30s polling fallback.
 */
export function useChatMessages(scope: ChatScope | null) {
  const { user } = useAuth();
  const myEmail = user?.email ?? "";
  const { effectiveEmpresaId } = useSuperAdmin();
  const [items, setItems] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const scopeRef = useRef(scope);
  scopeRef.current = scope;

  const load = useCallback(async () => {
    if (!scope) {
      setItems([]);
      return;
    }
    let q = supabase
      .from("chat_messages")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(500);
    if (scope.kind === "geral") {
      q = q.eq("channel", "geral");
      // Defense in depth: explicitly scope to current empresa when known.
      if (effectiveEmpresaId) q = q.eq("empresa_id", effectiveEmpresaId);
    } else if (scope.kind === "setor") {
      q = q.eq("channel", "setor").eq("setor_id", scope.setorId);
      if (scope.empresaId) q = q.eq("empresa_id", scope.empresaId);
    } else if (scope.kind === "dm") {
      const a = myEmail.toLowerCase();
      const b = scope.other.toLowerCase();
      q = q
        .is("channel", null)
        .or(`and(dm_from.eq.${a},dm_to.eq.${b}),and(dm_from.eq.${b},dm_to.eq.${a})`);
    } else {
      q = q.eq("group_id", scope.groupId);
    }
    const { data } = await q;
    setItems(((data ?? []) as any[]).map(normalize));
    setLoading(false);
  }, [
    scope?.kind,
    scope && scope.kind === "dm" ? scope.other : "",
    scope && scope.kind === "group" ? scope.groupId : "",
    scope && scope.kind === "setor" ? scope.setorId : "",
    scope && scope.kind === "setor" ? scope.empresaId ?? "" : "",
    myEmail,
    effectiveEmpresaId ?? "",
  ]);

  useEffect(() => {
    if (!scope || !myEmail) return;
    setLoading(true);
    load();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;
    try {
      const chanName =
        scope.kind === "geral"
          ? "chat-geral"
          : scope.kind === "setor"
            ? `chat-setor-${scope.setorId}`
          : scope.kind === "dm"
            ? `chat-dm-${scope.other}`
            : `chat-group-${scope.groupId}`;
      channel = supabase
        .channel(chanName)
        .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, () =>
          load(),
        )
        .subscribe();
    } catch {
      pollId = setInterval(load, 30_000);
    }
    // Always run a slow poll as a safety net
    const safetyPoll = setInterval(load, 30_000);
    return () => {
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          /* noop */
        }
      }
      if (pollId) clearInterval(pollId);
      clearInterval(safetyPoll);
    };
  }, [
    load,
    scope?.kind,
    scope && scope.kind === "dm" ? scope.other : "",
    scope && scope.kind === "group" ? scope.groupId : "",
    scope && scope.kind === "setor" ? scope.setorId : "",
    myEmail,
  ]);

  return { items, loading, reload: load };
}

function normalize(row: any): ChatMessage {
  return {
    id: row.id,
    channel: row.channel ?? null,
    dm_from: row.dm_from ?? null,
    dm_to: row.dm_to ?? null,
    group_id: row.group_id ?? null,
    setor_id: row.setor_id ?? null,
    empresa_id: row.empresa_id ?? null,
    content: row.content ?? null,
    gif_url: row.gif_url ?? null,
    gif_preview: row.gif_preview ?? null,
    reply_to: row.reply_to ?? null,
    reply_preview: row.reply_preview ?? null,
    edited: !!row.edited,
    edited_at: row.edited_at ?? null,
    reactions: (row.reactions ?? {}) as Record<string, string[]>,
    criado_por: row.criado_por,
    created_at: row.created_at,
  };
}

/**
 * Subscribes to ALL chat_messages so we can compute total unread badge
 * across general + DMs without mounting the panel.
 */
export function useAllChatMessages() {
  const { user } = useAuth();
  const myEmail = user?.email ?? "";
  const [items, setItems] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!myEmail) {
      setItems([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("chat_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    setItems(((data ?? []) as any[]).map(normalize));
    setLoading(false);
  }, [myEmail]);

  useEffect(() => {
    if (!myEmail) return;
    setLoading(true);
    load();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel("chat-all-feed")
        .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, () =>
          load(),
        )
        .subscribe();
    } catch {
      /* noop */
    }
    const safetyPoll = setInterval(load, 30_000);
    return () => {
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          /* noop */
        }
      }
      clearInterval(safetyPoll);
    };
  }, [load, myEmail]);

  return { items, loading, reload: load };
}

export type SendInput = {
  scope: ChatScope;
  content?: string | null;
  gif_url?: string | null;
  gif_preview?: string | null;
  reply_to?: string | null;
  reply_preview?: string | null;
  empresa_id?: string;
  setor_id?: string;
};

export async function sendChatMessage(myEmail: string, input: SendInput) {
  const base: any = {
    criado_por: myEmail,
    content: input.content ?? null,
    gif_url: input.gif_url ?? null,
    gif_preview: input.gif_preview ?? null,
    reply_to: input.reply_to ?? null,
    reply_preview: input.reply_preview ?? null,
  };
  if (input.empresa_id) base.empresa_id = input.empresa_id;
  if (input.setor_id) base.setor_id = input.setor_id;
  if (input.scope.kind === "geral") {
    base.channel = "geral";
  } else if (input.scope.kind === "setor") {
    base.channel = "setor";
    if (input.scope.empresaId) base.empresa_id = input.scope.empresaId;
    base.setor_id = input.scope.setorId;
  } else if (input.scope.kind === "dm") {
    base.channel = null;
    base.dm_from = myEmail;
    base.dm_to = input.scope.other;
  } else {
    base.channel = null;
    base.group_id = input.scope.groupId;
  }
  const { error } = await supabase.from("chat_messages").insert(base);
  if (error) throw error;
}

export async function deleteChatMessage(id: string) {
  const { error } = await supabase.from("chat_messages").delete().eq("id", id);
  if (error) throw error;
}

export async function editChatMessage(id: string, content: string) {
  const { error } = await supabase
    .from("chat_messages")
    .update({ content, edited: true, edited_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function toggleReaction(msg: ChatMessage, emoji: string, myEmail: string) {
  const current = { ...(msg.reactions ?? {}) };
  const arr = new Set(current[emoji] ?? []);
  if (arr.has(myEmail)) arr.delete(myEmail);
  else arr.add(myEmail);
  if (arr.size === 0) delete current[emoji];
  else current[emoji] = Array.from(arr);
  const { error } = await supabase
    .from("chat_messages")
    .update({ reactions: current })
    .eq("id", msg.id);
  if (error) throw error;
}

/* -------------------------------------------------------------- */
/* Chat groups                                                     */
/* -------------------------------------------------------------- */

export type ChatGroup = {
  id: string;
  name: string;
  description: string;
  created_by: string;
  created_at: string;
  members: { user_email: string; role: "admin" | "member" }[];
};

export function useChatGroups() {
  const { user } = useAuth();
  const myEmail = user?.email ?? "";
  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!myEmail) {
      setGroups([]);
      setLoading(false);
      return;
    }
    const { data: gs } = await supabase
      .from("chat_groups" as any)
      .select("*")
      .order("created_at", { ascending: false });
    const ids = ((gs ?? []) as any[]).map((g) => g.id);
    let memMap = new Map<string, { user_email: string; role: "admin" | "member" }[]>();
    if (ids.length > 0) {
      const { data: ms } = await supabase
        .from("chat_group_members" as any)
        .select("group_id,user_email,role")
        .in("group_id", ids);
      for (const m of (ms ?? []) as any[]) {
        const arr = memMap.get(m.group_id) ?? [];
        arr.push({ user_email: m.user_email, role: m.role });
        memMap.set(m.group_id, arr);
      }
    }
    setGroups(
      ((gs ?? []) as any[]).map((g) => ({
        id: g.id,
        name: g.name,
        description: g.description ?? "",
        created_by: g.created_by,
        created_at: g.created_at,
        members: memMap.get(g.id) ?? [],
      })),
    );
    setLoading(false);
  }, [myEmail]);

  useEffect(() => {
    if (!myEmail) return;
    setLoading(true);
    load();
    let chA: ReturnType<typeof supabase.channel> | null = null;
    let chB: ReturnType<typeof supabase.channel> | null = null;
    try {
      chA = supabase
        .channel("chat-groups-feed")
        .on("postgres_changes", { event: "*", schema: "public", table: "chat_groups" }, () =>
          load(),
        )
        .subscribe();
      chB = supabase
        .channel("chat-group-members-feed")
        .on("postgres_changes", { event: "*", schema: "public", table: "chat_group_members" }, () =>
          load(),
        )
        .subscribe();
    } catch {
      /* noop */
    }
    const poll = setInterval(load, 30_000);
    return () => {
      [chA, chB].forEach((c) => {
        if (c) {
          try {
            supabase.removeChannel(c);
          } catch {
            /* noop */
          }
        }
      });
      clearInterval(poll);
    };
  }, [load, myEmail]);

  return { groups, loading, reload: load };
}

export async function createChatGroup(
  myEmail: string,
  name: string,
  description: string,
  memberEmails: string[],
): Promise<string> {
  const groupId = crypto.randomUUID();
  const ownerEmail = myEmail.trim().toLowerCase();
  const normalizedMembers = Array.from(
    new Set(
      memberEmails
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email && email !== ownerEmail),
    ),
  );

  const { error: groupError } = await supabase.from("chat_groups" as any).insert({
    id: groupId,
    name: name.trim(),
    description: description.trim(),
    created_by: ownerEmail,
  });

  if (groupError) throw groupError;

  if (normalizedMembers.length > 0) {
    const { error: membersError } = await supabase.from("chat_group_members" as any).upsert(
      normalizedMembers.map((email) => ({
        group_id: groupId,
        user_email: email,
        role: "member",
      })),
      { onConflict: "group_id,user_email", ignoreDuplicates: true },
    );

    if (membersError) throw membersError;
  }

  return groupId;
}

export async function addGroupMember(groupId: string, email: string) {
  const { error } = await supabase
    .from("chat_group_members" as any)
    .insert({ group_id: groupId, user_email: email.trim().toLowerCase(), role: "member" });
  if (error) throw error;
}

export async function removeGroupMember(groupId: string, email: string) {
  const { error } = await supabase
    .from("chat_group_members" as any)
    .delete()
    .eq("group_id", groupId)
    .eq("user_email", email);
  if (error) throw error;
}

export async function updateChatGroup(
  groupId: string,
  patch: { name?: string; description?: string },
) {
  const { error } = await supabase
    .from("chat_groups" as any)
    .update(patch)
    .eq("id", groupId);
  if (error) throw error;
}

export async function deleteChatGroup(groupId: string) {
  const { error } = await supabase
    .from("chat_groups" as any)
    .delete()
    .eq("id", groupId);
  if (error) throw error;
}

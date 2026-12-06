"use client";

import React, { useState } from "react";
import { Send } from "lucide-react";
import type { Notification, Profile } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/ToastProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";

export interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "in_progress" | "resolved";
  created_at: string;
}

export function AdminNotificationsClient({
  users,
  initialNotifications,
  initialMessages = [],
}: {
  users: Pick<Profile, "id" | "full_name" | "email">[];
  initialNotifications: Notification[];
  initialMessages?: ContactMessageRow[];
}) {
  const { showToast } = useToast();
  const [notifications, setNotifications] =
    useState<Notification[]>(initialNotifications);
  const [messages, setMessages] =
    useState<ContactMessageRow[]>(initialMessages);
  const [targetUserId, setTargetUserId] = useState<string>("all");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    try {
      const supabase = createClient();
      const recipients =
        targetUserId === "all" ? users.map((u) => u.id) : [targetUserId];

      const rows = recipients.map((uid) => ({
        user_id: uid,
        type: "system",
        title: title.trim(),
        message: message.trim(),
        link: link.trim() || null,
      }));

      const { data, error } = await supabase
        .from("notifications")
        .insert(rows)
        .select("*");
      if (error) throw error;

      if (Array.isArray(data)) {
        setNotifications((prev) => [...(data as Notification[]), ...prev]);
      }
      setTitle("");
      setMessage("");
      setLink("");
      showToast(
        `Notification dispatched to ${recipients.length} recipient(s).`,
        "success"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to send notification.",
        "error"
      );
    } finally {
      setSending(false);
    }
  };

  const updateMessageStatus = async (
    id: string,
    status: "new" | "in_progress" | "resolved"
  ) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("contact_messages")
      .update({ status })
      .eq("id", id);
    if (error) {
      showToast(error.message, "error");
      return;
    }
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status } : m))
    );
    showToast(`Inquiry marked ${status.replace("_", " ")}.`, "success");
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={handleSend}
          className="lg:col-span-5 rounded-3xl border border-border-warm bg-surface p-6 space-y-4 h-fit"
        >
          <h2 className="font-serif text-2xl font-bold text-earthy">
            Dispatch Notification
          </h2>

          <div>
            <label className="block text-xs font-medium text-earthy mb-1">
              Recipient
            </label>
            <select
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
            >
              <option value="all">All Registered Users ({users.length})</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name || u.email} ({u.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-earthy mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Monsoon Craft Exhibition Live"
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-earthy mb-1">
              Message *
            </label>
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-earthy mb-1">
              Action Link (Optional)
            </label>
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="/products"
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 rounded-full bg-terracotta px-6 py-2.5 text-xs font-semibold text-white hover:bg-terracotta-dark transition"
          >
            <Send className="h-3.5 w-3.5" />
            {sending ? "Sending..." : "Send Notification"}
          </button>
        </form>

        <section className="lg:col-span-7 rounded-3xl border border-border-warm bg-surface p-6 space-y-4">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            Recent Platform Notifications
          </h2>
          {notifications.length === 0 ? (
            <p className="text-sm text-clay py-6">No notifications logged.</p>
          ) : (
            <div className="divide-y divide-border-warm max-h-[540px] overflow-y-auto">
              {notifications.slice(0, 40).map((n) => (
                <div key={n.id} className="py-3 text-xs space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-earthy">{n.title}</span>
                    <span className="text-clay uppercase">{n.type}</span>
                  </div>
                  <p className="text-clay">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Contact Messages Inbox */}
      <section className="rounded-3xl border border-border-warm bg-surface p-6 space-y-4">
        <h2 className="font-serif text-2xl font-bold text-earthy">
          Customer &amp; Artisan Contact Inquiries ({messages.length})
        </h2>
        {messages.length === 0 ? (
          <p className="text-sm text-clay py-4">No contact inquiries yet.</p>
        ) : (
          <div className="divide-y divide-border-warm">
            {messages.map((m) => (
              <div
                key={m.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-earthy">
                      {m.subject}
                    </span>
                    <StatusBadge status={m.status} />
                  </div>
                  <p className="text-clay">
                    From: {m.name} ({m.email}) ·{" "}
                    {new Date(m.created_at).toLocaleString("en-IN")}
                  </p>
                  <p className="text-espresso/85">{m.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateMessageStatus(m.id, "in_progress")}
                    className="rounded-full border border-border-warm px-3 py-1 font-semibold text-earthy hover:border-terracotta"
                  >
                    In Progress
                  </button>
                  <button
                    type="button"
                    onClick={() => updateMessageStatus(m.id, "resolved")}
                    className="rounded-full bg-emerald-700 px-3 py-1 font-semibold text-white hover:bg-emerald-800"
                  >
                    Resolve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

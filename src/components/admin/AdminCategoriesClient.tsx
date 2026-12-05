"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import type { Category } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { slugify } from "@/lib/slug";
import { useToast } from "@/components/ui/ToastProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";

export function AdminCategoriesClient({
  initialCategories,
}: {
  initialCategories: Category[];
}) {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [name, setName] = useState("");
  const [nameHi, setNameHi] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState(categories.length + 1);
  const [creating, setCreating] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("categories")
        .insert({
          name: name.trim(),
          name_hi: nameHi.trim(),
          slug: slugify(name),
          description: description.trim(),
          sort_order: Number(sortOrder) || 0,
          is_active: true,
        })
        .select("*")
        .single();
      if (error) throw error;
      setCategories((prev) => [...prev, data as Category]);
      setName("");
      setNameHi("");
      setDescription("");
      showToast("Category created.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to create category.",
        "error"
      );
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (cat: Category) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("categories")
      .update({ is_active: !cat.is_active })
      .eq("id", cat.id);
    if (error) {
      showToast(error.message, "error");
      return;
    }
    setCategories((prev) =>
      prev.map((c) =>
        c.id === cat.id ? { ...c, is_active: !c.is_active } : c
      )
    );
    showToast("Category visibility updated.", "info");
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleAdd}
        className="rounded-3xl border border-border-warm bg-surface p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Category Name (EN) *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Bamboo & Cane"
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Category Name (HI)
          </label>
          <input
            type="text"
            value={nameHi}
            onChange={(e) => setNameHi(e.target.value)}
            placeholder="बांस और बेंत"
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            aria-label="Sort order"
            className="w-20 rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={creating}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </form>

      <div className="rounded-3xl border border-border-warm bg-surface overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-cream-dark/60 text-xs uppercase tracking-wider text-clay border-b border-border-warm">
            <tr>
              <th className="px-5 py-3.5">Category</th>
              <th className="px-4 py-3.5">Slug</th>
              <th className="px-4 py-3.5">Order</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-warm">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="px-5 py-4">
                  <p className="font-semibold text-earthy">{cat.name}</p>
                  {cat.name_hi && (
                    <p className="text-xs text-clay">{cat.name_hi}</p>
                  )}
                </td>
                <td className="px-4 py-4 text-xs text-clay">{cat.slug}</td>
                <td className="px-4 py-4 text-xs">{cat.sort_order}</td>
                <td className="px-4 py-4">
                  <StatusBadge
                    status={cat.is_active ? "active" : "inactive"}
                  />
                </td>
                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleActive(cat)}
                    className="rounded-full border border-border-warm px-3.5 py-1 text-xs font-semibold text-earthy hover:border-terracotta"
                  >
                    {cat.is_active ? "Disable" : "Enable"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

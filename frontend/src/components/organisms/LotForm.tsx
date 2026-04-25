"use client";

import { useState } from "react";
import { Input } from "@/components/atoms";
import { Button } from "@/components/atoms";
import type { Lot, CreateLotInput } from "@/types";

interface LotFormProps {
  initial?: Lot;
  onSubmit: (data: CreateLotInput) => Promise<void>;
  onCancel: () => void;
}

export function LotForm({ initial, onSubmit, onCancel }: LotFormProps) {
  const [label, setLabel] = useState(initial?.label ?? "");
  const [cost, setCost] = useState(initial?.cost?.toString() ?? "");
  const [errors, setErrors] = useState<{ label?: string; cost?: string }>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e: typeof errors = {};
    if (!label.trim()) e.label = "Label is required.";
    if (!cost || isNaN(Number(cost)) || Number(cost) < 0) e.cost = "Enter a valid cost.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await onSubmit({ label: label.trim(), cost: Number(cost) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        label="Label"
        placeholder="e.g. Round 1 - Jan 2025"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        error={errors.label}
        autoFocus
      />
      <Input
        label="Cost spent"
        type="number"
        min={0}
        step="any"
        placeholder="0"
        value={cost}
        onChange={(e) => setCost(e.target.value)}
        error={errors.cost}
      />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          {initial ? "Save changes" : "Create lot"}
        </Button>
      </div>
    </form>
  );
}

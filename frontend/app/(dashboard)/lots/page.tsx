"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useLotStore } from "@/lib/store/lots.store";
import { lotsApi } from "@/lib/api/lots";
import { Button, Badge, Modal } from "@/components/atoms";
import { PageHeader } from "@/components/molecules";
import { LotForm } from "@/components/organisms";
import type { Lot, CreateLotInput } from "@/types";

type ModalState =
  | { type: "create" }
  | { type: "edit"; lot: Lot }
  | { type: "delete"; lot: Lot }
  | null;

export default function LotsPage() {
  const rawLots = useLotStore((s) => s.lots);
  const lots = useMemo(
    () => [...rawLots].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [rawLots]
  );
  const lotItems = useLotStore((s) => s.lotItems);
  const [modal, setModal] = useState<ModalState>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const itemCountForLot = (lot_id: string) =>
    lotItems.filter((li) => li.lot_id === lot_id).length;

  const handleCreate = async (data: CreateLotInput) => {
    await lotsApi.create(data);
    setModal(null);
  };

  const handleEdit = async (data: CreateLotInput) => {
    if (modal?.type !== "edit") return;
    await lotsApi.update(modal.lot.lot_id, data);
    setModal(null);
  };

  const handleDelete = async () => {
    if (modal?.type !== "delete") return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await lotsApi.delete(modal.lot.lot_id);
      setModal(null);
    } catch (e: unknown) {
      const err = e as { error?: string };
      if (err?.error === "LOT_HAS_ITEMS") {
        setDeleteError("This lot has registered items. Remove all items before deleting.");
      } else {
        setDeleteError("Something went wrong.");
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Lots"
        description="Each lot represents one purchase session and its cost."
        action={
          <Button onClick={() => setModal({ type: "create" })}>
            + New lot
          </Button>
        }
      />

      {lots.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z" />
            </svg>
          </div>
          <p className="text-sm font-medium text-slate-600">No lots yet</p>
          <p className="text-sm text-slate-400 mt-1">Create your first lot to start tracking.</p>
          <Button className="mt-4" onClick={() => setModal({ type: "create" })}>
            + New lot
          </Button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-5 py-3 font-medium text-slate-500">Label</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Cost</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Items</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Created</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lots.map((lot) => (
                <tr key={lot.lot_id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-slate-800">
                    <Link href={`/lots/${lot.lot_id}`} className="hover:text-sky-600 transition-colors">
                      {lot.label}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {lot.cost.toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant={itemCountForLot(lot.lot_id) > 0 ? "info" : "default"}>
                      {itemCountForLot(lot.lot_id)} items
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-slate-400">
                    {new Date(lot.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setModal({ type: "edit", lot })}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:bg-red-50"
                        onClick={() => { setDeleteError(null); setModal({ type: "delete", lot }); }}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modal?.type === "create"}
        onClose={() => setModal(null)}
        title="New lot"
      >
        <LotForm onSubmit={handleCreate} onCancel={() => setModal(null)} />
      </Modal>

      <Modal
        open={modal?.type === "edit"}
        onClose={() => setModal(null)}
        title="Edit lot"
      >
        {modal?.type === "edit" && (
          <LotForm
            initial={modal.lot}
            onSubmit={handleEdit}
            onCancel={() => setModal(null)}
          />
        )}
      </Modal>

      <Modal
        open={modal?.type === "delete"}
        onClose={() => setModal(null)}
        title="Delete lot"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)} disabled={deleteLoading}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={deleteLoading}>
              Delete
            </Button>
          </>
        }
      >
        {modal?.type === "delete" && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-slate-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-800">{modal.lot.label}</span>?
              This cannot be undone.
            </p>
            {deleteError && (
              <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
                {deleteError}
              </p>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}

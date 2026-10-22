"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Input } from "@workspace/ui/components/input";

import { ACCOUNT_ENTRY, accountRoute } from "@/constants/routes";
import { useDeleteAccount } from "@/features/account/api";

export const DeleteAccountModal = ({ account, open, onOpenChange }) => {
  const router = useRouter();
  const [confirmValue, setConfirmValue] = useState("");

  const { mutate: deleteAccount, isPending } = useDeleteAccount();

  const isConfirmed = confirmValue === account.name;

  const handleClose = (isOpen) => {
    if (!isOpen) setConfirmValue("");
    onOpenChange(isOpen);
  };

  const handleDelete = () => {
    if (!isConfirmed) return;

    deleteAccount(account.id, {
      onSuccess: (data) => {
        handleClose(false);

        const remaining = data?.remainingAccounts ?? [];
        router.push(
          remaining.length > 0 ? accountRoute(remaining[0].id) : ACCOUNT_ENTRY,
        );
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Account</DialogTitle>
          <DialogDescription>
            This action is irreversible. Everything in this account will be
            permanently deleted.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm">
            Type <span className="font-semibold">{account.name}</span> to
            confirm deletion.
          </p>
          <Input
            placeholder="Enter account name"
            value={confirmValue}
            onChange={(e) => setConfirmValue(e.target.value)}
            disabled={isPending}
          />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleClose(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending || !isConfirmed}
          >
            Delete Account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

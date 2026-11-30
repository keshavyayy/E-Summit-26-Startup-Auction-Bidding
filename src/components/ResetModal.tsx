import { AlertTriangle, X } from 'lucide-react';

interface ResetModalProps {
  open: boolean;
  resetting: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function ResetModal({
  open,
  resetting,
  onCancel,
  onConfirm,
}: ResetModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-dialog-title"
    >
      <div className="bg-[#1E161F] border border-[#6C2933]/60 rounded-xl max-w-md w-full p-6 space-y-5 text-[#EEEAE2]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#3B1B23] border border-red-400/40 text-red-300 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="reset-dialog-title"
                className="font-display text-lg font-bold text-[#EEEAE2]"
              >
                Reset Entire Auction?
              </h2>
              <p className="text-sm text-[#C7B29C] mt-1 leading-relaxed">
                This resets all 12 teams back to ₹10 Cr, returns all 122 startup lots to pending starting at #001, and clears all transactions and trade history.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={resetting}
            aria-label="Close modal"
            className="p-1 text-[#C7B29C] hover:text-[#EEEAE2] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#C7B29C]/15">
          <button
            type="button"
            onClick={onCancel}
            disabled={resetting}
            className="min-h-[40px] px-4 py-2 bg-[#161219] hover:bg-[#3B1B23]/60 border border-[#C7B29C]/25 rounded-lg text-sm font-medium text-[#E5D7C5] cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={resetting}
            className="min-h-[40px] px-4 py-2 bg-[#6C2933] hover:bg-[#82323E] text-[#F2F5D8] rounded-lg text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {resetting ? 'Resetting...' : 'Reset Auction'}
          </button>
        </div>
      </div>
    </div>
  );
}

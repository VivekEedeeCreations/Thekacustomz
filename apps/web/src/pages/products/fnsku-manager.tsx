import { useState } from 'react';
import { Camera, Loader2, RotateCcw, ScanLine, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { FNSKU_PATTERN } from '@inventory/shared';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { RoleGate } from '@/components/auth/role-gate';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { lookupBarcode, type ResolvedBarcode } from '@/features/inventory/barcode-lookup';
import { useCreateFnsku, useDeleteFnsku, useRemapFnsku } from '@/features/products/mutations';
import {
  useProductFnskus,
  useProductVariants,
  type Barcode,
  type BarcodeOwner,
  type ProductVariant,
} from '@/features/products/queries';
import { useCameraScanner } from '@/hooks/use-camera-scanner';
import { beep } from '@/lib/beep';

/** Option value used for "the product itself" when it has no variants. */
const PRODUCT_OPTION = '__product__';

function normalizeFnsku(raw: string) {
  return raw.trim().toUpperCase();
}

function variantLabel(variant: ProductVariant) {
  const details = [variant.size, variant.color, variant.design].filter(Boolean).join(' / ');
  return details ? `${variant.sku} — ${details}` : `${variant.sku} — ${variant.name}`;
}

function ownerFromOption(productId: string, option: string): BarcodeOwner {
  return option === PRODUCT_OPTION ? { productId } : { variantId: option };
}

/**
 * Camera + manual entry. Lives in its own component so the camera starts only
 * once the dialog's <video> element is actually in the DOM.
 */
function FnskuScanStep({ onScanned }: { onScanned: (fnsku: string) => void }) {
  const [manual, setManual] = useState('');
  const [rejected, setRejected] = useState<string | null>(null);

  const accept = (raw: string, fromCamera: boolean) => {
    const code = normalizeFnsku(raw);
    if (!FNSKU_PATTERN.test(code)) {
      // Don't keep beeping while the same wrong barcode stays in frame.
      if (fromCamera && code !== rejected) beep('error');
      setRejected(code);
      return;
    }
    if (fromCamera) beep('ok');
    onScanned(code);
  };

  const { videoRef, error: cameraError } = useCameraScanner(true, (text) => accept(text, true));

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-md border bg-black">
        <video
          ref={videoRef}
          className="aspect-square w-full object-cover sm:aspect-video"
          muted
          playsInline
          autoPlay
        />
      </div>
      {cameraError ? <p className="text-xs text-destructive">{cameraError}</p> : null}
      {rejected ? (
        <p className="text-xs text-destructive">
          “{rejected}” is not an FNSKU (expected 10 letters/digits, e.g. X00ABC1234). Scan the
          Amazon label, not the product barcode.
        </p>
      ) : null}

      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          accept(manual, false);
        }}
      >
        <Input
          value={manual}
          onChange={(event) => setManual(event.target.value)}
          placeholder="Or type / use a USB scanner: X00…"
          className="font-mono uppercase"
          maxLength={10}
          autoComplete="off"
        />
        <Button type="submit" variant="outline" disabled={!manual.trim()}>
          Use
        </Button>
      </form>
    </div>
  );
}

function ScanFnskuDialog({
  open,
  onOpenChange,
  productId,
  productSku,
  variants,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string;
  productSku: string;
  variants: ProductVariant[];
}) {
  const [fnsku, setFnsku] = useState<string | null>(null);
  const [existing, setExisting] = useState<ResolvedBarcode | null>(null);
  const [checking, setChecking] = useState(false);
  const [option, setOption] = useState<string>('');
  const createFnsku = useCreateFnsku();

  const hasVariants = variants.length > 0;

  const reset = () => {
    setFnsku(null);
    setExisting(null);
    setOption(hasVariants ? '' : PRODUCT_OPTION);
  };

  const handleOpenChange = (next: boolean) => {
    if (next) reset();
    onOpenChange(next);
  };

  const handleScanned = async (code: string) => {
    setFnsku(code);
    setOption(
      hasVariants ? (variants.length === 1 ? (variants[0]?.id ?? '') : '') : PRODUCT_OPTION,
    );
    setChecking(true);
    try {
      setExisting(await lookupBarcode(code));
    } catch (error) {
      toast.error('Could not check the code', { description: (error as Error).message });
    } finally {
      setChecking(false);
    }
  };

  const handleSave = async (scanAnother: boolean) => {
    if (!fnsku || !option) return;
    try {
      await createFnsku.mutateAsync({ fnsku, owner: ownerFromOption(productId, option) });
      toast.success(`${fnsku} mapped`);
      if (scanAnother) reset();
      else onOpenChange(false);
    } catch (error) {
      toast.error('Could not map FNSKU', { description: (error as Error).message });
    }
  };

  const existingLabel = existing
    ? `${existing.product.name} (${existing.variant?.sku ?? existing.product.sku})`
    : '';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{fnsku ? 'Map FNSKU to a SKU' : 'Scan FNSKU label'}</DialogTitle>
          <DialogDescription>
            {fnsku
              ? 'Choose which SKU of this product carries this Amazon label.'
              : 'Point the camera at the Amazon FNSKU label (X00…).'}
          </DialogDescription>
        </DialogHeader>

        {!fnsku ? (
          open ? (
            <FnskuScanStep onScanned={(code) => void handleScanned(code)} />
          ) : null
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
              <span className="font-mono text-lg">{fnsku}</span>
              <Button variant="ghost" size="sm" onClick={reset}>
                <RotateCcw className="h-4 w-4" />
                Rescan
              </Button>
            </div>

            {checking ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Checking…
              </p>
            ) : existing ? (
              <p className="text-sm text-destructive">
                Already mapped to {existingLabel}. Delete it there first if it belongs here.
              </p>
            ) : (
              <div className="space-y-2">
                <Label>SKU</Label>
                {hasVariants ? (
                  <Select value={option} onValueChange={setOption}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a SKU" />
                    </SelectTrigger>
                    <SelectContent>
                      {variants.map((variant) => (
                        <SelectItem key={variant.id} value={variant.id}>
                          {variantLabel(variant)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="font-mono text-sm">{productSku}</p>
                )}
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                onClick={() => void handleSave(true)}
                disabled={!option || !!existing || checking || createFnsku.isPending}
              >
                Save &amp; scan next
              </Button>
              <Button
                onClick={() => void handleSave(false)}
                disabled={!option || !!existing || checking || createFnsku.isPending}
              >
                {createFnsku.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save mapping
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Lists the Amazon FNSKUs mapped to this product's SKUs, with scan-to-map. */
export function FnskuManager({ productId, productSku }: { productId: string; productSku: string }) {
  const { data: variants = [], isLoading: variantsLoading } = useProductVariants(productId);
  const variantIds = variants.map((variant) => variant.id);
  const { data: fnskus, isLoading } = useProductFnskus(
    variantsLoading ? undefined : productId,
    variantIds,
  );
  const remapFnsku = useRemapFnsku();
  const deleteFnsku = useDeleteFnsku();
  const [scanOpen, setScanOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Barcode | null>(null);

  const hasVariants = variants.length > 0;

  if (variantsLoading || isLoading) return <Skeleton className="h-20 w-full" />;

  const handleRemap = async (fnsku: Barcode, option: string) => {
    try {
      await remapFnsku.mutateAsync({ id: fnsku.id, owner: ownerFromOption(productId, option) });
      toast.success(`${fnsku.barcode} remapped`);
    } catch (error) {
      toast.error('Could not remap FNSKU', { description: (error as Error).message });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Amazon FBA label codes. Scanning one anywhere in the app resolves to the mapped SKU.
        </p>
        <RoleGate min="STAFF">
          <Button size="sm" onClick={() => setScanOpen(true)}>
            <Camera className="h-4 w-4" />
            Scan FNSKU
          </Button>
        </RoleGate>
      </div>

      {!fnskus || fnskus.length === 0 ? (
        <div className="flex items-center gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
          <ScanLine className="h-4 w-4" />
          No FNSKUs mapped yet.
        </div>
      ) : (
        <ul className="divide-y rounded-md border">
          {fnskus.map((fnsku) => {
            const option = fnsku.variant_id ?? PRODUCT_OPTION;
            const variant = variants.find((v) => v.id === fnsku.variant_id);
            return (
              <li
                key={fnsku.id}
                className="flex flex-wrap items-center justify-between gap-3 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm">{fnsku.barcode}</span>
                  <Badge variant="outline">FNSKU</Badge>
                </div>
                <div className="flex items-center gap-1">
                  <RoleGate
                    min="STAFF"
                    fallback={
                      <span className="font-mono text-sm text-muted-foreground">
                        {variant ? variant.sku : productSku}
                      </span>
                    }
                  >
                    {hasVariants ? (
                      <Select
                        value={option}
                        onValueChange={(next) => void handleRemap(fnsku, next)}
                      >
                        <SelectTrigger className="h-8 w-64">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {variants.map((v) => (
                            <SelectItem key={v.id} value={v.id}>
                              {variantLabel(v)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="font-mono text-sm text-muted-foreground">{productSku}</span>
                    )}
                  </RoleGate>
                  <RoleGate min="ADMIN">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete FNSKU"
                      onClick={() => setPendingDelete(fnsku)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </RoleGate>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ScanFnskuDialog
        open={scanOpen}
        onOpenChange={setScanOpen}
        productId={productId}
        productSku={productSku}
        variants={variants}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete FNSKU?"
        description={`"${pendingDelete?.barcode}" will be unmapped and stop resolving when scanned.`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!pendingDelete) return;
          await deleteFnsku.mutateAsync(pendingDelete.id);
          toast.success('FNSKU deleted');
        }}
      />
    </div>
  );
}

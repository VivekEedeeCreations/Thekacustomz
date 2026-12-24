-- ============================================================================
-- Amazon FNSKUs as barcodes.
--
-- An FNSKU is the 10-character code on an Amazon FBA label (usually X00…).
-- Each one identifies exactly one SKU, so it is stored in public.barcodes
-- against that variant (or the product, if it has no variants) with
-- kind = 'FNSKU'. That keeps FNSKUs unique across the catalog alongside
-- ordinary barcodes, and scanning an FNSKU label resolves to the product
-- through the same lookup as any other barcode.
--
-- FNSKUs are never the primary barcode: the primary is what goes on our own
-- labels.
-- ============================================================================

create type public.barcode_kind as enum ('STANDARD', 'FNSKU');

alter table public.barcodes
  add column kind public.barcode_kind not null default 'STANDARD';

comment on column public.barcodes.kind is
  'STANDARD = our own / manufacturer barcode; FNSKU = Amazon FBA label code mapped to this SKU.';

alter table public.barcodes
  add constraint barcodes_fnsku_format
    check (kind <> 'FNSKU' or barcode ~ '^[A-Z0-9]{10}$'),
  add constraint barcodes_fnsku_not_primary
    check (kind <> 'FNSKU' or not is_primary);

create index barcodes_fnsku_idx on public.barcodes (owner_key) where kind = 'FNSKU';

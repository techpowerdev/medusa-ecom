import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261218191237 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "affiliate_payout" drop constraint if exists "affiliate_payout_xendit_payout_id_unique";`);
    this.addSql(`alter table if exists "affiliate_payout" drop constraint if exists "affiliate_payout_status_check";`);

    this.addSql(`alter table if exists "affiliate_payout" add column if not exists "method" text check ("method" in ('manual', 'xendit')) not null default 'manual', add column if not exists "fee" numeric null, add column if not exists "net_amount" numeric null, add column if not exists "destination" jsonb null, add column if not exists "xendit_payout_id" text null, add column if not exists "xendit_status" text null, add column if not exists "failure_code" text null, add column if not exists "rejection_reason" text null, add column if not exists "requested_at" timestamptz null, add column if not exists "approved_at" timestamptz null, add column if not exists "approved_by" text null, add column if not exists "resend_stopped_at" timestamptz null, add column if not exists "raw_fee" jsonb null, add column if not exists "raw_net_amount" jsonb null;`);
    this.addSql(`alter table if exists "affiliate_payout" add constraint "affiliate_payout_status_check" check("status" in ('draft', 'requested', 'processing', 'paid', 'failed', 'rejected', 'reversed'));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_affiliate_payout_xendit_payout_id_unique" ON "affiliate_payout" ("xendit_payout_id") WHERE xendit_payout_id IS NOT NULL AND deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_affiliate_payout_method_status_updated_at" ON "affiliate_payout" ("method", "status", "updated_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "affiliate_payout" drop constraint if exists "affiliate_payout_status_check";`);

    this.addSql(`drop index if exists "IDX_affiliate_payout_xendit_payout_id_unique";`);
    this.addSql(`drop index if exists "IDX_affiliate_payout_method_status_updated_at";`);
    this.addSql(`alter table if exists "affiliate_payout" drop column if exists "method", drop column if exists "fee", drop column if exists "net_amount", drop column if exists "destination", drop column if exists "xendit_payout_id", drop column if exists "xendit_status", drop column if exists "failure_code", drop column if exists "rejection_reason", drop column if exists "requested_at", drop column if exists "approved_at", drop column if exists "approved_by", drop column if exists "resend_stopped_at", drop column if exists "raw_fee", drop column if exists "raw_net_amount";`);

    this.addSql(`alter table if exists "affiliate_payout" add constraint "affiliate_payout_status_check" check("status" in ('draft', 'paid'));`);
  }

}

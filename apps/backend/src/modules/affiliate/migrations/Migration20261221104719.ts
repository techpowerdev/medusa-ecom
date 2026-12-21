import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261221104719 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "affiliate_payout" add column if not exists "wht_rate" numeric null, add column if not exists "wht_amount" numeric null, add column if not exists "wht_payee" jsonb null, add column if not exists "raw_wht_rate" jsonb null, add column if not exists "raw_wht_amount" jsonb null;`);

    this.addSql(`alter table if exists "affiliate_setting" add column if not exists "withdrawal_wht_rate" numeric null, add column if not exists "raw_withdrawal_wht_rate" jsonb null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "affiliate_payout" drop column if exists "wht_rate", drop column if exists "wht_amount", drop column if exists "wht_payee", drop column if exists "raw_wht_rate", drop column if exists "raw_wht_amount";`);

    this.addSql(`alter table if exists "affiliate_setting" drop column if exists "withdrawal_wht_rate", drop column if exists "raw_withdrawal_wht_rate";`);
  }

}

import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261219100728 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "affiliate_payout" add column if not exists "reconcile_checked_at" timestamptz null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "affiliate_payout" drop column if exists "reconcile_checked_at";`);
  }

}

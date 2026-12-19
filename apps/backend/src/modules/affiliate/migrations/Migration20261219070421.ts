import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261219070421 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "affiliate_payout" add column if not exists "xendit_conflict_at" timestamptz null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "affiliate_payout" drop column if exists "xendit_conflict_at";`);
  }

}

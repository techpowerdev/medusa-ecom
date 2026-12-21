import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261221180214 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_affiliate_payout_status_paid_at" ON "affiliate_payout" ("status", "paid_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "IDX_affiliate_payout_status_paid_at";`);
  }

}

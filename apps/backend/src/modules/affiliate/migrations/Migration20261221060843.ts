import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261221060843 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "affiliate" drop column if exists "payout_info";`);

    this.addSql(`alter table if exists "affiliate_payee_profile" add constraint "affiliate_payee_profile_affiliate_id_foreign" foreign key ("affiliate_id") references "affiliate" ("id") on update cascade;`);
  }

  // spec 13 กฎ 22 (KYC-10b): down คืนคอลัมน์ว่าง (null ทุกแถว) — ค่าเดิมหายไปกับ up โดยตั้งใจ (ยังไม่ go-live ไม่ย้ายค่า)
  override async down(): Promise<void> {
    this.addSql(`alter table if exists "affiliate_payee_profile" drop constraint if exists "affiliate_payee_profile_affiliate_id_foreign";`);

    this.addSql(`alter table if exists "affiliate" add column if not exists "payout_info" jsonb null;`);
  }

}

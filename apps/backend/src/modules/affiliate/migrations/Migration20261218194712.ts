import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261218194712 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "affiliate_setting" drop constraint if exists "affiliate_setting_scope_unique";`);
    this.addSql(`create table if not exists "affiliate_setting" ("id" text not null, "scope" text not null default 'global', "withdrawal_fee" numeric null, "updated_by" text null, "raw_withdrawal_fee" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "affiliate_setting_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_affiliate_setting_scope_unique" ON "affiliate_setting" ("scope") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_affiliate_setting_deleted_at" ON "affiliate_setting" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "affiliate_setting" cascade;`);
  }

}

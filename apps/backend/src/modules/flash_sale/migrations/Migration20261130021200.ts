import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261130021200 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "flash_sale_cart_allocation" drop constraint if exists "flash_sale_cart_allocation_cart_id_line_item_id_campaign_id_unique";`);
    this.addSql(`create table if not exists "flash_sale_cart_allocation" ("id" text not null, "cart_id" text not null, "line_item_id" text not null, "variant_id" text null, "campaign_id" text not null, "quantity" integer not null, "units" integer not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "flash_sale_cart_allocation_pkey" primary key ("id"), constraint flash_sale_cart_allocation_units_check check (units >= 0 AND units <= quantity));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_flash_sale_cart_allocation_deleted_at" ON "flash_sale_cart_allocation" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_flash_sale_cart_allocation_cart_id_line_item_id_campaign_id_unique" ON "flash_sale_cart_allocation" ("cart_id", "line_item_id", "campaign_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_flash_sale_cart_allocation_cart_id" ON "flash_sale_cart_allocation" ("cart_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "flash_sale_cart_allocation" cascade;`);
  }

}

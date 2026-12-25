import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261225144508 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "group_buy_group" add column if not exists "failed_at" timestamptz null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "group_buy_group" drop column if exists "failed_at";`);
  }

}

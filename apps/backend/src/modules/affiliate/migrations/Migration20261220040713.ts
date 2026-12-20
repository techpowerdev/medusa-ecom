import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261220040713 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "affiliate_payee_profile" drop constraint if exists "affiliate_payee_profile_affiliate_id_unique";`);
    this.addSql(`create table if not exists "affiliate_payee_profile" ("id" text not null, "affiliate_id" text not null, "account_type" text check ("account_type" in ('individual', 'business')) not null default 'individual', "first_name" text not null, "last_name" text not null, "tax_id" text not null, "phone" text not null, "contact_email" text not null, "address_line" text not null, "subdistrict" text not null, "district" text not null, "province" text not null, "postal_code" text not null, "address_manual" boolean not null default false, "bank_code" text not null, "bank_account_number" text not null, "bank_account_name" text not null, "id_card_file_id" text null, "id_card_mime" text null, "id_card_uploaded_at" timestamptz null, "bank_book_file_id" text null, "bank_book_mime" text null, "bank_book_uploaded_at" timestamptz null, "terms_version" text not null, "terms_accepted_at" timestamptz not null, "terms_ip" text null, "terms_user_agent" text null, "verification_status" text check ("verification_status" in ('pending_review', 'verified', 'rejected')) not null default 'pending_review', "verified_at" timestamptz null, "verified_by" text null, "rejection_reason" text null, "submitted_at" timestamptz not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "affiliate_payee_profile_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_affiliate_payee_profile_affiliate_id_unique" ON "affiliate_payee_profile" ("affiliate_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_affiliate_payee_profile_deleted_at" ON "affiliate_payee_profile" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "affiliate_payee_profile" cascade;`);
  }

}

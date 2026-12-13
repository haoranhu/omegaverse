-- The owner's inbox reads one JSON body per message: the contact route stores
-- { name, email, message } as `payload` beside the plain columns, so a row is
-- readable without knowing the column layout (owner-accounts.md contract:
-- id "msg_" + 16 hex, path, payload, created_at).
alter table shipsite_contact_messages add column payload text;

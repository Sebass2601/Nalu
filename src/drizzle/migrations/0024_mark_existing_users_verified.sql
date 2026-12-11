-- Custom SQL migration file, put your code below! --

-- Every account that exists when email confirmation is introduced counts as
-- confirmed. Decided on 2026-12-11: those members signed up before the site
-- could send email at all, and asking all of them to confirm now would only
-- nag people who have been using their accounts for months.
--
-- Until now nothing filled this column except a completed password reset —
-- Auth.js even creates Google accounts with it empty — so nearly every row is
-- NULL here. Rows that already carry a date keep it.
--
-- Takes now() rather than each account's creation date: the column records
-- when the address was vouched for, and this is when that happened.
--
-- From here on the column is filled honestly: by Google's own word at
-- sign-in, by clicking the link mailed at sign-up or after an address change,
-- or by completing a password reset.
UPDATE "users"
SET "emailVerified" = now()
WHERE "emailVerified" IS NULL;

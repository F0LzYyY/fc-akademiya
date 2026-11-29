ALTER TABLE staff_user ADD COLUMN login text;
UPDATE staff_user SET login=lower(email);
ALTER TABLE staff_user ALTER COLUMN login SET NOT NULL;
ALTER TABLE staff_user ALTER COLUMN email DROP NOT NULL;
ALTER TABLE staff_user ADD CONSTRAINT staff_login_unique UNIQUE(login);
ALTER TABLE staff_user ADD CONSTRAINT staff_login_normalized CHECK (login=lower(login) AND length(login) BETWEEN 3 AND 180);

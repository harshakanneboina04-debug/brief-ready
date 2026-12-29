cd C:\Users\HP\brief-ready
if ((Test-Path schema.sql) -and (Select-String -Path schema.sql -Pattern 'create table public' -Quiet)) {
  (Get-Content README.md -Raw -Encoding UTF8).Replace('The table setup script is not in this repository yet.', 'Then run schema.sql in its SQL Editor.') | Set-Content README.md -Encoding UTF8
  git add schema.sql README.md
  git commit -m "Add database setup script"
  git push
} else { "STOP - schema.sql is empty. Do step 2 again." }
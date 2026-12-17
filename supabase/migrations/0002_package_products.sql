-- Physical products a package includes ('filter', 'camera'), shown on the package card.
alter table public.packages
  add column if not exists products text[] not null default '{filter}';

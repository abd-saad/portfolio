-- Text that was written into the site's code moves to the table, so it is
-- edited like a section's title and subtitle. Both are optional: the site
-- leaves out a paragraph or badge that is empty.
alter table public.home_sections
  add column if not exists body text,
  add column if not exists badge text;

comment on column public.home_sections.body is 'Optional paragraph shown under the subtitle (used by the contact section).';
comment on column public.home_sections.badge is 'Optional short status line shown as a pill (used by the hero and contact sections).';

-- Keep the text the site showed until now. Rows edited since are not touched.
update public.home_sections
set badge = 'Available for new opportunities'
where section_type = 'hero' and badge is null;

update public.home_sections
set
  body = 'I''m always interested in discussing new opportunities, whether it''s optimizing existing infrastructure, building new cloud architectures, or consulting on DevOps best practices.',
  badge = 'Available for new projects and opportunities'
where section_type = 'contact' and body is null and badge is null;

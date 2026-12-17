create table users (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  username   text not null unique,
  role       text not null check (role in ('manager','employee')),
  manager_id uuid references users(id)
);

create table reviews (
  id             uuid primary key default gen_random_uuid(),
  employee_id    uuid not null references users(id),
  manager_id     uuid not null references users(id),
  review_month   date not null check (extract(day from review_month) = 1),
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance     smallint not null check (attendance between 1 and 5),
  teamwork       smallint not null check (teamwork between 1 and 5),
  comment        text not null check (length(trim(comment)) > 0),
  created_at     timestamptz not null default now(),
  unique (employee_id, review_month)
);

create table focus_areas (
  id         uuid primary key default gen_random_uuid(),
  review_id  uuid not null references reviews(id) on delete cascade,
  title      text not null,
  action     text not null,
  evidence   text not null,
  status     text not null default 'pending' check (status in ('pending','done')),
  created_at timestamptz not null default now()
);

create index on focus_areas (review_id);

-- Only the server (secret key) may access the data.
alter table users       enable row level security;
alter table reviews     enable row level security;
alter table focus_areas enable row level security;
grant select, insert, update, delete on users, reviews, focus_areas to service_role;

-- Seed data (dummy): 1 manager, 20 employees
insert into users (name, username, role) values ('Meera Nair', 'manager', 'manager');

insert into users (name, username, role, manager_id)
select e.name, lower(split_part(e.name, ' ', 1)), 'employee', m.id
from users m,
  unnest(array[
    'Aarav Sharma','Diya Patel','Kabir Singh','Ananya Das','Rohan Gupta',
    'Isha Reddy','Vivaan Mehta','Sara Khan','Arjun Rao','Priya Iyer',
    'Nikhil Jain','Tara Bose','Dev Malhotra','Neha Kapoor','Aditya Sahu',
    'Riya Sen','Karan Verma','Pooja Mishra','Yash Kulkarni','Zoya Ali'
  ]) as e(name)
where m.role = 'manager';

insert into reviews (employee_id, manager_id, review_month, output_quality, attendance, teamwork, comment)
select u.id, u.manager_id, r.month::date, r.q, r.a, r.t, r.comment
from users u
join (values
  ('aarav','2026-10-01',3,5,3,'Delivered on time, but two releases needed rework due to missed edge cases.'),
  ('aarav','2026-11-01',4,5,3,'Fewer bugs this month. Should share blockers earlier in standups.'),
  ('diya','2026-10-01',4,3,5,'Great help to new joiners. Arrived late to several planning meetings.'),
  ('diya','2026-11-01',4,4,5,'Punctuality improved. Documentation for the billing work is still pending.')
) as r(username, month, q, a, t, comment) on r.username = u.username;

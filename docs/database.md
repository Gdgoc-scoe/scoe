# Database schema

PostgreSQL, managed by Alembic (`backend/migrations`). All timestamps are stored in UTC (`timestamptz`).

```text
users ─┬─< oauth_accounts
       ├─< registrations >── events ─┬─< event_images
       │                              └─< activities ─< questions ─< options
       ├─< submissions >──────────────────── activities
       ├─< points_entries >── events / activities
       └─< user_achievements >── achievements

stats · social_links · resources · announcements · site_settings   (site content)
```

## Tables

| Table | Key columns | Notes |
| --- | --- | --- |
| `users` | `id` UUID PK, `email` unique, `username` unique, `role` (`participant`/`organizer`/`admin`), `password_hash` (nullable for OAuth-only), `session_version`, `theme_preference`, `is_active` | Persistent unique user ID |
| `oauth_accounts` | `user_id` FK, `provider`, `provider_user_id` | unique (`provider`, `provider_user_id`) |
| `events` | `slug` unique, `title`, `category`, `format`, `starts_at`, `ends_at`, `is_tentative`, `registration_mode` (`none`/`internal`/`external`), `registration_open`, `capacity`, `banner_url`, `recording_url`, `speakers` JSON, `resources` JSON, `is_published`, `is_archived` | index (`is_published`, `starts_at`). Status (upcoming/ongoing/past) is derived from the times |
| `event_images` | `event_id` FK, `url`, `caption`, `sort` | gallery |
| `registrations` | `user_id`, `event_id` | unique (`user_id`, `event_id`) |
| `activities` | `slug` unique, `event_id` FK nullable, `kind` (`quiz`/`submission`/`external`), `instructions`, `rules` JSON, `external_url`, `starts_at`, `ends_at`, `is_active`, `time_limit_seconds`, `max_attempts`, `max_points`, `requires_registration`, `results_published` | index (`event_id`, `is_active`) |
| `questions` | `activity_id` FK, `prompt`, `explanation`, `points`, `sort` | locked once a quiz has attempts |
| `options` | `question_id` FK, `text`, `is_correct`, `sort` | exactly one correct option per question (API-validated) |
| `submissions` | `user_id`, `activity_id`, `attempt_no`, `status` (`in_progress`/`submitted`/`evaluated`), `started_at`, `deadline_at`, `submitted_at`, `answers` JSON, `content`, `link_url`, `score`, `max_score`, `feedback`, `evaluated_by_id` | unique (`user_id`, `activity_id`, `attempt_no`); index (`activity_id`, `status`) |
| `points_entries` | `user_id`, `event_id`, `activity_id`, `points`, `reason`, `source_key` unique, `awarded_by_id`, `created_at` | append-only ledger; leaderboards and score history come from here |
| `achievements` | `code` unique, `name`, `description`, `icon`, `color`, `is_automatic` | |
| `user_achievements` | `user_id`, `achievement_id`, `awarded_at` | unique (`user_id`, `achievement_id`) |
| `stats` | `value`, `label`, `sort`, `is_active` | homepage ticker; admin-managed |
| `social_links` | `platform`, `handle`, `url`, `description`, `sort` | |
| `resources` | `title`, `kind` (`learning`/`documentation`/`project`/`publication`), `provider`, `url`, `level`, `tags`, `is_published` | |
| `announcements` | `title`, `body`, `link_url`, `link_label`, `is_active` | newest active one shows on the homepage |
| `site_settings` | `key` PK, `value` | `contact_email`, `campus` |
| `rewards` | `slug` unique, `title`, `description`, `cost` (>0), `stock` (NULL = unlimited, ≥0), `per_user_limit` (NULL = none), `image_url`, `icon`, `is_active`, `sort` | prizes; hidden until `is_active` |
| `redemptions` | `user_id`, `reward_id` (RESTRICT), `reward_title` + `cost` (snapshots), `status` (`pending`/`approved`/`fulfilled`/`rejected`/`cancelled`), `user_note`, `admin_note`, `decided_by_id`, `decided_at`, `fulfilled_at` | index (`user_id`, `status`), (`reward_id`, `status`). Redeeming locks the member and reward rows so coins and stock can't be double-spent |

Coin balances aren't stored either: available coins = SUM(`points_entries`) − pending − approved/fulfilled `redemptions`. Spending never touches the points ledger, so leaderboards stay a record of what was earned.

“Leaderboards” are not stored separately: they are aggregate queries over `points_entries`, which keeps them always consistent with the score history.

## Migrations

```bash
cd backend
alembic upgrade head                                  # apply
alembic revision --autogenerate -m "describe change"  # after changing a model — review the file!
alembic check                                         # CI: fails if models and migrations drift
```

The initial migration's downgrade also drops the Postgres enum types so `downgrade base` → `upgrade head` works cleanly.

# SpendWise (Stage 1)
1. Create a Supabase project. Run `supabase/schema.sql` once in its SQL Editor.
2. Copy `.env.example` to `.env`; add the project URL and anon (public) key. Never use the service_role key.
3. `npm install`, then `npm run dev`.
4. Deploy: push to GitHub, import into Vercel, add the same two environment variables. In Supabase Auth URL settings, set the Site URL to your Vercel address.

## Check
- Sign up, add, edit and delete income and expenses.
- Sign up as a second user: the first user's records must not appear.

## Next stages
2 Budgets and savings goals. 3 Analytics, recurring payments, calendar. 4 Reports, notifications, settings, dark mode. 5 Advanced features.

# Family suggestions

Relatives suggest changes from any profile ("Suggest a change" / "Add a relative")
by giving their name, how they're related and the family code. Nothing reaches
the tree until an approver accepts it on the review page (`#/review`), which
commits the change to `src/data/people.json` / `unions.json`; the deploy
workflow then rebuilds the site.

Until Supabase is set up (steps below) the buttons stay hidden and the live
site looks as before.

## Try it without any setup

    npm run build:preview   # builds dist-preview/, everything kept in the browser
    npx vite preview --outDir dist-preview

The preview's family code is `preview`.

## Going live

1. Create a Supabase project (free plan).
2. Run `supabase/migrations/20261222000000_family_suggestions.sql` (SQL editor or `supabase db push`).
3. Add yourself as an approver: `insert into public.approvers (email) values ('you@example.com');`
4. Authentication > Providers: turn on Google (needs a Google Cloud OAuth client);
   Authentication > URL Configuration: add `https://steven-rr.github.io/family-tree/` as a redirect URL;
   Authentication > Hooks: set "Before User Created" to `public.hook_only_approvers`.
5. Create a fine-grained GitHub token with Contents read/write on this repo only, then:

       supabase secrets set GITHUB_TOKEN=... GITHUB_REPO=steven-rr/family-tree
       supabase functions deploy submit-suggestion
       supabase functions deploy review-suggestion

6. In GitHub > Settings > Secrets and variables > Actions > Variables, add
   `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (both safe to be public).
7. Merge; the next deploy shows the buttons. Open `#/review`, sign in, and set the family code.

<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Item status changes from claims are synced by a DB trigger (on_claim_change), not client code — keeps status consistent under RLS.
- Item photos live in a private storage bucket and are shown via signed URLs (usePhotoUrl) — public buckets are blocked in this workspace.
- Admin rights come only from public.user_roles via has_role(); the first account to sign up becomes admin.

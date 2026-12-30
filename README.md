# Ghanem workshop
Standalone Arabic PWA, GitHub Pages-compatible. Shared state, revision-based sync and encrypted HTTPS transport via Supabase Auth and Postgres. The public code contains no workshop records, passwords or secret keys.
## Deployment
1. Create a separate Supabase project in the workshop owner's account. In SQL editor run supabase/schema.sql. 
2. In Auth, disable open registration, then create confirmed accounts for explicitly approved workshop administrators. Each administrator has full workshop data access; for inventory-only roles implement additional access controls before inviting.
3. Insert the corresponding Auth UUIDs into workshop_members in SQL editor. Import the private backup into workshop_state(id, revision, state) with id 1, revision 0. Store the backup outside GitHub. 
4. Set config.js with HTTPS Supabase project URL and publishable key ONLY. Never use the service role or secret key. 
5. Push public-app files to a new repository and use Settings / Pages / Deploy from a branch / main / root. Verify unauthorized and nonmember accounts cannot read or write, then test on two authorized sessions. Do not switch users to the new URL until the imported balances match and synchronization has been verified. 

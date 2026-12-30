# Known Limitations

1. **External Services in Local Mode**: Razorpay, Resend, and Supabase Auth/Storage are not connected to live external accounts in this local workspace. Local development adapters (clearly labelled `DEMO ONLY` / `Local Preview`) are active instead.
2. **Real-Time Messaging**: Messaging uses standard server-rendered refresh/navigation rather than WebSockets/Supabase Realtime subscriptions.
3. **Automated External Backups**: The `/admin/backups` page displays configuration status and checklists; external cloud backups require configuring a managed Supabase plan and secondary off-site storage credentials.
4. **Local PostgreSQL Engine**: In this Windows environment without Docker or native PostgreSQL installed, local development uses an embedded `@electric-sql/pglite` PostgreSQL socket server (`npm run db:local`).

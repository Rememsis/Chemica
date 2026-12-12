# Legacy-domain deployment

This folder is the entry point for the `chemicafe.vercel.app` transition page.

In Vercel, keep the new-site project rooted at the repository root and assign `chemicafe.org` to it. Create a second project from the same repository with its **Root Directory** set to `vercel-legacy`, then assign `chemicafe.vercel.app` to that project. If the existing project currently owns `chemicafe.vercel.app`, first change its project slug or remove that domain assignment so it can be attached to the legacy project. The legacy page shows the move notice, links to the new site, and redirects after a short countdown unless the visitor chooses to stay.

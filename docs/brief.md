# Content Desk: product brief

By Syed. Live tool: https://content-desk-puce.vercel.app

**One article in. A LinkedIn post, a newsletter and ads out, with the facts checked against the article.**

## Target user
A marketer at AutoScale who looks after several brands. They publish long articles, know the channels well, and run out of time before the article is turned into posts.

## Problem
AI can already write a LinkedIn post in seconds. The concern is whether the post is correct and sounds like AutoScale. So I kept **a person in the loop**: the marketer reviews each draft instead of writing it, and edits it directly if something is off. The tool makes that review quick by checking numbers and quotes against the article and keeping ads within their limits.

## Key decisions
1. **The marketer approves the points first.** The tool lists 5 to 8 points from the article, and the marketer unticks any they don't want or adds their own, which are marked as not from the article. One decision there steers every channel.
2. **Code does the fact check, not AI.** The AI must quote the article for each claim. Ordinary code then checks that the quote is really there, and flags numbers that are not in the article. The check reruns as the marketer types.
3. **Channel limits are built in.** Google headlines stop at 30 characters and descriptions at 90. Copy that is too long is shortened automatically, and marked in red if it still doesn't fit.
4. **Each brand has its own voice.** I read 25 recent posts on the AutoScale, SquidProxies and VinAudit LinkedIn pages. AutoScale is warm and people-first. SquidProxies corrects a common mistake, then teaches in a short list. The tool picks the voice from the article, and shows the public line behind each rule so the team can correct it.
5. **Public pages only.** I have no internal access, so the tool scrapes the article from a link on AutoScale's brand sites. Marketers can also write or paste their own text and add an image.

## What I cut, and why
- **Posting directly to each channel:** it needs access to AutoScale's accounts, and a person should approve the copy first. For now, a button opens LinkedIn with the text filled in.
- **Creating new images:** the tool uses the article's own main image instead, which already matches the brand.
- **LinkedIn trends:** LinkedIn's rules don't allow scraping. Results from your own posts would be a better guide.
- **More channels:** I chose the three you named and focused on doing them well.
- **Logins:** not needed to prove the idea. Work is saved in the browser.

## Known limits
The check proves that a quote or number exists in the article. It cannot prove that the wording around it is fair, so sentences with no linked source are listed for a person to read. The prototype also runs on free AI models, which may keep or learn from what they receive. That is fine for published articles, but unpublished drafts would need a paid service with a privacy agreement.

## What I'd build next
1. **Approve and post with one button.** Connect LinkedIn, the email tool and the ad accounts, so the marketer can edit if needed, approve, and publish from here.
2. **Connect the CRM.** Save each approved post to AutoScale's CRM with its article, brand, channel and campaign, so the team can find it, reuse it and see which posts bring in leads.
3. **Build a golden data set.** Save the AI's draft next to the version the marketer approved. The AI learns from those examples, so each new draft needs fewer changes.
4. **New images.** Create one when the article has none, or when a channel needs a different shape.
5. **Full automation, once it has earned trust.** A scheduler finds each new article, writes the posts and publishes them at a set time. I'd turn this on only when marketers are approving most drafts without changes.

**How I'd measure it:** minutes from article to approved post, and the share of drafts approved without changes. The second number shows when automation is safe.
